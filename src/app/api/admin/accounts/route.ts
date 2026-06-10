import { NextRequest, NextResponse } from "next/server";
import { listAdmins, addAdmin, updateAdminPassword, validateAdmin } from "@/lib/db";

/**
 * GET /api/admin/accounts
 * Returns list of admin emails (no passwords).
 */
export async function GET() {
  try {
    const admins = await listAdmins();
    return NextResponse.json({ success: true, admins });
  } catch (err) {
    console.error("[api/admin/accounts GET]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/accounts
 * Body: { email: string, password: string, requesterEmail: string, requesterPassword: string }
 * Creates a new admin account (requires valid admin credentials).
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, requesterEmail, requesterPassword } = body as {
      email: string;
      password: string;
      requesterEmail: string;
      requesterPassword: string;
    };

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email dan password wajib diisi." },
        { status: 400 }
      );
    }

    // Verify the requester is a valid admin
    const isAuthorized = await validateAdmin(requesterEmail, requesterPassword);
    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: "Otorisasi gagal. Kredensial admin tidak valid." },
        { status: 403 }
      );
    }

    const created = await addAdmin(email, password);
    if (!created) {
      return NextResponse.json(
        { success: false, error: "Admin dengan email tersebut sudah ada." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: true, message: `Admin ${email} berhasil ditambahkan.` },
      { status: 201 }
    );
  } catch (err) {
    console.error("[api/admin/accounts POST]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/accounts
 * Body: { email: string, currentPassword: string, newPassword: string }
 * Changes the admin's password.
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, currentPassword, newPassword } = body as {
      email: string;
      currentPassword: string;
      newPassword: string;
    };

    if (!email || !currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: "Semua field wajib diisi." },
        { status: 400 }
      );
    }

    // Verify current password
    const isValid = await validateAdmin(email, currentPassword);
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Password saat ini salah." },
        { status: 401 }
      );
    }

    const updated = await updateAdminPassword(email, newPassword);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: "Gagal mengubah password." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Password berhasil diperbarui.",
    });
  } catch (err) {
    console.error("[api/admin/accounts PATCH]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
