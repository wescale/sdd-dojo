// File walking shared by the gates and the reference checker.
import { existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

/** Where rescue keeps the participant's set-aside files: never part of what a gate inspects. */
export const MINE = ".mine";

/** Every file under `dir`, skipping the names in `skip` and always `.mine/`. */
export function walk(dir: string, skip: string[] = []): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => name !== MINE && !skip.includes(name))
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path, skip) : [path];
    });
}
