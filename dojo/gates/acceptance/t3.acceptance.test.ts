// Hidden acceptance suite for backlog/T3.md: GET /services/:id/deploys?from=&to=.
// T3 defers sort order, limit and errors to the T1 conventions, so those are checked too.
// Asserts status codes, `error.code`, ids and order only. Never error messages.
import { buildApp, type Seed } from "@sandbox/app";
import request from "supertest";
import { describe, expect, it } from "vitest";

// 12 deploys of "alpha" across all environments, stored out of order, interleaved with "beta".
const ALPHA = [
  ["a01", "production", "2026-03-10T10:00:00Z"],
  ["a02", "dev", "2026-01-05T10:00:00Z"],
  ["a03", "staging", "2026-02-14T10:00:00Z"],
  ["a04", "production", "2026-01-20T10:00:00Z"],
  ["a05", "dev", "2026-03-28T10:00:00Z"],
  ["a06", "staging", "2026-02-02T10:00:00Z"],
  ["a07", "production", "2026-01-12T10:00:00Z"],
  ["a08", "dev", "2026-03-03T10:00:00Z"],
  ["a09", "staging", "2026-02-21T10:00:00Z"],
  ["a10", "production", "2026-01-27T10:00:00Z"],
  ["a11", "dev", "2026-03-17T10:00:00Z"],
  ["a12", "staging", "2026-02-08T10:00:00Z"],
] as const;

function seed(): Seed {
  const alpha = ALPHA.map(([id, environment, deployedAt], i) => ({
    id, serviceId: "alpha", environment, version: `1.${i}.0`, deployedAt,
  }));
  const beta = ["2026-01-15T10:00:00Z", "2026-02-15T10:00:00Z", "2026-03-15T10:00:00Z"].map(
    (deployedAt, i) => ({ id: `b0${i + 1}`, serviceId: "beta", environment: "production", version: `2.${i}.0`, deployedAt }),
  );
  return {
    services: [
      { id: "alpha", name: "Alpha", team: "a-team", currentVersion: "1.9.0" },
      { id: "beta", name: "Beta", team: "b-team", currentVersion: "2.2.0" },
      { id: "gamma", name: "Gamma", team: "c-team", currentVersion: "0.1.0" },
    ],
    deploys: [...alpha.slice(0, 6), ...beta, ...alpha.slice(6)],
  };
}

/** Ids of alpha deploys within [from, to] (inclusive), newest first. */
const expected = (from = "0000", to = "9999") =>
  [...ALPHA]
    .filter(([, , at]) => at >= from && at <= to)
    .sort((a, b) => b[2].localeCompare(a[2]))
    .map(([id]) => id);

const get = (query = "", service = "alpha") =>
  request(buildApp({ seed: seed() })).get(`/services/${service}/deploys${query}`);

const ids = (body: { id: string }[]) => body.map((d) => d.id);

describe("T3 — date range", () => {
  it("includes deploys exactly on both bounds", async () => {
    const res = await get("?from=2026-02-02T10:00:00Z&to=2026-02-21T10:00:00Z&limit=50");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expected("2026-02-02T10:00:00Z", "2026-02-21T10:00:00Z"));
  });

  it("returns the single deploy when from equals to", async () => {
    const res = await get("?from=2026-03-03T10:00:00Z&to=2026-03-03T10:00:00Z");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["a08"]);
  });

  it("accepts from alone", async () => {
    const res = await get("?from=2026-03-03T10:00:00Z&limit=50");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expected("2026-03-03T10:00:00Z"));
  });

  it("accepts to alone", async () => {
    const res = await get("?to=2026-01-20T10:00:00Z&limit=50");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expected(undefined, "2026-01-20T10:00:00Z"));
  });

  it("accepts date-only bounds", async () => {
    const res = await get("?from=2026-02-01&to=2026-02-28&limit=50");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expected("2026-02-01", "2026-02-28"));
  });

  it.each(["?from=not-a-date", "?to=2026-13-01", "?from=2026-02-01&to=yesterday"])(
    "rejects an invalid date (%s) with 400",
    async (query) => {
      const res = await get(query);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("invalid_request");
    },
  );

  it("rejects from after to with 400", async () => {
    const res = await get("?from=2026-03-01T00:00:00Z&to=2026-02-01T00:00:00Z");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
  });

  it("returns 404 for an unknown service", async () => {
    const res = await get("", "does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });

  it("returns an empty array for a service without deploys", async () => {
    const res = await get("", "gamma");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

describe("T3 — consistency with T1 conventions", () => {
  it("returns the 10 newest deploys of the service by default", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expected().slice(0, 10));
  });

  it.each([1, 50])("honours limit=%i", async (limit) => {
    const res = await get(`?limit=${limit}`);
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(expected().slice(0, limit));
  });

  it("applies the limit after the date filter", async () => {
    const res = await get("?from=2026-02-01&to=2026-02-28&limit=2");
    expect(ids(res.body)).toEqual(expected("2026-02-01", "2026-02-28").slice(0, 2));
  });

  it.each(["0", "51", "2.5", "abc"])("rejects limit=%s with 400", async (limit) => {
    const res = await get(`?limit=${limit}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
  });
});
