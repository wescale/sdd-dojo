import express, { type Express } from "express";
import { errorHandler, notFound } from "./lib/http-error";
import { deploysRouter } from "./routes/deploys";
import { servicesRouter } from "./routes/services";
import { CatalogStore, loadDefaultSeed, type Seed } from "./store/catalog-store";

export type { Seed };

export interface AppOptions {
  /** Initial data. Defaults to the bundled `store/seed.json`. */
  seed?: Seed;
  /** Clock used to timestamp new deploys. Defaults to the system clock. */
  now?: () => Date;
}

/**
 * Builds a fresh app with its own in-memory store.
 *
 * Used by external tooling: keep this signature stable.
 */
export function buildApp(options: AppOptions = {}): Express {
  const store = new CatalogStore(options.seed ?? loadDefaultSeed());
  const now = options.now ?? (() => new Date());

  const app = express();
  app.use(express.json());
  app.use(servicesRouter(store));
  app.use(deploysRouter(store, now));
  app.use((req, _res, next) => next(notFound(`No route for ${req.method} ${req.path}`)));
  app.use(errorHandler);
  return app;
}
