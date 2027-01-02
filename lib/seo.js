import { SITE_URL } from "./fetchP5Projects";

export const SITE_NAME = "Moises Trejo";

export const DEFAULT_OG_IMAGE = {
  url: `${SITE_URL}/images/front.png`,
  width: 1968,
  height: 694,
  alt: SITE_NAME,
};

// Next.js replaces the layout's openGraph object instead of merging it,
// so every page that sets its own tags needs the full set.
export function openGraphTags({ title, description, url }) {
  return {
    title,
    description,
    url,
    type: "website",
    siteName: SITE_NAME,
    images: [DEFAULT_OG_IMAGE],
  };
}

export function pageMetadata({ title, description, path }) {
  return {
    title,
    description,
    openGraph: openGraphTags({ title, description, url: `${SITE_URL}${path}` }),
  };
}
