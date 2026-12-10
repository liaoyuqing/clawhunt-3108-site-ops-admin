import { NextResponse } from "next/server";
import { siteOpsApi } from "@/lib/api/site-ops-mock";
import { MOCK_TODAY } from "@/lib/mock/site-ops-seed";
import type { BookingStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

/** GET /api/site-ops/bookings?date=YYYY-MM-DD&status=confirmed|visited|no_show|cancelled|all */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const date = params.get("date") ?? MOCK_TODAY;
  const status = (params.get("status") ?? "all") as BookingStatus | "all";
  const bookings = await siteOpsApi.listBookings({ date, status });
  return NextResponse.json({ date, status, bookings });
}
