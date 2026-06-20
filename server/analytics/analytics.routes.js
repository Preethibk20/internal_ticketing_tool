import { Router } from "express";
import { authenticate, requireRole } from "../auth/auth.middleware.js";
import { getAnalytics } from "./analytics.controller.js";

const router = Router();
router.get("/", authenticate, requireRole("ADMIN", "AGENT"), getAnalytics);
export default router;
