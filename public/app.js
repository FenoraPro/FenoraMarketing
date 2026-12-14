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
  renderAccounts();
}

function openComposer(post = null) {
  editingId = post?.id || null;
  $("f-name").value = post?.name || "";
  $("f-facebook").value = post?.facebook || "";
  $("f-instagram").value = post?.instagram || "";
  $("f-image").value = post?.image || "";
  $("f-alt").value = post?.alt || "";
  submitButton().textContent = editingId ? "Save changes" : "Save draft";
  $("composer").hidden = false;
  $("f-facebook").focus();
}

function closeComposer() {
  editingId = null;
  $("composer").reset();
  $("composer").hidden = true;
  submitButton().textContent = "Save draft";
}

function platformText(post) {
  const names = [];
  if (post.facebook) names.push("Facebook");
  if (post.instagram) names.push("Instagram");
  return names.join(" · ");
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

    if (post.status === "draft" || post.status === "failed") {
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
      const publish = node("button", { type: "button", text: "Publish" });
      publish.addEventListener("click", async () => {
        if (!confirm(`Publish "${post.name}" now?`)) return;
        setBusy(publish, true);
        notice("Publishing…");
        try {
          const result = await api(`/api/posts/${post.id}/publish`, {
            method: "POST",
          });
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
      body.append(node("h3", { text: "Image" }), node("div", { text: post.image }));
    }
    for (const warning of post.warnings || []) {
      body.append(node("p", { class: "warn", text: warning }));
    }

    list.append(
      node("li", { class: "post" }, [
        top,
        node("div", { class: "meta", text: dateText(post) }),
        post.results?.length ? results : null,
        details,
      ]),
    );
  }
}

function dateText(post) {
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

$("composer").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;
  const editing = editingId;
  const payload = {
    name: $("f-name").value,
    facebook: $("f-facebook").value,
    instagram: $("f-instagram").value,
    image: $("f-image").value,
    alt: $("f-alt").value,
  };

  setBusy(button, true);
  try {
    await api(editing ? `/api/posts/${editing}` : "/api/posts", {
      method: editing ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    closeComposer();
    notice(editing ? "Changes saved." : "Draft saved.");
    await load();
  } catch (error) {
    notice(error.message, true);
  } finally {
    setBusy(button, false);
  }
});

boot();
