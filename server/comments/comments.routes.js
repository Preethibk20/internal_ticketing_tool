import { Router } from "express";
import { authenticate } from "../auth/auth.middleware.js";
import { addComment, getComments } from "./comments.controller.js";

const router = Router({ mergeParams: true });

router.use(authenticate);
router.get("/tickets/:ticketId/comments", getComments);
router.post("/tickets/:ticketId/comments", addComment);

export default router;
