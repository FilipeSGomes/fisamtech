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
              <Link className="hero-link" href="/cases">
                {t("hero.ctaWork")} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="hero-footnote"><span className="hero-line" /> {t("hero.footnote")}</div>
          </div>
        </div>
        <div className="shell hero-bottom"><span>{t("credentials.focusValue")}</span><a href="#process">{t("hero.scroll")} <span aria-hidden="true">↓</span></a></div>
      </section>

      <section className="home-proof" aria-labelledby="home-proof-title" data-cine="rise">
        <div className="shell home-proof-inner">
          <div className="home-proof-head">
            <p className="eyebrow">{t("casesHome.clientsLede")}</p>
            <h2 id="home-proof-title" className="visually-hidden">
              {t("casesHome.clientsTitle")}
            </h2>
            <Link className="home-proof-link" href="/cases">
              {t("casesHome.link")} <span aria-hidden="true">→</span>
            </Link>
          </div>
          <ul className="logo-wall">
            {FISAM_CLIENTS.map((client) => (
              <li key={client.id} className="logo-wall-item">
                <span className="logo-wall-mark">
                  {client.logo ? (
                    <img src={client.logo} alt="" loading="lazy" decoding="async" />
                  ) : null}
                </span>
                <span className="logo-wall-name">{client.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--light problems-section home-situation" data-cine="rise">
        <div className="shell">
          <header className="section-head">
            <div>
              <p className="eyebrow">{t("problems.eyebrow")}</p>
              <h2>{t("problems.title")}</h2>
            </div>
            <p className="lead">{t("problems.lead")}</p>
          </header>
          <ol className="editorial-list editorial-list--2">
            {(["scale", "integrations", "legacy", "genai"] as const).map((k, index) => (
              <li key={k} className="editorial-item">
                <span className="editorial-index">0{index + 1}</span>
                <h3>{t(`problems.items.${k}.title`)}</h3>
                <p>{t(`problems.items.${k}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="services" className="section home-services" data-cine="rise">
        <div className="shell">
          <header className="section-head">
            <div>
              <p className="eyebrow">{t("services.eyebrow")}</p>
              <h2>{t("services.title")}</h2>
            </div>
            <p className="lead">{t("services.lead")}</p>
          </header>
          <ol className="front-list">
            {PRACTICE_KEYS.map((k, index) => (
              <li key={k}>
                <Link className="front-row" href={`/services/${t(`services.${k}.slug`)}`}>
                  <span className="front-index">0{index + 1}</span>
                  <div className="front-copy">
                    <h3>{t(`services.${k}.title`)}</h3>
                    <p>{t(`services.${k}.body`)}</p>
                  </div>
                  <span className="front-cta">
                    {t("common.learnMore")}
                    <span className="visually-hidden">: {t(`services.${k}.title`)}</span>
                    <span className="front-arrow" aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="disciplines">
            <h3 className="disciplines-title">{t("services.disciplinesTitle")}</h3>
            <ul className="discipline-list">
              {SERVICE_KEYS.map((k) => (
                <li key={k}>
                  <Link className="discipline-link" href={`/services/${t(`services.${k}.slug`)}`}>
                    <span className="discipline-name">{t(`services.${k}.title`)}</span>
                    <span className="discipline-body">{t(`services.${k}.body`)}</span>
                    <span className="front-arrow" aria-hidden="true">→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="process" className="section section--dark process-section home-process" data-cine="rise">
        <div className="shell">
          <header className="section-head">
            <div>
              <p className="eyebrow">{t("howWeWork.eyebrow")}</p>
              <h2>{t("howWeWork.title")}</h2>
            </div>
            <p className="lead">{t("howWeWork.lead")}</p>
          </header>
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

      <section id="credentials" className="section home-founder" data-cine="rise">
        <div className="shell home-founder-grid">
          <div className="home-founder-copy">
            <p className="eyebrow">{t("credentials.eyebrow")}</p>
            <h2>{t("credentials.title")}</h2>
            <p className="lead">{t("founder.body1")}</p>
            <p>{t("founder.body2")}</p>
            <div className="home-founder-signature">
              <strong>{t("hero.signature")}</strong>
              <span>{t("hero.role")}</span>
            </div>
          </div>
          <div className="home-founder-facts">
            <dl className="fact-grid">
              <div>
                <dt>{t("credentials.exp")}</dt>
                <dd>{t("credentials.expValue")}</dd>
              </div>
              <div>
                <dt>{t("credentials.focus")}</dt>
                <dd>{t("credentials.focusValue")}</dd>
              </div>
              <div>
                <dt>{t("credentials.method")}</dt>
                <dd>{t("credentials.methodValue")}</dd>
              </div>
            </dl>
            <div className="prior-experience">
              <p>{t("founder.prior")}</p>
              <ul>
                {FOUNDER_PRIOR_EXPERIENCE.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
            </div>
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
