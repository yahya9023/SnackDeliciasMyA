"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "../cart/CartContext";
import { CartDrawer } from "../cart/CartDrawer";
import { useLanguage } from "../i18n/LanguageProvider";
import { Button } from "../ui/Button";
import { LanguageSwitcher } from "../ui/LanguageSwitcher";

export function HomeHeader() {
  const { copy } = useLanguage();
  const router = useRouter();
  const { itemCount } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const links = [
    { href: "#home", label: copy.navigation.home },
    { href: "#menu", label: copy.navigation.menu },
    { href: "#about", label: copy.navigation.about },
    { href: "#contact", label: copy.navigation.contact },
  ];

  return (
    <>
      <header className="site-header">
        <div className="page-container flex min-h-20 items-center justify-between gap-4">
          <a className="brand-mark" href="#home" onClick={() => setIsOpen(false)}>
            <span className="brand-mark__dot" aria-hidden="true" />
            <span>Snack <b>Delicias</b> MyA</span>
          </a>
          <nav className={`site-nav ${isOpen ? "site-nav--open" : ""}`} aria-label={copy.navigation.menu}>
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setIsOpen(false)}>{link.label}</a>
            ))}
          </nav>
          <div className="header-actions">
            <LanguageSwitcher />
            <button className="header-cart-button" onClick={() => setCartOpen(true)} type="button">
              {copy.cart.title}
              {itemCount > 0 ? <span>{itemCount}</span> : null}
            </button>
            <Button className="header-cta" href="#menu">{copy.navigation.menuCta}</Button>
            <button
              aria-expanded={isOpen}
              aria-label={isOpen ? copy.navigation.close : copy.navigation.open}
              className="menu-toggle"
              onClick={() => setIsOpen((open) => !open)}
              type="button"
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <CartDrawer
        onCheckout={() => {
          setCartOpen(false);
          router.push("/checkout");
        }}
        onClose={() => setCartOpen(false)}
        open={cartOpen}
      />
    </>
  );
}
