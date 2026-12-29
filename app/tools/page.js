import Tools from "./Tools";
import internalApps from "../../public/information/internalApps.json";
import { SITE_URL } from "../../lib/fetchP5Projects";

const PAGE_URL = `${SITE_URL}/tools`;
const PAGE_TITLE = "Playground | Moises Trejo";
const PAGE_DESCRIPTION =
  "Interactive apps that run on this site — games, generators, utilities, and experiments. Separate from standalone Products hosted elsewhere.";

export const metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    type: "website",
    siteName: "Moises Trejo",
  },
  twitter: {
    card: "summary",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

const Page = () => {
  const apps = [...internalApps].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Playground",
    url: PAGE_URL,
    description: PAGE_DESCRIPTION,
    isPartOf: {
      "@type": "WebSite",
      name: "Moises Trejo",
      url: SITE_URL,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: apps.length,
      itemListElement: apps.map((app, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE_URL}/${app.id}`,
        name: app.name,
        description: app.description,
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Tools />
    </>
  );
};

export default Page;
