import prisma from "../lib/prisma.js";

export async function getAnalytics(req, res, next) {
  try {
    const now = new Date();
    const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

    const [
      totalTickets, openTickets, resolvedThisWeek,
      byStatus, byUrgency, departments,
      allTicketsForResolution, ticketsOverTime, aiLogs, categorizeLogs
    ] = await Promise.all([
      prisma.ticket.count({ where: { deletedAt: null } }),
      prisma.ticket.count({ where: { deletedAt: null, status: "OPEN" } }),
      prisma.ticket.count({ where: { deletedAt: null, status: "RESOLVED", updatedAt: { gte: weekAgo } } }),
      prisma.ticket.groupBy({ by: ["status"], where: { deletedAt: null }, _count: { status: true } }),
      prisma.ticket.groupBy({ by: ["urgency"], where: { deletedAt: null }, _count: { urgency: true } }),
      prisma.department.findMany({ include: { tickets: { where: { deletedAt: null }, select: { status: true } } } }),
      prisma.auditLog.findMany({
        where: { field: "status", newValue: "RESOLVED" },
        include: { ticket: { select: { createdAt: true } } },
      }),
      prisma.$queryRaw`
        SELECT DATE("createdAt") as date, COUNT(*)::int as count
        FROM "Ticket"
        WHERE "createdAt" >= ${monthAgo} AND "deletedAt" IS NULL
        GROUP BY DATE("createdAt")
        ORDER BY date ASC`,
      prisma.aIUsageLog.groupBy({ by: ["feature"], _count: { feature: true } }),
      prisma.ticket.findMany({
        where: { aiSuggestedCategory: { not: null }, deletedAt: null },
        select: { category: true, aiSuggestedCategory: true },
      }),
    ]);

    // Avg resolution time
    const resolutionTimes = allTicketsForResolution
      .filter((log) => log.ticket?.createdAt)
      .map((log) => (new Date(log.changedAt) - new Date(log.ticket.createdAt)) / 3600000);
    const avgResolutionHours = resolutionTimes.length
      ? Math.round(resolutionTimes.reduce((a, b) => a + b, 0) / resolutionTimes.length * 10) / 10
      : 0;

    // AI metrics
    const aiMap = Object.fromEntries(aiLogs.map((l) => [l.feature, l._count.feature]));
    const accurate = categorizeLogs.filter((t) => t.aiSuggestedCategory === t.category).length;
    const categorizationAccuracy = categorizeLogs.length
      ? Math.round((accurate / categorizeLogs.length) * 100)
      : 0;

    res.json({
      success: true,
      data: {
        overview: { totalTickets, openTickets, avgResolutionHours, resolvedThisWeek },
        byDepartment: departments.map((d) => ({
          department: d.name,
          total: d.tickets.length,
          open: d.tickets.filter((t) => t.status === "OPEN").length,
          resolved: d.tickets.filter((t) => t.status === "RESOLVED").length,
        })),
        byStatus: byStatus.map((s) => ({ status: s.status, count: s._count.status })),
        byUrgency: byUrgency.map((u) => ({ urgency: u.urgency, count: u._count.urgency })),
        ticketsOverTime: ticketsOverTime.map((r) => ({
          date: r.date.toISOString().split("T")[0],
          count: r.count,
        })),
        aiMetrics: {
          totalCategorizations: aiMap["categorize"] || 0,
          totalDraftResponses: aiMap["draft"] || 0,
          totalSimilarSearches: aiMap["similar"] || 0,
          categorizationAccuracy,
        },
      },
    });
  } catch (err) { next(err); }
}
