import assert from "node:assert/strict";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  assert.match(await response.text(), developmentPreviewMeta);
});

test("renders /sandbox SSR with verified p-value format", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/sandbox", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes("p Ливиня = 0,005"), "Must render correctly formatted p-value: 'p Ливиня = 0,005'");
  assert.ok(html.includes("Парные измерения «до / после»"), "Must render Paired Lab tab button");
  assert.doesNotMatch(html, /p Ливиня\s*=\s*=\s*0,005/, "Must not contain duplicate equals sign");
  assert.doesNotMatch(html, /p Ливиня\s*=\s*</, "Must not contain '= <'");
});
test("direct lesson links render only the requested laboratory on the server", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  for (const [url, active, inactive] of [
    ["/models?lesson=3.3", "regression", ["anova", "factorial"]],
    ["/multivariate?lesson=4.2", "cluster", ["factor", "mds"]],
    ["/psychometrics?lesson=3.5", "scales", ["item-analysis"]],
  ]) {
    const response = await worker.fetch(
      new Request("http://localhost" + url, { headers: { accept: "text/html" } }),
      { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
      { waitUntil() {}, passThroughOnException() {} },
    );
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.ok(html.includes(`id="${active}"`), url);
    for (const id of inactive) assert.ok(!html.includes(`id="${id}"`), id);
  }
});
