import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn("[Stripe] STRIPE_SECRET_KEY not set - billing features will be disabled");
}

export const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

export const PLAN_TIERS = {
  starter: {
    name: "Starter",
    priceId: process.env.STRIPE_STARTER_PRICE_ID || "price_starter",
    monthlyPrice: 99_00,
    monthlyQueryLimit: 1000,
    storageGbLimit: 10,
    videoMinutesLimit: 60
  },
  pro: {
    name: "Professional",
    priceId: process.env.STRIPE_PRO_PRICE_ID || "price_pro",
    monthlyPrice: 299_00,
    monthlyQueryLimit: 5000,
    storageGbLimit: 50,
    videoMinutesLimit: 300
  },
  enterprise: {
    name: "Enterprise",
    priceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || "price_enterprise",
    monthlyPrice: null,
    monthlyQueryLimit: -1,
    storageGbLimit: -1,
    videoMinutesLimit: -1
  }
} as const;

export type PlanTier = keyof typeof PLAN_TIERS;

export function getPlanLimits(tier: string) {
  return PLAN_TIERS[tier as PlanTier] || PLAN_TIERS.starter;
}

export async function createStripeCustomer(
  museumId: number, 
  museumName: string, 
  email: string
): Promise<Stripe.Customer | null> {
  if (!stripe) return null;
  
  const customer = await stripe.customers.create({
    name: museumName,
    email,
    metadata: { museumId: museumId.toString() }
  });
  
  return customer;
}

export async function createCheckoutSession(
  customerId: string,
  priceId: string,
  successUrl: string,
  cancelUrl: string,
  trialDays: number = 14
): Promise<Stripe.Checkout.Session | null> {
  if (!stripe) return null;
  
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ["card"],
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: {
      trial_period_days: trialDays
    },
    success_url: successUrl,
    cancel_url: cancelUrl
  });
  
  return session;
}

export async function createBillingPortalSession(
  customerId: string,
  returnUrl: string
): Promise<Stripe.BillingPortal.Session | null> {
  if (!stripe) return null;
  
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl
  });
  
  return session;
}

export async function cancelSubscription(
  subscriptionId: string,
  cancelAtPeriodEnd: boolean = true
): Promise<Stripe.Subscription | null> {
  if (!stripe) return null;
  
  if (cancelAtPeriodEnd) {
    return stripe.subscriptions.update(subscriptionId, {
      cancel_at_period_end: true
    });
  } else {
    return stripe.subscriptions.cancel(subscriptionId);
  }
}

export async function updateSubscriptionPlan(
  subscriptionId: string,
  newPriceId: string
): Promise<Stripe.Subscription | null> {
  if (!stripe) return null;
  
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  
  return stripe.subscriptions.update(subscriptionId, {
    items: [{
      id: subscription.items.data[0].id,
      price: newPriceId
    }],
    proration_behavior: "create_prorations"
  });
}

export async function reportUsageToStripe(
  subscriptionItemId: string,
  quantity: number,
  timestamp?: number
): Promise<any | null> {
  if (!stripe) return null;
  
  try {
    return await (stripe.subscriptionItems as any).createUsageRecord(subscriptionItemId, {
      quantity,
      timestamp: timestamp || Math.floor(Date.now() / 1000),
      action: "increment"
    });
  } catch (error) {
    console.error("[Stripe] Error reporting usage:", error);
    return null;
  }
}
