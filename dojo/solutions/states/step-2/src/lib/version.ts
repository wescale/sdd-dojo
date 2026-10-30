export type Version = { major: number; minor: number; patch: number };

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** Parses a strict `MAJOR.MINOR.PATCH` string, or returns null. */
export function parseVersion(value: unknown): Version | null {
  if (typeof value !== "string") return null;
  const match = SEMVER.exec(value);
  if (!match) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

/** Returns a negative number if a < b, 0 if equal, a positive number if a > b. */
export function compareVersions(a: string, b: string): number {
  const va = parseVersion(a);
  const vb = parseVersion(b);
  if (!va || !vb) throw new Error(`Cannot compare versions "${a}" and "${b}"`);
  return va.major - vb.major || va.minor - vb.minor || va.patch - vb.patch;
}
