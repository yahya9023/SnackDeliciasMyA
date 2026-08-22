"use client";

import { useEffect, useRef, useState } from "react";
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
  const [isSticky, setIsSticky] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const links = [
    { href: "#home", label: copy.navigation.home },
    { href: "#menu", label: copy.navigation.menu },
    { href: "#about", label: copy.navigation.about },
    { href: "#contact", label: copy.navigation.contact },
  ];

  useEffect(() => {
    const handleScroll = () => {
      setIsSticky(window.scrollY > 12);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setIsOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [isOpen]);

  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 240);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <>
      <header className={`site-header ${isSticky ? "site-header--sticky" : ""}`} ref={headerRef}>
        <div className="page-container flex min-h-20 items-center justify-between gap-4">
          <a className="brand-mark" href="#home" onClick={() => setIsOpen(false)}>
            <span className="brand-mark__dot" aria-hidden="true" />
            <span>Snack <b>Delicias</b> MyA</span>
          </a>
          <nav className={`site-nav ${isOpen ? "site-nav--open" : ""}`} aria-label={copy.navigation.menu} id="site-navigation">
            {links.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setIsOpen(false)}>{link.label}</a>
            ))}
          </nav>
          <div className="header-actions">
            <LanguageSwitcher />
            <button aria-expanded={cartOpen} aria-label={`${copy.cart.title}${itemCount > 0 ? `: ${itemCount}` : ""}`} className="header-cart-button" onClick={() => setCartOpen((open) => !open)} type="button">
              {copy.cart.title}
              {itemCount > 0 ? <span>{itemCount}</span> : null}
            </button>
            <Button className="header-cta" href="#menu">{copy.navigation.menuCta}</Button>
            <button
              aria-expanded={isOpen}
              aria-label={isOpen ? copy.navigation.close : copy.navigation.open}
              aria-controls="site-navigation"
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

      <button
        aria-label="Back to top"
        className={`back-to-top ${showBackToTop ? "back-to-top--visible" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        type="button"
      >
        <span aria-hidden="true">↑</span>
      </button>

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
