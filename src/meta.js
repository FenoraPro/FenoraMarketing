import { jsonRequest } from "./http.js";

const GRAPH = "https://graph.facebook.com";

export function metaReady(config) {
  return Boolean(config.meta.appId && config.meta.appSecret);
}

export const SCOPES = {
  facebook: ["pages_show_list", "pages_manage_posts", "pages_read_engagement"],
  instagram: [
    "pages_show_list",
    "pages_read_engagement",
    "instagram_basic",
    "instagram_content_publish",
  ],
};

export function callbackUrl(origin, platform) {
  return `${origin}/api/auth/${platform}/callback`;
}

export function authorizeUrl(config, platform, state, origin) {
  const params = new URLSearchParams({
    client_id: config.meta.appId,
    redirect_uri: callbackUrl(origin, platform),
    response_type: "code",
    scope: SCOPES[platform].join(","),
    state,
  });
  return `https://www.facebook.com/${config.meta.graphVersion}/dialog/oauth?${params}`;
}

export async function exchangeCode(config, code, origin, platform) {
  const params = new URLSearchParams({
    client_id: config.meta.appId,
    client_secret: config.meta.appSecret,
    redirect_uri: callbackUrl(origin, platform),
    code,
  });
  const data = await jsonRequest(
    `${GRAPH}/${config.meta.graphVersion}/oauth/access_token?${params}`,
  );
  if (!data?.access_token) throw new Error("Meta did not return an access token.");
  return data;
}

/**
 * A short-lived token lasts about an hour. The long-lived one lasts about
 * 60 days. Page tokens taken from it keep working until access is revoked.
 */
export async function toLongLived(config, shortToken) {
  const params = new URLSearchParams({
    grant_type: "fb_exchange_token",
    client_id: config.meta.appId,
    client_secret: config.meta.appSecret,
    fb_exchange_token: shortToken,
  });
  const data = await jsonRequest(
    `${GRAPH}/${config.meta.graphVersion}/oauth/access_token?${params}`,
  );
  if (!data?.access_token) throw new Error("Meta did not return a long-lived token.");
  return data;
}

export async function listPages(config, userToken, { withInstagram = false } = {}) {
  const base = "id,name,access_token";
  const fields = withInstagram
    ? `${base},instagram_business_account{id,username}`
    : base;
  let url = `${GRAPH}/${config.meta.graphVersion}/me/accounts?fields=${encodeURIComponent(fields)}&limit=100`;
  const pages = [];

  for (let index = 0; index < 10 && url; index += 1) {
    const data = await jsonRequest(url, { token: userToken });
    if (Array.isArray(data?.data)) pages.push(...data.data);
    url = data?.paging?.next || null;
  }

  return pages
    .filter((page) => page?.id && page?.access_token)
    .map((page) => ({
      id: String(page.id),
      name: page.name || String(page.id),
      accessToken: page.access_token,
      instagram: page.instagram_business_account?.id
        ? {
            id: String(page.instagram_business_account.id),
            username: page.instagram_business_account.username || null,
          }
        : null,
    }));
}

/**
 * A new login may not include the Instagram field (different scopes).
 * Keep what the previous login knew.
 */
export function mergePages(oldPages = [], newPages = []) {
  const byId = new Map();
  for (const page of oldPages) byId.set(page.id, page);
  for (const page of newPages) {
    const previous = byId.get(page.id);
    byId.set(page.id, {
      ...previous,
      ...page,
      instagram: page.instagram ?? previous?.instagram ?? null,
    });
  }
  return [...byId.values()];
}

export function chooseFacebookPage(pages, preferredPageId) {
  return pages.find((page) => page.id === preferredPageId) || pages[0] || null;
}

export function chooseInstagramPage(pages, { preferredPageId, preferredIgId } = {}) {
  const withInstagram = pages.filter((page) => page.instagram?.id);
  return (
    withInstagram.find((page) => preferredIgId && page.instagram.id === preferredIgId) ||
    withInstagram.find((page) => preferredPageId && page.id === preferredPageId) ||
    withInstagram[0] ||
    null
  );
}

export function expiresAt(token) {
  return token.expires_in ? Date.now() + Number(token.expires_in) * 1000 : null;
}
