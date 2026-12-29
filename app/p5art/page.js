import P5Art from "./P5Art";
import {
  SITE_URL,
  fetchP5Projects,
  getP5ArtPath,
  projectDescription,
} from "../../lib/fetchP5Projects";

const PAGE_URL = `${SITE_URL}/p5art`;
const PAGE_TITLE = "p5.js Art | Moises Trejo";
const PAGE_DESCRIPTION =
  "Interactive p5.js sketches by Moises Trejo: generative art, games, simulations, and visual experiments that run in the browser.";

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
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

function sortProjects(projects) {
  return [...projects].sort((a, b) => new Date(b.date) - new Date(a.date));
}

const Page = async () => {
  const projects = sortProjects(await fetchP5Projects());
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "p5.js Art",
    url: PAGE_URL,
    description: PAGE_DESCRIPTION,
    isPartOf: {
      "@type": "WebSite",
      name: "Moises Trejo",
      url: SITE_URL,
    },
    author: {
      "@type": "Person",
      name: "Moises Trejo",
      url: SITE_URL,
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: projects.length,
      itemListElement: projects.map((project, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: `${SITE_URL}${getP5ArtPath(project.id)}`,
        name: project.name,
        description: projectDescription(project),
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
      <P5Art projects={projects} />
    </>
  );
};

export default Page;
