import { Router } from "express";
import { notFound } from "../lib/http-error";
import type { CatalogStore } from "../store/catalog-store";

export function servicesRouter(store: CatalogStore): Router {
  const router = Router();

  router.get("/services", (_req, res) => {
    res.json(store.listServices());
  });

  router.get("/services/:id", (req, res) => {
    const service = store.getService(req.params.id);
    if (!service) throw notFound(`Service "${req.params.id}" not found`);
    res.json(service);
  });

  return router;
}
