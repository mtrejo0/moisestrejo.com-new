import { openGraphTags } from "../../lib/seo";
import { notFound, redirect } from "next/navigation";
import dynamic from "next/dynamic";
import Link from "next/link";

import links from "../../public/information/links.json";
import externalApps from "../../public/information/externalApps.json";
import internalApps from "../../public/information/internalApps.json";
import {
  SITE_URL,
  fetchP5Projects,
  getP5ProjectUrl,
} from "../../lib/fetchP5Projects";

const appsWithOwnHeading = new Set([
  "ConnectFour",
  "Poker",
  "ScreenTooHigh",
  "UrDice",
  "Slots",
  "CollegeChecklist",
  "FaceScorer",
  "PushupCountVsFollowers",
  "Sudoku",
  "Multiplication",
  "ThanksgivingRecipe",
  "Modle",
  "IsPrime",
  "DailyBudget",
  "Collatz",
]);

function playgroundAppMetadata(app) {
  const title = `${app.name} | Moises Trejo`;
  const url = `${SITE_URL}/${app.id}`;
  return {
    title,
    description: app.description,
    alternates: {
      canonical: url,
    },
    openGraph: openGraphTags({
      title,
      description: app.description,
      url,
    }),
    twitter: {
      card: "summary",
      title,
      description: app.description,
    },
  };
}

// Generate static paths for all known routes
export async function generateStaticParams() {
  const p5jsProjects = await fetchP5Projects();
  
  const allIds = [
    ...internalApps.map((app) => ({ id: app.id })),
    ...externalApps.map((app) => ({ id: app.id })),
    ...p5jsProjects.map((project) => ({ id: project.id })),
    ...links.map((link) => link.ids.map((id) => ({ id }))).flat(),
  ];
  return allIds;
}

// Generate metadata for the page
export async function generateMetadata({ params }) {
  const { id } = params;
  const lowerId = id.toLowerCase();

  // Fetch p5 projects
  const p5jsProjects = await fetchP5Projects();

  // Find matching app/project/link
  const internalApp = internalApps.find((app) => app.id.toLowerCase() === lowerId);
  const externalApp = externalApps.find((app) => app.id.toLowerCase() === lowerId);
  const p5Project = p5jsProjects.find((project) => project.id.toLowerCase() === lowerId);

  if (internalApp) {
    return playgroundAppMetadata(internalApp);
  }

  if (externalApp) {
    return {
      title: externalApp.name,
      description: externalApp.description,
      openGraph: openGraphTags({
        title: externalApp.name,
        description: externalApp.description,
        url: `${SITE_URL}/${externalApp.id}`,
      }),
    };
  }

  if (p5Project) {
    return {
      title: p5Project.name,
      description: p5Project.description.join(" "),
      openGraph: openGraphTags({
        title: p5Project.name,
        description: p5Project.description.join(" "),
        url: `${SITE_URL}/${encodeURIComponent(p5Project.id)}`,
      }),
    };
  }

  return {
    title: "Not Found",
    description: "The requested page could not be found",
  };
}

export default async function Page({ params }) {
  const { id } = params;
  const lowerId = id.toLowerCase();

  // Handle special cases first
  if (lowerId === "home") {
    redirect("/");
  }

  if (lowerId === "college") {
    redirect(
      "https://medium.com/@moises.trejo0/how-to-apply-to-college-b9084219ffc1",
    );
  }

  // Check for matching link
  const link = links.find((link) => link.ids.some(linkId => linkId.toLowerCase() === lowerId));
  if (link) {
    redirect(link.link);
  }

  // Fetch p5 projects
  const p5jsProjects = await fetchP5Projects();

  // Check for p5 project (GitHub Pages–hosted sketches)
  const p5Project = p5jsProjects.find((project) => project.id.toLowerCase() === lowerId);
  if (p5Project) {
    const sketchUrl = getP5ProjectUrl(p5Project.id);
    if (p5Project.redirect) {
      redirect(sketchUrl);
    }
    return (
      <>
        <div className="relative w-full h-screen">
          <a
            href={sketchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute top-4 right-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-md z-10"
          >
            View Full Screen
          </a>
          <iframe
            src={sketchUrl}
            className="w-full h-full border-0"
            title={p5Project.name}
          />
        </div>
      </>
    );
  }

  // Check for external app
  const externalApp = externalApps.find((app) => app.id.toLowerCase() === lowerId);
  if (externalApp) {
    redirect(externalApp.link);
  }

  // Check for internal app
  const internalApp = internalApps.find((app) => app.id.toLowerCase() === lowerId);
  if (internalApp) {
    const DynamicComponent = dynamic(
      () => import(`../components/internalApps/${internalApp.component}.jsx`),
      { ssr: true },
    );
    const pageUrl = `${SITE_URL}/${internalApp.id}`;
    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: internalApp.name,
      description: internalApp.description,
      url: pageUrl,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      author: {
        "@type": "Person",
        name: "Moises Trejo",
        url: SITE_URL,
      },
      isPartOf: {
        "@type": "WebSite",
        name: "Moises Trejo",
        url: SITE_URL,
      },
    };
    const showHeading = !appsWithOwnHeading.has(internalApp.component);

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <div className="max-w-3xl mx-auto px-4 pt-6">
          {showHeading ? (
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {internalApp.name}
            </h1>
          ) : null}
          <p className="text-gray-600 leading-relaxed">{internalApp.description}</p>
          <p className="mt-2 text-sm">
            <Link href="/tools" className="text-blue-600 hover:text-blue-800 underline">
              Playground
            </Link>
          </p>
        </div>
        <DynamicComponent />
      </>
    );
  }

  // If no matches found, return 404
  notFound();
}
