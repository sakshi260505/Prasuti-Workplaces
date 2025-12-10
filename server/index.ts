import express, { type Request, Response, NextFunction } from "express";
import { initializeDiscoveryService } from "./discovery-client";
import { initializeConfig } from "./config";
import { initializeDatabase } from "./db";
import { initializeStorage } from "./storage";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();

declare module 'http' {
  interface IncomingMessage {
    rawBody: unknown
  }
}
app.use(express.json({
  verify: (req, _res, buf) => {
    req.rawBody = buf;
  }
}));
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  console.log("=".repeat(60));
  console.log("Starting Prasuti Workplaces Service");
  console.log("=".repeat(60));

  console.log("\n[Startup] Step 1: Initializing Discovery Service...");
  try {
    const discoveryClient = await initializeDiscoveryService();
    const configs = discoveryClient.getAllConfigs();
    initializeConfig(configs);
    console.log("[Startup] Discovery Service initialized successfully");
  } catch (error) {
    console.error("[Startup] Discovery Service initialization failed:", error);
    console.log("[Startup] Continuing with environment variables...");
    initializeConfig({});
  }

  console.log("\n[Startup] Step 2: Initializing Database...");
  initializeDatabase();

  console.log("\n[Startup] Step 3: Initializing Storage...");
  initializeStorage();

  console.log("\n[Startup] Step 4: Registering Routes...");
  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("Error:", err);
    res.status(status).json({ message });
  });

  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    console.log("\n" + "=".repeat(60));
    log(`Prasuti Workplaces serving on port ${port}`);
    console.log("=".repeat(60) + "\n");
  });
})();
