// The side list of Files & data (decision 227): one kind of file at a time. A board's link can open one by its id
// (`<Link to="/files" state={{ section: "delivery" }}>`). Kept apart from the page, so links don't load its readers.

export const FILE_SECTIONS = ["all", "profiles", "usage", "fluency", "delivery", "repos", "split"] as const;
export type FileSection = (typeof FILE_SECTIONS)[number];

export function isFileSection(x: unknown): x is FileSection {
  return typeof x === "string" && (FILE_SECTIONS as readonly string[]).includes(x);
}
