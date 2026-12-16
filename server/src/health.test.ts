import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "./index.js";

describe("GET /health endpoint and static asset serving", () => {
  let server: http.Server | null = null;
  let tempDir: string | null = null;

  afterEach(async () => {
    if (server) {
      await new Promise<void>((resolve) => server?.close(() => resolve()));
      server = null;
    }
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
      tempDir = null;
    }
  });

  it("answers HTTP 200 with ok status payload and activeRooms count", async () => {
    const app = createApp(() => 3);
    server = http.createServer(app);
    await new Promise<void>((resolve) => server?.listen(0, resolve));
    const { port } = server.address() as AddressInfo;

    const response = await fetch(`http://127.0.0.1:${port}/health`);
    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      status: string;
      service: string;
      uptimeSeconds: number;
      activeRooms: number;
    };
    expect(body.status).toBe("ok");
    expect(body.service).toBe("cauldron-crew");
    expect(typeof body.uptimeSeconds).toBe("number");
    expect(body.activeRooms).toBe(3);
  });

  it("serves index.html for SPA fallback while skipping /matchmake and missing assets", async () => {
    tempDir = mkdtempSync(join(tmpdir(), "cauldron-dist-"));
    writeFileSync(join(tempDir, "index.html"), "<!doctype html><html><body>OK</body></html>");

    const app = createApp(() => 0, tempDir);
    server = http.createServer(app);
    await new Promise<void>((resolve) => server?.listen(0, resolve));
    const { port } = server.address() as AddressInfo;

    const rootRes = await fetch(`http://127.0.0.1:${port}/`);
    expect(rootRes.status).toBe(200);
    expect(await rootRes.text()).toContain("<body>OK</body>");

    const spaRes = await fetch(`http://127.0.0.1:${port}/room/ABC123`);
    expect(spaRes.status).toBe(200);
    expect(spaRes.headers.get("content-type")).toContain("text/html");
    expect(await spaRes.text()).toContain("<body>OK</body>");

    const missingAsset = await fetch(`http://127.0.0.1:${port}/missing.js`);
    expect(missingAsset.status).toBe(404);

    const matchmake = await fetch(`http://127.0.0.1:${port}/matchmake/workshop`);
    expect(matchmake.status).toBe(404);
  });
});
