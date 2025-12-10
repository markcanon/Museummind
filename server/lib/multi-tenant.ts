import { Request, Response, NextFunction } from "express";
import { db } from "../db";
import { museums } from "@shared/schema";
import { eq, or } from "drizzle-orm";

// Extend Express Request type to include tenant context
import type { User } from "@shared/schema";

declare global {
  namespace Express {
    interface Request {
      museum?: {
        id: number;
        name: string;
        subdomain: string;
      };
      user?: User;
    }
  }
}

/**
 * Multi-tenant middleware that detects the museum from subdomain or custom domain
 * and adds it to req.museum for downstream handlers
 */
export async function detectMuseum(req: Request, res: Response, next: NextFunction) {
  try {
    const host = req.hostname || req.get("host") || "";
    
    console.log("[Multi-tenant] Detecting museum for host:", host);
    
    // Extract subdomain (e.g., "tate" from "tate.museummind.com")
    const parts = host.split(".");
    let subdomain: string | null = null;
    let customDomain: string | null = null;

    // Development/localhost/Replit handling
    if (host.includes("localhost") || host.includes("127.0.0.1") || host.includes("replit.dev") || host.includes("repl.co") || host.includes("replit.app")) {
      // For development/Replit, use a default subdomain or extract from headers
      subdomain = req.get("X-Museum-Subdomain") || "demo";
      console.log("[Multi-tenant] Using subdomain:", subdomain);
    } 
    // Production subdomain detection
    else if (parts.length >= 3) {
      // subdomain.museummind.com pattern
      subdomain = parts[0];
    } else {
      // Custom domain (e.g., museum.org)
      customDomain = host;
    }

    // Query database for museum
    let museum;
    if (customDomain) {
      const [result] = await db
        .select()
        .from(museums)
        .where(eq(museums.customDomain, customDomain))
        .limit(1);
      museum = result;
    } else if (subdomain) {
      const [result] = await db
        .select()
        .from(museums)
        .where(eq(museums.subdomain, subdomain))
        .limit(1);
      museum = result;
    }

    if (!museum) {
      // For now, create a demo museum if none exists (useful for development)
      if (subdomain === "demo" || host.includes("localhost")) {
        const [newMuseum] = await db
          .insert(museums)
          .values({
            name: "Demo Museum",
            subdomain: "demo",
            contactEmail: "demo@museummind.com",
            brandColor: "#217bef",
            isActive: true
          })
          .onConflictDoUpdate({
            target: museums.subdomain,
            set: { isActive: true }
          })
          .returning();
        museum = newMuseum;
      } else {
        return res.status(404).json({ 
          message: "Museum not found. Please check your subdomain or custom domain." 
        });
      }
    }

    if (!museum.isActive) {
      return res.status(403).json({ 
        message: "This museum account is inactive. Please contact support." 
      });
    }

    // Attach museum context to request
    req.museum = {
      id: museum.id,
      name: museum.name,
      subdomain: museum.subdomain
    };

    next();
  } catch (error) {
    console.error("Museum detection error:", error);
    res.status(500).json({ message: "Error detecting museum context" });
  }
}

/**
 * Middleware to require authentication
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

/**
 * Middleware to require specific role
 */
export function requireRole(...roles: Array<"CURATOR" | "ADMIN" | "SUPER_ADMIN">) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }
    
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Insufficient permissions" });
    }
    
    next();
  };
}

/**
 * Middleware to ensure user belongs to the same museum
 */
export function requireSameMuseum(req: Request, res: Response, next: NextFunction) {
  if (!req.user || !req.museum) {
    return res.status(401).json({ message: "Authentication required" });
  }

  if (req.user.museumId !== req.museum.id && req.user.role !== "SUPER_ADMIN") {
    return res.status(403).json({ message: "Access denied to this museum's resources" });
  }

  next();
}
