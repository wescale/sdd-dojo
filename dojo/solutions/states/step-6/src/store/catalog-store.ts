import { readFileSync } from "node:fs";
import type { Deploy, NewDeploy } from "../domain/deploy";
import type { Service } from "../domain/service";
import type { Environment } from "../lib/env";

export interface Seed {
  services: Service[];
  deploys: Deploy[];
}

export function loadDefaultSeed(): Seed {
  return JSON.parse(readFileSync(new URL("./seed.json", import.meta.url), "utf8"));
}

/** In-memory store. Each instance owns a private copy of its seed. */
export class CatalogStore {
  private readonly services: Service[];
  private readonly deploys: Deploy[];
  private sequence: number;

  constructor(seed: Seed) {
    this.services = structuredClone(seed.services);
    this.deploys = structuredClone(seed.deploys);
    this.sequence = this.deploys.length;
  }

  listServices(): Service[] {
    return this.services;
  }

  getService(id: string): Service | undefined {
    return this.services.find((service) => service.id === id);
  }

  setCurrentVersion(serviceId: string, version: string): void {
    const service = this.getService(serviceId);
    if (service) service.currentVersion = version;
  }

  listDeploys(): Deploy[] {
    return this.deploys;
  }

  /** Newest first by `deployedAt`; on a tie, the most recently recorded first. */
  listDeploysByEnvironment(environment: Environment, limit: number): Deploy[] {
    return this.deploys
      .map((deploy, index) => ({ deploy, index, time: Date.parse(deploy.deployedAt) }))
      .filter(({ deploy }) => deploy.environment === environment)
      .sort((a, b) => b.time - a.time || b.index - a.index)
      .slice(0, limit)
      .map(({ deploy }) => deploy);
  }

  /**
   * Deploys of one service with `from <= deployedAt <= to` (instants in ms, each bound optional),
   * newest first by `deployedAt`; on a tie, the most recently recorded first. `limit` applies
   * after filtering.
   */
  listDeploysByService(
    serviceId: string,
    range: { from?: number; to?: number },
    limit: number,
  ): Deploy[] {
    const { from = -Infinity, to = Infinity } = range;
    return this.deploys
      .map((deploy, index) => ({ deploy, index, time: Date.parse(deploy.deployedAt) }))
      .filter(({ deploy, time }) => deploy.serviceId === serviceId && time >= from && time <= to)
      .sort((a, b) => b.time - a.time || b.index - a.index)
      .slice(0, limit)
      .map(({ deploy }) => deploy);
  }

  getDeploy(id: string): Deploy | undefined {
    return this.deploys.find((deploy) => deploy.id === id);
  }

  addDeploy(input: NewDeploy): Deploy {
    const deploy = { id: this.nextId(), ...input };
    this.deploys.push(deploy);
    return deploy;
  }

  private nextId(): string {
    let id: string;
    do {
      this.sequence += 1;
      id = `dep-${String(this.sequence).padStart(3, "0")}`;
    } while (this.getDeploy(id));
    return id;
  }
}
