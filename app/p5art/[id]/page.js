import Link from "next/link";
import { redirect } from "next/navigation";
import {
  SITE_URL,
  fetchP5Projects,
  findP5Project,
  getP5ArtPath,
  getP5ProjectUrl,
  projectDescription,
} from "../../../lib/fetchP5Projects";

export async function generateStaticParams() {
  const projects = await fetchP5Projects();
  return projects.map((project) => ({ id: project.id }));
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const projects = await fetchP5Projects();
  const project = findP5Project(projects, id);

  if (!project) {
    return { title: "Project Not Found | Moises Trejo" };
  }

  const description = projectDescription(project);
  const title = `${project.name} | p5.js Art | Moises Trejo`;
  const url = `${SITE_URL}${getP5ArtPath(project.id)}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "Moises Trejo",
    },
    twitter: {
      card: "summary",
      title,
      description,
    },
  };
}

const Page = async ({ params }) => {
  const { id } = await params;
  const projects = await fetchP5Projects();
  const project = findP5Project(projects, id);

  if (!project) {
    redirect("/p5art");
  }

  const sketchUrl = getP5ProjectUrl(project.id);
  const description = projectDescription(project);
  const pageUrl = `${SITE_URL}${getP5ArtPath(project.id)}`;

  // Projects flagged redirect go straight to GitHub Pages
  if (project.redirect) {
    redirect(sketchUrl);
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.name,
    description,
    url: pageUrl,
    dateCreated: project.date,
    author: {
      "@type": "Person",
      name: "Moises Trejo",
      url: SITE_URL,
    },
    isPartOf: {
      "@type": "CollectionPage",
      name: "p5.js Art",
      url: `${SITE_URL}/p5art`,
    },
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <p className="mb-3">
        <Link
          href="/p5art"
          className="text-blue-600 hover:text-blue-800 underline"
        >
          ← P5.js Art
        </Link>
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {project.emoji ? `${project.emoji} ` : ""}
            {project.name}
          </h1>
          <p className="text-gray-600 mt-2 max-w-3xl leading-relaxed">
            {description}
          </p>
        </div>
        <a
          href={sketchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-800 underline whitespace-nowrap"
        >
          Open full screen
        </a>
      </div>
      <iframe
        src={sketchUrl}
        className="w-full h-[75vh] rounded-xl border border-gray-200 bg-black"
        title={project.name || "P5.js Project"}
        allow="autoplay; fullscreen; pointer-lock; camera; microphone"
      />
    </div>
  );
};

export default Page;
