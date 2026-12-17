import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Página não encontrada | FISAM TECH",
  robots: { index: false, follow: true },
};

/**
 * Root 404 for paths outside any locale (e.g. /old-file.html), which skip the
 * locale middleware. The root layout renders no <html>, so this page does.
 * "/" lets the middleware send the visitor to their language.
 */
export default function RootNotFound() {
  return (
    <html lang="pt-BR">
      <body>
        <main id="content">
          <section className="hero notfound-page notfound-page--root" aria-labelledby="notfound-title">
            <span className="hero-glow" aria-hidden="true" />
            <div className="shell notfound-inner">
              <p className="eyebrow">Erro 404 · Error 404</p>
              <h1 id="notfound-title">Esta página não existe ou mudou de endereço.</h1>
              <p className="lead">
                O link pode estar errado ou a página foi removida.{" "}
                <span lang="en">This page doesn&apos;t exist or has moved.</span>
              </p>
              <div className="hero-actions">
                <a className="btn btn-primary" href="/">
                  Ir para o site da FISAM TECH
                </a>
                <a className="btn btn-ghost" href="/en" lang="en">
                  Go to the site in English
                </a>
              </div>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
