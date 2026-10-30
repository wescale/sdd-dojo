import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { loadDefaultSeed } from "../src/store/catalog-store";

describe("GET /services", () => {
  it("lists every seeded service with its current version", async () => {
    const res = await request(buildApp()).get("/services");

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(loadDefaultSeed().services.length);
    expect(res.body).toContainEqual({
      id: "billing-api",
      name: "Billing API",
      team: "payments",
      currentVersion: "1.4.0",
    });
  });
});

describe("GET /services/:id", () => {
  it("returns a known service", async () => {
    const res = await request(buildApp()).get("/services/billing-api");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: "billing-api", currentVersion: "1.4.0" });
  });

  it("returns 404 with the standard error body for an unknown service", async () => {
    const res = await request(buildApp()).get("/services/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: { code: "not_found", message: expect.any(String) } });
  });
});

describe("unknown routes", () => {
  it("return 404 with the standard error body", async () => {
    const res = await request(buildApp()).get("/nope");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });
});

describe("app instances", () => {
  it("can be built from a caller-provided seed", async () => {
    const seed = {
      services: [{ id: "solo", name: "Solo", team: "core", currentVersion: "0.1.0" }],
      deploys: [],
    };

    const res = await request(buildApp({ seed })).get("/services");

    expect(res.body).toEqual(seed.services);
  });

  it("do not share state", async () => {
    const first = buildApp();
    const created = await request(first)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "production", version: "9.0.0" })
      .expect(201);

    const second = buildApp();
    await request(second).get(`/deploys/${created.body.id}`).expect(404);
    const service = await request(second).get("/services/billing-api");
    expect(service.body.currentVersion).toBe("1.4.0");
  });

  it("do not mutate the seed they were built from", async () => {
    const seed = loadDefaultSeed();
    await request(buildApp({ seed }))
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "production", version: "9.0.0" })
      .expect(201);

    expect(seed.services.find((s) => s.id === "billing-api")?.currentVersion).toBe("1.4.0");
    expect(seed.deploys).toHaveLength(loadDefaultSeed().deploys.length);
  });
});

describe("bundled seed", () => {
  const seed = loadDefaultSeed();

  it("has enough data to exercise list endpoints", () => {
    expect(seed.services.length).toBeGreaterThanOrEqual(4);
    const production = seed.deploys.filter((d) => d.environment === "production");
    expect(production.length).toBeGreaterThan(10);
  });

  it("has distinct deploy ids and timestamps", () => {
    expect(new Set(seed.deploys.map((d) => d.id)).size).toBe(seed.deploys.length);
    expect(new Set(seed.deploys.map((d) => d.deployedAt)).size).toBe(seed.deploys.length);
  });

  it("references only known services", () => {
    const ids = new Set(seed.services.map((s) => s.id));
    expect(seed.deploys.every((d) => ids.has(d.serviceId))).toBe(true);
  });
});
