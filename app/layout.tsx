import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CartProvider } from "./components/cart/CartContext";
import { LanguageProvider } from "./components/i18n/LanguageProvider";
import { OrderNotificationStack } from "./components/notifications/OrderNotificationStack";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Snack Delicias MyA",
  description: "Design foundation for Snack Delicias MyA.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      dir="ltr"
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LanguageProvider>
          <CartProvider>{children}</CartProvider>
          <OrderNotificationStack />
        </LanguageProvider>
      </body>
    </html>
  );
}
