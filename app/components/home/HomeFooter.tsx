import { useLanguage } from "../i18n/LanguageProvider";
import { LanguageSwitcher } from "../ui/LanguageSwitcher";

export function HomeFooter() {
  const { copy } = useLanguage();
  const footerLinks = [
    { href: "#home", label: copy.navigation.home },
    { href: "#menu", label: copy.navigation.menu },
    { href: "#about", label: copy.navigation.about },
    { href: "#contact", label: copy.navigation.contact },
  ];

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
            <div className="footer-details"><span>{copy.footer.placeholders.address}</span><span>{copy.footer.placeholders.phone}</span><span>{copy.footer.placeholders.hours}</span><span>{copy.footer.placeholders.social}</span></div>
          </div>
        </div>
        <div className="site-footer__bottom"><span>© 2026 Snack Delicias MyA · {copy.footer.rights}</span><LanguageSwitcher /></div>
      </div>
    </footer>
  );
}
