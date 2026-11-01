// The session extract (design D1–D4 of add-session-evidence): what the participant typed, ran and
// answered in the Claude Code sessions of the sandbox, for the judge only. Best effort: it never
// throws, and any surprise in the (internal) session format becomes « no session: <reason> ».
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";

export type ExtractInput = {
  sandbox: string;
  /** `<prefix>-<skill>`, e.g. `dp-implement`. */
  skill: string;
  /** ISO start of the window; every message is kept without it. */
  since?: string;
  /** The Claude config folder: `$CLAUDE_CONFIG_DIR`, else `~/.claude`. */
  configDir?: string;
  env?: NodeJS.ProcessEnv;
  /** Bounds (tests narrow them). */
  maxMessage?: number;
  maxTotal?: number;
  maxFileBytes?: number;
};

export type Extract = { text: string; sessions: number; messages: number; reason?: string };

export const MAX_MESSAGE = 4_000;
export const MAX_TOTAL = 24_000;
export const MAX_FILE_BYTES = 20 * 1024 * 1024;
const PREFIX_CHARS = 100;

/** Built-in commands dropped when they have no arguments. */
const BUILTINS = new Set(
  "exit clear model compact help resume config cost status login logout permissions memory context rewind init ide doctor agents mcp hooks plugin plugins theme vim usage export release-notes fast effort rename add-dir bug feedback upgrade terminal-setup statusline output-style privacy-settings todos tasks"
    .split(" "),
);

const DROPPED_PREFIXES = ["<local-command-", "<system-reminder>", "[Request interrupted", "Another Claude session sent a message"];

type Message = { at: string; line: string };
type Session = { id: string; versions: Set<string>; messages: Message[] };

/** The folder name Claude Code uses for a working folder: every non-alphanumeric character becomes `-`. */
export const encodeProjectDir = (path: string) => path.replace(/[^A-Za-z0-9]/g, "-");

function realSandbox(sandbox: string): string {
  try {
    return realpathSync(sandbox);
  } catch {
    // A sandbox removed since (reset): its sessions are still filed under its path.
    return resolve(sandbox);
  }
}

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);
const hhmm = (iso: string) => iso.slice(11, 16);
const indent = (text: string) => text.replace(/\n/g, "\n  ");

function commandOf(text: string): string | null {
  const name = /<command-name>\s*\/?([^<\s]+)\s*<\/command-name>/.exec(text)?.[1];
  if (!name) return null;
  const args = (/<command-args>([\s\S]*?)<\/command-args>/.exec(text)?.[1] ?? "").trim();
  if (!args && BUILTINS.has(name)) return "";
  return `command: /${name}${args ? ` ${args}` : ""}`;
}

type Option = { label?: unknown; description?: unknown };
type Question = { question?: unknown; options?: unknown };

function answerLines(result: { questions?: unknown; answers?: unknown }): string[] {
  const questions = Array.isArray(result.questions) ? (result.questions as Question[]) : [];
  return Object.entries(result.answers as Record<string, unknown>).map(([question, answer]) => {
    const text = String(answer);
    const options = ((questions.find((q) => q.question === question)?.options as Option[] | undefined) ?? []).filter((o) => typeof o?.label === "string");
    const picked = options.find((o) => o.label === text);
    if (!picked) return `answer (free text): « ${question} » → « ${text} »`;
    const others = options.filter((o) => o !== picked).map((o) => `« ${o.label} »`);
    const description = typeof picked.description === "string" && picked.description ? ` (${picked.description})` : "";
    return `answer (picked): « ${question} » → « ${text} »${description} ; ${others.length ? `other options: ${others.join(", ")}` : "no other option"}`;
  });
}

const toolText = (block: { content?: unknown }): string =>
  typeof block.content === "string" ? block.content : Array.isArray(block.content) ? block.content.map((c: { text?: unknown }) => (typeof c?.text === "string" ? c.text : "")).join("") : "";

/** The participant's words in one event, as extract lines (D3). Empty when the event is not theirs. */
export function participantLines(event: Record<string, any>): string[] {
  if (event.type !== "user" || event.isMeta || event.isSidechain) return [];
  if (event.origin?.kind === "peer" || event.origin?.kind === "system" || event.promptSource === "system") return [];
  const content = event.message?.content;
  if (typeof content === "string") {
    const text = content.trim();
    if (!text || DROPPED_PREFIXES.some((p) => text.startsWith(p))) return [];
    const command = commandOf(text);
    if (command !== null) return command ? [command] : [];
    return [`typed: ${text}`];
  }
  if (!Array.isArray(content)) return [];
  const result = event.toolUseResult;
  if (result && typeof result === "object" && result.answers && typeof result.answers === "object") return answerLines(result);
  const lines: string[] = [];
  for (const block of content) {
    if (block?.type !== "tool_result") continue;
    const text = toolText(block);
    if (text.startsWith("The user answered")) lines.push(`answer: ${text}`);
    else if (block.is_error) {
      // A refused question: what the participant said instead is their own words.
      const said = /the user said:\s*([\s\S]+)$/.exec(text)?.[1]?.trim();
      if (said) lines.push(`answer (free text): « ${said} »`);
    }
  }
  return lines;
}

/** The session files of the sandbox (D1): the exact folder, else folders sharing its first 100 characters. */
function sessionFiles(projects: string, sandbox: string): { files: string[]; filterCwd: boolean } | null {
  const name = encodeProjectDir(sandbox);
  const exact = join(projects, name);
  const jsonl = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".jsonl")).map((f) => join(dir, f));
  if (existsSync(exact)) return { files: jsonl(exact), filterCwd: false };
  if (!existsSync(projects)) return null;
  const dirs = readdirSync(projects).filter((d) => d !== name && d.startsWith(name.slice(0, PREFIX_CHARS)));
  if (!dirs.length) return null;
  return { files: dirs.flatMap((d) => jsonl(join(projects, d))), filterCwd: true };
}

type FileResult = { kind: "unrelated" } | { kind: "unknown" } | { kind: "session"; session: Session };

function readSession(file: string, input: ExtractInput, sandbox: string, filterCwd: boolean, maxFileBytes: number): FileResult {
  if (statSync(file).size > maxFileBytes) throw new Error("too large");
  const raw = readFileSync(file, "utf8");
  if (!raw.includes(input.skill)) return { kind: "unrelated" };
  const id = file.replace(/^.*\//, "").replace(/\.jsonl$/, "");
  const session: Session = { id, versions: new Set(), messages: [] };
  let known = 0;
  const since = input.since ? Date.parse(input.since) : NaN;
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    let event: Record<string, any>;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (!event || typeof event !== "object" || typeof event.type !== "string" || typeof event.timestamp !== "string") continue;
    known++;
    if (filterCwd) {
      const rel = typeof event.cwd === "string" ? relative(sandbox, event.cwd) : "..";
      if (rel.startsWith("..")) continue;
    }
    const lines = participantLines(event);
    if (!lines.length) continue;
    if (!Number.isNaN(since) && Date.parse(event.timestamp) < since) continue;
    if (typeof event.version === "string") session.versions.add(event.version);
    for (const l of lines) session.messages.push({ at: event.timestamp, line: l });
  }
  if (!known) return { kind: "unknown" };
  return { kind: "session", session };
}

const none = (reason: string): Extract => ({ text: `no session: ${reason}`, sessions: 0, messages: 0, reason });

/** The extract for one skill (D4). Never throws. */
export function extractSessions(input: ExtractInput): Extract {
  try {
    const env = input.env ?? process.env;
    if (env.DOJO_SESSIONS === "off") return none("disabled");
    const maxMessage = input.maxMessage ?? MAX_MESSAGE;
    const maxTotal = input.maxTotal ?? MAX_TOTAL;
    const configDir = input.configDir ?? env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");
    const sandbox = realSandbox(input.sandbox);
    const found = sessionFiles(join(configDir, "projects"), sandbox);
    if (!found) return none(`no folder for ${sandbox}`);

    const sessions: Session[] = [];
    let unknown = 0;
    let skipped = 0;
    for (const file of found.files) {
      try {
        const r = readSession(file, input, sandbox, found.filterCwd, input.maxFileBytes ?? MAX_FILE_BYTES);
        if (r.kind === "unknown") unknown++;
        else if (r.kind === "session" && r.session.messages.length) sessions.push(r.session);
      } catch {
        skipped++;
      }
    }
    const window = input.since ? ` since ${input.since}` : "";
    if (!sessions.length) {
      if (unknown) return none(`unknown format in ${unknown} session(s)`);
      if (skipped) return none(`${skipped} session(s) skipped: unreadable`);
      return none(`no session mentions ${input.skill}${window}`);
    }

    // Oldest sessions first; the bound drops the oldest messages first.
    sessions.sort((a, b) => a.messages[0].at.localeCompare(b.messages[0].at));
    for (const s of sessions) for (const m of s.messages) m.line = cut(m.line, maxMessage);
    const all = sessions.flatMap((s) => s.messages);
    let total = all.reduce((n, m) => n + m.line.length + 9, 0);
    const dropped = new Set<Message>();
    for (const m of all) {
      if (total <= maxTotal) break;
      dropped.add(m);
      total -= m.line.length + 9;
    }

    const versions = [...new Set(sessions.flatMap((s) => [...s.versions]))].sort();
    const out = [`sessions of ${input.skill} in ${sandbox}${window}: ${sessions.length}${versions.length ? ` (claude ${versions.join(", ")})` : ""}`];
    if (skipped) out.push(`(${skipped} session(s) skipped: unreadable)`);
    if (dropped.size) out.push(`(${dropped.size} older message(s) left out)`);
    for (const s of sessions) {
      const kept = s.messages.filter((m) => !dropped.has(m));
      if (!kept.length) continue;
      const first = kept[0].at;
      const last = kept[kept.length - 1].at;
      out.push("", `## session ${s.id.slice(0, 8)} · ${first.slice(0, 10)} ${hhmm(first)}–${hhmm(last)} UTC`);
      for (const m of kept) out.push(`[${hhmm(m.at)}] ${indent(m.line)}`);
    }
    return { text: out.join("\n"), sessions: sessions.length, messages: all.length - dropped.size };
  } catch (err) {
    return none(`error ${err instanceof Error ? err.message : String(err)}`.split("\n")[0]);
  }
}
