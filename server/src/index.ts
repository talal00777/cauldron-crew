import http from "node:http";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import cors from "cors";
import express from "express";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { createHealthPayload } from "@cauldron-crew/shared";

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get("/health", (_req, res) => {
    res.status(200).json(createHealthPayload(process.uptime()));
  });

  return app;
}

export function startServer(port = Number(process.env.PORT ?? 2567)) {
  const app = createApp();
  const httpServer = http.createServer(app);
  const gameServer = new Server({
    transport: new WebSocketTransport({ server: httpServer }),
  });

  void gameServer.listen(port).then(() => {
    console.log(`Cauldron Crew server listening on http://localhost:${port}`);
  });

  return { app, httpServer, gameServer };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  startServer();
}
