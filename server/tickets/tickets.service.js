import prisma from "../lib/prisma.js";
import { pushNotification } from "../notifications/sse.js";
import { storeEmbedding } from "../ai/similar.js";

// Maps category enum to department name
const CATEGORY_TO_DEPT = { IT: "IT", HR: "HR", FINANCE: "FINANCE", ADMIN: "ADMIN" };

export async function getDepartmentByCategory(category) {
  return prisma.department.findUnique({ where: { name: CATEGORY_TO_DEPT[category] } });
}

export async function createTicket(data, userId) {
  const dept = await getDepartmentByCategory(data.category);
  if (!dept) throw new Error("Department not found for category: " + data.category);

  return prisma.ticket.create({
    data: {
      title: data.title,
      description: data.description,
      category: data.category,
      urgency: data.urgency,
      departmentId: dept.id,
      createdById: userId,
      aiSuggestedCategory: data.aiSuggestedCategory || null,
      aiCategoryConfidence: data.aiCategoryConfidence || null,
    },
    include: { createdBy: { select: { id: true, name: true, email: true } }, department: true },
  });
}

export async function getTickets(filters, user) {
  const { status, category, urgency, assignedToMe, page = 1, limit = 20 } = filters;
  const where = { deletedAt: null };

  if (status) where.status = status;
  if (category) where.category = category;
  if (urgency) where.urgency = urgency;
  if (assignedToMe === "true") where.assignedToId = user.id;

  // Role-based scoping
  if (user.role === "EMPLOYEE") where.createdById = user.id;
  else if (user.role === "AGENT" && user.departmentId) where.departmentId = user.departmentId;

  const [tickets, total] = await Promise.all([
    prisma.ticket.findMany({
      where,
      include: {
        createdBy: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true } },
        department: true,
        _count: { select: { comments: true } },
      },
      orderBy: [{ urgency: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * limit,
      take: Number(limit),
    }),
    prisma.ticket.count({ where }),
  ]);

  return { tickets, total, page: Number(page), pages: Math.ceil(total / limit) };
}

export async function getTicketById(id, user) {
  const ticket = await prisma.ticket.findFirst({
    where: {
      id,
      deletedAt: null,
      ...(user.role === "EMPLOYEE" ? { createdById: user.id } : {}),
      ...(user.role === "AGENT" && user.departmentId ? { departmentId: user.departmentId } : {}),
    },
    include: {
      createdBy: { select: { id: true, name: true, email: true } },
      assignedTo: { select: { id: true, name: true } },
      department: true,
      comments: {
        where: user.role === "EMPLOYEE" ? { isInternal: false } : {},
        include: { author: { select: { id: true, name: true, role: true } } },
        orderBy: { createdAt: "asc" },
      },
      auditLogs: {
        include: { changedBy: { select: { id: true, name: true } } },
        orderBy: { changedAt: "asc" },
      },
    },
  });
  return ticket;
}

export async function updateTicket(id, data, user) {
  const ticket = await prisma.ticket.findUnique({ where: { id } });
  if (!ticket) throw Object.assign(new Error("Ticket not found"), { status: 404 });

  const updates = {};
  const auditEntries = [];

  if (data.status && data.status !== ticket.status) {
    updates.status = data.status;
    auditEntries.push({ field: "status", oldValue: ticket.status, newValue: data.status });
  }
  if (data.assignedToId !== undefined && data.assignedToId !== ticket.assignedToId) {
    updates.assignedToId = data.assignedToId;
    auditEntries.push({ field: "assignedToId", oldValue: ticket.assignedToId, newValue: data.assignedToId });
  }
  if (data.category && data.category !== ticket.category) {
    updates.category = data.category;
    const dept = await getDepartmentByCategory(data.category);
    if (dept) updates.departmentId = dept.id;
    auditEntries.push({ field: "category", oldValue: ticket.category, newValue: data.category });
  }

  const updated = await prisma.ticket.update({
    where: { id },
    data: updates,
    include: { createdBy: { select: { id: true, name: true, email: true } }, department: true },
  });

  // Write audit log rows
  if (auditEntries.length > 0) {
    await prisma.auditLog.createMany({
      data: auditEntries.map((e) => ({ ticketId: id, changedById: user.id, ...e })),
    });
  }

  // Notify ticket creator on status change
  if (data.status && data.status !== ticket.status && ticket.createdById !== user.id) {
    const notification = await prisma.notification.create({
      data: {
        userId: ticket.createdById,
        ticketId: id,
        message: `Your ticket "${ticket.title}" has been moved to ${data.status.replace("_", " ")}`,
      },
    });
    pushNotification(ticket.createdById, notification);
  }

  if (data.status === "RESOLVED") {
    storeEmbedding(id).catch((err) => console.error("storeEmbedding error:", err));
  }

  return updated;
}
export async function softDeleteTicket(id) {
  return prisma.ticket.update({ where: { id }, data: { deletedAt: new Date() } });
}
