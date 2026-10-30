import { Router } from "express";
import { ENVIRONMENTS, isEnvironment } from "../lib/env";
import { invalidRequest, notFound } from "../lib/http-error";
import { compareVersions, parseVersion } from "../lib/version";
import type { CatalogStore } from "../store/catalog-store";

const DEFAULT_LIST_LIMIT = 10;
const MAX_LIST_LIMIT = 50;

/** Only the canonical decimal form of an integer in 1–MAX_LIST_LIMIT; never clamped. */
function parseListLimit(raw: unknown): number {
  if (raw === undefined) return DEFAULT_LIST_LIMIT;
  const limit = typeof raw === "string" && /^[1-9][0-9]*$/.test(raw) ? Number(raw) : NaN;
  if (!(limit <= MAX_LIST_LIMIT)) {
    throw invalidRequest(`limit must be an integer between 1 and ${MAX_LIST_LIMIT}`);
  }
  return limit;
}

export function deploysRouter(store: CatalogStore, now: () => Date): Router {
  const router = Router();

  router.post("/deploys", (req, res) => {
    const { serviceId, environment, version } = req.body ?? {};
    if (typeof serviceId !== "string" || serviceId === "") {
      throw invalidRequest("serviceId is required");
    }
    if (!isEnvironment(environment)) {
      throw invalidRequest(`environment must be one of: ${ENVIRONMENTS.join(", ")}`);
    }
    if (!parseVersion(version)) {
      throw invalidRequest("version must be MAJOR.MINOR.PATCH");
    }

    const service = store.getService(serviceId);
    if (!service) throw notFound(`Service "${serviceId}" not found`);

    const isProduction = environment === "production";
    if (isProduction && compareVersions(version, service.currentVersion) < 0) {
      throw invalidRequest(
        `Cannot downgrade ${service.id} in production from ${service.currentVersion} to ${version}`,
      );
    }

    const deploy = store.addDeploy({
      serviceId,
      environment,
      version,
      deployedAt: now().toISOString(),
    });
    if (isProduction) store.setCurrentVersion(serviceId, version);
    res.status(201).json(deploy);
  });

  router.get("/deploys/:id", (req, res) => {
    const deploy = store.getDeploy(req.params.id);
    if (!deploy) throw notFound(`Deploy "${req.params.id}" not found`);
    res.json(deploy);
  });

  router.get("/environments/:env/deploys", (req, res) => {
    const { env } = req.params;
    if (!isEnvironment(env)) throw notFound(`Environment "${env}" not found`);
    res.json(store.listDeploysByEnvironment(env, parseListLimit(req.query.limit)));
  });

  return router;
}
