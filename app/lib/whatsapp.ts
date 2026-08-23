const normalizedPhone = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").trim();

export function getWhatsAppDiagnostics() {
  const cleanedNumber = normalizedPhone.replace(/\D/g, "");
  const hasVariable = normalizedPhone.length > 0;
  const isValidNumber = /^\d{9,15}$/.test(cleanedNumber);

  return {
    hasVariable,
    normalizedLength: cleanedNumber.length,
    urlHostname: "wa.me",
    urlPath: cleanedNumber ? "/<redacted>" : "/",
    isValidNumber,
  };
}

export function buildWhatsAppLink(productName: string) {
  const cleanedNumber = normalizedPhone.replace(/\D/g, "");
  if (!/^\d{9,15}$/.test(cleanedNumber) || !productName.trim()) {
    return "";
  }

  const url = new URL(`https://wa.me/${cleanedNumber}`);
  url.searchParams.set("text", `Muy buenas, quiero ${productName}`);
  return url.toString();
}
