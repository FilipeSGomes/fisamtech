/**
 * Official sources for laws and rules the site already cites by number.
 * URLs checked on 2026-12-17 (planalto.gov.br and gov.br/anpd).
 * Labels keep the official Brazilian names in every locale.
 */
export const LEGAL_SOURCES = {
  lgpd: {
    label: "Lei nº 13.709/2018 — Lei Geral de Proteção de Dados Pessoais (LGPD)",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm",
  },
  anticorruption: {
    label: "Lei nº 12.846/2013 — Lei Anticorrupção",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2013/lei/l12846.htm",
  },
  procurement: {
    label: "Lei nº 14.133/2021 — Lei de Licitações e Contratos Administrativos",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2019-2022/2021/lei/l14133.htm",
  },
  marcoCivil: {
    label: "Lei nº 12.965/2014 — Marco Civil da Internet",
    url: "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm",
  },
  anpdSmallAgents: {
    label: "Resolução CD/ANPD nº 2/2022 — agentes de tratamento de pequeno porte",
    url: "https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022",
  },
  anpdCookies: {
    label: "ANPD — Guia orientativo: cookies e proteção de dados pessoais",
    url: "https://www.gov.br/anpd/pt-br/documentos-e-publicacoes/guia-orientativo-cookies-e-protecao-de-dados-pessoais.pdf",
  },
} as const;

export type LegalSourceKey = keyof typeof LEGAL_SOURCES;
