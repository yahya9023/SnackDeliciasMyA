"use client";

import { useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "../../lib/supabase/client";
import { useLanguage } from "../i18n/LanguageProvider";
import { LanguageSwitcher } from "../ui/LanguageSwitcher";

type BusinessSettings = {
  address: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  opening_hours: Array<{ day: string; enabled: boolean; open: string; close: string; splitOpen: string; splitClose: string }>;
  social_instagram: string;
  social_facebook: string;
  social_tiktok: string;
  social_whatsapp: string;
};

const dayLabels: Record<string, string> = { monday: "Lunes", tuesday: "Martes", wednesday: "Miércoles", thursday: "Jueves", friday: "Viernes", saturday: "Sábado", sunday: "Domingo" };
const scheduleDays = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const DEBUG = process.env.NODE_ENV === "development";

function normalizeOpeningHours(value: unknown): BusinessSettings["opening_hours"] {
  let parsed = value;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    const record = parsed as Record<string, unknown>;
    parsed = record.days ?? record.opening_hours ?? record.schedule ?? parsed;
    if (!Array.isArray(parsed)) {
      parsed = Object.entries(parsed as Record<string, unknown>).map(([day, entry]) => ({
        day,
        ...(typeof entry === "object" && entry !== null ? entry : {}),
      }));
    }
  }
  if (!Array.isArray(parsed)) return [];
  return parsed.flatMap((entry): BusinessSettings["opening_hours"] => {
    if (!entry || typeof entry !== "object") return [];
    const record = entry as Record<string, unknown>;
    if (typeof record.day !== "string") return [];
    return [{
      day: record.day,
      enabled: record.enabled === true,
      open: String(record.open ?? ""),
      close: String(record.close ?? ""),
      splitOpen: String(record.splitOpen ?? ""),
      splitClose: String(record.splitClose ?? ""),
    }];
  });
}

export function HomeFooter() {
  const { copy } = useLanguage();
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const footerLinks = [
    { href: "#home", label: copy.navigation.home },
    { href: "#menu", label: copy.navigation.menu },
    { href: "#about", label: copy.navigation.about },
    { href: "#contact", label: copy.navigation.contact },
  ];

  useEffect(() => {
    let active = true;
    void createSupabaseBrowserClient().from("business_settings").select("address, latitude, longitude, phone, opening_hours, social_instagram, social_facebook, social_tiktok, social_whatsapp").eq("id", 1).maybeSingle().then(({ data }: { data: { address: string | null; latitude: number | null; longitude: number | null; phone: string | null; opening_hours: unknown; social_instagram: string | null; social_facebook: string | null; social_tiktok: string | null; social_whatsapp: string | null } | null }) => {
      if (!active || !data) return;
      if (DEBUG) {
        console.log("[HomeFooter] business settings:", data);
        console.log("[HomeFooter] opening_hours RAW:", data?.opening_hours);
        console.log("[HomeFooter] opening_hours TYPE:", typeof data?.opening_hours);
      }
      const normalizedHours = normalizeOpeningHours(data.opening_hours);
      if (DEBUG) console.log("[HomeFooter] normalized opening hours:", normalizedHours);
      setSettings({ address: String(data.address ?? ""), latitude: typeof data.latitude === "number" ? data.latitude : null, longitude: typeof data.longitude === "number" ? data.longitude : null, phone: String(data.phone ?? ""), opening_hours: normalizedHours, social_instagram: String(data.social_instagram ?? ""), social_facebook: String(data.social_facebook ?? ""), social_tiktok: String(data.social_tiktok ?? ""), social_whatsapp: String(data.social_whatsapp ?? "") });
    });
    return () => { active = false; };
  }, []);

  const address = settings?.address ?? "";
  const isGoogleMapsUrl = /google\.[^/]+\/maps|maps\.app\.goo\.gl/i.test(address);
  const isAppleMapsUrl = /maps\.apple\.com/i.test(address);
  const addressQuery = settings?.latitude !== null && settings?.latitude !== undefined && settings?.longitude !== null && settings?.longitude !== undefined ? `${settings.latitude},${settings.longitude}` : address;
  const mapUrl = isGoogleMapsUrl ? address : addressQuery ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressQuery)}` : "";
  const appleMapUrl = isAppleMapsUrl ? address : addressQuery ? `https://maps.apple.com/?${settings?.latitude !== null && settings?.latitude !== undefined && settings?.longitude !== null && settings?.longitude !== undefined ? `ll=${encodeURIComponent(addressQuery)}` : `address=${encodeURIComponent(addressQuery)}`}` : "";
  const displayAddress = address ? (isGoogleMapsUrl ? "Ver ubicación en Google Maps" : isAppleMapsUrl ? "Ver ubicación en Apple Maps" : address) : "";
  const hoursByDay = new Map((settings?.opening_hours ?? []).map((entry) => [entry.day, entry]));
  const hasConfiguredHours = (settings?.opening_hours ?? []).some((entry) => Boolean((entry.open && entry.close) || (entry.splitOpen && entry.splitClose)));
  if (DEBUG) console.log("[HomeFooter] has configured hours:", hasConfiguredHours);
  const socials = [["Instagram", settings?.social_instagram], ["Facebook", settings?.social_facebook], ["TikTok", settings?.social_tiktok], ["WhatsApp", settings?.social_whatsapp]].filter((entry): entry is [string, string] => Boolean(entry[1]));
  const whatsappUrl = (value: string) => value.startsWith("http") ? value : `https://wa.me/${value.replace(/\D/g, "")}`;

  return (
    <footer className="site-footer" id="contact">
      <div className="page-container">
        <div className="site-footer__main">
          <div className="site-footer__brand">
            <a className="brand-mark" href="#home"><span className="brand-mark__dot" aria-hidden="true" /><span>Snack <b>Delicias</b> MyA</span></a>
            <p>{copy.footer.description}</p>
          </div>
          <div>
            <p className="footer-label">{copy.footer.explore}</p>
            <nav className="footer-links" aria-label={copy.footer.explore}>{footerLinks.map((link) => <a key={link.href} href={link.href}>{link.label}</a>)}</nav>
          </div>
          <div>
            <p className="footer-label">{copy.footer.contact}</p>
            <div className="footer-details">
              {displayAddress ? <div className="footer-address"><span>📍 {displayAddress}</span><span>{mapUrl ? <a href={mapUrl} rel="noreferrer" target="_blank">Google Maps ↗</a> : null}{appleMapUrl ? <a href={appleMapUrl} rel="noreferrer" target="_blank">Apple Maps ↗</a> : null}</span></div> : null}
              {settings?.phone ? <a href={`tel:${settings.phone}`}>📞 {settings.phone}</a> : null}
              <div className="footer-hours"><span>🕐 Horarios</span>{hasConfiguredHours ? scheduleDays.map((day) => { const entry = hoursByDay.get(day); const intervals = entry ? [entry.open && entry.close ? `${entry.open} – ${entry.close}` : "", entry.splitOpen && entry.splitClose ? `${entry.splitOpen} – ${entry.splitClose}` : ""].filter(Boolean) : []; return <span key={day}>{dayLabels[day]}: {intervals.length ? intervals.join(" / ") : "Cerrado"}</span>; }) : <span>{copy.footer.placeholders.hours}</span>}</div>
              {socials.length ? <div className="footer-socials"><span>🔗 Redes sociales</span>{socials.map(([label, value]) => <a href={label === "WhatsApp" ? whatsappUrl(value) : value} key={label} rel="noreferrer" target="_blank" aria-label={label}>{label} ↗</a>)}</div> : null}
            </div>
          </div>
        </div>
        <div className="site-footer__bottom"><span>© 2026 Snack Delicias MyA · {copy.footer.rights}</span><LanguageSwitcher /></div>
      </div>
    </footer>
  );
}
