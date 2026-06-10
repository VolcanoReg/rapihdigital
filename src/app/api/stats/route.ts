import { NextResponse } from "next/server";
import { getStats } from "@/lib/db";

/**
 * GET /api/stats
 * Returns aggregate business statistics for the admin dashboard.
 */
export async function GET() {
  try {
    const stats = await getStats();
    return NextResponse.json({ success: true, ...stats });
  } catch (err) {
    console.error("[api/stats GET]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
