/** Choices the admin roadmap editor offers (F-012). Every icon here is in `icon_names` in index.html. */

export const ROADMAP_ICONS = [
  "dns",
  "code",
  "web",
  "database",
  "insights",
  "smart_toy",
  "psychology",
  "palette",
  "shield",
  "rocket_launch",
] as const;

const g = (a: string, b: string) => `linear-gradient(135deg,${a},${b})`;

/** Card colours; the values match the seeded roadmaps. */
export const ROADMAP_THEMES = [
  { label: "Ocean", grad: g("#1B6FD0", "#0E97B0") },
  { label: "Forest", grad: g("#3FA457", "#0E97B0") },
  { label: "Violet", grad: g("#7A4FD0", "#1B6FD0") },
  { label: "Sunset", grad: g("#E9A21B", "#D9534F") },
] as const;

/** Limits shared by the editor and the schemas. */
export const ROADMAP_LIMITS = { nodes: 80, edges: 200, outcomes: 8, subtopics: 12 } as const;
