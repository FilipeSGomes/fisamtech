import { getTranslations } from "next-intl/server";
import { LEGAL_SOURCES, type LegalSourceKey } from "@/lib/legal-sources";

/** Outbound citations to the official text of laws the page mentions. */
export async function LegalSources({ keys }: { keys: LegalSourceKey[] }) {
  const t = await getTranslations("legalSources");
  return (
    <aside className="legal-sources" aria-labelledby="legal-sources-title">
      <h2 id="legal-sources-title">{t("title")}</h2>
      <ul>
        {keys.map((key) => (
          <li key={key}>
            <a href={LEGAL_SOURCES[key].url} target="_blank" rel="noopener">
              {LEGAL_SOURCES[key].label}
            </a>
          </li>
        ))}
      </ul>
    </aside>
  );
}
