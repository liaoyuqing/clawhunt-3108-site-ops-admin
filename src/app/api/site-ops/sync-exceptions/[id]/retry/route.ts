import { NextResponse } from "next/server";
import { siteOpsApi } from "@/lib/api/site-ops-mock";

export const dynamic = "force-dynamic";

/** POST /api/site-ops/sync-exceptions/{id}/retry — one retry, the batch action fans out to this route. */
export async function POST(_request: Request, context: { params: { id: string } }) {
  const result = await siteOpsApi.retrySyncException(context.params.id);
  return NextResponse.json(result, { status: result.ok ? 200 : 409 });
}
