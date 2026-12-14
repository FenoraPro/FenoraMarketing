import fs from "node:fs/promises";
import path from "node:path";
import { normalizeState, emptyState } from "./state.js";

const KEY = "fenora-social:state";

/**
 * A file store for local development and tests. Vercel cannot write files,
 * so production uses Redis.
 */
export function fileStore(file) {
  let writeQueue = Promise.resolve();
  const locks = new Map();

  return {
    async load() {
      try {
        const raw = await fs.readFile(file, "utf8");
        return normalizeState(JSON.parse(raw));
      } catch (err) {
        if (err.code === "ENOENT") return emptyState();
        throw new Error(`Could not read the data file: ${err.message}`);
      }
    },

    async save(state) {
      const write = async () => {
        await fs.mkdir(path.dirname(file), { recursive: true });
        // Write a complete file, then swap it in. A reader never sees half a file.
        const temp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
        await fs.writeFile(temp, `${JSON.stringify(state, null, 2)}\n`);
        await fs.rename(temp, file);
      };

      // One writer at a time, and a failed write must not block the next one.
      const run = writeQueue.then(write, write);
      writeQueue = run.catch(() => {});
      return run;
    },

    async lock(name, ttlSeconds) {
      const now = Date.now();
      const until = locks.get(name);
      if (until && until > now) return false;
      locks.set(name, now + ttlSeconds * 1000);
      return true;
    },

    async unlock(name) {
      locks.delete(name);
    },
  };
}

/**
 * Upstash Redis over its REST API. No dependency, no connection pool.
 */
export function redisStore({ url, token }) {
  const base = url.replace(/\/+$/, "");
  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "text/plain",
  };

  async function call(pathname, init) {
    let response;
    try {
      response = await fetch(`${base}${pathname}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(10_000),
      });
    } catch (err) {
      throw new Error(`Storage is not reachable: ${err.cause?.code || err.message}`);
    }
    if (!response.ok) {
      throw new Error(`Storage error (HTTP ${response.status}).`);
    }
    return response;
  }

  return {
    async load() {
      const response = await call(`/get/${encodeURIComponent(KEY)}`);
      const body = await response.json();
      if (!body?.result) return emptyState();
      try {
        return normalizeState(JSON.parse(body.result));
      } catch {
        throw new Error("The stored state is not valid JSON.");
      }
    },

    async save(state) {
      await call(`/set/${encodeURIComponent(KEY)}`, {
        method: "POST",
        body: JSON.stringify(state),
      });
    },

    /** SET NX EX is atomic, so two requests cannot both hold the lock. */
    async lock(name, ttlSeconds) {
      const key = encodeURIComponent(`fenora-social:lock:${name}`);
      const response = await call(`/set/${key}/1?NX&EX=${ttlSeconds}`, {
        method: "POST",
      });
      const body = await response.json();
      return body?.result === "OK";
    },

    async unlock(name) {
      const key = encodeURIComponent(`fenora-social:lock:${name}`);
      try {
        await call(`/del/${key}`, { method: "POST" });
      } catch {
        // The lock expires on its own.
      }
    },
  };
}

export function createStore(config) {
  if (config.redis?.url && config.redis?.token) return redisStore(config.redis);
  return fileStore(config.dataFile);
}
