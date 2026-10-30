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

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-](\d{2}):(\d{2})))?$/;

/**
 * Strict ISO-8601 bound: `YYYY-MM-DD` or `YYYY-MM-DDTHH:MM:SS[.fff]` with `Z` or `±HH:MM`.
 * Returns the instant in ms, or `undefined` when absent. A date-only `to` ends its day
 * (`T23:59:59.999Z`); a date-only `from` starts it (`T00:00:00Z`).
 */
function parseDateParam(name: "from" | "to", raw: unknown): number | undefined {
  if (raw === undefined) return undefined;
  const invalid = () => invalidRequest(`${name} must be an ISO-8601 date`);
  const match = typeof raw === "string" ? ISO_DATE.exec(raw) : null;
  if (!match) throw invalid();

  const [, year, month, day, hours, minutes, seconds, offsetHours, offsetMinutes] = match;
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  const calendar = new Date(0);
  calendar.setUTCFullYear(y, m - 1, d);
  if (calendar.getUTCFullYear() !== y || calendar.getUTCMonth() !== m - 1 || calendar.getUTCDate() !== d) {
    throw invalid();
  }

  if (hours === undefined) {
    const start = calendar.getTime();
    return name === "to" ? start + DAY_MS - 1 : start;
  }
  if (
    Number(hours) > 23 || Number(minutes) > 59 || Number(seconds) > 59 ||
    (offsetHours !== undefined && (Number(offsetHours) > 23 || Number(offsetMinutes) > 59))
  ) {
    throw invalid();
  }
  const instant = Date.parse(raw as string);
  if (Number.isNaN(instant)) throw invalid();
  return instant;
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

  router.get("/services/:id/deploys", (req, res) => {
    const { id } = req.params;
    if (!store.getService(id)) throw notFound(`Service "${id}" not found`);
    const from = parseDateParam("from", req.query.from);
    const to = parseDateParam("to", req.query.to);
    if (from !== undefined && to !== undefined && from > to) {
      throw invalidRequest("from must not be after to");
    }
    const limit = parseListLimit(req.query.limit);
    res.json(store.listDeploysByService(id, { from, to }, limit));
  });

  return router;
}
