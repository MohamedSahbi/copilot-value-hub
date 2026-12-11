// What leaves the Circle (ADR-0045, spec section 8 rule 3, test AT-11, step B3b). A team pack sent on is a separate copy
// of the pack the lead keeps: one code per person instead of names, handles and work emails, and no Circle secret, no
// list of reports, no project rosters and no typed text. The CSV export carries the same codes.
import { QUESTIONS, toRow, type Answers, type HubSettings, type Response } from "@/data/assessment";
import type { ToolActivityDay } from "@/data/canonical";
import { personCode } from "@/data/circle-code";
import type { Costs } from "@/data/costs";
import { forTeamPack, teamPack, type PackExtra } from "@/data/files";
import { handleKey, matchUsage, personKey, type HandleLink } from "@/data/matching";
import type { UserMetric } from "@/data/usage";

/** Questions people answer in their own words. Their answers never leave the Circle. */
const TEXT_QUESTIONS = new Set(QUESTIONS.filter((q) => q.kind === "text").map((q) => q.id));

/** Answers without the ones typed in the person's own words (`win`, `pain`). */
export function choicesOnly(a: Answers): Answers {
  return Object.fromEntries(Object.entries(a).filter(([k]) => !TEXT_QUESTIONS.has(k)));
}

/** Turns IDs into codes, one hash per ID. */
function coder(secret: string) {
  const cache = new Map<string, Promise<string>>();
  return (id: string) => {
    const k = id.trim().toLowerCase();
    let c = cache.get(k);
    if (!c) { c = personCode(secret, k); cache.set(k, c); }
    return c;
  };
}

/**
 * For each usage login or activity key, the ID of the person it belongs to: the profile it matches (by handle, work
 * email or the lead's pair), or the login itself without the handle ending when no profile matches.
 */
function idsByLogin(logins: readonly string[], records: readonly Response[], suffix: string, links: readonly HandleLink[]): Map<string, string> {
  const rows = [...new Set(logins)].map((login) => ({ login, days: 0, activeDays: 0, usedAgent: false, usedChat: false, lastDay: "" }));
  const { metrics } = matchUsage(rows, [...records], suffix, [...links]);
  return new Map(metrics.map((m) => [m.login, m.matchKey ?? handleKey(m.login, suffix)]));
}

/** A profile with a code for its name and IDs, and without notes or typed answers. Null when it has no ID to code. */
async function codedProfile(r: Response, code: (id: string) => Promise<string>): Promise<Response | null> {
  const id = personKey(r);
  if (!id) return null;
  const c = await code(id);
  // The result a person shared with their lead stays with that lead: it never leaves the Circle (B3c).
  const { email: _email, notes: _notes, sharedResult: _shared, ...rest } = forTeamPack(r);
  void _email; void _notes; void _shared;
  return {
    ...rest, id: c, name: "", handle: c, answers: choicesOnly(r.answers),
    // A Fluency file's name and machine label can carry a person's name.
    ...(r.fluency ? { fluency: r.fluency.map(({ machine: _m, ...f }) => { void _m; return { ...f, fileName: "fluency.json" }; }) } : {}),
  };
}

export interface SendOnInput {
  records: Response[]; metrics: UserMetric[]; settings: HubSettings; handleLinks: HandleLink[]; costs?: Costs; extra: PackExtra;
}

/**
 * The team pack to send on, made from what goes into the pack the lead keeps. Costs follow the same rule as that
 * pack (only while "Costs per team" is on, ADR-0040). Profiles without a handle or work email are left out: they
 * have nothing to make a code from.
 */
export async function packToSendOn(input: SendOnInput, secret: string) {
  const { records, metrics, settings, handleLinks, costs, extra } = input;
  const code = coder(secret);
  const suffix = settings.handleSuffix;
  const coded = (await Promise.all(records.map((r) => codedProfile(r, code)))).filter((r): r is Response => r !== null);
  const ids = idsByLogin([...metrics.map((m) => m.login), ...(extra.activity ?? []).map((d) => d.person_key)], records, suffix, handleLinks);
  const codeOf = (login: string) => code(ids.get(login) ?? handleKey(login, suffix));
  const codedMetrics = await Promise.all(metrics.map(async (m) => ({ ...m, login: await codeOf(m.login) })));
  const activity = await Promise.all((extra.activity ?? []).map(async (d): Promise<ToolActivityDay> => ({ ...d, person_key: await codeOf(d.person_key) })));
  // Teams keep their members as codes, made from the same ID as the profile's; projects lose their rosters, which hold
  // typed work emails (ADR-0054).
  const memberId = new Map(records.map((r) => [r.handle ? handleKey(r.handle, suffix) : personKey(r), personKey(r)] as const));
  const scopes = await Promise.all((extra.scopes ?? []).map(async (s) => ({
    ...s, members: s.kind === "project" ? [] : await Promise.all(s.members.map((m) => code(memberId.get(m) || m))),
  })));
  // Members see the lead's view, never more (ADR-0010): the copy is team level. The lead, the list of reports, the
  // handle ending and the cost switch are left out as keys, so loading the copy keeps the receiver's own (PR #65 review).
  const pack = teamPack(coded, codedMetrics, { ...settings, visibility: "team" }, [], costs, { activity, repoActivity: extra.repoActivity, scopes, delivery: extra.delivery });
  const { lead: _lead, members: _members, handleSuffix: _suffix, costs: _switch, ...sentSettings } = pack.settings;
  void _lead; void _members; void _suffix; void _switch;
  return { ...pack, settings: sentSettings, sentOn: true as const, leftOut: records.length - coded.length };
}

/** The CSV export: one row per profile, with a code instead of the name and handle, and no typed answers. */
export async function csvRowsToSendOn(records: readonly Response[], secret: string): Promise<Record<string, string>[]> {
  // Read back by `fromRow`, which takes `code` as the handle and the id.
  const code = coder(secret);
  const out: Record<string, string>[] = [];
  for (const r of records) {
    const id = personKey(r);
    if (!id) continue;
    const { id: _id, name: _name, handle: _handle, ...row } = toRow({ ...r, answers: choicesOnly(r.answers) });
    void _id; void _name; void _handle;
    for (const k of TEXT_QUESTIONS) delete row[k];
    out.push({ code: await code(id), ...row });
  }
  return out;
}
