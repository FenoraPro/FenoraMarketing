const MAX_BODY = 1_000_000;

/**
 * Vercel's rewrite can arrive with the real path or as /api/index with the
 * path in a query parameter. Both forms give the same API path here.
 */
export function requestPath(request) {
  const url = new URL(request.url);
  const forwarded = url.searchParams.get("path");
  if ((url.pathname === "/api/index" || url.pathname === "/api") && forwarded) {
    return `/api/${forwarded.replace(/^\/+/, "")}`;
  }
  return url.pathname;
}

/**
 * Vercel calls a `fetch` handler with a web Request and expects a web
 * Response. The app uses Node's request and response objects. This adapter
 * joins the two, so one function can serve every /api path.
 */
export function toWebHandler(nodeHandler) {
  return async function handleRequest(request) {
    try {
      const url = new URL(request.url);
      const pathname = requestPath(request);
      const query = new URLSearchParams(url.search);
      // The path parameter is ours, not part of the API query.
      query.delete("path");
      const search = query.toString();
      const headers = Object.fromEntries(request.headers);
      if (!headers.host) {
        headers.host = headers["x-forwarded-host"] || url.host;
      }
      if (!headers["x-forwarded-proto"]) {
        headers["x-forwarded-proto"] = url.protocol.replace(":", "");
      }

      let body;
      if (request.method !== "GET" && request.method !== "HEAD") {
        body = await request.text();
        if (body.length > MAX_BODY) {
          return jsonResponse(413, { error: "The request is too large." });
        }
      }

      let status = 200;
      let payload = "";
      const responseHeaders = new Headers();

      const res = {
        get statusCode() {
          return status;
        },
        set statusCode(value) {
          status = Number(value) || 200;
        },
        setHeader(name, value) {
          if (Array.isArray(value)) {
            responseHeaders.delete(name);
            for (const item of value) responseHeaders.append(name, String(item));
          } else {
            responseHeaders.set(name, String(value));
          }
        },
        getHeader(name) {
          return responseHeaders.get(name);
        },
        removeHeader(name) {
          responseHeaders.delete(name);
        },
        write(chunk) {
          payload += toText(chunk);
          return true;
        },
        end(chunk) {
          if (chunk !== undefined) payload += toText(chunk);
        },
        get headersSent() {
          return false;
        },
      };

      await nodeHandler(
        {
          url: search ? `${pathname}?${search}` : pathname,
          method: request.method,
          headers,
          body,
        },
        res,
      );

      const empty = status === 204 || status === 304;
      return new Response(empty || !payload ? null : payload, {
        status,
        headers: responseHeaders,
      });
    } catch (error) {
      console.error("Request failed:", error);
      return jsonResponse(500, {
        error: "Something went wrong. Check the Vercel logs.",
      });
    }
  };
}

function toText(chunk) {
  if (typeof chunk === "string") return chunk;
  if (chunk instanceof Uint8Array) return new TextDecoder().decode(chunk);
  return String(chunk ?? "");
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
