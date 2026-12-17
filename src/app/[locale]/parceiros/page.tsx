import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { PartnersForm } from "@/components/funnel/PartnersForm";
import { InstitutionalShell } from "@/components/layout/InstitutionalShell";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata(locale, t("parceiros.title"), t("parceiros.description"), "/parceiros");
}

export default async function ParceirosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("partners");

  return (
    <InstitutionalShell
      breadcrumb={{ locale, path: "/parceiros" }}
      eyebrow={t("eyebrow")}
      title={t("title")}
      lead={t("notTheService")}
      cta={{ href: "/qualify", label: t("hireCta") }}
    >
      <p className="lead">{t("lead")}</p>
      <h2 className="visually-hidden">{t("stepsTitle")}</h2>
      <div className="grid-3">
        {(["1", "2", "3"] as const).map((n) => (
          <article key={n} className="card">
            <h3>{t(`step${n}.title`)}</h3>
            <p style={{ marginTop: 8 }}>{t(`step${n}.body`)}</p>
          </article>
        ))}
      </div>
      <PartnersForm />
    </InstitutionalShell>
  );
}
