// The contract between a step's gate module and the runner (design D3, spec dojo-gates).

/** One blocking check. `msg` is French and says what is there or what is missing. */
export type Check = { id: string; ok: boolean; msg: string };

export type GateContext = { sandbox: string; prefix: string };

/** `gates/NN.ts` exports `gate`, which inspects the sandbox without running the participant's skill. */
export type GateModule = { gate: (ctx: GateContext) => Check[] | Promise<Check[]> };

export type GateResult = { step: number; verdict: "PASS" | "FAIL"; checks: Check[] };
export type GateError = { error: string };
