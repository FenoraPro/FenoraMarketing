import { setFetch } from "../src/http.js";

/**
 * Replace the network layer. The handler returns one of:
 *   { body, status }              JSON
 *   { binary, contentType }       raw bytes
 * Returns the list of calls for inspection.
 */
export function fakeFetch(handler) {
  const calls = [];

  setFetch(async (url, init = {}) => {
    const call = {
      url: String(url),
      method: init.method || "GET",
      headers: init.headers || {},
      body: init.body,
    };
    calls.push(call);

    const result = (await handler(call)) || {};

    if (result.binary) {
      return new Response(result.binary, {
        status: result.status ?? 200,
        headers: { "content-type": result.contentType || "application/octet-stream" },
      });
    }

    return new Response(JSON.stringify(result.body ?? {}), {
      status: result.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  });

  return calls;
}

export function resetFetch() {
  setFetch(null);
}

export const jpegBytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
export const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
