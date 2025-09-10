import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const transactions = await prisma.transaction.findMany(); // no orderBy
    return new Response(JSON.stringify({ transactions }), { status: 200 });
  } catch (err) {
    console.error("Fetch error:", err);
    return new Response(JSON.stringify({ error: err.message }), { status: 500 });
  }
}
