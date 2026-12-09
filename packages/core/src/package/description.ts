const MAX_DESCRIPTION = 999; // "under 1,000 characters", counted in code points
/** Nov 20: "Test description." reached Mixcloud on 3-27-26. The shortest real description so far is 237. */
export const MIN_DESCRIPTION = 200;
const TRACKLIST_THRESHOLD = 6;
const MIN_TITLE_LENGTH = 5;
const MONTH = "January|February|March|April|May|June|July|August|September|October|November|December";

const TIME_RELATIVE = [
  /\bout (?:today|now|this week|next week|tomorrow)\b/gi,
  /\b(?:this|next) (?:friday|week|weekend|month)\b/gi,
  /\bthis week['’]s(?: show)?/gi,
  /\b(?:today|tomorrow|tonight|yesterday)\b/gi,
  new RegExp(`\\b(?:coming|out|arrives|drops|due)(?: on)? (?:${MONTH}) \\d{1,2}\\b`, "gi"),
  /\bupcoming\b/gi,
  /\bjust (?:dropped|released|announced)\b/gi,
];

const APOSTROPHES = /[’‘`]/g;

/**
 * Dec 4, 2026: "Yesterday’s New Quintet" opened the Stones Throw special and every draft was refused for "Yesterday".
 * The text with each multi-word tracklist artist name blanked, either apostrophe, any case. One-word names stay, so
 * an artist called "Today" cannot excuse "out today".
 */
function withoutArtistNames(text: string, artists: string[]): string {
  let out = text.replace(APOSTROPHES, "'");
  for (const a of artists) {
    const name = a.replace(APOSTROPHES, "'").trim();
    if (/\s/.test(name)) out = out.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), " ");
  }
  return out;
}

export type DescriptionIssue =
  | { kind: "too-long"; length: number }
  | { kind: "too-short"; length: number }
  | { kind: "time-relative"; phrase: string }
  | { kind: "tracklist"; titles: string[] }
  | { kind: "private"; term: string };

/** Public-description rules from skills/rlr-description-safety. Returns every problem found. */
export function checkDescription(
  text: string,
  opts: { trackTitles: string[]; privateTerms: string[]; artists?: string[] },
): DescriptionIssue[] {
  const issues: DescriptionIssue[] = [];
  const length = [...text].length;
  if (length > MAX_DESCRIPTION) issues.push({ kind: "too-long", length });
  if (text.trim() && length < MIN_DESCRIPTION) issues.push({ kind: "too-short", length }); // blank has its own message
  const scan = withoutArtistNames(text, opts.artists ?? []);
  for (const re of TIME_RELATIVE)
    for (const m of scan.matchAll(re)) issues.push({ kind: "time-relative", phrase: m[0] });
  const lower = text.toLowerCase();
  const titles = [...new Set(opts.trackTitles.filter((t) => t.length >= MIN_TITLE_LENGTH))].filter((t) =>
    lower.includes(t.toLowerCase()),
  );
  if (titles.length >= TRACKLIST_THRESHOLD) issues.push({ kind: "tracklist", titles });
  for (const term of opts.privateTerms)
    if (term && lower.includes(term.toLowerCase())) issues.push({ kind: "private", term });
  return issues;
}
