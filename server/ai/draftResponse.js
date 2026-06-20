import { geminiFlash } from "../lib/gemini.js";
import prisma from "../lib/prisma.js";
import { generateEmbedding, cosineSimilarity } from "../lib/gemini.js";
import { z } from "zod";

const schema = z.object({
  ticketId: z.string(),
  isInternal: z.boolean().optional().default(false),
});

export async function draftResponse(req, res, next) {
  try {
    const { ticketId, isInternal } = schema.parse(req.body);

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { createdBy: { select: { name: true } } },
    });
    if (!ticket) return res.status(404).json({ success: false, error: "Ticket not found" });

    // Get top 2 similar resolved tickets for context
    let similarContext = "None available";
    try {
      const queryVector = await generateEmbedding(`${ticket.title} ${ticket.description}`);
      const embeddings = await prisma.ticketEmbedding.findMany({
        where: { ticket: { status: "RESOLVED", deletedAt: null, id: { not: ticketId } } },
        include: {
          ticket: {
            select: {
              title: true,
              comments: { where: { isInternal: false }, orderBy: { createdAt: "desc" }, take: 1, select: { body: true } },
            },
          },
        },
      });
      const top2 = embeddings
        .map(({ ticket: t, vector }) => ({
          title: t.title,
          summary: t.comments[0]?.body?.slice(0, 150) || "",
          similarity: cosineSimilarity(queryVector, vector),
        }))
        .filter((r) => r.similarity >= 0.7)
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 2);

      if (top2.length > 0) {
        similarContext = top2.map((t) => `- "${t.title}": ${t.summary}`).join("\n");
      }
    } catch { /* embeddings optional — continue without */ }

    const firstName = ticket.createdBy.name.split(" ")[0];

    const prompt = isInternal
      ? `You are a senior helpdesk technical agent drafting a private internal notes checklist for another agent regarding the support ticket below.

Rules:
- Provide a clear, technical outline of diagnostic checks or troubleshooting steps
- Maximum 100 words
- Do NOT address the employee by name (this is a private note for the agent)
- Plain text only — absolutely no markdown, no bullet points, no asterisks

Department: ${ticket.category}
Urgency: ${ticket.urgency}
Ticket title: ${ticket.title}
Description: ${ticket.description}

Troubleshooting steps checklist:`
      : `You are a professional internal helpdesk agent writing a first reply to an employee's support ticket.

Rules:
- Address them by first name: ${firstName}
- Be empathetic, professional, and concise
- Maximum 120 words
- Give one clear next step or ask one focused clarifying question
- If similar resolutions exist below, briefly reference how this might be solved similarly
- Plain text only — absolutely no markdown, no bullet points, no asterisks

Employee first name: ${firstName}
Department: ${ticket.category}
Urgency: ${ticket.urgency}
Ticket title: ${ticket.title}
Description: ${ticket.description}

Similar previously resolved tickets (for context only):
${similarContext}

Write the reply now:`;

    const result = await geminiFlash.generateContent(prompt);
    const draft = result.response.text().trim();

    // Save draft to ticket
    await prisma.ticket.update({ where: { id: ticketId }, data: { aiDraftResponse: draft } });
    await prisma.aIUsageLog.create({ data: { ticketId, feature: "draft", model: "gemini-1.5-flash" } });

    res.json({ success: true, data: { draft } });
  } catch (err) { next(err); }
}
