// Parsers for the `.sdd/` artifacts (see the sdd-artifacts spec) and the factory files.
// Pure functions over strings: they return data, not messages, so the gates and the reference
// checker (`solutions/tools/check-states.ts`) share one definition of "passing".

export type Frontmatter = { data: Record<string, string>; body: string };

/** Parses a leading `---` YAML block of flat `key: value` lines, or returns null. */
export function parseFrontmatter(text: string): Frontmatter | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return null;
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) data[kv[1]] = kv[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return { data, body: text.slice(match[0].length) };
}

/** Returns the body of the `## <title>` section (up to the next `##` heading), or null. */
export function section(text: string, title: string): string | null {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim().toLowerCase() === `## ${title}`.toLowerCase());
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((l) => /^##\s/.test(l));
  return (end < 0 ? rest : rest.slice(0, end)).join("\n");
}

export type CallItem = {
  status: "OPEN" | "DECIDED";
  /** The marker line, after the marker. */
  text: string;
  /** Its indented continuation lines, joined by spaces (absent when there is none). */
  detail?: string;
};
export type NeedsYourCall = { found: boolean; items: CallItem[]; unmarked: string[]; body: string };

/**
 * Extracts the `[OPEN]` / `[DECIDED]` items of the `## Needs your call` section of a proposal.
 * A marker is read in any case, with or without brackets (`OPEN:`, `[Open]`), so a misspelt open
 * question still counts as open. Every other non-empty line must be an indented continuation of
 * an item above it: anything else (an unmarked bullet, a paragraph, a lone indented bullet) is
 * returned as `unmarked`, so a question cannot hide there.
 */
export function needsYourCall(proposal: string): NeedsYourCall {
  const body = section(proposal, "Needs your call");
  if (body === null) return { found: false, items: [], unmarked: [], body: "" };
  const items: CallItem[] = [];
  const unmarked: string[] = [];
  let afterItem = false;
  let last: CallItem | null = null;
  for (const line of body.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const m = /^\s*(?:[-*+]|\d+\.)?\s*\*{0,2}\[?(OPEN|DECIDED)\b\]?\*{0,2}:?\s*(.*)$/i.exec(line);
    const continuation = afterItem && /^\s{2,}\S/.test(line);
    if (m) items.push((last = { status: m[1].toUpperCase() as CallItem["status"], text: m[2].trim() }));
    else if (continuation) {
      if (last) last.detail = last.detail ? `${last.detail} ${line.trim()}` : line.trim();
    } else {
      unmarked.push(line.trim());
      last = null;
    }
    // An unmarked top-level line is reported once; its indented sub-lines are not reported again.
    if (!/^\s{2,}\S/.test(line)) afterItem = true;
  }
  return { found: true, items, unmarked, body: body.trim() };
}

export type Scenario = { title: string; whens: number; thens: number; steps: string[] };
export type SpecDelta = { domain: string | null; scenarios: Scenario[] };

/**
 * Reads the `Domain:` line and every `### Scenario:` block with its WHEN/THEN line counts and its
 * `- WHEN/THEN/AND` lines, trimmed (`steps`).
 */
export function parseSpecDelta(text: string): SpecDelta {
  const domain = /^\**Domain:?\**:?\s*`?([\w-]+)`?\s*$/im.exec(text)?.[1] ?? null;
  const scenarios: Scenario[] = [];
  let current: Scenario | null = null;
  for (const line of text.split(/\r?\n/)) {
    const heading = /^#{2,4}\s+Scenario:\s*(.+?)\s*$/.exec(line);
    if (heading) {
      current = { title: heading[1], whens: 0, thens: 0, steps: [] };
      scenarios.push(current);
    } else if (/^#{1,3}\s/.test(line)) {
      current = null;
    } else if (current) {
      if (/\bWHEN\b/.test(line)) current.whens += 1;
      if (/\bTHEN\b/.test(line)) current.thens += 1;
      if (/^\s*[-*]\s+\**(?:WHEN|THEN|AND)\b/.test(line)) current.steps.push(line.trim());
    }
  }
  return { domain, scenarios };
}

/**
 * The delta scenarios that are not merged into a spec: missing, present more than once, or whose
 * `- WHEN/THEN/AND` lines differ from the delta's.
 */
export function unmergedScenarios(delta: SpecDelta, spec: string): string[] {
  const merged = parseSpecDelta(spec).scenarios;
  return delta.scenarios
    .filter((s) => {
      const blocks = merged.filter((m) => m.title === s.title);
      return blocks.length !== 1 || !s.steps.length || blocks[0].steps.join("\n") !== s.steps.join("\n");
    })
    .map((s) => s.title);
}

export type Task = {
  line: number;
  checked: boolean;
  /** The box is `- [ ]`, `- [x]` or `- [X]` (`* ` allowed), not `- [-]` or `+ [ ]`. */
  wellFormed: boolean;
  text: string;
  command: string | null;
};

/**
 * True when a command validates something: tests, type check, lint or a make target, after any
 * leading `VAR=value` and `cd <dir> &&`. `git` only counts as `git diff --exit-code`.
 */
export function isValidationCommand(command: string): boolean {
  let rest = command.trim();
  for (let before = ""; before !== rest; ) {
    before = rest;
    rest = rest.replace(/^[A-Za-z_]\w*=\S*\s+/, "").replace(/^cd\s+\S+\s*&&\s*/, "");
  }
  return /^(?:npm\s+(?:test|t|run\s+\S+)|npx\s+(?:vitest|tsc|eslint|tsx)|node\s+--test|vitest|tsc|make\s+\S+|git\s+diff\s+--exit-code)(?:\s|$)/.test(rest);
}

/**
 * Lists the tasks and the backticked command each one ends with. Any list line (`-`, `*`, `+`
 * or `1.`) that starts with a one-character box is a task, and only `x`/`X` ticks it, so a
 * `- [-]` task counts as not done instead of disappearing.
 */
export function parseTasks(text: string): Task[] {
  const tasks: Task[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const m = /^\s*([-*+]|\d+\.)\s+\[(.)\]\s*(.*)$/.exec(raw);
    if (!m) return;
    const body = m[3].trim();
    const last = /`([^`]+)`\s*\.?$/.exec(body)?.[1] ?? null;
    const command = last !== null && isValidationCommand(last) ? last : null;
    const wellFormed = /^[-*]$/.test(m[1]) && /^[ xX]$/.test(m[2]);
    tasks.push({ line: i + 1, checked: /^[xX]$/.test(m[2]), wellFormed, text: body, command });
  });
  return tasks;
}

const EXTENSIONS = "ts|tsx|mts|cts|js|jsx|mjs|cjs|json|md|ya?ml|sh|css|html|txt|lock";
// A file with a known extension under at least one folder, or a folder ending with `/`. A bare
// `res.json` or `README.md` is not read as a path.
const PATH_LIKE = new RegExp(`^(?:\\.{0,2}[\\w@-][\\w.@-]*/)+[\\w@-][\\w.@-]*\\.(?:${EXTENSIONS})$|^(?:[\\w.@-]+/)+$`);
// A path written without backticks: "covering src/lib/x.ts".
const BARE_PATH = /\b(?:src|tests|scripts)\/\S+\.\w+/g;
// A line reference after a path: `x.ts:12`, `x.ts:1,2`, `x.ts:3-5`, `x.ts#L3`.
const LINE_REF = /[:#]L?\d+(?:[,:-]\d+)*$/;
// A creating verb, in English or French, not negated ("Do not create", "never create", "ne pas
// créer"). "Add a check to `x`", "Extend `x` with the new cases" or "Write a test covering `x`"
// do not create `x`. `\b` does not see accented letters, hence the explicit lookarounds.
const CREATE_VERB = String.raw`(?<!\b(?:not|never|n't|pas|jamais)\s+)(?<![\wÀ-ÿ])(?:create|creates|creating|scaffold|scaffolds|add a new file|cr[ée]er|cr[ée]e|cr[ée]ez|cr[ée]é|ajouter un nouveau fichier)(?![\wÀ-ÿ])`;
// The verb in the same clause, shortly before the path: "Create `x`", "Create `x` and its test in `y`".
const CREATES_BEFORE = new RegExp(`${CREATE_VERB}[^.;,]{0,40}$`, "i");
const CREATES_ANYWHERE = new RegExp(CREATE_VERB, "i");
// A test file: in a task that creates code, its test is new too ("Create `x.ts`. Test it in `x.test.ts`.").
const TEST_FILE = /(?:^|\/)tests?\/|\.(?:test|spec)\.\w+$/;

export type CitedPath = { path: string; task: number; createdHere: boolean };

/**
 * File paths cited in the task lines (not the trailing command), in backticks or bare under
 * `src/`, `tests/` or `scripts/`, with whether the task that first cites the path creates it: a
 * creating verb right before the path, or a test file in a task that creates something. Leading
 * `./` and line references are dropped. Routes (`/x/:id`), globs, placeholders, MIME types and
 * anything with a space are not paths.
 */
export function citedPaths(text: string): CitedPath[] {
  const seen = new Map<string, CitedPath>();
  parseTasks(text).forEach((task, index) => {
    const spans = [...task.text.matchAll(/`([^`]+)`/g)];
    if (task.command) spans.pop();
    const masked = task.text.replace(/`[^`]*`/g, (span) => " ".repeat(span.length));
    const candidates = [
      ...spans.map((span) => ({ raw: span[1], at: span.index })),
      ...[...masked.matchAll(BARE_PATH)].map((m) => ({ raw: m[0], at: m.index })),
    ].sort((a, b) => a.at - b.at);
    const creates = CREATES_ANYWHERE.test(task.text);
    for (const { raw, at } of candidates) {
      const path = raw.replace(/^(?:\.\/)+/, "").replace(LINE_REF, "");
      if (path.startsWith("/") || /[\s:*?<>{}$#]/.test(path) || !PATH_LIKE.test(path)) continue;
      const before = task.text.slice(0, at).replace(/`[^`]*`/g, "X");
      const createdHere = CREATES_BEFORE.test(before) || (creates && TEST_FILE.test(path));
      if (!seen.has(path)) seen.set(path, { path, task: index + 1, createdHere });
    }
  });
  return [...seen.values()];
}

export type Finding = { label: "CRIT" | "IMPT"; text: string };
export type ReviewPass = {
  n: number;
  body: string;
  findings: Finding[];
  /** Lines that look like findings but are not `[CRIT]`/`[IMPT]` bullets (`- CRIT: …`, `- naming`). */
  unlabelled: string[];
  /** The pass has a line that is exactly "No findings." */
  saysNone: boolean;
};

const PASS_HEADING = /^##\s+Pass\s+(\d+)\b/i;

/** True when `review.md` splits into `## Pass <n>` blocks. */
export const hasPassHeadings = (text: string) => text.split(/\r?\n/).some((l) => PASS_HEADING.test(l));

/**
 * Splits `review.md` into its `## Pass <n>` blocks and collects their `[CRIT]`/`[IMPT]` lines.
 * Under a `### Findings` heading, every bullet must be labelled; elsewhere, a bullet that names
 * CRIT or IMPT without the bracketed label is reported as unlabelled too. An indented line under a
 * finding (« ␣␣- Fix: … », « ␣␣Not fixed: … ») belongs to that finding. A non-empty file
 * without any `## Pass` heading is one review (`n: 1`), whose findings sit under a `Findings`
 * heading of level 2 or 3.
 */
export function parseReview(text: string): ReviewPass[] {
  const single = !hasPassHeadings(text) && text.trim().length > 0;
  const passes: ReviewPass[] = [];
  let current: ReviewPass | null = single ? { n: 1, body: "", findings: [], unlabelled: [], saysNone: false } : null;
  if (current) passes.push(current);
  let inFindings = false;
  // The last non-blank line was a finding or one of its indented lines.
  let underFinding = false;
  for (const line of text.split(/\r?\n/)) {
    const heading = PASS_HEADING.exec(line);
    if (heading) {
      current = { n: Number(heading[1]), body: "", findings: [], unlabelled: [], saysNone: false };
      passes.push(current);
      inFindings = false;
      continue;
    }
    if (!single && /^##\s/.test(line)) {
      current = null;
      continue;
    }
    if (!current) continue;
    current.body += `${line}\n`;
    if (single ? /^#{1,3}\s/.test(line) : /^###\s/.test(line)) {
      inFindings = /^#{2,3}\s+Findings\b/i.test(line);
      underFinding = false;
      continue;
    }
    if (/^\s*(?:[-*]\s+)?\**No findings\.?\**\s*$/i.test(line)) {
      current.saysNone = true;
      continue;
    }
    if (!line.trim()) continue;
    const finding = /^\s*(?:(?:[-*]|\d+\.)\s+)?\*{0,2}\[(CRIT|IMPT)\]\*{0,2}\s*(.*)$/.exec(line);
    const indented = /^(?: {2,}|\t)\S/.test(line);
    if (finding) {
      current.findings.push({ label: finding[1] as Finding["label"], text: finding[2] });
      underFinding = true;
      continue;
    }
    if (underFinding && indented) continue;
    underFinding = false;
    // Outside `### Findings`, only a bullet that starts like a finding (« - CRIT: … ») is one: a
    // summary line (« - Pass 1: 2 findings (0 CRIT, 2 IMPT) ») is not.
    // After « No findings. », a status bullet (« - Result: clean. ») is not a finding.
    if (/^\s*(?:[-*]|\d+\.)\s+\S/.test(line) && ((inFindings && !current.saysNone) || /^\s*(?:[-*]|\d+\.)\s+[*_`]*(CRIT|IMPT)\b/i.test(line))) current.unlabelled.push(line.trim());
  }
  return passes;
}

const unwrap = (text: string) => text.replace(/^[*`_]+|[*`_]+$/g, "");

/**
 * The `OK`/`KO` verdict given to a scenario title in a review pass, if any. The title must fill a
 * table cell exactly (`| <title> | OK |`; the verdict is the first later cell that starts with
 * `OK` or `KO`, so `✅ OK`, `KO (missing test)` and a Notes column after it work) or start a list
 * item followed by a separator (`- <title>: OK`, `- **<title>** — KO`).
 */
export function scenarioVerdict(passBody: string, title: string): "OK" | "KO" | null {
  for (const line of passBody.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("|")) {
      const cells = trimmed.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      if (cells.length < 2 || unwrap(cells[0]) !== title) continue;
      const verdict = cells.slice(1).map((c) => /^\W*(OK|KO)\b/.exec(c)).find(Boolean);
      if (verdict) return verdict[1] as "OK" | "KO";
      continue;
    }
    const item = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(trimmed)?.[1]?.replace(/^[*`_]+/, "");
    // The verdict first: « - OK — <title> », « - **KO**: <title> ».
    const first = item && /^[^\w\s]*\s*(OK|KO)\b[*`_]*\s*[:|—–-]\s*(.*)$/.exec(item);
    if (first && unwrap(first[2].trim().replace(/[.;]$/, "")) === title) return first[1] as "OK" | "KO";
    if (!item?.startsWith(title)) continue;
    const verdict = /^[*`_]*\s*[:|—–-]\s*[^\w\s]*\s*(OK|KO)\b/.exec(item.slice(title.length));
    if (verdict) return verdict[1] as "OK" | "KO";
  }
  return null;
}

/**
 * True when a finding names a file that `exists` accepts: a path with a folder (`src/x.ts:3`) or
 * a bare `file.ext:line`. Line references are dropped before the lookup.
 */
export function citesFile(finding: string, exists: (path: string) => boolean = () => true): boolean {
  const candidates = finding.match(/(?:[\w.@-]+\/)+[\w.@-]+\.\w+|\b[\w.-]+\.(?:ts|tsx|js|json|md|ya?ml):\d+/g) ?? [];
  return candidates.some((c) => exists(c.replace(/^(?:\.\/)+/, "").replace(LINE_REF, "")));
}
