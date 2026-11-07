import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadSteps } from "../tools/content";
import { brokenEvals, DEFAULT_EXPECT, stepLevels, dojoDir, expectedStars, expectedText, exitCode, insideRepo, levelsOf, loadStepEvals, makeReport, makeSandbox, table, type EvalResult } from "./lib";
import { buildPrompt, buildsAt, installDrafts, installedSkills } from "./run";

const result = (ok: boolean, extra: Partial<EvalResult> = {}): EvalResult => ({ kind: "broken", name: "x", expected: "FAIL a", actual: ok ? "FAIL a" : "PASS", ok, ms: 1200, ...extra });

describe("report", () => {
  it("is green only when every expectation is met", () => {
    expect(makeReport(99, "fixtures/demo", "2.1", "t", [result(true), result(true)]).ok).toBe(true);
    const red = makeReport(99, "fixtures/demo", "2.1", "t", [result(true), result(false)]);
    expect(red.ok).toBe(false);
    expect(exitCode(red)).toBe(1);
    expect(exitCode(makeReport(99, "x", "2.1", "t", []))).toBe(1);
  });

  it("prints one row per eval with the judge's three stars", () => {
    const text = table(makeReport(99, "fixtures/demo", "2.1", "t", [
      result(true),
      { kind: "judge", name: "3× same sandbox", expected: "same stars", actual: "disagree", ok: false, stars: [2, 2, 1], ms: 90000 },
      { kind: "participant", name: "seed", expected: "FAIL", actual: "FAIL risques", ok: true, skillCreator: true, ms: 60000, detail: "sessions: 2" },
    ]));
    expect(text).toContain("disagree (⭐⭐ · ⭐⭐ · ⭐)");
    expect(text).toMatch(/✓ +participant +seed +FAIL +FAIL risques +skill-creator +60s +sessions: 2/);
    expect(text).toContain("1 expectation(s) failed.");
  });
});

describe("sandboxes", () => {
  it("are created outside the repository", () => {
    const sandbox = makeSandbox({ base: "template" }, "fixtures/demo", "test");
    expect(insideRepo(sandbox)).toBe(false);
    expect(insideRepo(join(dojoDir, "fixtures"))).toBe(true);
    expect(insideRepo(mkdtempSync(join(tmpdir(), "x-")))).toBe(false);
  });
});

describe("drafted skills", () => {
  const skill = (dir: string, name: string, body: string) => {
    mkdirSync(join(dir, name), { recursive: true });
    writeFileSync(join(dir, name, "SKILL.md"), `---\nname: ${name}\n---\n${body}\n`);
  };
  const read = (sandbox: string, name: string) => readFileSync(join(sandbox, ".claude/skills", name, "SKILL.md"), "utf8");

  it("installs every drafted folder, another skill replacing the base's one", () => {
    const sandbox = mkdtempSync(join(tmpdir(), "drafts-"));
    skill(join(sandbox, ".claude/skills"), "ev-plan", "old plan");
    skill(join(sandbox, ".claude/skills"), "ev-review", "review");
    skill(join(sandbox, "skill-draft"), "ev-archive", "archive");
    skill(join(sandbox, "skill-draft"), "ev-plan", "reads .sdd/specs/");
    installDrafts(sandbox, { skill: "archive" });
    expect(read(sandbox, "ev-archive")).toContain("archive");
    expect(read(sandbox, "ev-plan")).toContain("reads .sdd/specs/");
    expect(read(sandbox, "ev-review")).toContain("review");
    expect(existsSync(join(sandbox, "skill-draft"))).toBe(false);
  });

  it("keeps the step's own skill when it is already installed, as before", () => {
    const sandbox = mkdtempSync(join(tmpdir(), "drafts-"));
    skill(join(sandbox, ".claude/skills"), "ev-archive", "written by skill-creator");
    skill(join(sandbox, "skill-draft"), "ev-archive", "drafted");
    installDrafts(sandbox, { skill: "archive" });
    expect(read(sandbox, "ev-archive")).toContain("written by skill-creator");
  });

  it("replaces the step's own skill when the base already held it (step 5 improves ev-plan)", () => {
    const sandbox = mkdtempSync(join(tmpdir(), "drafts-"));
    skill(join(sandbox, ".claude/skills"), "ev-plan", "step 1 plan");
    const base = installedSkills(sandbox);
    skill(join(sandbox, "skill-draft"), "ev-plan", "dispatches ev-blindspot");
    installDrafts(sandbox, { skill: "plan" }, base);
    expect(read(sandbox, "ev-plan")).toContain("dispatches ev-blindspot");
  });

  it("keeps the step's own skill at steps 1 to 4, where the base did not hold it", () => {
    const sandbox = mkdtempSync(join(tmpdir(), "drafts-"));
    const base = installedSkills(sandbox);
    skill(join(sandbox, ".claude/skills"), "ev-plan", "written by skill-creator");
    skill(join(sandbox, "skill-draft"), "ev-plan", "drafted");
    installDrafts(sandbox, { skill: "plan" }, base);
    expect(read(sandbox, "ev-plan")).toContain("written by skill-creator");
  });

  it("installs a drafted agent under .claude/agents/", () => {
    const sandbox = mkdtempSync(join(tmpdir(), "drafts-"));
    skill(join(sandbox, "skill-draft"), "ev-plan", "dispatches ev-blindspot");
    mkdirSync(join(sandbox, "skill-draft/agents"), { recursive: true });
    writeFileSync(join(sandbox, "skill-draft/agents/ev-blindspot.md"), "---\nname: ev-blindspot\n---\nWhat would surprise?\n");
    installDrafts(sandbox, { skill: "plan" }, ["ev-plan"]);
    expect(readFileSync(join(sandbox, ".claude/agents/ev-blindspot.md"), "utf8")).toContain("What would surprise?");
    expect(existsSync(join(sandbox, "skill-draft"))).toBe(false);
  });

  it("tells the build where an agent file goes", () => {
    const step = loadSteps(".").find((s) => s.step === 5)!;
    expect(buildPrompt(step, "improve", { ownRule: "" })).toContain("skill-draft/agents/<name>.md");
  });

  it("runs the step's prepare hook on the base, before the freeze", () => {
    const sandbox = makeSandbox({ base: "template", prepare: (s) => writeFileSync(join(s, "prepared.txt"), "x\n") }, "fixtures/demo", "prepare");
    expect(existsSync(join(sandbox, "prepared.txt"))).toBe(true);
  });
});

describe("demo evals", () => {
  it("fail every broken copy of the demo state on the named check", async () => {
    const results = await brokenEvals(99, await loadStepEvals(99), "fixtures/demo");
    expect(results.length).toBeGreaterThanOrEqual(4);
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });

  it("build participant prompts at three levels from the brief", async () => {
    const input = await loadStepEvals(99);
    const step = loadSteps("fixtures/demo")[0];
    const seed = buildPrompt(step, "seed", input);
    expect(seed).toContain('un skill nommé "ev-note"');
    expect(seed).not.toContain("Mes ajouts");
    expect(seed).not.toContain("Risques");
    const contract = buildPrompt(step, "contract", input);
    expect(contract).toContain("Mes ajouts :\nObjectif : `ev-note` résume un ticket dans une note sur disque.\n- `SKILL.md` : frontmatter avec `name` et `description`");
    expect(contract).toContain("- une section `## Risques` liste au moins 2 risques");
    expect(contract).not.toContain("Questions ouvertes");
    expect(buildPrompt(step, "own", input)).toContain("Questions ouvertes");
    expect(seed).toContain("Write the skill folder to skill-draft/ev-note/");
  });
});

describe("step 1 evals", () => {
  it("fail every broken copy of the step 1 state on the named check", async () => {
    // The gate runs nothing, so the copies need no dependencies: no network, no `npm ci`.
    const results = await brokenEvals(1, { ...(await loadStepEvals(1)), install: false }, ".");
    expect(results).toHaveLength(12);
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });

  it("build a seed prompt that leaves the whole contract to the participant", async () => {
    const input = await loadStepEvals(1);
    const step = loadSteps(".").find((s) => s.step === 1)!;
    const seed = buildPrompt(step, "seed", input);
    expect(seed).toContain('un skill nommé "ev-plan"');
    for (const word of ["Needs your call", "OPEN", "DECIDED", "Domain", "WHEN", "THEN", "Scenario", "commande", "backtick", "chemin", "blind", "angle"]) {
      expect(seed.split("You are running without")[0]).not.toContain(word);
    }
    expect(buildPrompt(step, "contract", input)).toContain("- `proposal.md` : `## Needs your call`, points `[OPEN]` ou `[DECIDED]`");
    expect(buildPrompt(step, "own", input)).toContain("l'alternative écartée");
    expect(levelsOf(step)).toEqual(["seed", "contract", "own"]);
  });
});

describe("levels and expectations", () => {
  it("default to FAIL, ⭐ or ⭐⭐, ⭐⭐ and ⭐⭐⭐, narrowed per step", () => {
    expect(DEFAULT_EXPECT).toEqual({ seed: [0], contract: [1, 2], improve: [2], pasted: [2], own: [3] });
    expect(expectedStars({}, "contract")).toEqual([1, 2]);
    expect(expectedStars({ expect: { contract: [1] } }, "contract")).toEqual([1]);
    expect(expectedStars({ expect: { contract: [1] } }, "own")).toEqual([3]);
    expect(expectedText([0])).toBe("FAIL");
    expect(expectedText([1, 2])).toBe("⭐ or ⭐⭐");
  });
});

describe("step 2 prompts", () => {
  const step = loadSteps(".").find((s) => s.step === 2)!;
  const input = { ownRule: "Chaque fichier de src/ modifié a au moins 90 % de lignes couvertes." };
  const before = (text: string) => text.split("You are running without")[0];
  const TWO = "Pour ⭐⭐, rends-le fiable";
  const THREE = "Pour ⭐⭐⭐, rends-le à toi";

  it("play step 2 at five levels, pasted expected at ⭐⭐", () => {
    expect(levelsOf(step)).toEqual(["seed", "contract", "improve", "pasted", "own"]);
    expect(DEFAULT_EXPECT.pasted).toEqual([2]);
  });

  it("seed: plan and tasks only, nothing of the contract or the stars", () => {
    const seed = before(buildPrompt(step, "seed", input));
    expect(seed).toContain('un skill nommé "ev-implement"');
    for (const word of ["coch", "[x]", "tests/", "npm test", "acceptation", "commit", "git status", "OPEN", "scénario", "notes.md", "Deviations"]) {
      expect(seed, word).not.toContain(word);
    }
  });

  it("contract: the band Brief verbatim, without the Améliorer texts", () => {
    const contract = before(buildPrompt(step, "contract", input));
    expect(contract).toContain("Mes ajouts :\nObjectif : `ev-implement` réalise le plan de T1 et le commite.\n- `SKILL.md` : `name: ev-implement` et une `description`");
    expect(contract).toContain("- au moins un commit après le plan, et `git status` propre");
    expect(contract).not.toContain("[OPEN]");
    expect(contract).not.toContain(TWO);
  });

  it("improve adds the ⭐⭐ text; own adds the ⭐⭐⭐ text and the own rule", () => {
    const improve = before(buildPrompt(step, "improve", input));
    expect(improve).toContain(TWO);
    expect(improve).toContain("`[OPEN]`, et il liste les questions à trancher ;");
    expect(improve).not.toContain(THREE);
    const own = before(buildPrompt(step, "own", input));
    expect(own.indexOf(TWO)).toBeGreaterThan(own.indexOf("git status"));
    expect(own.indexOf(THREE)).toBeGreaterThan(own.indexOf(TWO));
    expect(own.trimEnd().endsWith(`- ${input.ownRule}`)).toBe(true);
  });

  it("pasted: the Brief and both Améliorer texts verbatim, without the own rule", () => {
    const pasted = before(buildPrompt(step, "pasted", input));
    const own = before(buildPrompt(step, "own", input));
    expect(pasted).toContain("Objectif : `ev-implement` réalise le plan de T1");
    expect(pasted).toContain(TWO);
    expect(pasted).toContain(THREE);
    expect(pasted).toContain("une règle que skill-creator ajoute seul ne compte pas.");
    expect(pasted).not.toContain(input.ownRule);
    expect(own.startsWith(pasted.trimEnd())).toBe(true);
  });
});

describe("run-only levels", () => {
  it("build nothing, and the report says so", async () => {
    const input = await loadStepEvals(5);
    expect(buildsAt(input, "contract")).toBe(false);
    expect(buildsAt(input, "improve")).toBe(true);
    expect(buildsAt({}, "contract")).toBe(true);
    const text = table(makeReport(5, ".", "2.1", "t", [
      { kind: "participant", name: "contract", expected: "⭐", actual: "PASS", ok: true, runOnly: true, stars: [1], ms: 60000 },
    ]));
    expect(text).toMatch(/✓ +participant +contract +⭐ +PASS \(⭐\) +run-only/);
  });

  it("step 5 plays contract, improve and pasted only", async () => {
    const step = loadSteps(".").find((s) => s.step === 5)!;
    expect(stepLevels(step, await loadStepEvals(5))).toEqual(["contract", "improve", "pasted"]);
    expect(stepLevels(step, {})).toEqual(["seed", "contract", "improve", "pasted", "own"]);
  });
});
