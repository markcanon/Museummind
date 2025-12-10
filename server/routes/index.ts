import { Express } from "express";
import authRouter from "./auth";
import projectsRouter from "./projects";
import museumRouter from "./museum";
import billingRouter from "./billing";
import publicApiRouter from "./public-api";
import { errorHandler } from "./middleware/error-handler";

export function registerDomainRouters(app: Express) {
  app.use("/api/auth", authRouter);
  app.use("/api/projects", projectsRouter);
  app.use("/api", museumRouter);
  app.use("/api/billing", billingRouter);
  app.use("/api", publicApiRouter);
  
  app.use(errorHandler);
}

export { errorHandler };

export { authRouter, projectsRouter, museumRouter, billingRouter, publicApiRouter };
