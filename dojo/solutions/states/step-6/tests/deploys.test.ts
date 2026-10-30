import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
import { loadDefaultSeed } from "../src/store/catalog-store";
import { ENVIRONMENTS, isEnvironment } from "../src/lib/env";
import { compareVersions, parseVersion } from "../src/lib/version";

describe("environments", () => {
  it("knows exactly dev, staging and production", () => {
    expect(ENVIRONMENTS).toEqual(["dev", "staging", "production"]);
  });

  it("rejects unknown or differently cased environments", () => {
    expect(isEnvironment("staging")).toBe(true);
    expect(isEnvironment("qa")).toBe(false);
    expect(isEnvironment("Production")).toBe(false);
    expect(isEnvironment(undefined)).toBe(false);
  });
});

describe("versions", () => {
  it("parses MAJOR.MINOR.PATCH only", () => {
    expect(parseVersion("1.4.0")).toEqual({ major: 1, minor: 4, patch: 0 });
    expect(parseVersion("1.4")).toBeNull();
    expect(parseVersion("v1.4.0")).toBeNull();
    expect(parseVersion("1.4.0-beta")).toBeNull();
    expect(parseVersion("01.4.0")).toBeNull();
    expect(parseVersion(140)).toBeNull();
  });

  it("compares numerically, not alphabetically", () => {
    expect(compareVersions("1.10.0", "1.9.0")).toBeGreaterThan(0);
    expect(compareVersions("1.3.9", "1.4.0")).toBeLessThan(0);
    expect(compareVersions("2.0.0", "2.0.0")).toBe(0);
  });

  it("refuses to compare invalid versions", () => {
    expect(() => compareVersions("1.0", "1.0.0")).toThrow();
  });
});

const NOW = new Date("2026-05-01T12:00:00.000Z");
const app = () => buildApp({ now: () => NOW });

describe("POST /deploys", () => {
  it("records a deploy and returns it", async () => {
    const server = app();
    const res = await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "staging", version: "1.6.0" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      serviceId: "billing-api",
      environment: "staging",
      version: "1.6.0",
      deployedAt: NOW.toISOString(),
    });

    const fetched = await request(server).get(`/deploys/${res.body.id}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body).toEqual(res.body);
  });

  it("returns 404 for an unknown service", async () => {
    const res = await request(app())
      .post("/deploys")
      .send({ serviceId: "ghost", environment: "dev", version: "1.0.0" });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });

  it.each([
    { serviceId: "billing-api", environment: "qa", version: "1.6.0" },
    { serviceId: "billing-api", environment: "Production", version: "1.6.0" },
    { serviceId: "billing-api", environment: "dev", version: "1.6" },
    { serviceId: "billing-api", environment: "dev", version: "latest" },
    { environment: "dev", version: "1.6.0" },
  ])("returns 400 for an invalid body %o", async (body) => {
    const res = await request(app()).post("/deploys").send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
    expect(res.body.error.message).not.toBe("");
  });

  it("returns 400 for a malformed JSON body", async () => {
    const res = await request(app())
      .post("/deploys")
      .set("Content-Type", "application/json")
      .send("{ not json");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
  });
});

describe("production deploys", () => {
  it("bump the service's current version", async () => {
    const server = app();
    await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "production", version: "1.5.0" })
      .expect(201);

    const res = await request(server).get("/services/billing-api");
    expect(res.body.currentVersion).toBe("1.5.0");
  });

  it("reject a downgrade and keep the current version", async () => {
    const server = app();
    const res = await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "production", version: "1.3.9" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("invalid_request");
    const service = await request(server).get("/services/billing-api");
    expect(service.body.currentVersion).toBe("1.4.0");
  });

  it("allow redeploying the current version", async () => {
    await request(app())
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "production", version: "1.4.0" })
      .expect(201);
  });
});

describe("non-production deploys", () => {
  it("leave the current version unchanged", async () => {
    const server = app();
    await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "staging", version: "2.0.0" })
      .expect(201);

    const res = await request(server).get("/services/billing-api");
    expect(res.body.currentVersion).toBe("1.4.0");
  });
});

describe("GET /deploys/:id", () => {
  it("returns a seeded deploy", async () => {
    const res = await request(app()).get("/deploys/dep-001");

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: "dep-001", serviceId: "billing-api" });
  });

  it("returns 404 for an unknown deploy", async () => {
    const res = await request(app()).get("/deploys/dep-999");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });
});

describe("GET /environments/:env/deploys", () => {
  const ids = (body: { id: string }[]) => body.map((deploy) => deploy.id);
  const PRODUCTION_NEWEST_FIRST = [
    "dep-020", "dep-018", "dep-016", "dep-015", "dep-014", "dep-013", "dep-011",
    "dep-010", "dep-008", "dep-007", "dep-006", "dep-005", "dep-003",
  ];

  it("returns the 10 most recent deploys of the environment by default", async () => {
    const server = app();
    const res = await request(server).get("/environments/production/deploys");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(PRODUCTION_NEWEST_FIRST.slice(0, 10));
    for (const deploy of res.body) {
      const fetched = await request(server).get(`/deploys/${deploy.id}`);
      expect(deploy).toEqual(fetched.body);
    }
  });

  it("returns only deploys of the requested environment", async () => {
    const res = await request(app()).get("/environments/staging/deploys?limit=50");

    expect(res.status).toBe(200);
    for (const deploy of res.body) expect(deploy.environment).toBe("staging");
    expect(ids(res.body)).toEqual(["dep-025", "dep-022", "dep-019", "dep-017", "dep-012", "dep-004", "dep-002"]);
  });

  it("caps the number of deploys with limit", async () => {
    const res = await request(app()).get("/environments/production/deploys?limit=3");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-020", "dep-018", "dep-016"]);
  });

  it("accepts the limit bounds 1 and 50", async () => {
    const one = await request(app()).get("/environments/production/deploys?limit=1");
    expect(one.status).toBe(200);
    expect(ids(one.body)).toEqual(["dep-020"]);

    const fifty = await request(app()).get("/environments/production/deploys?limit=50");
    expect(fifty.status).toBe(200);
    expect(ids(fifty.body)).toEqual(PRODUCTION_NEWEST_FIRST);
  });

  it("returns an empty array for a known environment without deploys", async () => {
    const seed = loadDefaultSeed();
    seed.deploys = seed.deploys.filter((deploy) => deploy.environment === "production");
    const res = await request(buildApp({ seed })).get("/environments/dev/deploys");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("orders by the deployedAt instant, not by store order or string order", async () => {
    const seed = loadDefaultSeed();
    const deploy = (id: string, deployedAt: string) =>
      ({ id, serviceId: "billing-api", environment: "dev" as const, version: "1.0.0", deployedAt });
    seed.deploys = [
      deploy("dep-a", "2026-03-01T12:00:00.500Z"),
      deploy("dep-b", "2026-03-01T12:00:00Z"),
      deploy("dep-c", "2026-03-01T11:00:00.000Z"),
    ];
    const res = await request(buildApp({ seed })).get("/environments/dev/deploys");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-a", "dep-b", "dep-c"]);
  });

  it("lists a newly recorded deploy first", async () => {
    const server = app();
    const created = await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "staging", version: "1.6.0" })
      .expect(201);

    const res = await request(server).get("/environments/staging/deploys?limit=2");
    expect(res.body[0]).toEqual(created.body);
    expect(res.body[0].deployedAt).toBe("2026-05-01T12:00:00.000Z");
    expect(res.body[1].id).toBe("dep-025");
  });

  it("lists deploys with the same deployedAt most recently recorded first", async () => {
    const server = app();
    const body = { serviceId: "billing-api", environment: "dev", version: "1.6.0" };
    const a = await request(server).post("/deploys").send(body).expect(201);
    const b = await request(server).post("/deploys").send(body).expect(201);

    const res = await request(server).get("/environments/dev/deploys?limit=2");
    expect(ids(res.body)).toEqual([b.body.id, a.body.id]);
  });

  it.each(["/environments/qa/deploys", "/environments/qa/deploys?limit=0"])(
    "returns 404 for an unknown environment, before checking limit: %s",
    async (path) => {
      const res = await request(app()).get(path);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({
        error: { code: "not_found", message: 'Environment "qa" not found' },
      });
    },
  );

  it("matches the environment name case-sensitively", async () => {
    const res = await request(app()).get("/environments/Production/deploys");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: "not_found", message: 'Environment "Production" not found' },
    });
  });

  it.each(["0", "51", "-1", "2.5", "abc", "03", "%2B3", "3.0", "%203", "", "3&limit=4"])(
    "returns 400 for limit=%s",
    async (limit) => {
      const res = await request(app()).get(`/environments/production/deploys?limit=${limit}`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({
        error: { code: "invalid_request", message: "limit must be an integer between 1 and 50" },
      });
    },
  );
});

describe("GET /services/:id/deploys", () => {
  const ids = (body: { id: string }[]) => body.map((deploy) => deploy.id);
  const history = (query = "") => request(app()).get(`/services/billing-api/deploys${query}`);
  const seedDeploy = (id: string, deployedAt: string) =>
    ({ id, serviceId: "billing-api", environment: "dev" as const, version: "1.0.0", deployedAt });

  it("lists every environment, newest first", async () => {
    const server = app();
    const res = await request(server).get("/services/billing-api/deploys?limit=50");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual([
      "dep-025", "dep-023", "dep-020", "dep-019", "dep-015",
      "dep-011", "dep-008", "dep-003", "dep-002", "dep-001",
    ]);
    for (const deploy of res.body) {
      const fetched = await request(server).get(`/deploys/${deploy.id}`);
      expect(deploy).toEqual(fetched.body);
    }
  });

  it("filters inclusively with from and to", async () => {
    const res = await history("?from=2026-02-03T13:15:00Z&to=2026-04-10T13:50:00Z");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-020", "dep-019", "dep-015", "dep-011", "dep-008"]);
  });

  it("covers whole days with date-only bounds", async () => {
    const march = await history("?from=2026-02-01&to=2026-04-01");
    expect(march.status).toBe(200);
    expect(ids(march.body)).toEqual(["dep-015", "dep-011", "dep-008"]);

    const april = await history("?from=2026-04-08&to=2026-04-10");
    expect(april.status).toBe(200);
    expect(ids(april.body)).toEqual(["dep-020", "dep-019"]);
  });

  it("compares effective instants for from after to", async () => {
    const res = await history("?from=2026-04-10T12:00:00Z&to=2026-04-10");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-020"]);
  });

  it("has no upper bound with only from", async () => {
    const res = await history("?from=2026-04-01");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-025", "dep-023", "dep-020", "dep-019"]);
  });

  it("has no lower bound with only to", async () => {
    const res = await history("?to=2026-01-08T14:00:00Z");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-003", "dep-002", "dep-001"]);
  });

  it("returns the deploy at the instant when from equals to", async () => {
    const res = await history("?from=2026-04-10T13:50:00Z&to=2026-04-10T13:50:00Z");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-020"]);
  });

  it.each([
    "?from=2026-04-10T13:50:00.000Z&to=2026-04-10T13:50:00.000Z",
    "?from=2026-04-10T15:50:00%2B02:00&to=2026-04-10T15:50:00%2B02:00",
  ])("compares bounds as instants, not strings: %s", async (query) => {
    const res = await history(query);

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-020"]);
  });

  it("orders by the deployedAt instant, not by store order", async () => {
    const seed = loadDefaultSeed();
    seed.deploys = [
      seedDeploy("dep-a", "2026-03-01T12:00:00.500Z"),
      seedDeploy("dep-b", "2026-03-01T12:00:00Z"),
      seedDeploy("dep-c", "2026-03-01T11:00:00.000Z"),
      seedDeploy("dep-d", "2026-03-01T13:00:00Z"),
    ];
    const res = await request(buildApp({ seed })).get(
      "/services/billing-api/deploys?from=2026-03-01T11:00:00Z&to=2026-03-01T12:00:00.500Z",
    );

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-a", "dep-b", "dep-c"]);
  });

  it("returns the 10 most recent deploys of the service by default", async () => {
    const seed = loadDefaultSeed();
    const days = Array.from({ length: 11 }, (_, i) => String(i + 1).padStart(2, "0"));
    seed.deploys = days.map((day) => seedDeploy(`dep-a${day}`, `2026-03-${day}T00:00:00Z`));
    const res = await request(buildApp({ seed })).get("/services/billing-api/deploys");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(days.slice(1).reverse().map((day) => `dep-a${day}`));
  });

  it("caps the filtered history with limit", async () => {
    const res = await history("?from=2026-02-01&limit=3");

    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual(["dep-025", "dep-023", "dep-020"]);
  });

  it.each(["0", "51", "03", "abc", "3&limit=4"])("returns 400 for limit=%s", async (limit) => {
    const res = await history(`?limit=${limit}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { code: "invalid_request", message: "limit must be an integer between 1 and 50" },
    });
  });

  it.each([
    "2026-02-30", "2026-3-1", "March%201%202026", "2026-03-01T00:00:00", "abc", "",
    "2026-03-01&from=2026-03-02",
  ])("returns 400 for from=%s", async (from) => {
    const res = await history(`?from=${from}`);

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { code: "invalid_request", message: "from must be an ISO-8601 date" },
    });
  });

  it("returns 400 for an invalid to", async () => {
    const res = await history("?to=abc");

    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("to must be an ISO-8601 date");
  });

  it("returns 400 when from is after to", async () => {
    const res = await history("?from=2026-03-15&to=2026-03-01");

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      error: { code: "invalid_request", message: "from must not be after to" },
    });
  });

  it("returns 404 for an unknown service", async () => {
    const res = await request(app()).get("/services/ghost/deploys");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: "not_found", message: 'Service "ghost" not found' },
    });
  });

  it("matches the service id case-sensitively", async () => {
    const res = await request(app()).get("/services/Billing-API/deploys");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      error: { code: "not_found", message: 'Service "Billing-API" not found' },
    });
  });

  it("lists deploys with the same deployedAt most recently recorded first", async () => {
    const server = app();
    const a = await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "dev", version: "1.6.0" })
      .expect(201);
    const b = await request(server)
      .post("/deploys")
      .send({ serviceId: "billing-api", environment: "staging", version: "1.6.0" })
      .expect(201);
    expect(a.body.deployedAt).toBe(b.body.deployedAt);

    const res = await request(server).get("/services/billing-api/deploys?limit=2");
    expect(res.status).toBe(200);
    expect(ids(res.body)).toEqual([b.body.id, a.body.id]);
  });

  it.each(["?limit=0", "?from=not-a-date"])(
    "returns 404 for an unknown service before checking the query: %s",
    async (query) => {
      const res = await request(app()).get(`/services/ghost/deploys${query}`);

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("not_found");
    },
  );

  it("returns an empty array for a known service without deploys in range", async () => {
    const res = await history("?from=2026-05-01");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});
