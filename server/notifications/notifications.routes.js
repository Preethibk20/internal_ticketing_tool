import { Router } from "express";
import { authenticate } from "../auth/auth.middleware.js";
import { stream, list, markRead, markAllRead } from "./notifications.controller.js";

const router = Router();
router.use(authenticate);

router.get("/stream", stream);
router.get("/", list);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);

export default router;
