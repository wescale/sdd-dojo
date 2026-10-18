// Hidden acceptance suite for backlog/T1.md: GET /environments/:env/deploys.
// Asserts status codes, `error.code`, ids and order only. Never error messages.
import { buildApp, type Seed } from "@sandbox/app";
import request from "supertest";
import { describe, expect, it } from "vitest";

// 13 production deploys, 2 dev, none in staging. Stored out of chronological order on purpose.
const PRODUCTION_TIMES = [
  "2026-02-10T08:00:00Z", "2026-01-03T09:00:00Z", "2026-03-21T10:00:00Z", "2026-01-15T11:00:00Z",
  "2026-03-02T12:00:00Z", "2026-02-27T13:00:00Z", "2026-01-28T14:00:00Z", "2026-03-30T15:00:00Z",
  "2026-02-05T16:00:00Z", "2026-03-11T17:00:00Z", "2026-01-09T18:00:00Z", "2026-02-19T19:00:00Z",
  "2026-03-25T20:00:00Z",
];

function seed(): Seed {
  const production = PRODUCTION_TIMES.map((deployedAt, i) => ({
    id: `prod-${String(i + 1).padStart(2, "0")}`,
    serviceId: i % 2 === 0 ? "alpha" : "beta",
    environment: "production",
    version: `1.${i}.0`,
    deployedAt,
  }));
  return {
    services: [
      { id: "alpha", name: "Alpha", team: "a-team", currentVersion: "1.12.0" },
      { id: "beta", name: "Beta", team: "b-team", currentVersion: "1.11.0" },
    ],
    deploys: [
      { id: "dev-old", serviceId: "alpha", environment: "dev", version: "2.0.0", deployedAt: "2026-01-01T00:00:00Z" },
      ...production.slice(0, 7),
      { id: "dev-new", serviceId: "beta", environment: "dev", version: "2.1.0", deployedAt: "2026-04-01T00:00:00Z" },
      ...production.slice(7),
    ],
  };
}

const newestFirst = (env: string) =>
  seed()
    .deploys.filter((d) => d.environment === env)
    .sort((a, b) => b.deployedAt.localeCompare(a.deployedAt))
    .map((d) => d.id);

const list = (query = "", env = "production") =>
  request(buildApp({ seed: seed() })).get(`/environments/${env}/deploys${query}`);

const ids = (body: { id: string }[]) => body.map((d) => d.id);

describe("T1 — GET /environments/:env/deploys", () => {
  it("returns only that environment's deploys, newest first", async () => {
    const res = await list("?limit=50");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(newestFirst("production"));

    const dev = await list("", "dev");
    expect(dev.status).toBe(200);
    expect(ids(dev.body)).toEqual(["dev-new", "dev-old"]);
  });

  it("returns deploys in the same format as GET /deploys/:id", async () => {
    const res = await list("?limit=1");
    const expected = seed().deploys.find((d) => d.id === newestFirst("production")[0]);
    expect(res.body[0]).toMatchObject(expected!);
  });

  it("returns the 10 newest deploys when no limit is given", async () => {
    const res = await list();
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(newestFirst("production").slice(0, 10));
  });

  it.each([1, 3, 50])("honours limit=%i", async (limit) => {
    const res = await list(`?limit=${limit}`);
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(newestFirst("production").slice(0, limit));
  });

  it.each(["0", "51", "-1", "2.5", "abc"])("rejects limit=%s with 400", async (limit) => {
    const res = await list(`?limit=${limit}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
  });

  it.each(["qa", "Production"])("returns 404 for unknown environment %s", async (env) => {
    const res = await list("", env);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });

  it("returns an empty array for a known environment without deploys", async () => {
    const res = await list("", "staging");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
