import Link from "next/link";
import {
  formatP5ProjectDate,
  getP5ArtPath,
  projectDescription,
} from "../../lib/fetchP5Projects";

const P5Art = ({ projects = [] }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-3">P5.js Art</h1>
      <p className="text-gray-600 mb-8 max-w-2xl leading-relaxed">
        Interactive p5.js sketches I make in the browser: generative art, games,
        simulations, and visual experiments. Each project opens on this site.
        Source code lives on{" "}
        <a
          href="https://github.com/mtrejo0/p5"
          className="text-blue-600 hover:text-blue-800 underline"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub
        </a>
        . For shipped apps, see{" "}
        <Link href="/products" className="text-blue-600 hover:text-blue-800 underline">
          Products
        </Link>
        . For smaller on-site tools, see{" "}
        <Link href="/tools" className="text-blue-600 hover:text-blue-800 underline">
          Playground
        </Link>
        .
      </p>

      {projects.length === 0 ? (
        <p className="text-gray-600">
          The sketch list could not be loaded right now. Try again in a moment,
          or browse the source on{" "}
          <a
            href="https://github.com/mtrejo0/p5"
            className="text-blue-600 hover:text-blue-800 underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
          .
        </p>
      ) : (
        <div className="space-y-6">
          {projects.map((project) => (
            <article
              key={project.id}
              className="bg-white rounded-xl shadow-md p-6"
            >
              <div className="flex justify-between items-start gap-4 mb-3">
                <h2 className="text-2xl font-bold text-gray-800">
                  <Link
                    href={getP5ArtPath(project.id)}
                    className="text-blue-600 hover:text-blue-800 underline transition-colors duration-200"
                  >
                    {project.emoji ? `${project.emoji} ` : ""}
                    {project.name}
                  </Link>
                </h2>
                <time
                  dateTime={project.date}
                  className="text-sm text-gray-500 whitespace-nowrap pt-1"
                >
                  {formatP5ProjectDate(project.date)}
                </time>
              </div>
              <p className="text-gray-600">{projectDescription(project)}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default P5Art;
