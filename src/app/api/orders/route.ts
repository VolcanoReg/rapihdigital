import { NextRequest, NextResponse } from "next/server";
import {
  getAllOrders,
  addOrder,
  findOrdersByEmail,
  generateId,
  PACKAGE_PRICES,
  PACKAGE_DISPLAY_NAMES,
  type Order,
} from "@/lib/db";

/**
 * GET /api/orders
 * ?role=admin → all orders
 * ?email=xxx  → orders for that customer
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const email = searchParams.get("email");

    if (role === "admin") {
      const orders = await getAllOrders();
      return NextResponse.json({ success: true, orders });
    }

    if (email) {
      const orders = await findOrdersByEmail(email);
      return NextResponse.json({ success: true, orders });
    }

    return NextResponse.json(
      { success: false, error: "Parameter 'role' atau 'email' wajib diisi." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[api/orders GET]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/orders
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      whatsapp,
      packageKey,
      scheduledDate,
      scheduledTime,
      transactionId,
      consentGiven,
    } = body as {
      name: string;
      email: string;
      whatsapp: string;
      packageKey: string;
      scheduledDate?: string;
      scheduledTime?: string;
      transactionId: string;
      consentGiven: boolean;
    };

    if (!name || !email || !whatsapp || !packageKey || !transactionId) {
      return NextResponse.json(
        { success: false, error: "Data tidak lengkap." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: generateId("ORD"),
      name,
      email,
      whatsapp,
      package_key: packageKey,
      package_name: PACKAGE_DISPLAY_NAMES[packageKey] ?? packageKey,
      amount: PACKAGE_PRICES[packageKey] ?? 0,
      scheduled_date: scheduledDate ?? null,
      scheduled_time: scheduledTime ?? null,
      status: "pending",
      transaction_id: transactionId,
      consent_given: consentGiven,
      created_at: now,
      updated_at: now,
    };

    await addOrder(order);

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (err) {
    console.error("[api/orders POST]", err);
    return NextResponse.json(
      { success: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
