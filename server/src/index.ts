import { existsSync, readFileSync } from "node:fs";
import http from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import cors from "cors";
import express from "express";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { createHealthPayload } from "@cauldron-crew/shared";
import { WorkshopRoom } from "./rooms/WorkshopRoom.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
export const DEFAULT_CLIENT_DIST = resolve(currentDir, "../../client/dist");

export interface StartServerOptions {
  hostname?: string;
  clientDist?: string;
  registerSignals?: boolean;
  greet?: boolean;
}

export function configureApp(
  app: express.Application,
  getActiveRooms: () => number = () => 0,
  clientDist = DEFAULT_CLIENT_DIST,
): express.Application {
  app.disable("x-powered-by");
  app.use(cors());

  app.get("/health", (_req, res) => {
    res.status(200).json(createHealthPayload(process.uptime(), getActiveRooms()));
  });

  const indexHtmlPath = resolve(clientDist, "index.html");
  if (existsSync(clientDist)) {
    app.use(express.static(clientDist));
  }

  // Read the built SPA entrypoint once at startup to avoid per-request filesystem access.
  const cachedIndexHtml = existsSync(indexHtmlPath) ? readFileSync(indexHtmlPath, "utf8") : null;
  if (cachedIndexHtml !== null) {
    app.use((req, res, next) => {
      if (
        req.method === "GET" &&
        !req.path.startsWith("/matchmake") &&
        !req.path.startsWith("/colyseus") &&
        !req.path.startsWith("/health") &&
        !req.path.includes(".")
      ) {
        res.status(200).type("html").send(cachedIndexHtml);
        return;
      }
      next();
    });
  }

  return app;
}

export function createApp(
  getActiveRooms: () => number = () => 0,
  clientDist = DEFAULT_CLIENT_DIST,
): express.Application {
  return configureApp(express(), getActiveRooms, clientDist);
}

export function startServer(
  port = Number(process.env.PORT ?? 2567),
  options: StartServerOptions = {},
) {
  let activeRooms = 0;
  const getActiveRooms = () => activeRooms;
  const httpServer = http.createServer();
  const clientDist = options.clientDist ?? DEFAULT_CLIENT_DIST;

  const gameServer = new Server({
    transport: new WebSocketTransport({ server: httpServer }),
    auth: false,
    gracefullyShutdown: false,
    greet: options.greet ?? true,
    express: (app) => {
      configureApp(app, getActiveRooms, clientDist);
    },
  });

  const workshopHandler = gameServer.define("workshop", WorkshopRoom);
  workshopHandler.on("create", () => {
    activeRooms += 1;
  });
  workshopHandler.on("dispose", () => {
    activeRooms = Math.max(0, activeRooms - 1);
  });

  if (options.registerSignals) {
    let shuttingDown = false;
    const shutdown = (signal: NodeJS.Signals) => {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(`Received ${signal}; shutting down Cauldron Crew server...`);
      void gameServer.gracefullyShutdown(true);
    };
    process.once("SIGTERM", shutdown);
    process.once("SIGINT", shutdown);
  }

  const ready = gameServer.listen(port, options.hostname).then(() => {
    console.log(`Cauldron Crew server listening on http://localhost:${port}`);
  });

  return { httpServer, gameServer, ready, getActiveRooms };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  startServer(Number(process.env.PORT ?? 2567), { registerSignals: true });
}
