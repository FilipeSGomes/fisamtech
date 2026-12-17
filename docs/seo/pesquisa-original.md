# Pesquisa original: plano e template de página

Situação em 17/12/2026: **nenhum dado próprio foi fornecido**. Este documento traz o plano e o template. Nenhuma página foi publicada e nenhum número foi criado. `docs/market-research/b2b-tech-buyers-2026.md` é pesquisa secundária (Gartner, G2, TrustRadius etc.), não dado próprio. Não serve de base para esta página.

## 1. Plano da pesquisa

**Tema proposto:** "Onde os sistemas em operação quebram: integrações, legado e MVPs em empresas brasileiras".
É o mesmo território das páginas de serviço (integração, modernização, MVP feito com IA), por isso pode ser citada por buscadores de IA nas perguntas que a FISAM TECH quer responder.

**Perguntas de pesquisa**

1. Quais sistemas mais aparecem nos problemas de integração (ERP, banco, API, planilha, WhatsApp)?
2. Que parte dos problemas envolve sistema legado, MVP ou produto feito com IA?
3. Qual é a faixa de orçamento declarada por tipo de problema?
4. No suporte: distribuição de criticidade e tempo até "resolvido".

**Fontes de dado (ordem de preferência)**

| Fonte | Já existe? | Cuidado |
| --- | --- | --- |
| Formulário de qualificação (`leads`: desafio, faixa de orçamento, país, cargo) | Sim, no banco | Usar só agregado; codificar o texto livre do desafio em categorias; nunca citar empresa |
| Portal de chamados (`support_tickets`: prioridade, status, datas) | Sim, no banco | Agregar por mês e criticidade; sem assunto nem descrição |
| Questionário público curto (8 a 10 perguntas) para gestores de TI e operação | Não | Amostra mínima sugerida: 100 respostas; registrar o canal de divulgação |

**Base legal e privacidade:** publicar só dados agregados e anonimizados (LGPD, art. 12). Se o texto livre do formulário for usado, revisar a política de privacidade para prever a finalidade "estatística agregada" antes de qualquer publicação.

**Metodologia mínima a publicar:** período de coleta, tamanho da amostra (n), critérios de inclusão e exclusão, como o texto livre foi categorizado (e por quem), limitações (viés de quem procura a FISAM TECH não representa o mercado) e data da última atualização.

**Cronograma sugerido:** 1 semana para extrair e categorizar, 1 semana para análise e gráficos, 1 semana para texto e revisão. Atualizar a cada 6 meses.

**Critério para publicar:** n ≥ 30 por recorte mostrado. Abaixo disso, o recorte não aparece.

## 2. Template da página

Rota sugerida: `src/app/[locale]/pesquisa/[slug]/page.tsx` (ex.: `/pt-br/pesquisa/sistemas-em-operacao-2027`). Só criar a rota quando houver dados.

Estrutura (headings descritivos, um H1):

```
H1  Onde os sistemas em operação quebram: [recorte] em [ano]
    Lead: 2 frases com o principal achado e o n da amostra.

H2  Principais resultados
    Lista de 3 a 5 achados, cada um com número, base (n) e gráfico.

H2  [Achado 1 como frase afirmativa]
    Gráfico (barra horizontal) + 1 parágrafo de leitura + nota "n = …".
H2  [Achado 2 …]

H2  Metodologia
    Período, amostra, fontes, categorização, limitações.

H2  Como citar esta pesquisa
    "FISAM TECH. [Título]. [mês/ano]. https://www.fisamtech.com/pt-br/pesquisa/[slug]"

H2  Dados abertos
    Link para CSV agregado (public/pesquisa/[slug].csv).
```

JSON-LD da página (além do Organization/WebSite globais e do BreadcrumbList do `InstitutionalShell`):

```json
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "[H1]",
  "datePublished": "[AAAA-MM-DD]",
  "dateModified": "[AAAA-MM-DD]",
  "author": { "@type": "Person", "name": "Filipe Godinho Gomes" },
  "publisher": { "@id": "https://www.fisamtech.com/#organization" },
  "mainEntityOfPage": "https://www.fisamtech.com/pt-br/pesquisa/[slug]",
  "about": "[tema]"
}
```

Mais um bloco `Dataset` (`name`, `description`, `temporalCoverage`, `distribution` com o CSV, `creator` apontando para o `#organization`).

Esqueleto do componente, com os padrões do repositório:

```tsx
import { setRequestLocale, getTranslations } from "next-intl/server";
import { InstitutionalShell } from "@/components/layout/InstitutionalShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo";

// Dados SEMPRE de arquivo versionado gerado pela extração (ex.: src/data/pesquisa-2027.json),
// nunca digitados à mão no componente.
import data from "@/data/pesquisa-2027.json";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata(locale, t("research2027.title"), t("research2027.description"), "/pesquisa/sistemas-em-operacao-2027");
}

export default async function ResearchPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("research2027");
  return (
    <InstitutionalShell
      breadcrumb={{ locale, path: "/pesquisa/sistemas-em-operacao-2027" }}
      prose
      eyebrow={t("eyebrow")}
      title={t("title")}
      lead={t("lead", { n: data.sampleSize })}
    >
      {/* H2 Principais resultados → lista; cada achado: <figure> com SVG estático + <figcaption> com n */}
      {/* H2 Metodologia, H2 Como citar, H2 Dados abertos */}
      <JsonLd data={{ /* Article + Dataset acima */ }} />
    </InstitutionalShell>
  );
}
```

Gráficos: SVG estático renderizado no servidor (sem JS), para os números ficarem no HTML inicial e legíveis por crawlers. Cada gráfico com `<figcaption>` contendo os números em texto.
