import { completedCallCount } from "@/lib/store/calls";

export async function GET() {
  try {
    const count = await completedCallCount();
    return Response.json(
      { count },
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    if (message !== "Call storage is not configured") {
      console.error("Loading completed-call count failed", message);
    }
    return Response.json({ error: "Call count is temporarily unavailable." }, { status: 503 });
  }
}
