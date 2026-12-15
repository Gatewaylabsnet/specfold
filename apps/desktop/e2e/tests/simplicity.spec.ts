import { test, expect, _electron, type Page } from "@playwright/test";
import { createServer } from "node:http";
import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

test("first import, response recovery, and readable Auth in a clean workspace", async () => {
  const temp = await realpath(tmpdir());
  const root = await realpath(await mkdtemp(join(temp, "specfold-simplicity-")));
  if (!root.startsWith(join(temp, "specfold-simplicity-"))) throw new Error("Unexpected fixture profile");
  let hits = 0;
  const api = createServer((request, response) => {
    hits++;
    const data = request.url === "/auth/jwt"
      ? { access_token: "fixture-local-only", token_type: "Bearer", expires_in: 120 }
      : { status: "ok" };
    response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(data));
  });
  const repository = fileURLToPath(new URL("../../../../", import.meta.url));
  const executable = process.env.SPECFOLD_E2E_EXECUTABLE;
  const launch = () => _electron.launch({
    executablePath: executable ? resolve(executable) : createRequire(import.meta.url)("electron"),
    args: executable ? ["--disable-gpu"] : [resolve(repository, "apps/desktop/out/main/index.js"), "--disable-gpu"],
    env: { ...process.env, SPECFOLD_E2E_USER_DATA_PATH: root }
  });
  let app: Awaited<ReturnType<typeof _electron.launch>> | undefined;
  let page: Page | undefined;
  try {
    await new Promise<void>((done, reject) => { api.once("error", reject); api.listen(0, "127.0.0.1", done); });
    const address = api.address();
    if (!address || typeof address === "string") throw new Error("No fixture port");
    const origin = `http://127.0.0.1:${address.port}`;
    app = await launch();
    const view = await app.firstWindow();
    page = view;
    view.on("dialog", (dialog) => { void dialog.accept().catch(() => undefined); });
    const question = "How should sensitive responses open?";
    const prompt = view.getByRole("region", { name: question });
    await expect(prompt).toBeVisible();
    await prompt.getByRole("button", { name: "Keep responses masked" }).click();
    await expect(prompt).toHaveCount(0);
    await view.getByRole("button", { name: "Try example" }).click();
    await page.getByRole("button", { name: "Simulate send" }).click();
    await expect(page.getByText("Sample response · 200 OK")).toBeVisible();
    expect(hits).toBe(0);
    await page.getByRole("button", { name: "Import API", exact: true }).click();
    const routes = { "/health": { get: { summary: "Health endpoint", responses: { "200": { description: "OK" } } } },
      "/auth/jwt": { post: { summary: "JWT endpoint", responses: { "200": { description: "OK" } } } } };
    await page.getByLabel("API specification or collection").fill(JSON.stringify({
      openapi: "3.0.3", info: { title: "Fixture API", version: "1" }, servers: [{ url: origin }], paths: routes
    }));
    await page.getByRole("button", { name: "Import 2 requests", exact: true }).click();
    const send = page.getByRole("button", { name: "Send", exact: true });
    const status = page.locator(".response-panel .status-pill");
    const url = page.getByLabel("Request URL");
    expect(hits).toBe(0);
    await page.getByText("Health endpoint", { exact: true }).first().click();
    await send.click();
    await expect(status).toContainText("200");
    await url.fill("{{missingHost}}/health");
    await send.click();
    await expect(page.locator(".response-panel .response-error")).toContainText("missingHost");
    await expect(status).toHaveCount(0);
    expect(hits).toBe(1);
    await page.getByText("JWT endpoint", { exact: true }).first().click();
    await send.click();
    await expect(status).toContainText("200");
    await expect(page.locator(".response-panel pre")).toContainText("[REDACTED]");
    const measure = async (width: number, height: number) => {
      await view.setViewportSize({ width, height });
      const metrics = await view.locator(".response-panel pre").evaluate((element) => {
        const panel = element.closest(".response-panel")!;
        const rect = element.getBoundingClientRect();
        const bounds = panel.getBoundingClientRect();
        const pixels = Math.min(innerHeight, rect.bottom, bounds.bottom) - Math.max(bounds.top, rect.top);
        const line = Number.parseFloat(getComputedStyle(element).lineHeight);
        const topPad = Number.parseFloat(getComputedStyle(element).paddingTop);
        return { overflow: document.documentElement.scrollWidth - innerWidth, lines: (pixels - topPad) / line };
      });
      expect(metrics.overflow).toBe(0);
      expect(metrics.lines).toBeGreaterThanOrEqual(3);
    };
    for (const theme of ["light", "dark", "system"]) {
      await page.getByLabel("Settings", { exact: true }).click();
      await page.getByLabel("Color theme", { exact: true }).selectOption(theme);
      if (theme !== "system") await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.getByLabel("Editor", { exact: true }).click();
      for (const [width, height] of [[1100, 720], [1366, 768], [1920, 1080]]) await measure(width, height);
    }
    await view.getByLabel("Settings", { exact: true }).click();
    await view.getByLabel("Sensitive response display", { exact: true }).selectOption("original");
    await view.getByLabel("Editor", { exact: true }).click();
    await expect(view.locator(".response-panel pre")).toContainText("fixture-local-only");
    await view.getByRole("button", { name: "Mask sensitive response", exact: true }).click();
    await expect(view.locator(".response-panel pre")).toContainText("[REDACTED]");
    await expect(view.locator(".response-panel pre")).not.toContainText("fixture-local-only");
    expect(hits).toBe(2);
    await expect.poll(async () => JSON.parse(await readFile(join(root, "app-settings.json"), "utf8")).sensitiveResponseDisplay).toBe("original");
    await expect(view.locator(".save-status--saved")).toBeVisible();
    await app.close();
    app = await launch();
    page = await app.firstWindow();
    await page.getByLabel("Settings", { exact: true }).click();
    await expect(page.getByLabel("Sensitive response display", { exact: true })).toHaveValue("original");
    await expect(page.getByRole("region", { name: question })).toHaveCount(0);
    expect(hits).toBe(2);
  } finally {
    await page?.locator(".save-status--saved").waitFor({ timeout: 3000 }).catch(() => undefined);
    await app?.close().catch(() => undefined);
    if (api.listening) {
      const closed = new Promise<void>((done) => api.close(() => done()));
      api.closeAllConnections();
      await closed;
    }
    await rm(root, { force: true, recursive: true, maxRetries: 5, retryDelay: 200 });
  }
});
