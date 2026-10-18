import request from "supertest";
import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app";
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
