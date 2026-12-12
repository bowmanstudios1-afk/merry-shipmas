import { loadCall } from "@/lib/store/calls";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_request: Request, { params }: RouteContext<"/api/calls/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) return Response.json({ error: "Call not found." }, { status: 404 });

  try {
    const record = await loadCall(id);
    if (!record) return Response.json({ error: "Call not found." }, { status: 404 });
    return Response.json(record, {
      headers: { "Cache-Control": "private, no-store, max-age=0" },
    });
  } catch (error) {
    console.error("Loading call failed", error instanceof Error ? error.message : "Unknown error");
    return Response.json({ error: "Could not load this call right now." }, { status: 503 });
  }
}
