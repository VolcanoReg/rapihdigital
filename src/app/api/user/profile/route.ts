import { NextRequest, NextResponse } from "next/server";
import { findUserByEmail, upsertUser, generateId } from "@/lib/db";

/**
 * GET /api/user/profile?email=xxx@email.com
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get("email");

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Parameter 'email' wajib diisi." },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return NextResponse.json({ success: true, user: null });
    }

    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error("[api/user/profile GET]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/user/profile
 * Body: { email: string, name?: string, whatsapp?: string }
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, whatsapp } = body as {
      email: string;
      name?: string;
      whatsapp?: string;
    };

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email wajib diisi." },
        { status: 400 }
      );
    }

    const existing = await findUserByEmail(email);
    const now = new Date().toISOString();

    const user = await upsertUser({
      id: existing?.id ?? generateId("USR"),
      email,
      name: name ?? existing?.name ?? "",
      whatsapp: whatsapp ?? existing?.whatsapp ?? "",
      created_at: existing?.created_at ?? now,
      updated_at: now,
    });

    return NextResponse.json({ success: true, user });
  } catch (err) {
    console.error("[api/user/profile PATCH]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
