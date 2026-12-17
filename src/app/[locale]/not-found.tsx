"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";

/**
 * Localized 404: keeps the HTTP 404 status (Next also adds noindex) and points
 * back into the site. A client component on purpose: it reads the messages the
 * locale layout already provides, so it never touches request headers, which
 * would break 404s raised inside statically generated routes.
 */
export default function LocaleNotFound() {
  const t = useTranslations();
  const links = [
    { href: "/#services", label: t("nav.services") },
    { href: "/cases", label: t("footer.work") },
    { href: "/faq", label: t("footer.faq") },
    { href: "/chamados", label: t("nav.support") },
  ];

  return (
    <section className="hero notfound-page" aria-labelledby="notfound-title">
      <title>{t("notFound.metaTitle")}</title>
      <span className="hero-glow" aria-hidden="true" />
      <div className="shell notfound-inner">
        <p className="eyebrow">{t("notFound.eyebrow")}</p>
        <h1 id="notfound-title">{t("notFound.title")}</h1>
        <p className="lead">{t("notFound.lead")}</p>
        <div className="hero-actions">
          <Link className="btn btn-primary" href="/">
            {t("common.backHome")}
          </Link>
          <Link className="btn btn-ghost" href="/qualify">
            {t("hero.ctaPrimary")}
          </Link>
        </div>
        <nav className="notfound-links" aria-labelledby="notfound-links-title">
          <h2 id="notfound-links-title">{t("notFound.linksTitle")}</h2>
          <ul>
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href}>
                  {link.label} <span aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </section>
  );
}
