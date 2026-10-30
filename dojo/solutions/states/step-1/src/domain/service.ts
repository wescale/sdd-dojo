export interface Service {
  id: string;
  name: string;
  team: string;
  /** Version currently running in production. */
  currentVersion: string;
}
