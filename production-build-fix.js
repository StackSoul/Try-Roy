#!/usr/bin/env node

// Production build script that completely removes Vite dependencies
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔧 Starting production build with Vite dependency removal...');

// Step 1: Create production-safe server entry point
const productionServerCode = `
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";

import path from "path";
import fs from "fs";

// Production-safe logger without Vite dependency
function log(message, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(\`\${formattedTime} [\${source}] \${message}\`);
}

// Static file serving for production
function serveStatic(app) {
  const distPath = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(distPath)) {
    throw new Error(\`Could not find the build directory: \${distPath}\`);
  }
  app.use(express.static(distPath));
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

const app = express();

// Webhook handler must be before JSON parsing middleware
app.post("/api/stripe/webhook", express.raw({ type: 'application/json' }), async (req, res) => {
  const { registerWebhookHandler } = await import("./routes");
  return registerWebhookHandler(req, res);
});

app.use(express.json({ limit: '200mb' }));
app.use(express.urlencoded({ extended: false, limit: '200mb' }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = \`\${req.method} \${path} \${res.statusCode} in \${duration}ms\`;
      if (capturedJsonResponse) {
        logLine += \` :: \${JSON.stringify(capturedJsonResponse)}\`;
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
  const server = await registerRoutes(app);

  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    console.error("=== EXPRESS ERROR HANDLER ===");
    console.error("Error:", err);
    console.error("Message:", message);
    console.error("Stack:", err.stack);

    res.status(status).json({ message });
  });

  // Only serve static files in production
  serveStatic(app);

  const port = 5000;
  server.listen(port, "0.0.0.0", () => {
    log(\`serving on port \${port}\`);
  });
})();
`;

// Write production server file
fs.writeFileSync('server/production.ts', productionServerCode);

console.log('✅ Created production server entry point');

try {
  // Step 2: Build client
  console.log('📦 Building client...');
  execSync('NODE_ENV=production npx vite build --mode production', { stdio: 'inherit' });
  
  // Step 3: Build server without Vite dependencies
  console.log('🔧 Building production server...');
  execSync(`npx esbuild server/production.ts \\
    --platform=node \\
    --target=node20 \\
    --bundle \\
    --format=cjs \\
    --outfile=dist/server.cjs \\
    --external:vite \\
    --external:@vitejs/plugin-react \\
    --external:pg-native \\
    --external:sharp \\
    --external:canvas \\
    --external:fsevents \\
    --external:@replit/vite-plugin-cartographer \\
    --external:@replit/vite-plugin-runtime-error-modal \\
    --packages=external \\
    --define:process.env.NODE_ENV='"production"'`, { stdio: 'inherit' });

  console.log('🎉 Production build completed successfully!');
  
  // Clean up
  fs.unlinkSync('server/production.ts');
  
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}