import { geminiFlash, parseGeminiJSON } from "../lib/gemini.js";
import prisma from "../lib/prisma.js";
import { z } from "zod";

const schema = z.object({ description: z.string().min(10) });

export async function categorize(req, res, next) {
  try {
    const { description } = schema.parse(req.body);

    const prompt = `You are a helpdesk ticket classifier for a company. Classify the support ticket below into exactly one department.

Departments:
- IT: hardware, software, access, passwords, laptops, internet, VPN, systems, email
- HR: leave, payroll, attendance, onboarding, offboarding, conduct, benefits, appraisals
- FINANCE: expenses, invoices, reimbursements, budgets, payments, receipts, vendor bills
- ADMIN: office supplies, facilities, travel, maintenance, parking, courier, general office requests

You MUST respond with ONLY a valid JSON object. No explanation, no markdown, no text outside the JSON.
Required format exactly:
{"category":"IT","confidence":0.95,"reasoning":"Brief one sentence reason"}

The category must be one of: IT, HR, FINANCE, ADMIN
The confidence must be a decimal between 0.0 and 1.0

Ticket description to classify:
${description}`;

    const result = await geminiFlash.generateContent(prompt);
    const text = result.response.text();
    const parsed = parseGeminiJSON(text);

    // Validate parsed result
    const valid = z.object({
      category: z.enum(["IT", "HR", "FINANCE", "ADMIN"]),
      confidence: z.number(),
      reasoning: z.string(),
    }).parse(parsed);

    // Log AI usage
    await prisma.aIUsageLog.create({
      data: { feature: "categorize", model: "gemini-1.5-flash" },
    });

    res.json({ success: true, data: valid });
  } catch (err) {
    next(err);
  }
}
