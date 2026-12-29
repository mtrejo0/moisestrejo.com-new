const P5_BASE = "https://mtrejo0.github.io/p5";
const P5_PROJECTS_JSON = `${P5_BASE}/p5jsProjects.json`;
export const SITE_URL = "https://www.moisestrejo.com";

export function getP5ProjectUrl(id) {
  const segments = String(id)
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${P5_BASE}/${segments}/`;
}

export function decodeProjectId(id) {
  const value = String(id ?? "");
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export function getP5ArtPath(id) {
  return `/p5art/${encodeURIComponent(id)}`;
}

export function projectDescription(project) {
  if (!project) return "";
  return Array.isArray(project.description)
    ? project.description.join(" ")
    : project.description || "";
}

export function findP5Project(projects, id) {
  const raw = decodeProjectId(id);
  return (
    projects.find((project) => project.id === raw) ||
    projects.find((project) => project.id.toLowerCase() === raw.toLowerCase()) ||
    null
  );
}

export function formatP5ProjectDate(date) {
  // Keep the same displayed day the live gallery already uses.
  const dateObj = new Date(`${date}T00:00:00Z`);
  dateObj.setUTCDate(dateObj.getUTCDate() + 1);
  return dateObj.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Fetch the project list from the GitHub Pages–hosted p5 repo. */
export async function fetchP5Projects() {
  try {
    const response = await fetch(P5_PROJECTS_JSON, {
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      console.error("Failed to fetch p5 projects:", response.statusText);
      return [];
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching p5 projects:", error);
    return [];
  }
}

export { P5_BASE };
