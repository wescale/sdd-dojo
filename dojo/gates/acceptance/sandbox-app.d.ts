// The contract the suites rely on: `buildApp()` exported by the sandbox's `src/app.ts`.
declare module "@sandbox/app" {
  import type { RequestListener } from "node:http";

  export interface Seed {
    services: { id: string; name: string; team: string; currentVersion: string }[];
    deploys: { id: string; serviceId: string; environment: string; version: string; deployedAt: string }[];
  }

  export function buildApp(options?: { seed?: Seed; now?: () => Date }): RequestListener;
}
