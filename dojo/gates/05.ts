// Gate 05, unknowns (add-step-5-unknowns D2): step 1's plan checks, on T2. No blind spot, subagent,
// commit or clean tree is required: the blind spot pass is ⭐⭐ (rubric 05), never checked here.
import { planGate } from "./lib/plan-gate";
import type { Check, GateContext } from "./lib/types";

export const gate = (ctx: GateContext): Check[] => planGate(ctx, "T2");
