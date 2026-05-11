import request from "supertest";

describe("API validation and error contracts", () => {
  beforeEach(() => {
    process.env.SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_ANON_KEY = "anon-key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";

    global.fetch = (async (input: string | URL | Request) => {
      const url = String(input);

      if (url.includes("/auth/v1/user")) {
        return new Response(JSON.stringify({ id: "user-1", email: "u@example.com" }), { status: 200 });
      }

      // Default for unexpected outbound calls
      return new Response(JSON.stringify({}), { status: 200 });
    }) as typeof fetch;
  });

  test("returns structured validation error on bad signup body", async () => {
    const { createApp } = await import("../src/app.ts");
    const app = createApp();

    const res = await request(app).post("/api/auth/signup").send({ email: "bad", password: "123" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
    expect(typeof res.body.error.message).toBe("string");
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  test("returns 401 structured error when auth header missing", async () => {
    const { createApp } = await import("../src/app.ts");
    const app = createApp();

    const res = await request(app).get("/api/cycle/predictions");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("auth_required");
  });

  test("returns validation_error for invalid cycle entry body", async () => {
    const { createApp } = await import("../src/app.ts");
    const app = createApp();

    const res = await request(app)
      .post("/api/cycle/cycle-entries")
      .set("Authorization", "Bearer test-token")
      .send({ periodStart: "2026-01-01" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });

  test("returns not_found contract for unknown route", async () => {
    const { createApp } = await import("../src/app.ts");
    const app = createApp();

    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("not_found");
  });
});

