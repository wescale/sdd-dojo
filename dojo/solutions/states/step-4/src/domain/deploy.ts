import type { Environment } from "../lib/env";

export interface Deploy {
  id: string;
  serviceId: string;
  environment: Environment;
  version: string;
  /** ISO-8601 timestamp. */
  deployedAt: string;
}

export type NewDeploy = Omit<Deploy, "id">;
