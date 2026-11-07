// Gate 01, plan (design D6, §8.2): the `<p>-plan` skill and the T1 change folder it wrote. The
// checks live in `lib/plan-gate.ts`, shared with gate 05 (T2).
import { planGate } from "./lib/plan-gate";
import type { Check, GateContext } from "./lib/types";

export const gate = (ctx: GateContext): Check[] => planGate(ctx, "T1");
