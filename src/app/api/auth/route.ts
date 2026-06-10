import { NextRequest, NextResponse } from "next/server";
import { validateAdmin, findOrdersByEmail } from "@/lib/db";

/**
 * POST /api/auth
 *
 * Body: { type: "admin" | "customer", email: string, password?: string, otp?: string }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { type, email, password, otp } = body as {
      type: "admin" | "customer";
      email?: string;
      password?: string;
      otp?: string;
    };

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Email wajib diisi." },
        { status: 400 }
      );
    }

    /* ── Admin Login ── */
    if (type === "admin") {
      if (!password) {
        return NextResponse.json(
          { success: false, error: "Password wajib diisi." },
          { status: 400 }
        );
      }

      const valid = await validateAdmin(email, password);
      if (!valid) {
        return NextResponse.json(
          { success: false, error: "Email atau password admin salah." },
          { status: 401 }
        );
      }

      return NextResponse.json({
        success: true,
        role: "admin",
        email,
        message: "Login admin berhasil.",
      });
    }

    /* ── Customer Login (Mock OTP) ── */
    if (type === "customer") {
      if (!otp) {
        console.log(`[Auth] Mock OTP for ${email}: 123456`);
        return NextResponse.json({
          success: true,
          step: "otp_sent",
          message: "Kode OTP telah dikirim. (Mock: gunakan 123456)",
        });
      }

      if (otp === "123456") {
        const orders = await findOrdersByEmail(email);
        return NextResponse.json({
          success: true,
          role: "customer",
          email,
          orderCount: orders.length,
          message: "Login berhasil.",
        });
      }

      return NextResponse.json(
        { success: false, error: "Kode OTP salah. Gunakan 123456 untuk testing." },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Tipe login tidak valid." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[api/auth] Error:", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
