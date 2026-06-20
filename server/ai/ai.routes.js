import { Router } from "express";
import { authenticate, requireRole } from "../auth/auth.middleware.js";
import { categorize } from "./categorize.js";
import { findSimilar } from "./similar.js";
import { draftResponse } from "./draftResponse.js";
import rateLimit from "express-rate-limit";

const aiLimiter = rateLimit({ windowMs: 60 * 1000, max: 20, message: { success: false, error: "Too many AI requests" } });

const router = Router();
router.use(authenticate);
router.use(aiLimiter);

router.post("/categorize", categorize);
router.get("/similar", findSimilar);
router.post("/draft-response", requireRole("AGENT", "ADMIN"), draftResponse);

export default router;
