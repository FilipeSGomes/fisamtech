import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InstitutionalShell } from "@/components/layout/InstitutionalShell";
import { Link } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { LegalSources } from "@/components/legal/LegalSources";
import { serviceLd } from "@/lib/structured-data";

const SLUGS = [
  "systems-architecture",
  "backend-engineering",
  "critical-integrations",
  "legacy-modernization",
  "genai-governance",
  "public-procurement",
  "proof-of-concept",
  "systems-development",
] as const;

const SLUG_TO_KEY: Record<(typeof SLUGS)[number], string> = {
  "systems-architecture": "architecture",
  "backend-engineering": "backend",
  "critical-integrations": "integrations",
  "legacy-modernization": "legacy",
  "genai-governance": "genai",
  "public-procurement": "procurement",
  "proof-of-concept": "poc",
  "systems-development": "systems",
};

const PAGE_PARTS = ["problem", "audience", "deliver"] as const;

export function generateStaticParams() {
  return SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!SLUGS.includes(slug as (typeof SLUGS)[number])) return {};
  const key = SLUG_TO_KEY[slug as (typeof SLUGS)[number]];
  const t = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata(
    locale,
    t(`services.${key}.title`),
    t(`services.${key}.description`),
    `/services/${slug}`
  );
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!SLUGS.includes(slug as (typeof SLUGS)[number])) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("services");
  const tFaq = await getTranslations("faqPage");
  const key = SLUG_TO_KEY[slug as (typeof SLUGS)[number]];

  return (
    <InstitutionalShell
      breadcrumb={{ locale, path: `/services/${slug}` }}
      bleed
      eyebrow={t("eyebrow")}
      title={t(`${key}.title`)}
      lead={t(`${key}.body`)}
      cta={{ href: "/qualify", label: t(`${key}.page.cta`) }}
    >
      <div className="service-page">
        <section className="section">
          <div className="shell">
            <div className="grid-3 service-detail-grid">
              {PAGE_PARTS.map((part, index) => (
                <article key={part} className="card service-detail-card">
                  <span className="card-index">0{index + 1}</span>
                  <h2>{t(`pageLabels.${part}`)}</h2>
                  <p>{t(`${key}.page.${part}`)}</p>
                </article>
              ))}
            </div>
            {slug === "public-procurement" ? (
              <p className="service-compliance">
                <Link href="/compliance">{t("procurement.complianceLink")}</Link>
              </p>
            ) : null}
            {slug === "public-procurement" ? (
              <LegalSources keys={["procurement"]} />
            ) : null}
            <nav className="legal-sources related-services" aria-labelledby="related-services-title">
              <h2 id="related-services-title">{t("relatedTitle")}</h2>
              <ul>
                {SLUGS.filter((other) => other !== slug).map((other) => (
                  <li key={other}>
                    <Link href={`/services/${other}`}>{t(`${SLUG_TO_KEY[other]}.title`)}</Link>
                  </li>
                ))}
                <li>
                  <Link href="/faq">{tFaq("title")}</Link>
                </li>
              </ul>
            </nav>
          </div>
        </section>
        <JsonLd
          data={serviceLd(
            locale,
            `/services/${slug}`,
            t(`${key}.title`),
            t(`${key}.page.problem`)
          )}
        />
      </div>
    </InstitutionalShell>
  );
}
