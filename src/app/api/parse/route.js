import { Buffer } from "buffer";
import prisma from "@/lib/prisma";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function POST(req) {
  try {
    const form = await req.formData();
    const file = form.get("file");

    if (!file) {
      return new Response(
        JSON.stringify({ error: "No file uploaded" }),
        { status: 400 }
      );
    }

    // Convert file → base64
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Prompt + File
    const result = await model.generateContent([
      {
        text: `Extract ALL bank transactions from this PDF.
Return only valid JSON in this format (no extra text, no markdown):

{
  "transactions": [
    { "date": "MM-DD-YYYY", "description": "string", "debit": number|null, "credit": number|null, "balance": number|null }
  ]
}`,
      },
      {
        inlineData: {
          mimeType: "application/pdf",
          data: base64,
        },
      },
    ]);

    let rawText =
      result.response.candidates?.[0]?.content?.parts?.[0]?.text || "{}";

    // ✅ Clean Gemini response
    rawText = rawText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim();

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      console.error("JSON parse error:", e, rawText);
      return new Response(
        JSON.stringify({ error: "Failed to parse Gemini response" }),
        { status: 500 }
      );
    }

    // ✅ Save transactions in DB
    if (parsed.transactions && parsed.transactions.length > 0) {
      for (const t of parsed.transactions) {
        await prisma.transaction.create({
          data: {
            date: t.date,
            description: t.description,
            debit: t.debit ?? null,
            credit: t.credit ?? null,
            balance: t.balance ?? null,
          },
        });
      }
    }

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Server error:", err);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
}
