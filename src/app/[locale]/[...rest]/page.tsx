import { notFound } from "next/navigation";

/**
 * Any path under a locale that matches no route (e.g. /pt-br/old-page)
 * lands here, so it renders [locale]/not-found.tsx inside the site layout
 * (header, footer, translations) instead of the bare root 404.
 */
export default function CatchAllNotFound() {
  notFound();
}
