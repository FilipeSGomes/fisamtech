import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CookieBanner } from "@/components/layout/CookieBanner";
import { AnalyticsListener } from "@/components/layout/AnalyticsListener";
import { GeoSuggestionBanner } from "@/components/layout/GeoSuggestionBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationLd, websiteLd } from "@/lib/structured-data";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  const tNav = await getTranslations("nav");
  const tSeo = await getTranslations("seo");

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider messages={messages}>
          <a className="skip-link" href="#content">
            {tNav("skip")}
          </a>
          <SiteHeader locale={locale} />
          <main id="content">
            <div className="notice-stack">
              <GeoSuggestionBanner />
              <CookieBanner />
            </div>
            {children}
          </main>
          <SiteFooter locale={locale} />
          <AnalyticsListener />
          <JsonLd data={organizationLd(tSeo("home.description"))} />
          <JsonLd data={websiteLd(locale)} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
