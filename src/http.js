const DEFAULT_TIMEOUT_MS = 30_000;

let fetchImpl = (...args) => globalThis.fetch(...args);

/** Tests replace the network layer with this. */
export function setFetch(fn) {
  fetchImpl = fn || ((...args) => globalThis.fetch(...args));
}

export class HttpError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.body = body;
  }
}

export function messageFrom(json, text, status) {
  const meta = json?.error;
  if (meta) {
    const parts = [meta.message, meta.error_user_msg].filter(Boolean);
    if (meta.code || meta.error_subcode) {
      parts.push(
        `code ${meta.code ?? "?"}${meta.error_subcode ? `/${meta.error_subcode}` : ""}`,
      );
    }
    if (parts.length) return parts.join(" — ");
  }
  if (typeof json?.title === "string" && json.title) {
    return json.detail ? `${json.title} — ${json.detail}` : json.title;
  }
  if (typeof json?.detail === "string" && json.detail) return json.detail;
  if (Array.isArray(json?.errors) && json.errors.length) {
    const joined = json.errors
      .map((err) => err?.message || err?.detail || err?.title)
      .filter(Boolean)
      .join("; ");
    if (joined) return joined;
  }
  if (typeof json?.message === "string" && json.message) return json.message;
  const snippet = String(text || "").trim().slice(0, 300);
  return snippet || `HTTP ${status}`;
}

async function send(url, init = {}) {
  try {
    return await fetchImpl(url, {
      ...init,
      signal: init.signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });
  } catch (err) {
    const reason = err?.cause?.code || err?.name || "network error";
    throw new HttpError(0, `Could not reach ${new URL(url).host}: ${reason}`);
  }
}

async function settle(response) {
  const text = await response.text();
  let json;
  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }
  return { response, text, json };
}

function raise({ response, text, json }) {
  throw new HttpError(
    response.status,
    messageFrom(json, text, response.status),
    json ?? text,
  );
}

export async function jsonRequest(url, options = {}) {
  const { method = "GET", token, body, headers = {} } = options;
  const finalHeaders = { Accept: "application/json", ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  if (body !== undefined) finalHeaders["Content-Type"] = "application/json";

  const result = await settle(
    await send(url, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  if (!result.response.ok) raise(result);
  return result.json ?? result.text;
}

export async function formRequest(url, fields, options = {}) {
  const { method = "POST", token, headers = {} } = options;
  const finalHeaders = { Accept: "application/json", ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;
  finalHeaders["Content-Type"] = "application/x-www-form-urlencoded";

  const body = fields instanceof URLSearchParams ? fields : new URLSearchParams(fields);
  const result = await settle(await send(url, { method, headers: finalHeaders, body }));
  if (!result.response.ok) raise(result);
  return result.json ?? result.text;
}

export async function multipartRequest(url, form, options = {}) {
  const { method = "POST", token, headers = {} } = options;
  const finalHeaders = { Accept: "application/json", ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  const result = await settle(
    await send(url, { method, headers: finalHeaders, body: form }),
  );
  if (!result.response.ok) raise(result);
  return result.json ?? result.text;
}

export async function fetchBytes(url, { maxBytes = 8 * 1024 * 1024 } = {}) {
  const response = await send(url);
  if (!response.ok) {
    throw new HttpError(
      response.status,
      `Could not download the image (HTTP ${response.status}). Use a public image URL.`,
    );
  }
  const declared = Number(response.headers.get("content-length") || 0);
  if (declared && declared > maxBytes) {
    throw new HttpError(413, "The image is larger than 8 MB.");
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > maxBytes) {
    throw new HttpError(413, "The image is larger than 8 MB.");
  }
  return {
    buffer,
    contentType: (response.headers.get("content-type") || "").split(";")[0].trim(),
  };
}
