import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { requireAuth } from "../lib/multi-tenant";
import { 
  stripe, 
  PLAN_TIERS, 
  getPlanLimits, 
  createStripeCustomer, 
  createCheckoutSession, 
  createBillingPortalSession,
  cancelSubscription,
  updateSubscriptionPlan
} from "../lib/stripe";
import { asyncHandler } from "./middleware/error-handler";
import Stripe from "stripe";

const router = Router();

router.get("/subscription", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  const museumId = req.museum!.id;
  const subscription = await storage.getMuseumSubscription(museumId);
  
  if (!subscription) {
    res.json({
      subscription: null,
      hasStripe: !!stripe,
      availablePlans: PLAN_TIERS
    });
    return;
  }

  const startDate = subscription.currentPeriodStart || new Date();
  const endDate = subscription.currentPeriodEnd || new Date();
  const usage = await storage.getUsageSummary(museumId, startDate, endDate);

  res.json({
    subscription,
    usage,
    limits: getPlanLimits(subscription.planTier),
    hasStripe: !!stripe,
    availablePlans: PLAN_TIERS
  });
}));

router.post("/checkout", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  if (!stripe) {
    res.status(503).json({ message: "Billing is not configured" });
    return;
  }

  const { planTier } = req.body;
  const museumId = req.museum!.id;
  const museum = req.museum!;

  if (!planTier || !PLAN_TIERS[planTier as keyof typeof PLAN_TIERS]) {
    res.status(400).json({ message: "Invalid plan tier" });
    return;
  }

  const plan = PLAN_TIERS[planTier as keyof typeof PLAN_TIERS];
  if (!plan.priceId) {
    res.status(400).json({ message: "Enterprise plans require custom setup" });
    return;
  }

  let subscription = await storage.getMuseumSubscription(museumId);
  
  if (!subscription) {
    const user = req.user as any;
    const customer = await createStripeCustomer(
      museumId, 
      museum.name, 
      user?.email || `museum-${museumId}@museummind.com`
    );
    
    if (!customer) {
      res.status(500).json({ message: "Failed to create Stripe customer" });
      return;
    }

    subscription = await storage.createMuseumSubscription({
      museumId,
      stripeCustomerId: customer.id,
      status: "trialing",
      planTier,
      monthlyQueryLimit: plan.monthlyQueryLimit,
      storageGbLimit: plan.storageGbLimit,
      videoMinutesLimit: plan.videoMinutesLimit
    });
  }

  const origin = `${req.protocol}://${req.get('host')}`;
  const successUrl = `${origin}/billing?success=true`;
  const cancelUrl = `${origin}/billing?canceled=true`;

  const session = await createCheckoutSession(
    subscription.stripeCustomerId,
    plan.priceId,
    successUrl,
    cancelUrl
  );

  if (!session) {
    res.status(500).json({ message: "Failed to create checkout session" });
    return;
  }

  res.json({ sessionId: session.id, url: session.url });
}));

router.post("/portal", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  if (!stripe) {
    res.status(503).json({ message: "Billing is not configured" });
    return;
  }

  const museumId = req.museum!.id;
  const subscription = await storage.getMuseumSubscription(museumId);

  if (!subscription) {
    res.status(404).json({ message: "No subscription found" });
    return;
  }

  const returnUrl = `${req.protocol}://${req.get('host')}/billing`;
  const session = await createBillingPortalSession(
    subscription.stripeCustomerId,
    returnUrl
  );

  if (!session) {
    res.status(500).json({ message: "Failed to create portal session" });
    return;
  }

  res.json({ url: session.url });
}));

router.patch("/subscription", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  if (!stripe) {
    res.status(503).json({ message: "Billing is not configured" });
    return;
  }

  const { planTier } = req.body;
  const museumId = req.museum!.id;

  if (!planTier || !PLAN_TIERS[planTier as keyof typeof PLAN_TIERS]) {
    res.status(400).json({ message: "Invalid plan tier" });
    return;
  }

  const subscription = await storage.getMuseumSubscription(museumId);
  if (!subscription || !subscription.stripeSubscriptionId) {
    res.status(404).json({ message: "No active subscription found" });
    return;
  }

  const plan = PLAN_TIERS[planTier as keyof typeof PLAN_TIERS];
  
  const updatedStripeSubscription = await updateSubscriptionPlan(
    subscription.stripeSubscriptionId,
    plan.priceId
  );

  if (!updatedStripeSubscription) {
    res.status(500).json({ message: "Failed to update subscription" });
    return;
  }

  const updated = await storage.updateMuseumSubscription(museumId, {
    planTier,
    monthlyQueryLimit: plan.monthlyQueryLimit,
    storageGbLimit: plan.storageGbLimit,
    videoMinutesLimit: plan.videoMinutesLimit
  });

  res.json(updated);
}));

router.post("/cancel", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  if (!stripe) {
    res.status(503).json({ message: "Billing is not configured" });
    return;
  }

  const museumId = req.museum!.id;
  const subscription = await storage.getMuseumSubscription(museumId);

  if (!subscription || !subscription.stripeSubscriptionId) {
    res.status(404).json({ message: "No active subscription found" });
    return;
  }

  const { immediately } = req.body;
  
  await cancelSubscription(
    subscription.stripeSubscriptionId,
    !immediately
  );

  const updated = await storage.updateMuseumSubscription(museumId, {
    cancelAtPeriodEnd: !immediately,
    status: immediately ? "canceled" : subscription.status
  });

  res.json(updated);
}));

router.get("/usage", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  const museumId = req.museum!.id;
  const { startDate, endDate } = req.query;

  const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(endDate as string) : new Date();

  const events = await storage.getUsageEventsByMuseum(museumId, start, end);
  const summary = await storage.getUsageSummary(museumId, start, end);

  res.json({ events, summary });
}));

router.get("/invoices", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  const museumId = req.museum!.id;
  const invoices = await storage.getBillingInvoices(museumId);
  res.json(invoices);
}));

router.post("/webhook", asyncHandler(async (req: Request, res: Response) => {
  if (!stripe) {
    res.status(503).json({ message: "Billing is not configured" });
    return;
  }

  const sig = req.headers["stripe-signature"] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.warn("[Stripe] Webhook secret not configured");
    res.status(400).json({ message: "Webhook not configured" });
    return;
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error("[Stripe] Webhook signature verification failed:", err.message);
    res.status(400).json({ message: `Webhook Error: ${err.message}` });
    return;
  }

  switch (event.type) {
    case "customer.subscription.created":
    case "customer.subscription.updated": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      
      const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
      if (museumSub) {
        const subAny = subscription as any;
        await storage.updateMuseumSubscription(museumSub.museumId, {
          stripeSubscriptionId: subscription.id,
          status: subscription.status as any,
          currentPeriodStart: new Date(subAny.current_period_start * 1000),
          currentPeriodEnd: new Date(subAny.current_period_end * 1000),
          cancelAtPeriodEnd: subscription.cancel_at_period_end
        });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const subscription = event.data.object as Stripe.Subscription;
      const customerId = subscription.customer as string;
      
      const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
      if (museumSub) {
        await storage.updateMuseumSubscription(museumSub.museumId, {
          status: "canceled",
          stripeSubscriptionId: null
        });
      }
      break;
    }

    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;
      
      const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
      if (museumSub) {
        const existing = await storage.getBillingInvoiceByStripeId(invoice.id);
        if (existing) {
          await storage.updateBillingInvoice(invoice.id, {
            status: invoice.status || "paid",
            amountPaid: invoice.amount_paid,
            paidAt: new Date()
          });
        } else {
          await storage.createBillingInvoice({
            museumId: museumSub.museumId,
            stripeInvoiceId: invoice.id,
            stripeCustomerId: customerId,
            status: invoice.status || "paid",
            amountDue: invoice.amount_due,
            amountPaid: invoice.amount_paid,
            currency: invoice.currency,
            periodStart: new Date(invoice.period_start * 1000),
            periodEnd: new Date(invoice.period_end * 1000),
            invoicePdfUrl: invoice.invoice_pdf || undefined,
            hostedInvoiceUrl: invoice.hosted_invoice_url || undefined
          });
        }
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = invoice.customer as string;
      
      const museumSub = await storage.getMuseumSubscriptionByStripeCustomer(customerId);
      if (museumSub) {
        await storage.updateMuseumSubscription(museumSub.museumId, {
          status: "past_due"
        });
      }
      break;
    }

    default:
      console.log(`[Stripe] Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
}));

export default router;
