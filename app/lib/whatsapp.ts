const normalizedPhone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").trim();

export function buildWhatsAppLink(productName: string) {
  const cleanedNumber = normalizedPhone.replace(/\D/g, "");
  if (!cleanedNumber || !productName.trim()) {
    return "";
  }

  const url = new URL(`https://wa.me/${cleanedNumber}`);
  url.searchParams.set("text", `Muy buenas, quiero ${productName}`);
  return url.toString();
}
