import { parseTracklist } from "../tracklist/parse";
import { checkDescription, MIN_DESCRIPTION, type DescriptionIssue } from "./description";
import type { DescriptionSource, PackageDraft } from "./mixcloud";
import type { Track } from "../types";
import { buildTitle, checkTags, checkTitleArtists, splitGluedLeads, titleLeads } from "./title";

export interface AgentPackageInput {
  showDate: string; // ISO yyyy-mm-dd
  tracklistText: string; // the raw tracklist, both hours
  leads: string[]; // title artists, in order
  tags: string[];
  description: string;
  descriptionSources?: DescriptionSource[]; // private: where each fact came from
  hour1Id: string;
  hour2Id: string;
}

export type BuildResult = { ok: true; draft: PackageDraft } | { ok: false; problems: string[] };

const MAX_SOURCES = 12;
const MAX_SOURCE_TEXT = 300;

/** Plain-message problems with the private source list; empty when fine or absent. */
function checkSources(v: unknown): string[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) return ["descriptionSources must be a list"];
  if (v.length > MAX_SOURCES) return [`descriptionSources has ${v.length} entries, at most ${MAX_SOURCES}`];
  const out: string[] = [];
  v.forEach((e, i) => {
    for (const k of ["claim", "source"] as const) {
      const t = (e as Record<string, unknown> | null)?.[k];
      if (typeof t !== "string" || !t.trim()) out.push(`descriptionSources entry ${i + 1}: ${k} is empty`);
      else if ([...t].length > MAX_SOURCE_TEXT) out.push(`descriptionSources entry ${i + 1}: ${k} is over ${MAX_SOURCE_TEXT} characters`);
    }
  });
  return out;
}

/** One checker issue as a plain sentence (also shown in the console's Edit description box). */
export function describeIssue(i: DescriptionIssue): string {
  switch (i.kind) {
    case "too-long":
      return `description is ${i.length} characters, must be under 1,000`;
    case "too-short":
      return `description is ${i.length} characters, must be at least ${MIN_DESCRIPTION}: write the real description, not a placeholder`;
    case "time-relative":
      return `description has a time-relative phrase: "${i.phrase}"`;
    case "tracklist":
      return `description lists tracks (${i.titles.join(", ")}); the tracklist belongs in sections`;
    case "private":
      return "description contains a private term";
  }
}

/**
 * A replacement description for an existing draft, checked like a submit: the draft's own track titles count toward
 * a pasted tracklist, and the sources (when given) have the submit shape. Plain messages; empty when fine.
 */
export function checkDescriptionChange(draft: PackageDraft, description: string, sources: unknown, privateTerms: string[]): string[] {
  return [...descriptionProblems(description, draft.tracks, privateTerms), ...checkSources(sources)];
}

/** A public description's problems in plain words: blank first (every path: submit, edit, revise, propose), then the checker's. */
function descriptionProblems(text: string, tracks: Track[], privateTerms: string[]): string[] {
  if (!text.trim()) return ["description is empty"];
  return checkDescription(text, { trackTitles: tracks.map((t) => t.title), artists: tracks.map((t) => t.artist), privateTerms }).map(describeIssue);
}

/** A tracklist's problems in the agent's and the Tracklist page's words: unreadable lines, then an empty hour. */
function tracklistProblems(text: string): { tracks: Track[]; problems: string[] } {
  const { tracks, bad } = parseTracklist(text);
  const problems = bad.map((b) => `tracklist line ${b.line} (${b.reason}): "${b.raw}"`);
  for (const h of [1, 2] as const) if (!tracks.some((t) => t.hour === h)) problems.push(`hour ${h} has no tracks`);
  return { tracks, problems };
}

/** R7: a host's new tracklist for a package: read like the agent's, and the title's lead artists must still be in it. */
export function checkTracklistEdit(draft: PackageDraft, text: string): { tracks: Track[]; problems: string[] } {
  const { tracks, problems } = tracklistProblems(text);
  for (const lead of checkTitleArtists(titleLeads(draft.title), tracks)) problems.push(`title artist not in the tracklist: ${lead}`);
  return { tracks, problems };
}

/**
 * Compose the existing checks into one draft, or a list of problems. Never a partial draft.
 * `idSuffix` (demo only) makes each demo draft's id unique: demo-M-D-YY-<suffix>. The caller supplies
 * the randomness so this stays pure. Real ids are always pkg-M-D-YY.
 */
export function buildPackageDraft(input: AgentPackageInput, opts: { privateTerms: string[]; workspace?: "real" | "demo"; idSuffix?: string }): BuildResult {
  const problems: string[] = [];
  const date = input.showDate.match(/^\d{2}(\d{2})-(\d{2})-(\d{2})$/);
  if (!date) return { ok: false, problems: [`showDate is not an ISO date: ${input.showDate}`] };
  const [y, m, d] = input.showDate.split("-").map(Number) as [number, number, number];
  if (new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10) !== input.showDate)
    return { ok: false, problems: [`showDate is not a real date: ${input.showDate}`] };
  if (!input.hour1Id.trim()) problems.push("hour1Id is empty");
  if (!input.hour2Id.trim()) problems.push("hour2Id is empty");

  const { tracks, problems: trackProblems } = tracklistProblems(input.tracklistText);
  problems.push(...trackProblems);

  const leads = splitGluedLeads(input.leads, tracks);
  leads.forEach((lead, i) => {
    if (!lead.trim()) problems.push(`title artist ${i + 1} is blank`);
  });
  for (const lead of checkTitleArtists(leads, tracks)) problems.push(`title artist not in the tracklist: ${lead}`);
  for (const p of checkTags(input.tags)) problems.push(`tags: ${p}`);
  problems.push(...descriptionProblems(input.description, tracks, opts.privateTerms));

  problems.push(...checkSources(input.descriptionSources));

  let title = "";
  try {
    title = buildTitle(input.showDate, leads);
  } catch (e) {
    problems.push(e instanceof Error ? e.message : String(e));
  }
  if (problems.length) return { ok: false, problems };

  return {
    ok: true,
    draft: {
      id: opts.workspace === "demo"
        ? `demo-${Number(date[2])}-${Number(date[3])}-${date[1]}${opts.idSuffix ? `-${opts.idSuffix}` : ""}`
        : `pkg-${Number(date[2])}-${Number(date[3])}-${date[1]}`,
      workspace: opts.workspace ?? "real",
      showDate: input.showDate,
      title,
      tags: [...input.tags],
      description: input.description,
      ...(input.descriptionSources && { descriptionSources: input.descriptionSources.map((e) => ({ claim: e.claim, source: e.source })) }),
      tracks,
      audio: { hour1Id: input.hour1Id, hour2Id: input.hour2Id },
    },
  };
}
