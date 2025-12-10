import { Router, Request, Response, NextFunction } from "express";
import passport from "../lib/auth";
import { requireAuth } from "../lib/multi-tenant";
import { asyncHandler } from "./middleware/error-handler";

const router = Router();

router.post("/login", (req: Request, res: Response, next: NextFunction) => {
  passport.authenticate("local", (err: Error | null, user: Express.User | false, info: { message: string }) => {
    if (err) {
      console.error("Authentication error:", err);
      return res.status(500).json({ error: "Authentication failed" });
    }
    if (!user) {
      console.log("Login failed:", info?.message);
      return res.status(401).json({ error: info?.message || "Invalid credentials" });
    }
    req.logIn(user, (loginErr) => {
      if (loginErr) {
        console.error("Login error:", loginErr);
        return res.status(500).json({ error: "Login failed" });
      }
      console.log("User logged in:", (user as any).email, "Museum:", (user as any).museumId);
      return res.json({ 
        success: true, 
        user: { 
          id: (user as any).id, 
          email: (user as any).email, 
          name: (user as any).name,
          role: (user as any).role,
          museumId: (user as any).museumId 
        } 
      });
    });
  })(req, res, next);
});

router.post("/logout", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  req.logout((err) => {
    if (err) {
      return res.status(500).json({ error: "Logout failed" });
    }
    res.json({ success: true });
  });
}));

router.get("/me", requireAuth, asyncHandler(async (req: Request, res: Response) => {
  const user = req.user as any;
  res.json({ 
    id: user.id, 
    email: user.email, 
    name: user.name,
    role: user.role,
    museumId: user.museumId 
  });
}));

export default router;
