import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createApi, type Env } from "../src/worker/api";

function makeEnv(): Env {
  const mockDb = {
    prepare: () => ({
      bind: () => ({
        all: async () => ({ results: [] }),
        first: async () => null,
        run: async () => ({ success: true }),
      }),
      all: async () => ({ results: [] }),
      first: async () => null,
      run: async () => ({ success: true }),
    }),
  } as unknown as D1Database;
  return { DB: mockDb, SITE_STAGE: "local" };
}

describe("API access, CSRF, and sign-out", () => {
  const app = createApi();

  it("returns health metadata", async () => {
    const res = await app.request("https://practicesanderling.windseed.app/api/health", {}, makeEnv());
    assert.equal(res.status, 200);
    const data = (await res.json()) as { ok: boolean; productId: string; count: number; priced: number };
    assert.equal(data.ok, true);
    assert.equal(data.productId, "practice-sanderling-dir");
    assert.ok(data.count >= 120);
    assert.ok(data.priced >= 20);
  });

  it("gates guest checkout, workbook export, presets, and submissions with 401", async () => {
    const env = makeEnv();
    const rCheckout = await app.request(
      "https://practicesanderling.windseed.app/api/account/checkout",
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Origin: "https://practicesanderling.windseed.app" },
        body: JSON.stringify({ planSlug: "pro" }),
      },
      env,
    );
    assert.equal(rCheckout.status, 401);

    const rExport = await app.request("https://practicesanderling.windseed.app/api/export/workbook", {}, env);
    assert.equal(rExport.status, 401);

    const rPresets = await app.request("https://practicesanderling.windseed.app/api/presets", {}, env);
    assert.equal(rPresets.status, 401);

    const rSubs = await app.request("https://practicesanderling.windseed.app/api/submissions", {}, env);
    assert.equal(rSubs.status, 401);
  });

  it("serves public sample workbook download", async () => {
    const res = await app.request(
      "https://practicesanderling.windseed.app/api/export/sample?seats=5&clients=100",
      {},
      makeEnv(),
    );
    assert.equal(res.status, 200);
    assert.match(res.headers.get("content-type") ?? "", /spreadsheetml\.sheet/);
    const buf = await res.arrayBuffer();
    assert.ok(buf.byteLength > 2000);
  });

  it("accepts empty same-origin POST sign-out and rejects cross-site POST", async () => {
    const env = makeEnv();
    const okOut = await app.request(
      "https://practicesanderling.windseed.app/api/account/logout",
      {
        method: "POST",
        headers: { Origin: "https://practicesanderling.windseed.app" },
      },
      env,
    );
    assert.equal(okOut.status, 200);
    assert.match(okOut.headers.get("set-cookie") ?? "", /Max-Age=0/);

    const badOut = await app.request(
      "https://practicesanderling.windseed.app/api/account/logout",
      {
        method: "POST",
        headers: { Origin: "https://evil.example" },
      },
      env,
    );
    assert.equal(badOut.status, 403);
  });
});
