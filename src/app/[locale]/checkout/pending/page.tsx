import { setRequestLocale, getTranslations } from "next-intl/server";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return pageMetadata(locale, `${t("pending")} | FISAM TECH`, t("pendingLead"), "/checkout/pending", {
    noindex: true,
  });
}

export default async function CheckoutPendingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("checkout");
  return (
    <section className="section">
      <div className="shell">
        <h1>{t("pending")}</h1>
        <p className="lead">{t("pendingLead")}</p>
      </div>
    </section>
  );
}
