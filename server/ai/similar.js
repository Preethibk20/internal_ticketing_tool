import { generateEmbedding, cosineSimilarity } from "../lib/gemini.js";
import prisma from "../lib/prisma.js";

const SIMILARITY_THRESHOLD = 0.72;
const TOP_N = 3;

// Store embedding for a resolved ticket
export async function storeEmbedding(ticketId) {
  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return;
  const text = `${ticket.title} ${ticket.description}`;
  const vector = await generateEmbedding(text);
  await prisma.ticketEmbedding.upsert({
    where: { ticketId },
    update: { vector },
    create: { ticketId, vector },
  });
}

// GET /api/ai/similar?q=<description>
export async function findSimilar(req, res, next) {
  try {
    const q = req.query.q;
    if (!q || q.length < 10) return res.json({ success: true, data: { results: [] } });

    const queryVector = await generateEmbedding(q);

    // Fetch all resolved ticket embeddings
    const embeddings = await prisma.ticketEmbedding.findMany({
      where: { ticket: { status: "RESOLVED", deletedAt: null } },
      include: {
        ticket: {
          select: {
            id: true, title: true, category: true, createdAt: true,
            comments: {
              where: { isInternal: false },
              orderBy: { createdAt: "desc" },
              take: 1,
              select: { body: true },
            },
          },
        },
      },
    });

    const scored = embeddings
      .map(({ ticket, vector }) => ({
        id: ticket.id,
        title: ticket.title,
        category: ticket.category,
        resolvedAt: ticket.createdAt,
        summary: ticket.comments[0]?.body?.slice(0, 200) || "No resolution comment available",
        similarity: cosineSimilarity(queryVector, vector),
      }))
      .filter((r) => r.similarity >= SIMILARITY_THRESHOLD)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, TOP_N);

    await prisma.aIUsageLog.create({ data: { feature: "similar", model: "text-embedding-004" } });
    res.json({ success: true, data: { results: scored } });
  } catch (err) { next(err); }
}
