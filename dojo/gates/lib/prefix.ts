// The factory prefix (design D4): the participant's skills are named `<prefix>-plan`, …

/** Why a prefix is refused, in French, or null when it is valid. */
export function prefixProblem(prefix: string): string | null {
  if (!/^[a-z][a-z0-9]{1,5}$/.test(prefix)) return `« ${prefix} » : 2 à 6 lettres minuscules ou chiffres, en commençant par une lettre`;
  if (prefix === "ref") return "« ref » est réservé à la solution de référence";
  return null;
}
