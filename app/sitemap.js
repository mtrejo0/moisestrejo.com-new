import {
  SITE_URL,
  fetchP5Projects,
  getP5ArtPath,
} from "../lib/fetchP5Projects";
import internalApps from "../public/information/internalApps.json";

const staticPaths = [
  "/",
  "/tools",
  "/fit-check",
  "/grassroots",
  "/goals",
  "/djGraph",
  "/todo",
  "/redline",
  "/readFast",
  "/calories",
  "/rhyming",
  "/freeWrite",
  "/requestme",
  "/bubble",
  "/textbook",
  "/relax",
  "/checkin",
  "/bjjVis",
  "/ghg",
  "/billboard",
  "/spanish",
  "/2gstudio",
  "/bowl-builder",
  "/top-restaurant-viz",
  "/mumbai-rain-viz",
  "/dice-roller-sim",
  "/unfair-coin-distributions",
  "/istanbul-traffic-viz",
  "/fan-quiz",
  "/portfolio",
  "/resume",
  "/p5art",
  "/music",
  "/circle_split",
  "/art",
  "/blog",
  "/contact",
];

export default async function sitemap() {
  const projects = await fetchP5Projects();
  const playgroundPaths = internalApps.map((app) => `/${app.id}`);
  const paths = [...new Set([...staticPaths, ...playgroundPaths])];

  return [
    ...paths.map((path) => ({
      url: `${SITE_URL}${path === "/" ? "" : path}`,
      changeFrequency: path === "/" ? "weekly" : "monthly",
      priority: path === "/" ? 1 : path === "/tools" ? 0.9 : 0.8,
    })),
    ...projects.map((project) => ({
      url: `${SITE_URL}${getP5ArtPath(project.id)}`,
      changeFrequency: "monthly",
      priority: 0.6,
    })),
  ];
}
