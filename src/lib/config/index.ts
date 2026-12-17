/** Site-level commercial config — payment routing lives in @fisamtech/payments */

export {
  SUPPORTED_CURRENCIES,
  type Currency,
  COUNTRY_PAYMENT_ROUTES,
  resolveRoute,
  PRICES,
  getDiscoveryPrice,
  isCommercialDiscoveryPrice,
  formatMoney,
  LATAM_MP_COUNTRIES,
} from "@fisamtech/payments/price";

export const SUPPORTED_LANGUAGES = [
  "en",
  "pt-br",
  "pt-pt",
  "es",
  "fr",
  "de",
] as const;

export type Locale = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_LABELS: Record<Locale, string> = {
  en: "English",
  "pt-br": "Português (Brasil)",
  "pt-pt": "Português (Portugal)",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
};

/** Country → suggested locale (currency/provider via @fisamtech/payments resolveRoute) */
export const COUNTRY_MAPPING: Record<
  string,
  { locale: Locale }
> = {
  BR: { locale: "pt-br" },
  AR: { locale: "es" },
  MX: { locale: "es" },
  CO: { locale: "es" },
  CL: { locale: "es" },
  PE: { locale: "es" },
  UY: { locale: "es" },
  US: { locale: "en" },
  GB: { locale: "en" },
  PT: { locale: "pt-pt" },
  ES: { locale: "es" },
  FR: { locale: "fr" },
  DE: { locale: "de" },
  IE: { locale: "en" },
  IT: { locale: "en" },
  NL: { locale: "en" },
  AT: { locale: "de" },
  BE: { locale: "fr" },
  CA: { locale: "en" },
  AU: { locale: "en" },
};

export const TIMEZONES = {
  "pt-br": "America/Sao_Paulo",
  "pt-pt": "Europe/Lisbon",
  en: "America/New_York",
  es: "Europe/Madrid",
  fr: "Europe/Paris",
  de: "Europe/Berlin",
} as const satisfies Record<Locale, string>;

export const SERVICES = {
  technical_discovery: "technical_discovery",
  systems_architecture: "systems_architecture",
  backend_engineering: "backend_engineering",
  critical_integrations: "critical_integrations",
  genai_governance: "genai_governance",
  legacy_modernization: "legacy_modernization",
} as const;

export type ServiceId = (typeof SERVICES)[keyof typeof SERVICES];

export const LEAD_SOURCES = [
  "homepage",
  "qualification",
  "partners",
  "service_page",
  "cases",
  "direct",
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const CALENDAR_LINKS = {
  technical_discovery:
    process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_URL ||
    "https://calendar.app.google/Gzv4jkEqaAniaBKr5",
} as const;

export const WHATSAPP = {
  e164: "556131999567",
  display: "+55 61 3199-9567",
  url: "https://wa.me/556131999567",
} as const;

export const CONTACT = {
  email: "contato@fisamtech.com",
  company: "FISAM TECH",
  legalName: "FISAM TECH TECNOLOGIA LTDA",
  cnpj: "59.897.573/0001-02",
} as const;

/** Fixed project budget bands for qualification (amounts in selected currency). */
export const BUDGET_RANGES = [
  { id: "2500-10000", min: 2_500, max: 10_000 },
  { id: "10000-50000", min: 10_000, max: 50_000 },
  { id: "50000-150000", min: 50_000, max: 150_000 },
  { id: "150000-500000", min: 150_000, max: 500_000 },
  { id: "500000+", min: 500_000, max: null },
] as const;

export type BudgetRangeId = (typeof BUDGET_RANGES)[number]["id"];

export const BUDGET_RANGE_IDS = BUDGET_RANGES.map((r) => r.id) as [
  BudgetRangeId,
  ...BudgetRangeId[],
];

export function formatBudgetRangeLabel(
  range: (typeof BUDGET_RANGES)[number],
  locale: string
): string {
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  if (range.max == null) return `${fmt.format(range.min)}+`;
  return `${fmt.format(range.min)} – ${fmt.format(range.max)}`;
}

/** Own products. `taglineKey` points to `cases.productTaglines.<key>`. */
export const PRODUCTS: readonly {
  name: string;
  url: string;
  taglineKey?: string;
}[] = [
  { name: "FISAM Time", url: "https://time.fisamtech.com", taglineKey: "time" },
  { name: "FISAM Quote", url: "https://quote.fisamtech.com" },
  { name: "Kontrolla", url: "https://kontrolla.app" },
  { name: "FinTrack", url: "https://fintrack.fisamtech.com" },
  { name: "FISAM Tour", url: "https://fisamtour.com" },
];

/** Public demonstrations with verified published URLs. */
export const PUBLIC_DEMOS = [
  {
    key: "honorarios",
    name: "Controle de Honorários e Benefícios",
    url: "https://frontend-one-gold-63.vercel.app/",
  },
  {
    key: "library",
    name: "FISAM Biblioteca",
    url: "https://biblioteca.fisamtech.com/",
  },
  {
    key: "realEstatePlaybook",
    name: "Playbook Imobiliário",
    url: "https://fisam-playbook-imobiliario.vercel.app/",
  },
] as const;

/** Founder PRIOR experience — never present as FISAM clients */
export const FOUNDER_PRIOR_EXPERIENCE = [
  "Bradesco",
  "B3",
  "Itaú",
  "Banco Next",
  "Capgemini Engineering",
  "Gerdau",
] as const;

/**
 * Published FISAM TECH clients (home + cases).
 * Logos: drop the file under `public/clients/` then set `logo` to that public path.
 * Example: public/clients/salvador.webp → logo: "/clients/salvador.webp"
 */
export const FISAM_CLIENTS = [
  {
    id: "salvador",
    name: "Prefeitura de Salvador",
    logo: "/clients/salvador.webp" as string | null,
    caseKey: "salvador",
  },
  {
    id: "marinha",
    name: "Comando da Marinha",
    logo: "/clients/marinha.webp" as string | null,
    caseKey: "marinha",
  },
  {
    id: "divinopolis",
    name: "Prefeitura Municipal de Divinópolis - MG",
    logo: "/clients/divinopolis.webp" as string | null,
    caseKey: "divinopolis",
  },
  {
    id: "saocarlos",
    name: "Hospital Universitário de São Carlos",
    logo: "/clients/saocarlos.webp" as string | null,
    caseKey: "saocarlos",
  },
  {
    id: "caubr",
    name: "Conselho de Arquitetura e Urbanismo do Brasil (CAU/BR)",
    logo: "/clients/caubr.webp" as string | null,
    caseKey: "caubr",
  },
  {
    id: "idealfarma",
    name: "Ideal Farma Manipulação",
    logo: "/clients/idealfarma.webp" as string | null,
    caseKey: "idealfarma",
  },
  {
    id: "tennis",
    name: "637 Tennis Club",
    logo: "/clients/tennis.webp" as string | null,
    caseKey: "tennis",
  },
] as const;

export type FisamClient = (typeof FISAM_CLIENTS)[number];

export const LOCALE_COOKIE = "NEXT_LOCALE";
export const CURRENCY_COOKIE = "CURRENCY";
export const COUNTRY_COOKIE = "COUNTRY";

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

export {
  REGION_PRESETS,
  REGION_CONFIRMED_KEY,
  findPresetByCountry,
  resolveActivePreset,
  getCookieValue,
  type RegionPreset,
  type RegionGroup,
} from "./regions";

export function suggestFromCountry(country?: string | null): {
  locale: Locale;
  country: string;
} {
  if (!country) return { locale: DEFAULT_LOCALE, country: "US" };
  const code = country.toUpperCase();
  const mapped = COUNTRY_MAPPING[code];
  return {
    locale: mapped?.locale ?? DEFAULT_LOCALE,
    country: code,
  };
}
