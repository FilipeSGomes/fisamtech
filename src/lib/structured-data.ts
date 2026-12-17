/**
 * Schema.org builders. Every value here is already published on the site
 * (footer, privacy policy, founder section); nothing is inferred.
 */
import { CONTACT, SUPPORTED_LANGUAGES, WHATSAPP } from "@/lib/config";
import { SITE } from "@/lib/seo";

export const ORG_ID = `${SITE}/#organization`;
export const WEBSITE_ID = `${SITE}/#website`;

const BCP47: Record<string, string> = {
  en: "en",
  "pt-br": "pt-BR",
  "pt-pt": "pt-PT",
  es: "es",
  fr: "fr",
  de: "de",
};

export function inLanguage(locale: string): string {
  return BCP47[locale] ?? locale;
}

function pageUrl(locale: string, path: string): string {
  const suffix = !path || path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `${SITE}/${locale}${suffix}`;
}

export function organizationLd(description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: CONTACT.company,
    legalName: CONTACT.legalName,
    taxID: CONTACT.cnpj,
    url: SITE,
    logo: `${SITE}/images/perfil-512.webp`,
    image: `${SITE}/images/perfil-512.webp`,
    description,
    email: CONTACT.email,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Embu-Guaçu",
      addressRegion: "SP",
      addressCountry: "BR",
    },
    founder: {
      "@type": "Person",
      name: "Filipe Godinho Gomes",
      jobTitle: "Founder and technical lead",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: CONTACT.email,
        telephone: `+${WHATSAPP.e164}`,
      },
    ],
    knowsAbout: [
      "Software architecture",
      "Backend development",
      "Systems integration",
      "Legacy application modernization",
      "Proof of concept development",
      "Public procurement systems",
    ],
  };
}

export function websiteLd(locale: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE,
    name: CONTACT.company,
    inLanguage: SUPPORTED_LANGUAGES.map(inLanguage),
    publisher: { "@id": ORG_ID },
    mainEntityOfPage: pageUrl(locale, "/"),
  };
}

export type Crumb = { name: string; path: string };

/** Home → … → current page. `path` is locale-relative ("/cases"). */
export function breadcrumbLd(locale: string, crumbs: Crumb[]) {
  const all: Crumb[] = [{ name: CONTACT.company, path: "/" }, ...crumbs];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: pageUrl(locale, crumb.path),
    })),
  };
}

export function serviceLd(
  locale: string,
  path: string,
  name: string,
  description: string
) {
  const url = pageUrl(locale, path);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#service`,
    name,
    serviceType: name,
    description,
    url,
    inLanguage: inLanguage(locale),
    provider: { "@id": ORG_ID, "@type": "Organization", name: CONTACT.legalName, url: SITE },
  };
}

export type FaqItem = { q: string; a: string };

export function faqLd(items: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
