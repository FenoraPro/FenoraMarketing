export function emptyState() {
  return {
    version: 1,
    meta: null,
    facebook: null,
    instagram: null,
    posts: [],
  };
}

function pageLike(page) {
  return page && typeof page.id === "string" && typeof page.accessToken === "string";
}

/** Keep only the shapes this app writes. A corrupt store must not break the UI. */
export function normalizeState(value) {
  if (!value || typeof value !== "object") return emptyState();

  const pages = Array.isArray(value.meta?.pages)
    ? value.meta.pages.filter(pageLike).map((page) => ({
        id: page.id,
        name: typeof page.name === "string" ? page.name : page.id,
        accessToken: page.accessToken,
        instagram:
          page.instagram && typeof page.instagram.id === "string"
            ? {
                id: page.instagram.id,
                username:
                  typeof page.instagram.username === "string"
                    ? page.instagram.username
                    : null,
              }
            : null,
      }))
    : [];

  return {
    version: 1,
    meta: value.meta
      ? {
          expiresAt: Number(value.meta.expiresAt) || null,
          connectedAt: value.meta.connectedAt || null,
          pages,
        }
      : null,
    facebook:
      value.facebook && typeof value.facebook.pageId === "string"
        ? { pageId: value.facebook.pageId }
        : null,
    instagram:
      value.instagram && typeof value.instagram.pageId === "string"
        ? { pageId: value.instagram.pageId }
        : null,
    posts: Array.isArray(value.posts)
      ? value.posts.filter((post) => post && typeof post.id === "string")
      : [],
  };
}
