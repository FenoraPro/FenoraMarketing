import http from "node:http";
import { readFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./src/app.js";
import { configProblems, loadConfig } from "./src/config.js";

loadEnvFile();

const config = loadConfig();
const handle = createApp(config);
const publicDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "public",
);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ttf": "font/ttf",
  ".ico": "image/x-icon",
};

function loadEnvFile() {
  const file = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    ".env",
  );

  let text;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return;
  }

  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key] !== undefined) continue;
    let value = raw.trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

const problems = configProblems(config).filter(
  (problem) => !problem.startsWith("Redis"),
);

if (problems.length) {
  console.error("\nThe app is not ready:\n");
  for (const problem of problems) console.error(`  - ${problem}`);
  console.error("\nCopy .env.example to .env and fill it in.\n");
  process.exit(1);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", "http://localhost");

  if (url.pathname.startsWith("/api/")) {
    await handle(req, res);
    return;
  }

  let name =
    url.pathname === "/" ? "index.html" : url.pathname.slice(1).replace(/^\/+/, "");
  if (name === "posters" || name === "posters/") {
    name = "campaigns/clean/index.html";
  } else if (["christmas", "christmas/", "campaigns/christmas", "campaigns/christmas/"].includes(name)) {
    name = "campaigns/christmas/index.html";
  } else if (name === "" || name.endsWith("/")) {
    name += "index.html";
  }
  const file = path.join(publicDir, name);

  if (!file.startsWith(publicDir)) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  try {
    const body = await fs.readFile(file);
    res.statusCode = 200;
    res.setHeader(
      "content-type",
      TYPES[path.extname(file)] || "application/octet-stream",
    );
    res.setHeader("cache-control", "no-cache");
    res.setHeader("x-content-type-options", "nosniff");
    res.setHeader("x-frame-options", "DENY");
    res.setHeader("referrer-policy", "no-referrer");
    res.setHeader(
      "content-security-policy",
      "default-src 'self'; img-src 'self' data: https:; script-src 'self'; style-src 'self'; connect-src 'self' https://vercel.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
    );
    res.end(body);
  } catch {
    res.statusCode = 404;
    res.end("Not found");
  }
});

server.listen(config.port, "0.0.0.0", () => {
  console.log(`Fenora posts: http://localhost:${config.port}`);
});
