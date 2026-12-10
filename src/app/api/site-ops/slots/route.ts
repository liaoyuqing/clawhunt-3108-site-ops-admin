import { NextResponse } from "next/server";
import { siteOpsApi } from "@/lib/api/site-ops-mock";
import { MOCK_TODAY, weekStartOf } from "@/lib/mock/site-ops-seed";

export const dynamic = "force-dynamic";

/** GET /api/site-ops/slots?week=YYYY-MM-DD — week view rows with remaining capacity. */
export async function GET(request: Request) {
  const week = new URL(request.url).searchParams.get("week") ?? weekStartOf(MOCK_TODAY);
  const slots = await siteOpsApi.listSlots(week);
  return NextResponse.json({ week, slots });
}
