import { setRequestLocale, getTranslations } from "next-intl/server";
import { LegalSources } from "@/components/legal/LegalSources";
import type { Metadata } from "next";
import { InstitutionalShell } from "@/components/layout/InstitutionalShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { Link } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { faqLd, type FaqItem } from "@/lib/structured-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata(locale, t("faq.title"), t("faq.description"), "/faq");
}

export default async function FaqPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("faqPage");
  const tNav = await getTranslations("nav");
  const items = t.raw("items") as FaqItem[];

  return (
    <InstitutionalShell
      breadcrumb={{ locale, path: "/faq" }}
      bleed
      eyebrow={t("eyebrow")}
      title={t("title")}
      lead={t("lead")}
      cta={{ href: "/qualify", label: tNav("discovery") }}
    >
      <section className="section section--light faq-section">
        <div className="shell faq">
          {items.map((item) => (
            <details key={item.q} open>
              <summary>
                <h2 className="faq-question">{item.q}</h2>
              </summary>
              <p style={{ marginTop: 8 }}>{item.a}</p>
            </details>
          ))}
          <LegalSources keys={["procurement"]} />
          <p style={{ marginTop: 24 }}>
            <Link href="/cases">{tNav("cases")}</Link>
          </p>
        </div>
      </section>
      <JsonLd data={faqLd(items)} />
    </InstitutionalShell>
  );
}
