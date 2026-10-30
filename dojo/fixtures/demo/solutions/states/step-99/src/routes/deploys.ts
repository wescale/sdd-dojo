import { Router } from "express";
import { ENVIRONMENTS, isEnvironment } from "../lib/env";
import { invalidRequest, notFound } from "../lib/http-error";
import { compareVersions, parseVersion } from "../lib/version";
import type { CatalogStore } from "../store/catalog-store";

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

  return router;
}
