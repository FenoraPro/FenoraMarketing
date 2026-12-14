import { createApp } from "../src/app.js";
import { configProblems, loadConfig } from "../src/config.js";
import { requestPath, toWebHandler } from "../src/vercel.js";

let config = null;
let problems = [];
let handle = null;

try {
  config = loadConfig();
  problems = configProblems(config);
  if (!problems.length) handle = toWebHandler(createApp(config));
} catch (error) {
  problems = [`The app did not start: ${error.message}`];
  console.error("Startup failed:", error);
}

function reply(status, body) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export default {
  async fetch(request) {
    let path = "";
    try {
      path = requestPath(request);
    } catch {
      return reply(400, { error: "Bad request." });
    }

    if (path === "/api/health") {
      return reply(handle ? 200 : 503, {
        ok: Boolean(handle),
        demo: Boolean(config?.demo),
        meta: Boolean(config?.meta?.appId && config?.meta?.appSecret),
        problems,
      });
    }

    if (!handle) {
      // A missing setting is not a broken request. Tell the caller to come
      // back after the deployment is configured.
      return reply(503, {
        error: "This deployment is not configured.",
        problems,
      });
    }

    // The adapter already turns a thrown error into a JSON 500.
    return handle(request);
  },
};
