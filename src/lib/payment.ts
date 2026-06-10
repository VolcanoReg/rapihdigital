/**
 * RapihDigital – Mock Payment Service
 *
 * Simulates a QRIS payment gateway. In production, replace
 * createPaymentSession() and verifyPayment() with real API calls
 * (e.g., Midtrans Snap, Xendit Invoice).
 */

import { PACKAGE_PRICES, PACKAGE_DISPLAY_NAMES } from "./constants";

/* ─── Types ─────────────────────────────────────────────── */

export interface OrderDetails {
  name: string;
  email: string;
  whatsapp: string;
  packageKey: string;
  scheduledDate: string | null;
  scheduledTime: string | null;
}

export interface PaymentSession {
  transactionId: string;
  orderId: string;
  packageKey: string;
  packageName: string;
  amount: number;
  formattedAmount: string;
  expiresAt: string;       // ISO string – 15 min from creation
  qrData: string;          // Mock QR payload
  status: "pending" | "paid" | "failed" | "expired";
  customer: {
    name: string;
    email: string;
    whatsapp: string;
  };
  schedule: {
    date: string | null;
    time: string | null;
  };
  createdAt: string;
}

/* ─── Helpers ───────────────────────────────────────────── */

function generateTransactionId(): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `TRX-${dateStr}-${rand}`;
}

function generateOrderId(): string {
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `ORD-${rand}`;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/* ─── Public API ────────────────────────────────────────── */

/**
 * Create a mock payment session.
 *
 * In production this would call Midtrans/Xendit API
 * and return the real transaction + QR code URL.
 */
export function createPaymentSession(order: OrderDetails): PaymentSession {
  const amount = PACKAGE_PRICES[order.packageKey] ?? 499000;
  const packageName = PACKAGE_DISPLAY_NAMES[order.packageKey] ?? "Co-Pilot Deep Clean";
  const transactionId = generateTransactionId();
  const orderId = generateOrderId();

  // 15-minute expiry
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  // Mock QR data (in production this would be a QRIS payment URL)
  const qrData = `QRIS-MOCK://pay?trx=${transactionId}&amount=${amount}&merchant=RapihDigital`;

  return {
    transactionId,
    orderId,
    packageKey: order.packageKey,
    packageName,
    amount,
    formattedAmount: formatCurrency(amount),
    expiresAt,
    qrData,
    status: "pending",
    customer: {
      name: order.name,
      email: order.email,
      whatsapp: order.whatsapp,
    },
    schedule: {
      date: order.scheduledDate,
      time: order.scheduledTime,
    },
    createdAt: new Date().toISOString(),
  };
}

/**
 * Simulate verifying a payment transaction.
 *
 * @param transactionId – The TRX-xxx ID to verify
 * @param simulateSuccess – Manual override for testing
 * @returns Promise that resolves after a brief delay with the result
 */
export async function verifyPayment(
  transactionId: string,
  simulateSuccess: boolean
): Promise<{ success: boolean; transactionId: string; message: string }> {
  // Simulate network latency (1.2–1.8s)
  const delay = 1200 + Math.random() * 600;
  await new Promise((resolve) => setTimeout(resolve, delay));

  if (simulateSuccess) {
    return {
      success: true,
      transactionId,
      message: "Pembayaran QRIS berhasil dikonfirmasi.",
    };
  }

  return {
    success: false,
    transactionId,
    message: "Pembayaran gagal dideteksi. Silakan coba lagi.",
  };
}
