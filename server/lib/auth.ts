import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcryptjs";
import { db } from "../db";
import { users } from "@shared/schema";
import { eq, and } from "drizzle-orm";

// Configure passport local strategy
passport.use(
  new LocalStrategy(
    {
      usernameField: "email",
      passwordField: "password",
      passReqToCallback: true
    },
    async (req, email, password, done) => {
      try {
        console.log("[Auth] Login attempt - Email:", email, "Museum ID:", req.museum?.id);
        
        // Ensure museum context is available
        if (!req.museum) {
          console.log("[Auth] No museum context");
          return done(null, false, { message: "Museum context required" });
        }

        // Find user by email within the museum
        const [user] = await db
          .select()
          .from(users)
          .where(
            and(
              eq(users.email, email),
              eq(users.museumId, req.museum.id)
            )
          )
          .limit(1);

        console.log("[Auth] User found:", !!user, "Email match:", user?.email);

        if (!user) {
          console.log("[Auth] User not found in database");
          return done(null, false, { message: "Invalid email or password" });
        }

        if (!user.isActive) {
          return done(null, false, { message: "Account is inactive" });
        }

        // Verify password
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
          return done(null, false, { message: "Invalid email or password" });
        }

        // Update last login
        await db
          .update(users)
          .set({ lastLoginAt: new Date() })
          .where(eq(users.id, user.id));

        return done(null, user);
      } catch (error) {
        return done(error);
      }
    }
  )
);

// Serialize user for session
passport.serializeUser((user: any, done) => {
  done(null, user.id);
});

// Deserialize user from session  
passport.deserializeUser(async (id: number, done) => {
  try {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) {
      return done(null, false);
    }

    // Return the full user object
    done(null, user);
  } catch (error) {
    done(error);
  }
});

export default passport;
