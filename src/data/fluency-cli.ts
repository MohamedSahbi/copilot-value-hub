// Reader for the AI Engineering Fluency command-line export:
//   npx -y @rajbos/ai-engineering-fluency fluency --json > fluency.json
// Keeps stages, evidence lines, coaching tips and aggregate counts. Drops prompts, paths, repo names,
// per-tool latency and anything that is not a number, a stage or a short safe label.
// Apart from fluency.ts because it needs zod, which loads only when a file is read (step 5 bundle split).
import { CliFluencyCategorySchema, CliFluencySchema } from "@/data/schemas";
import {
  modelStyleOf, num, obj, pct, r1, repairText, sumValues,
  type FluencyCategory, type FluencySignals, type FluencySummary, type FluencyTip,
} from "@/data/fluency";

const CATEGORY_QID: [RegExp, string][] = [
  [/prompt/i, "f1"], [/context/i, "f2"], [/agent/i, "f3"], [/tool/i, "f4"], [/custom/i, "f5"], [/workflow/i, "f6"],
];

// Evidence lines that look like paths, URLs, e-mail addresses or quoted text are dropped.
const UNSAFE_LINE = /\\|:\/\/|@|["`]|\/\S*\/|\b[\w-]+\.(?:ts|tsx|js|py|cs|java|go|json|ya?ml|ps1|sh|txt|sql|csproj)\b/i;
const LABEL = /^[A-Za-z0-9][A-Za-z0-9 ._\-/+]{0,47}$/;

function safeLines(x: unknown, max: number): string[] {
  if (!Array.isArray(x)) return [];
  return x.filter((v): v is string => typeof v === "string")
    .map((v) => repairText(v).trim()).filter((v) => v && v.length <= 140 && !UNSAFE_LINE.test(v)).slice(0, max);
}

const LINK = /\[([^\]]{1,80})\]\((https:\/\/[^)\s]{1,300})\)/g;
function parseTip(raw: string): FluencyTip | null {
  const text = repairText(raw).trim();
  if (!text || text.length > 400) return null;
  const links: FluencyTip["links"] = [];
  for (const m of text.matchAll(LINK)) links.push({ label: m[1], url: m[2] });
  const plain = text.replace(LINK, "$1").replace(/\s+/g, " ").trim();
  if (/[\\]|[A-Za-z]:\\/.test(plain)) return null;
  return { text: plain, links };
}

function numericMap(o: Record<string, unknown>, max = 16): Record<string, number> | undefined {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(o)) {
    const n = num(v);
    if (n && n > 0 && LABEL.test(k)) out[k] = r1(n);
    if (Object.keys(out).length >= max) break;
  }
  return Object.keys(out).length ? out : undefined;
}

function safeNames(x: unknown, max: number): string[] {
  const list = Array.isArray(x) ? x : Object.keys(obj(x));
  return [...new Set(list.filter((v): v is string => typeof v === "string" && LABEL.test(v)))].slice(0, max);
}

function signalsOf(period: Record<string, unknown>, categories: FluencyCategory[]): FluencySignals {
  const s: FluencySignals = {};
  s.sessions = num(period.sessions);

  const dur = obj(period.sessionDuration);
  const active = num(dur.activeDurationMs);
  if (active) s.activeHours = r1(active / 3_600_000);

  const conv = obj(period.conversationPatterns);
  const multi = num(conv.multiTurnSessions) ?? 0;
  const single = num(conv.singleTurnSessions) ?? 0;
  if (num(conv.avgTurnsPerSession) !== undefined) s.avgTurns = r1(num(conv.avgTurnsPerSession)!);
  s.multiTurnPct = pct(multi, s.sessions ?? multi + single);

  s.surfaces = numericMap(obj(period.modeUsage));
  const auto = obj(period.autonomyUsage);
  s.autonomousTurns = num(auto.autonomous);
  s.supervisedTurns = num(auto.supervised);
  s.planTurns = num(auto.plan);
  s.delegationSessions = num(period.delegationSessions);

  const tools = obj(period.toolCalls);
  s.toolCalls = num(tools.total);
  s.distinctTools = Object.keys(obj(tools.byTool)).length || undefined;
  if (s.toolCalls) s.toolFailPct = pct(sumValues(obj(tools.failuresByTool)), s.toolCalls);

  const mcp = obj(period.mcpTools);
  s.mcpCalls = num(mcp.total);
  s.mcpServers = Object.keys(obj(mcp.byServer)).length;
  if (s.mcpCalls) s.mcpFailPct = pct(sumValues(obj(mcp.failuresByServer)), s.mcpCalls);

  const ctx = obj(period.contextReferences);
  const instr = (num(ctx.copilotInstructions) ?? 0) + (num(ctx.agentsMd) ?? 0);
  s.contextRefs = Object.entries(ctx).filter(([k]) => !["byKind", "byPath", "copilotInstructions", "agentsMd"].includes(k))
    .reduce((a, [, v]) => a + (num(v) ?? 0), 0);
  s.instructionRefs = instr;

  const ms = obj(period.modelSwitching);
  const models = safeNames([...(ms.standardModels as unknown[] ?? []), ...(ms.premiumModels as unknown[] ?? []), ...(ms.unknownModels as unknown[] ?? [])], 16);
  s.models = models.length ? models : undefined;
  if (num(ms.averageModelsPerSession) !== undefined) s.avgModelsPerSession = r1(num(ms.averageModelsPerSession)!);
  if (num(ms.switchingFrequency) !== undefined) s.switchPct = Math.round(num(ms.switchingFrequency)!);
  s.autoPct = pct(num(ms.autoSessions) ?? 0, num(ms.totalSessions) ?? 0);
  s.modelStyle = modelStyleOf(s.avgModelsPerSession, s.switchPct, models.length || undefined);
  const total = num(ms.totalRequests) ?? 0;
  if (total > 0) {
    const low = num(ms.lowCostRequests) ?? 0, medium = num(ms.mediumCostRequests) ?? 0, high = num(ms.highCostRequests) ?? 0;
    s.costMix = { low, medium, high, unknown: Math.max(0, total - low - medium - high) };
  }
  s.premiumRequests = num(ms.premiumRequests);

  const edit = obj(period.editScope);
  s.multiFileEditSessions = num(edit.multiFileEdits);
  if (num(edit.avgFilesPerSession) !== undefined) s.avgFilesPerEditSession = r1(num(edit.avgFilesPerSession)!);
  let editTurns = 0, oneShot = 0;
  for (const m of Object.values(obj(period.modelEfficiency))) {
    editTurns += num(obj(m).editTurns) ?? 0;
    oneShot += num(obj(m).oneShotEditTurns) ?? 0;
  }
  if (editTurns > 0) { s.editTurns = editTurns; s.oneShotEditPct = pct(oneShot, editTurns); }

  const corr = obj(period.corrections);
  s.userCorrections = num(corr.userCorrections);
  s.sessionsWithUserCorrections = num(corr.sessionsWithUserCorrections);
  s.toolErrors = num(corr.toolErrors);

  const skills = obj(period.skillCalls);
  s.skillCalls = num(skills.total);
  const names = safeNames(skills.byName, 12);
  s.skills = names.length ? names : undefined;

  s.workMix = numericMap(obj(period.taskCategoryPrimarySessions)) ?? numericMap(obj(period.taskCategoryWeightedSessions));

  // Repo counts come from the evidence text ("1 of 9 repos customized", "Worked in 9 repositories"); repo names are never kept.
  const ev = categories.flatMap((c) => c.evidence).join(" | ");
  const of = /(\d+) of (\d+) repos?\b/i.exec(ev);
  const worked = /worked in (\d+) repositor/i.exec(ev);
  if (of) { s.reposCustomized = Number(of[1]); s.reposWorked = Number(of[2]); }
  else if (worked) s.reposWorked = Number(worked[1]);
  const listed = Array.isArray(period.repositories) ? period.repositories.length : 0;
  if (!s.reposWorked && listed) {
    s.reposWorked = listed;
    s.reposCustomized = Array.isArray(period.repositoriesWithCustomization) ? period.repositoriesWithCustomization.length : undefined;
  }

  for (const k of Object.keys(s) as (keyof FluencySignals)[]) if (s[k] === undefined) delete s[k];
  return s;
}

/** True when the JSON looks like the `fluency --json` command output. */
export function isCliFluency(json: unknown): boolean {
  const r = CliFluencySchema.safeParse(json);
  return r.success && r.data.categories.some((c) => CliFluencyCategorySchema.safeParse(c).success);
}

export function parseCliFluency(json: unknown, fileName: string): FluencySummary {
  const o = obj(json);
  const categories: FluencyCategory[] = [];
  for (const raw of o.categories as unknown[]) {
    if (!CliFluencyCategorySchema.safeParse(raw).success) continue;
    const c = obj(raw);
    const name = typeof c.category === "string" ? repairText(c.category).trim() : "";
    const stage = num(c.stage);
    const qid = CATEGORY_QID.find(([re]) => re.test(name))?.[1];
    if (!qid || !stage || stage < 1 || stage > 4 || categories.some((x) => x.qid === qid)) continue;
    const tips = (Array.isArray(c.tips) ? c.tips : []).filter((t): t is string => typeof t === "string").map(parseTip).filter((t): t is FluencyTip => !!t).slice(0, 4);
    categories.push({ qid, name, stage: Math.round(stage), evidence: safeLines(c.evidence, 8), tips });
  }
  const overall = num(o.overallStage);
  const label = typeof o.overallLabel === "string" ? repairText(o.overallLabel).trim() : "";
  const generated = typeof o.lastUpdated === "string" && !Number.isNaN(Date.parse(o.lastUpdated)) ? o.lastUpdated : undefined;
  return {
    fileName, importedAt: new Date().toISOString(), format: "cli-fluency", generatedAt: generated,
    overallStage: overall && overall >= 1 && overall <= 4 ? Math.round(overall) : undefined,
    overallLabel: label.length <= 60 && LABEL.test(label.replace(/:/g, "")) ? label : undefined,
    categories, signals: signalsOf(obj(o.period), categories),
  };
}

