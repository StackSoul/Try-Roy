import express, { type Express } from "express";
import path from "path";

export function serveStatic(app: Express) {
  // Serve static files from dist/static directory
  app.use(express.static(path.join(process.cwd(), 'dist', 'static')));
  
  // Catch-all handler for SPA routing
  app.get("*", (_req, res) => {
    res.sendFile(path.join(process.cwd(), 'dist', 'static', 'index.html'));
  });
}