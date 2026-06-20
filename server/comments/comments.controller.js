import { z } from "zod";
import prisma from "../lib/prisma.js";
import { pushNotification } from "../notifications/sse.js";

const schema = z.object({
  body: z.string().min(1).max(5000),
  isInternal: z.boolean().default(false),
});

export async function addComment(req, res, next) {
  try {
    const { ticketId } = req.params;
    const { body, isInternal } = schema.parse(req.body);

    // Employees cannot post internal notes
    if (isInternal && req.user.role === "EMPLOYEE") {
      return res.status(403).json({ success: false, error: "Employees cannot post internal notes" });
    }

    // Retrieve ticket to check current status and creator/assignment info
    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
    });
    if (!ticket) {
      return res.status(404).json({ success: false, error: "Ticket not found" });
    }

    let autoTransition = false;
    const oldStatus = ticket.status;
    const newStatus = "IN_PROGRESS";

    if ((req.user.role === "AGENT" || req.user.role === "ADMIN") && oldStatus === "OPEN") {
      autoTransition = true;
    } else if (req.user.role === "EMPLOYEE" && (oldStatus === "RESOLVED" || oldStatus === "CLOSED")) {
      autoTransition = true;
    }

    let comment;
    if (autoTransition) {
      comment = await prisma.$transaction(async (tx) => {
        const c = await tx.comment.create({
          data: { ticketId, authorId: req.user.id, body, isInternal },
          include: { author: { select: { id: true, name: true, role: true } } },
        });

        await tx.ticket.update({
          where: { id: ticketId },
          data: { status: newStatus },
        });

        await tx.auditLog.create({
          data: {
            ticketId,
            changedById: req.user.id,
            field: "status",
            oldValue: oldStatus,
            newValue: newStatus,
          },
        });

        return c;
      });

      // Trigger notification and SSE push outside the transaction to keep it fast
      try {
        if (req.user.role === "AGENT" || req.user.role === "ADMIN") {
          if (ticket.createdById !== req.user.id) {
            const notification = await prisma.notification.create({
              data: {
                userId: ticket.createdById,
                ticketId,
                message: `Your ticket "${ticket.title}" has been moved to IN PROGRESS`,
              },
            });
            pushNotification(ticket.createdById, notification);
          }
        } else if (req.user.role === "EMPLOYEE") {
          if (ticket.assignedToId) {
            const notification = await prisma.notification.create({
              data: {
                userId: ticket.assignedToId,
                ticketId,
                message: `Ticket "${ticket.title}" has been reopened (IN PROGRESS) by the employee`,
              },
            });
            pushNotification(ticket.assignedToId, notification);
          } else {
            // Notify all agents in department
            const deptAgents = await prisma.user.findMany({
              where: { departmentId: ticket.departmentId, role: "AGENT" },
            });
            for (const agent of deptAgents) {
              const notification = await prisma.notification.create({
                data: {
                  userId: agent.id,
                  ticketId,
                  message: `Ticket "${ticket.title}" has been reopened (IN PROGRESS) by the employee`,
                },
              });
              pushNotification(agent.id, notification);
            }
          }
        }
      } catch (notifErr) {
        console.error("Failed to send transition notification:", notifErr);
      }
    } else {
      comment = await prisma.comment.create({
        data: { ticketId, authorId: req.user.id, body, isInternal },
        include: { author: { select: { id: true, name: true, role: true } } },
      });
    }

    res.status(201).json({ success: true, data: comment });
  } catch (err) { next(err); }
}

export async function getComments(req, res, next) {
  try {
    const where = { ticketId: req.params.ticketId };
    if (req.user.role === "EMPLOYEE") where.isInternal = false;
    const comments = await prisma.comment.findMany({
      where,
      include: { author: { select: { id: true, name: true, role: true } } },
      orderBy: { createdAt: "asc" },
    });
    res.json({ success: true, data: comments });
  } catch (err) { next(err); }
}
