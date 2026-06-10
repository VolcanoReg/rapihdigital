/**
 * Analytics event tracking wrapper for GA4 and Meta Pixel.
 * Replace placeholder IDs with real values in production.
 */

// Configuration
export const BRAND_WHATSAPP_NUMBER = "6281234567890"; // Replace with real number
export const WEBHOOK_URL = "https://hooks.zapier.com/hooks/catch/123456/abcde/"; // Replace with real webhook

export const PACKAGE_NAMES: Record<string, string> = {
  essential: "Essential Organize",
  copilot: "Co-Pilot Deep Clean (Guided)",
  zen: "Digital Zen (Founder System)",
};

/**
 * Dispatch a custom tracking event to GA4 and Meta Pixel.
 */
export function trackEvent(eventName: string, params: Record<string, unknown> = {}) {
  console.log(`[Analytics] Event: "${eventName}"`, params);

  // Google Analytics 4
  if (typeof window !== "undefined" && typeof (window as unknown as Record<string, unknown>).gtag === "function") {
    ((window as unknown as Record<string, unknown>).gtag as (...args: unknown[]) => void)("event", eventName, params);
  }

  // Meta Pixel
  if (typeof window !== "undefined" && typeof (window as unknown as Record<string, unknown>).fbq === "function") {
    ((window as unknown as Record<string, unknown>).fbq as (...args: unknown[]) => void)("trackCustom", eventName, params);
  }
}

/**
 * Generate a WhatsApp click-to-chat URL with a pre-filled message.
 */
export function getWhatsAppUrl(
  type: "direct_cta" | "booking_confirmation" | "payment_confirmation" | "generic",
  details: {
    packageKey?: string;
    name?: string;
    email?: string;
    date?: string;
    time?: string;
    transactionId?: string;
    amount?: string;
  } = {}
): string {
  let text = "";

  if (type === "direct_cta") {
    const pkgName = details.packageKey
      ? PACKAGE_NAMES[details.packageKey] || "Co-Pilot Digital Organizing"
      : "Co-Pilot Digital Organizing";
    text = `Halo RapihDigital, saya tertarik dengan layanan "${pkgName}". Bagaimana cara kerjanya?`;
  } else if (type === "booking_confirmation") {
    const pkgName = PACKAGE_NAMES[details.packageKey || "copilot"] || "Co-Pilot Deep Clean (Guided)";
    text =
      `Halo RapihDigital!\n\n` +
      `Saya telah melengkapi pendaftaran di website dan ingin mengonfirmasi sesi Co-Pilot digital organizing saya:\n\n` +
      `• Nama: ${details.name || "-"}\n` +
      `• Email: ${details.email || "-"}\n` +
      `• Paket: ${pkgName}\n` +
      `• Jadwal: ${details.date || "-"}, Jam ${details.time || "-"}\n\n` +
      `Mohon infokan langkah selanjutnya. Terima kasih!`;
  } else if (type === "payment_confirmation") {
    const pkgName = PACKAGE_NAMES[details.packageKey || "copilot"] || "Co-Pilot Deep Clean (Guided)";
    text =
      `Halo RapihDigital!\n\n` +
      `Saya telah menyelesaikan pembayaran QRIS untuk layanan digital organizing:\n\n` +
      `• Nama: ${details.name || "-"}\n` +
      `• Email: ${details.email || "-"}\n` +
      `• Paket: ${pkgName}\n` +
      `• Nominal: ${details.amount || "-"}\n` +
      `• ID Transaksi: ${details.transactionId || "-"}\n` +
      `• Jadwal Sesi: ${details.date || "-"}, Jam ${details.time || "-"}\n\n` +
      `Mohon konfirmasi penerimaan pembayaran. Terima kasih!`;
  } else {
    text = "Halo RapihDigital, saya ingin bertanya tentang layanan digital organizing.";
  }

  return `https://wa.me/${BRAND_WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}
