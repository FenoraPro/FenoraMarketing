const $ = (id) => document.getElementById(id);
const submitButton = () =>
  document.querySelector('#composer button[type="submit"]');

const node = (tag, props = {}, children = []) => {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") element.className = value;
    else if (key === "text") element.textContent = value;
    else if (key === "dataset") Object.assign(element.dataset, value);
    else element.setAttribute(key, value);
  }
  for (const child of children) {
    if (child) element.append(child);
  }
  return element;
};

let state = { posts: [], accounts: null, demo: false };
let view = "posts";
let editingId = null;
let uploading = false;

const VIDEO_URL = /\.(mp4|mov|m4v|webm)(?:$|[?#])/i;
const isVideoUrl = (url) => typeof url === "string" && VIDEO_URL.test(url);

const UK_TZ = "Europe/London";

function ukParts(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: UK_TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

// Turn a datetime-local value, read as UK wall time, into an ISO instant.
function ukWallToIso(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
  if (!match) return "";
  const [, y, m, d, h, min] = match.map(Number);
  const wall = Date.UTC(y, m - 1, d, h, min);
  const offsetAt = (ms) => {
    const p = ukParts(new Date(ms));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - ms;
  };
  let instant = wall - offsetAt(wall);
  instant = wall - offsetAt(instant);
  return new Date(instant).toISOString();
}

// Turn a stored ISO instant into a datetime-local value in UK time.
function isoToUkWall(iso) {
  if (!iso) return "";
  const p = ukParts(new Date(iso));
  const pad = (n) => String(n).padStart(2, "0");
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

function ukTimeText(iso) {
  try {
    return new Date(iso).toLocaleString("en-GB", {
      timeZone: UK_TZ,
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function syncComposerButton() {
  const button = submitButton();
  if (!button) return;
  if (editingId) button.textContent = "Save changes";
  else button.textContent = $("f-schedule").value ? "Schedule post" : "Save draft";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "content-type": "application/json" },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status}).`);
    // A deployment that is not set up lists what is missing. Show all of it.
    error.details = Array.isArray(data.problems) ? data.problems : [];
    throw error;
  }
  return data;
}

function notice(message, isError = false) {
  const line = $("notice");
  if (!message) {
    line.hidden = true;
    line.textContent = "";
    return;
  }
  line.textContent = message;
  line.classList.toggle("error", isError);
  line.hidden = false;
}

function setBusy(button, busy) {
  if (button) button.disabled = busy;
}

function show(signedIn) {
  $("login").hidden = signedIn;
  $("app").hidden = !signedIn;
  $("nav").hidden = !signedIn;
  $("signout").hidden = !signedIn;
  $("demo").hidden = !(signedIn && state.demo);
}

function switchView(next) {
  view = next;
  $("posts-view").hidden = next !== "posts";
  $("posters-view").hidden = next !== "posters";
  $("accounts-view").hidden = next !== "accounts";
  for (const button of $("nav").querySelectorAll("button")) {
    button.classList.toggle("active", button.dataset.view === next);
  }
  notice("");
}

async function load() {
  state = await api("/api/state");
  render();
}

function render() {
  renderPosts();
  renderPosters();
  renderAccounts();
}

function openComposer(post = null) {
  editingId = post?.id || null;
  $("f-name").value = post?.name || "";
  $("f-facebook").value = post?.facebook || "";
  $("f-instagram").value = post?.instagram || "";
  $("f-image").value = post?.image || "";
  $("f-alt").value = post?.alt || "";
  $("f-schedule").value = isoToUkWall(post?.scheduledAt);
  $("upload-status").textContent = "";
  $("composer").hidden = false;
  syncComposerButton();
  $("f-facebook").focus();
}

function closeComposer() {
  editingId = null;
  uploading = false;
  $("composer").reset();
  $("upload-status").textContent = "";
  $("composer").hidden = true;
  syncComposerButton();
}

// Ask the desk for a short-lived upload token, then send the file straight to
// Vercel Blob. The file never passes through the desk server.
function uploadMedia(file, onProgress) {
  const clean =
    (file.name || "upload")
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(-80) || "upload";
  const pathname = `ads/${crypto.randomUUID()}-${clean}`;

  return fetch("/api/media/upload", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      type: "blob.generate-client-token",
      payload: { pathname, clientPayload: null, multipart: false },
    }),
  })
    .then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.clientToken) {
        throw new Error(
          data.error || `The upload could not start (${response.status}).`,
        );
      }
      return data.clientToken;
    })
    .then(
      (clientToken) =>
        new Promise((resolve, reject) => {
          const storeId = clientToken.split("_")[3];
          const xhr = new XMLHttpRequest();
          xhr.open(
            "PUT",
            `https://vercel.com/api/blob/?pathname=${encodeURIComponent(pathname)}`,
          );
          xhr.setRequestHeader("authorization", `Bearer ${clientToken}`);
          xhr.setRequestHeader("x-vercel-blob-store-id", storeId);
          xhr.setRequestHeader("x-api-version", "13");
          xhr.setRequestHeader(
            "x-api-blob-request-id",
            `${storeId}:${Date.now()}:${Math.random().toString(16).slice(2)}`,
          );
          xhr.setRequestHeader("x-api-blob-request-attempt", "0");
          xhr.setRequestHeader(
            "x-content-type",
            file.type || "application/octet-stream",
          );
          xhr.setRequestHeader("x-vercel-blob-access", "public");
          xhr.upload.addEventListener("progress", (event) => {
            if (event.lengthComputable) onProgress(event.loaded / event.total);
          });
          xhr.addEventListener("load", () => {
            let data = {};
            try {
              data = JSON.parse(xhr.responseText);
            } catch {
              // Not JSON: the status code gives the error below.
            }
            if (xhr.status >= 200 && xhr.status < 300 && data.url) {
              resolve(data);
            } else {
              const message =
                data?.error?.message || `The upload failed (${xhr.status}).`;
              reject(
                new Error(
                  /private store/i.test(message)
                    ? "Uploads need a public Blob store. In Vercel, create a Blob store with Public access and connect it to this project."
                    : message,
                ),
              );
            }
          });
          xhr.addEventListener("error", () =>
            reject(
              new Error("The upload failed. Check your connection and try again."),
            ),
          );
          xhr.send(file);
        }),
    );
}

function platformText(post) {
  const names = [];
  if (post.facebook) names.push("Facebook");
  if (post.instagram) names.push("Instagram");
  return names.join(" · ");
}

function imageSrc(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url, location.origin);
    if (parsed.origin === location.origin) return parsed.pathname;
  } catch {
    // Not a valid URL: use it as it is.
  }
  return url;
}

function platformName(key) {
  if (key === "facebook") return "Facebook";
  if (key === "instagram") return "Instagram";
  return key;
}

function statusText(status) {
  return (
    {
      draft: "Draft",
      scheduled: "Scheduled",
      published: "Published",
      partial: "Partly published",
      failed: "Failed",
    }[status] || status
  );
}

function renderPosts() {
  const list = $("list");
  list.replaceChildren();
  $("empty").hidden = state.posts.length > 0;

  for (const post of state.posts) {
    const actions = node("div", { class: "actions spacer" });

    if (
      post.status === "draft" ||
      post.status === "scheduled" ||
      post.status === "failed"
    ) {
      const edit = node("button", {
        type: "button",
        class: "secondary",
        text: "Edit",
      });
      edit.addEventListener("click", () => {
        notice("");
        openComposer(post);
      });
      actions.append(edit);
    }

    if (post.status !== "published") {
      const publish = node("button", {
        type: "button",
        text: post.status === "scheduled" ? "Publish now" : "Publish",
      });
      publish.addEventListener("click", async () => {
        const question =
          post.status === "scheduled" && post.scheduledAt
            ? `Publish "${post.name}" now? It is scheduled for ${ukTimeText(post.scheduledAt)} UK time.`
            : `Publish "${post.name}" now?`;
        if (!confirm(question)) return;
        setBusy(publish, true);
        notice("Publishing…");
        try {
          const result = await api(`/api/posts/${post.id}/publish`, {
            method: "POST",
          });
          if (result.pending) {
            notice(
              result.message ||
                "Instagram is still processing the video. Press Publish again in a minute.",
            );
            await load();
            return;
          }
          const updated = result.post;
          const failed = (updated.results || []).find((row) => !row.ok);

          if (updated.status === "published") {
            notice("Published.");
          } else if (updated.status === "partial") {
            const done = (updated.results || [])
              .filter((row) => row.ok)
              .map((row) => row.platform);
            notice(
              `Published on ${done.map(platformName).join(", ")}. ${platformName(failed.platform)} failed: ${failed.error}`,
              true,
            );
          } else {
            notice(
              `Not published. ${platformName(failed.platform)}: ${failed.error}`,
              true,
            );
          }
          await load();
        } catch (error) {
          notice(error.message, true);
        } finally {
          setBusy(publish, false);
        }
      });
      actions.append(publish);
    }

    const remove = node("button", {
      type: "button",
      class: "link",
      text: "Remove",
    });
    remove.addEventListener("click", async () => {
      if (
        !confirm(
          "Remove this record? A post that is already published stays on Facebook or Instagram.",
        )
      ) {
        return;
      }
      try {
        await api(`/api/posts/${post.id}`, { method: "DELETE" });
        await load();
      } catch (error) {
        notice(error.message, true);
      }
    });
    actions.append(remove);

    const top = node("div", { class: "post-top" }, [
      node("p", { class: "post-name", text: post.name }),
      node("span", {
        class: `status ${post.status}`,
        text: statusText(post.status),
      }),
      node("span", { class: "meta", text: platformText(post) }),
      actions,
    ]);

    const results = node("ul", { class: "results" });
    for (const row of post.results || []) {
      results.append(
        node("li", {
          class: row.ok ? "" : "bad",
          text: row.ok
            ? `${platformName(row.platform)}: posted${row.url ? ` — ${row.url}` : ""}`
            : `${platformName(row.platform)}: ${row.error}`,
        }),
      );
    }

    const details = node("details", {}, [
      node("summary", { class: "meta", text: "Show text" }),
      node("div", { class: "post-text" }),
    ]);

    const body = details.querySelector(".post-text");
    if (post.facebook) {
      body.append(
        node("h3", { text: "Facebook" }),
        node("div", { text: post.facebook }),
      );
    }
    if (post.instagram) {
      body.append(
        node("h3", { text: "Instagram" }),
        node("div", { text: post.instagram }),
      );
    }
    if (post.image) {
      body.append(
        node("h3", { text: isVideoUrl(post.image) ? "Video" : "Image" }),
        node("div", { text: post.image }),
      );
    }
    for (const warning of post.warnings || []) {
      body.append(node("p", { class: "warn", text: warning }));
    }

    list.append(
      node("li", { class: "post" }, [
        node("div", { class: "post-main" }, [
          post.image ? posterThumb(post) : null,
          node("div", { class: "post-body" }, [
            top,
            node("div", { class: "meta", text: dateText(post) }),
            post.results?.length ? results : null,
            details,
          ]),
        ]),
      ]),
    );
  }
}

function posterThumb(post) {
  if (isVideoUrl(post.image)) {
    return node("div", { class: "post-thumb post-video", text: "Video" });
  }
  const thumb = node("img", {
    class: "post-thumb",
    src: imageSrc(post.image),
    alt: "",
    loading: "lazy",
    width: "64",
    height: "80",
  });
  thumb.addEventListener("error", () => thumb.remove());
  return thumb;
}

function renderPosters() {
  const grid = $("poster-grid");
  grid.replaceChildren();
  const posters = state.posts
    .filter((post) => post.image && /\/campaigns\/[a-z0-9-]+\//.test(post.image))
    .sort((left, right) => String(left.name).localeCompare(String(right.name)));

  $("posters-empty").hidden = posters.length > 0;
  $("posters-note").hidden = posters.length === 0;

  for (const post of posters) {
    const src = imageSrc(post.image);
    const tile = node(
      "a",
      {
        class: "poster-tile",
        href: src,
        target: "_blank",
        rel: "noopener",
      },
      [
        node("img", {
          src,
          alt: post.alt || post.name || "",
          loading: "lazy",
          decoding: "async",
          width: "1080",
          height: "1350",
        }),
        node("span", { class: "poster-cap" }, [
          node("span", { class: "poster-name", text: post.name }),
          node("span", {
            class: `status ${post.status}`,
            text: statusText(post.status),
          }),
        ]),
      ],
    );
    grid.append(node("li", {}, [tile]));
  }
}

function dateText(post) {
  if (post.status === "scheduled" && post.scheduledAt) {
    return `Scheduled for ${ukTimeText(post.scheduledAt)} UK time`;
  }
  const raw = post.publishedAt || post.createdAt;
  if (!raw) return "";
  try {
    return new Date(raw).toLocaleString("en-GB", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return raw;
  }
}

function expiryWarning(expiresAt) {
  if (!expiresAt) return null;
  const left = Number(expiresAt) - Date.now();
  if (left <= 0) return "The Meta login has expired. Press Reconnect.";
  if (left < 7 * 24 * 60 * 60 * 1000) {
    const days = Math.ceil(left / (24 * 60 * 60 * 1000));
    return `The Meta login expires in ${days} day${days === 1 ? "" : "s"}. Press Reconnect.`;
  }
  return null;
}

function renderAccounts() {
  const box = $("accounts");
  box.replaceChildren();
  if (!state.accounts) return;

  for (const platform of ["facebook", "instagram"]) {
    const account = state.accounts[platform];
    const card = node("div", { class: "account" });
    card.append(
      node("h2", {
        text: platform === "facebook" ? "Facebook Page" : "Instagram",
      }),
    );

    if (!account.connected) {
      card.append(node("p", { class: "muted", text: "Not connected." }));
    } else {
      const name =
        platform === "facebook"
          ? account.pageName
          : `@${account.username || "unknown"}`;
      card.append(node("p", { class: "muted", text: `Connected: ${name}` }));

      const warning = expiryWarning(account.expiresAt);
      if (warning) card.append(node("p", { class: "warn", text: warning }));
    }

    if (account.pages.length > 0) {
      const select = node("select");
      for (const page of account.pages) {
        const label =
          platform === "facebook" ? page.name : `@${page.username || page.name}`;
        const option = node("option", { value: page.id, text: label });
        if (page.id === account.pageId) option.selected = true;
        select.append(option);
      }

      const save = node("button", { type: "button", text: "Save" });
      save.addEventListener("click", async () => {
        setBusy(save, true);
        try {
          state = await api(`/api/accounts/${platform}/page`, {
            method: "POST",
            body: JSON.stringify({ pageId: select.value }),
          });
          renderAccounts();
          notice("Saved.");
        } catch (error) {
          notice(error.message, true);
        } finally {
          setBusy(save, false);
        }
      });

      card.append(
        node("div", { class: "row" }, [
          node("label", { text: "Page" }, [select]),
          save,
        ]),
      );
    }

    card.append(
      node("div", {}, [
        node("a", {
          href: `/api/auth/${platform}/start`,
          text: account.connected ? "Reconnect" : "Connect",
        }),
      ]),
    );

    box.append(card);
  }
}

async function boot() {
  try {
    const session = await api("/api/session");
    state.demo = session.demo;

    const params = new URLSearchParams(location.search);

    show(session.authed);
    if (session.authed) {
      await load();
      switchView("posts");
    } else {
      $("password").focus();
    }

    if (params.get("error")) notice(params.get("error"), true);
    if (params.get("connected")) {
      notice(
        `${params.get("connected") === "facebook" ? "Facebook" : "Instagram"} connected.`,
      );
    }
    if (params.has("error") || params.has("connected")) {
      history.replaceState({}, "", "/");
    }
  } catch (error) {
    // Show every missing setting, not just the first line.
    notice([error.message, ...(error.details || [])].join(" "), true);
    $("login").hidden = false;
  }
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;
  setBusy(button, true);
  try {
    await api("/api/login", {
      method: "POST",
      body: JSON.stringify({ password: $("password").value }),
    });
    $("password").value = "";
    show(true);
    await load();
    switchView("posts");
  } catch (error) {
    notice(error.message, true);
  } finally {
    setBusy(button, false);
  }
});

$("signout").addEventListener("click", async () => {
  await api("/api/logout", { method: "POST" });
  state = { posts: [], accounts: null, demo: false };
  closeComposer();
  show(false);
  notice("");
});

for (const button of $("nav").querySelectorAll("button")) {
  button.addEventListener("click", () => switchView(button.dataset.view));
}

$("new").addEventListener("click", () => {
  notice("");
  openComposer();
});

$("cancel").addEventListener("click", () => {
  closeComposer();
});

$("f-schedule").addEventListener("input", syncComposerButton);

$("f-file").addEventListener("change", async () => {
  const file = $("f-file").files?.[0];
  const status = $("upload-status");
  if (!file) return;
  uploading = true;
  status.textContent = "Uploading… 0%";
  try {
    const blob = await uploadMedia(file, (fraction) => {
      status.textContent = `Uploading… ${Math.round(fraction * 100)}%`;
    });
    $("f-image").value = blob.url;
    status.textContent = `Uploaded ${file.name}. The media URL is filled in.`;
    notice("");
  } catch (error) {
    status.textContent = error.message;
    $("f-file").value = "";
    notice(error.message, true);
  } finally {
    uploading = false;
    syncComposerButton();
  }
});

$("composer").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (uploading) {
    notice("The file is still uploading. Wait for the upload to finish.", true);
    return;
  }
  const button = event.submitter;
  const editing = editingId;
  const scheduleValue = $("f-schedule").value;
  const scheduledAt = scheduleValue ? ukWallToIso(scheduleValue) : "";
  const payload = {
    name: $("f-name").value,
    facebook: $("f-facebook").value,
    instagram: $("f-instagram").value,
    image: $("f-image").value,
    alt: $("f-alt").value,
    scheduledAt,
  };

  setBusy(button, true);
  try {
    await api(editing ? `/api/posts/${editing}` : "/api/posts", {
      method: editing ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    closeComposer();
    notice(
      editing
        ? "Changes saved."
        : scheduledAt
          ? "Post scheduled."
          : "Draft saved.",
    );
    await load();
  } catch (error) {
    notice(error.message, true);
  } finally {
    setBusy(button, false);
  }
});

boot();
