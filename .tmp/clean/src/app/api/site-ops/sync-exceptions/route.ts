import { NextResponse } from "next/server";
import { siteOpsApi } from "@/lib/api/site-ops-mock";

export const dynamic = "force-dynamic";

/** GET /api/site-ops/sync-exceptions — records that failed to reach the lead pool. */
export async function GET() {
  const items = await siteOpsApi.listSyncExceptions();
  return NextResponse.json({ items });
}
