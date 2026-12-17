import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import {
  FOUNDER_PRIOR_EXPERIENCE,
  FISAM_CLIENTS,
  PRODUCTS,
  PUBLIC_DEMOS,
} from "@/lib/config";
import { InstitutionalShell } from "@/components/layout/InstitutionalShell";
import { Link } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";

const PRACTICES = [
  { key: "bids", href: "/services/public-procurement" },
  { key: "poc", href: "/services/proof-of-concept" },
  { key: "systems", href: "/services/systems-development" },
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata(locale, t("cases.title"), t("cases.description"), "/cases");
}

export default async function CasesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cases");
  const clients = FISAM_CLIENTS.map((client) => ({
    name: client.name,
    key: client.caseKey,
    logo: client.logo,
  }));

  return (
    <InstitutionalShell
      breadcrumb={{ locale, path: "/cases" }}
      bleed
      eyebrow={t("eyebrow")}
      title={t("title")}
      lead={t("lead")}
      cta={{ href: "/qualify", label: t("cta") }}
    >
      <div className="cases-page">
        <section id="practices" className="section cases-practice">
          <div className="shell">
            <h2>{t("practiceTitle")}</h2>
            <p className="lead">{t("practiceLead")}</p>
            <div className="grid-3 cases-practice-grid">
              {PRACTICES.map((item, index) => (
                <article key={item.key} className="card cases-practice-card">
                  <span className="card-index">0{index + 1}</span>
                  <h3>{t(`practices.${item.key}.title`)}</h3>
                  <p>{t(`practices.${item.key}.body`)}</p>
                  <p className="practice-links">
                    <Link href={item.href}>
                      {t("openPractice")}
                      <span className="visually-hidden">: {t(`practices.${item.key}.title`)}</span>
                    </Link>
                    {item.key === "bids" ? (
                      <Link href="/compliance">{t("complianceLink")}</Link>
                    ) : null}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--light">
          <div className="shell">
            <h2>{t("clientsTitle")}</h2>
            <p className="lead">{t("limit")}</p>
            <div className="grid-2 cases-client-grid">
              {clients.map((client) => (
                <article key={client.key} className="card cases-client-card">
                  <div
                    className={
                      client.logo
                        ? "home-client-logo"
                        : "home-client-logo home-client-logo--empty"
                    }
                  >
                    {client.logo ? <img src={client.logo} alt={client.name} /> : null}
                  </div>
                  <p className="muted">{t(`${client.key}.type`)}</p>
                  <h3>{client.name}</h3>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section">
          <div className="shell">
            <h2>{t("productsTitle")}</h2>
            <p className="lead">{t("productsLead")}</p>
            <div className="grid-3 cases-product-grid">
              {PRODUCTS.map((product) => (
                <article key={product.name} className="card cases-product-card">
                  <h3>{product.name}</h3>
                  {product.taglineKey ? (
                    <p>{t(`productTaglines.${product.taglineKey}`)}</p>
                  ) : null}
                  <a href={product.url} target="_blank" rel="noreferrer">
                    {product.url.replace("https://", "")}
                  </a>
                </article>
              ))}
            </div>
            <p className="cases-note">{t("quote.body")}</p>
          </div>
        </section>

        <section className="section section--light">
          <div className="shell">
            <h2>{t("demosTitle")}</h2>
            <p className="lead">{t("demosLead")}</p>
            <div className="grid-3 cases-product-grid">
              {PUBLIC_DEMOS.map((demo) => (
                <article key={demo.key} className="card cases-product-card">
                  <p className="muted">{t(`demos.${demo.key}.label`)}</p>
                  <h3>{demo.name}</h3>
                  <p>{t(`demos.${demo.key}.description`)}</p>
                  <a href={demo.url} target="_blank" rel="noreferrer">
                    {t("openDemo")}
                  </a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section section--dark cases-prior">
          <div className="shell">
            <h2>{t("priorTitle")}</h2>
            <p className="lead">{t("priorLead")}</p>
            <ul className="cases-prior-list">
              {FOUNDER_PRIOR_EXPERIENCE.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            <Link className="btn btn-primary" href="/qualify">
              {t("cta")}
            </Link>
          </div>
        </section>
      </div>
    </InstitutionalShell>
  );
}
