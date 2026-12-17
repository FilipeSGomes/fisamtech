import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Metadata } from "next";
import { BrandWonderMark } from "@/components/layout/BrandWonderMark";
import { CinematicStage } from "@/components/layout/CinematicStage";
import { Link } from "@/i18n/routing";
import {
  FOUNDER_PRIOR_EXPERIENCE,
  FISAM_CLIENTS,
  WHATSAPP,
} from "@/lib/config";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqLd, type FaqItem } from "@/lib/structured-data";

const PRACTICE_KEYS = ["procurement", "poc", "systems"] as const;

const SERVICE_KEYS = [
  "architecture",
  "backend",
  "integrations",
  "legacy",
  "genai",
] as const;

const PRACTICE_LINKS = [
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
  return pageMetadata(locale, t("home.title"), t("home.description"), "/");
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  const isBr = locale === "pt-br";
  const homeFaq = (t.raw("faqPage.items") as FaqItem[]).slice(0, 5);

  return (
    <div className="home-page">
      <CinematicStage />
      <BrandWonderMark />
      <section className="hero">
        <span className="hero-glow" aria-hidden="true" />
        <div className="shell hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{t("hero.eyebrow")}</p>
            <h1>{t("hero.title")}</h1>
            <p className="lead">{t("hero.lead")}</p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/qualify">
                {t("hero.ctaPrimary")}
              </Link>
              {isBr ? (
                <a
                  className="btn btn-ghost"
                  href={`${WHATSAPP.url}?text=${encodeURIComponent(t("hero.whatsappPrefill"))}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("hero.ctaSecondary")}
                </a>
              ) : (
                <a className="btn btn-ghost" href="mailto:contato@fisamtech.com">
                  {t("hero.ctaSecondary")}
                </a>
              )}
              <Link className="btn btn-ghost" href="/cases">
                {t("hero.ctaWork")}
              </Link>
            </div>
            <div className="hero-footnote"><span className="hero-line" /> {t("hero.footnote")}</div>
          </div>
        </div>
        <div className="shell hero-bottom"><span>{t("credentials.focusValue")}</span><a href="#process">{t("hero.scroll")} <span aria-hidden="true">↓</span></a></div>
      </section>

      <section id="credentials" className="section section--dark credentials-section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("credentials.eyebrow")}</p>
          <h2>{t("credentials.title")}</h2>
          <p className="lead">{t("credentials.lead")}</p>
          <div className="grid-2 credential-grid">
            <div>
              <span className="muted">{t("credentials.exp")}</span>
              <span className="stat-value">{t("credentials.expValue")}</span>
            </div>
            <div>
              <span className="muted">{t("credentials.market")}</span>
              <span className="stat-value">{t("credentials.marketValue")}</span>
            </div>
            <div>
              <span className="muted">{t("credentials.focus")}</span>
              <span className="stat-value">{t("credentials.focusValue")}</span>
            </div>
            <div>
              <span className="muted">{t("credentials.method")}</span>
              <span className="stat-value">{t("credentials.methodValue")}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--light problems-section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("problems.eyebrow")}</p>
          <h2>{t("problems.title")}</h2>
          <p className="lead">{t("problems.lead")}</p>
          <div className="grid-2">
            {(["scale", "integrations", "legacy", "genai"] as const).map((k, index) => (
              <article key={k} className="card problem-card">
                <span className="card-index">0{index + 1}</span>
                <h3>{t(`problems.items.${k}.title`)}</h3>
                <p style={{ marginTop: 8 }}>{t(`problems.items.${k}.body`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="services" className="section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("services.eyebrow")}</p>
          <h2>{t("services.title")}</h2>
          <p className="lead">{t("services.lead")}</p>
          <div className="grid-3">
            {PRACTICE_KEYS.map((k, index) => (
              <article key={k} className="card practice-card">
                <span className="card-index">0{index + 1}</span>
                <h3>{t(`services.${k}.title`)}</h3>
                <p style={{ marginTop: 8 }}>{t(`services.${k}.body`)}</p>
                <Link href={`/services/${t(`services.${k}.slug`)}`}>
                  {t("common.learnMore")}
                  <span className="visually-hidden">: {t(`services.${k}.title`)}</span>
                </Link>
              </article>
            ))}
          </div>
          <div className="grid-3 services-disciplines">
            {SERVICE_KEYS.map((k, index) => (
              <article key={k} className={`card service-card service-card--${k}`}>
                <span className="card-index">0{index + 1}</span>
                <h3>{t(`services.${k}.title`)}</h3>
                <p style={{ marginTop: 8 }}>{t(`services.${k}.body`)}</p>
                <Link href={`/services/${t(`services.${k}.slug`)}`}>
                  {t("common.learnMore")}
                  <span className="visually-hidden">: {t(`services.${k}.title`)}</span>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--light cases-section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("casesHome.eyebrow")}</p>
          <h2>{t("casesHome.title")}</h2>
          <p className="lead">{t("casesHome.lede")}</p>
          <div className="grid-3">
            {PRACTICE_LINKS.map((item, index) => (
              <article key={item.key} className="card practice-card">
                <span className="card-index">0{index + 1}</span>
                <h3>{t(`cases.practices.${item.key}.title`)}</h3>
                <p style={{ marginTop: 8 }}>{t(`cases.practices.${item.key}.body`)}</p>
                <Link href={item.href}>
                  {t("common.learnMore")}
                  <span className="visually-hidden">: {t(`cases.practices.${item.key}.title`)}</span>
                </Link>
              </article>
            ))}
          </div>
          <div className="home-clients">
            <h3 className="home-clients-title">{t("casesHome.clientsTitle")}</h3>
            <p className="muted home-clients-lede">{t("casesHome.clientsLede")}</p>
            <div className="grid-3 home-clients-grid">
              {FISAM_CLIENTS.map((client) => (
                <article key={client.id} className="card home-client-card">
                  <div
                    className={
                      client.logo
                        ? "home-client-logo"
                        : "home-client-logo home-client-logo--empty"
                    }
                  >
                    {client.logo ? <img src={client.logo} alt={client.name} /> : null}
                  </div>
                  <h3>{client.name}</h3>
                  <p className="muted" style={{ marginTop: 6 }}>
                    {t("casesHome.clientLabel")}
                  </p>
                </article>
              ))}
            </div>
          </div>
          <p style={{ marginTop: 20 }}>
            <Link href="/cases">{t("casesHome.link")}</Link>
          </p>
        </div>
      </section>

      <section id="process" className="section process-section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("howWeWork.eyebrow")}</p>
          <h2>{t("howWeWork.title")}</h2>
          <p className="lead">{t("howWeWork.lead")}</p>
          <div className="grid-2">
            {(["1", "2", "3", "4"] as const).map((n) => (
              <article key={n} className="card process-card">
                <p className="process-number">0{n}</p>
                <h3>{t(`howWeWork.steps.${n}.title`)}</h3>
                <p style={{ marginTop: 8 }}>{t(`howWeWork.steps.${n}.body`)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--light principles-section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("why.eyebrow")}</p>
          <h2>{t("why.title")}</h2>
          <ul>
            {(["a", "b", "c"] as const).map((k) => (
              <li key={k} style={{ marginTop: 10 }}>
                {t(`why.items.${k}`)}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section founder-section" data-cine="rise">
        <div className="shell founder founder--editorial">
          <aside className="founder-signature">
            <span>FISAM TECH</span>
            <strong>{t("hero.signature")}</strong>
            <span>{t("hero.role")}</span>
          </aside>
          <div>
            <p className="eyebrow">{t("credentials.eyebrow")}</p>
            <h2>{t("founder.title")}</h2>
            <p style={{ marginTop: 14 }}>{t("founder.body1")}</p>
            <p style={{ marginTop: 14 }}>{t("founder.body2")}</p>
            <p className="muted" style={{ marginTop: 16 }}>
              {t("founder.prior")}
            </p>
            <p className="muted" style={{ marginTop: 8, fontSize: "0.9rem" }}>
              {FOUNDER_PRIOR_EXPERIENCE.join(" · ")}
            </p>
          </div>
        </div>
      </section>

      <section id="discovery" className="section section--dark discovery-section" data-cine="rise">
        <div className="shell">
          <p className="eyebrow">{t("discovery.eyebrow")}</p>
          <h2>{t("discovery.title")}</h2>
          <p className="lead">{t("discovery.lead")}</p>
          <ul style={{ marginTop: 20 }}>
            {(["1", "2", "3", "4"] as const).map((n) => (
              <li key={n}>{t(`discovery.includes.${n}`)}</li>
            ))}
          </ul>
          <p style={{ marginTop: 20, fontSize: "1.4rem", fontWeight: 600 }}>
            {t("discovery.priceLabel")}
          </p>
          <p className="muted" style={{ marginTop: 8 }}>
            {t("discovery.priceNote")}
          </p>
          <p style={{ marginTop: 24 }}>
            <Link className="btn btn-primary" href="/qualify">
              {t("discovery.cta")}
            </Link>
          </p>
        </div>
      </section>

      <section className="section section--light faq-section" data-cine="rise">
        <div className="shell faq">
          <p className="eyebrow">{t("faq.eyebrow")}</p>
          <h2>{t("faq.title")}</h2>
          {homeFaq.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p style={{ marginTop: 8 }}>{item.a}</p>
            </details>
          ))}
          <p style={{ marginTop: 20 }}>
            <Link href="/faq">{t("faqPage.title")}</Link>
          </p>
        </div>
        <JsonLd data={faqLd(homeFaq)} />
      </section>

      <section className="section section--dark closing-section" data-cine="rise">
        <div className="shell">
          <h2>{t("cta.title")}</h2>
          <p className="lead">{t("cta.lead")}</p>
          <div className="hero-actions">
            <Link className="btn btn-primary" href="/qualify">
              {t("cta.primary")}
            </Link>
            {isBr ? (
              <a
                className="btn btn-ghost"
                href={WHATSAPP.url}
                target="_blank"
                rel="noreferrer"
              >
                {t("cta.secondary")}
              </a>
            ) : (
              <a className="btn btn-ghost" href="mailto:contato@fisamtech.com">
                {t("cta.secondary")}
              </a>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
