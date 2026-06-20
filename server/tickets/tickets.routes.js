import { Router } from "express";
import { authenticate, requireRole } from "../auth/auth.middleware.js";
import { create, list, getOne, update, remove } from "./tickets.controller.js";

const router = Router();

router.use(authenticate);
router.post("/", create);
router.get("/", list);
router.get("/:id", getOne);
router.patch("/:id", requireRole("AGENT", "ADMIN"), update);
router.delete("/:id", requireRole("ADMIN"), remove);

export default router;
