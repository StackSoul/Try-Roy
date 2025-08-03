#!/usr/bin/env node

// BULLETPROOF Production build script - Addresses ALL recurring issues
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔧 BULLETPROOF: Starting comprehensive production build...');

// Step 1: Create AWS Secrets Loading Utility
const secretsLoaderCode = `
import { SecretsManagerClient, GetSecretValueCommand } from "@aws-sdk/client-secrets-manager";

const secretsClient = new SecretsManagerClient({ region: process.env.AWS_REGION || 'us-east-1' });

export async function loadAWSSecrets() {
  const secrets = {};
  
  const secretMappings = {
    'deepgram-api-key': 'DEEPGRAM_API_KEY',
    'gemini-api-key': 'GEMINI_API_KEY', 
    'openai-api-key': 'OPENAI_API_KEY',
    'stripe-secret-key': 'STRIPE_SECRET_KEY',
    'sendgrid-api-key': 'SENDGRID_API_KEY',
    'session-secret': 'SESSION_SECRET',
    'database-url': 'DATABASE_URL'
  };

  for (const [secretName, envVar] of Object.entries(secretMappings)) {
    try {
      if (!process.env[envVar]) {
        const command = new GetSecretValueCommand({ SecretId: secretName });
        const response = await secretsClient.send(command);
        process.env[envVar] = response.SecretString;
        console.log(\`[AWS Secrets] Loaded \${envVar}\`);
      }
    } catch (error) {
      console.error(\`[AWS Secrets] Failed to load \${secretName}:\`, error.message);
      // Graceful fallback - don't crash the app
    }
  }
  
  return secrets;
}
`;

// Write the secrets loader
fs.writeFileSync('server/aws-secrets.ts', secretsLoaderCode);

// Step 2: Create BULLETPROOF production server (no Vite dependencies)
const productionServerCode = `
import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { loadAWSSecrets } from "./aws-secrets";
import path from "path";
import fs from "fs";

// BULLETPROOF logger - no external dependencies
function log(message: string, source = "express") {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit", 
    second: "2-digit",
    hour12: true,
  });
  console.log(\`\${formattedTime} [\${source}] \${message}\`);
}

// BULLETPROOF static file serving
function serveStatic(app: express.Application) {
  const distPath = path.resolve(process.cwd(), 'public');
  if (!fs.existsSync(distPath)) {
    log(\`Build directory not found: \${distPath}\`, "static");
    // Create empty index.html if missing
    fs.mkdirSync(distPath, { recursive: true });
    fs.writeFileSync(path.join(distPath, 'index.html'), 
      '<html><body><h1>Try Roy - Loading...</h1></body></html>');
  }
  app.use(express.static(distPath));
  app.use("*", (_req, res) => {
    res.sendFile(path.resolve(distPath, "index.html"));
  });
}

// BULLETPROOF error handler
function createErrorHandler(app: express.Application) {
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    log(\`ERROR: \${status} - \${message}\`, "error");
    
    // Log full error in development
    if (process.env.NODE_ENV !== 'production') {
      console.error("Full error:", err);
    }

    res.status(status).json({ 
      message,
      error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err.stack
    });
  });
}

async function startServer() {
  try {
    // Load AWS secrets first
    await loadAWSSecrets();
    
    const app = express();

    // Webhook handler BEFORE JSON parsing (Stripe requirement)
    app.post("/api/stripe/webhook", express.raw({ type: 'application/json' }), async (req, res) => {
      try {
        const { registerWebhookHandler } = await import("./routes");
        return await registerWebhookHandler(req, res);
      } catch (error) {
        log(\`Webhook error: \${error.message}\`, "webhook");
        res.status(500).json({ error: 'Webhook processing failed' });
      }
    });

    // Standard middleware
    app.use(express.json({ limit: '200mb' }));
    app.use(express.urlencoded({ extended: false, limit: '200mb' }));

    // Request logging middleware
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

    // Register API routes
    const server = await registerRoutes(app);

    // Error handling
    createErrorHandler(app);

    // Static file serving (ONLY in production)
    if (process.env.NODE_ENV === 'production') {
      serveStatic(app);
    }

    // Health check endpoint
    app.get("/health", (_req, res) => {
      res.json({ 
        status: "ok", 
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
      });
    });

    const port = parseInt(process.env.PORT || '5000');
    server.listen(port, "0.0.0.0", () => {
      log(\`🚀 Server running on port \${port}\`);
      log(\`Environment: \${process.env.NODE_ENV || 'development'}\`);
    });

  } catch (error) {
    console.error('❌ FATAL: Server startup failed:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', () => {
  log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  log('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the server
startServer().catch(error => {
  console.error('❌ FATAL: Unhandled server error:', error);
  process.exit(1);
});
`;

// Write production server file
fs.writeFileSync('server/production-bulletproof.ts', productionServerCode);

console.log('✅ Created bulletproof production server');

try {
  // Step 3: Ensure required directories exist
  console.log('📁 Creating required directories...');
  if (!fs.existsSync('uploads')) fs.mkdirSync('uploads', { recursive: true });
  if (!fs.existsSync('recordings')) fs.mkdirSync('recordings', { recursive: true });
  if (!fs.existsSync('logs')) fs.mkdirSync('logs', { recursive: true });
  
  // Step 4: Build client
  console.log('📦 Building client...');
  execSync('NODE_ENV=production npx vite build --mode production', { stdio: 'inherit' });
  
  // Step 5: Build server with ZERO Vite dependencies
  console.log('🔧 Building BULLETPROOF production server...');
  execSync(`npx esbuild server/production-bulletproof.ts \\
    --platform=node \\
    --target=node20 \\
    --bundle \\
    --format=cjs \\
    --outfile=dist/server.cjs \\
    --external:vite \\
    --external:@vitejs/plugin-react \\
    --external:@replit/vite-plugin-cartographer \\
    --external:@replit/vite-plugin-runtime-error-modal \\
    --external:pg-native \\
    --external:sharp \\
    --external:canvas \\
    --external:fsevents \\
    --packages=external \\
    --define:process.env.NODE_ENV='"production"'`, { stdio: 'inherit' });

  console.log('🎉 BULLETPROOF production build completed successfully!');
  
  // Clean up temporary files
  fs.unlinkSync('server/production-bulletproof.ts');
  fs.unlinkSync('server/aws-secrets.ts');
  
} catch (error) {
  console.error('❌ Build failed:', error);
  process.exit(1);
}