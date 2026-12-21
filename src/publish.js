import { isVideoUrl } from "./posts.js";
import { fetchBytes, formRequest, jsonRequest, multipartRequest } from "./http.js";

const GRAPH = "https://graph.facebook.com";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Instagram is still processing a video container. Call publish again to resume. */
export class ContainerPendingError extends Error {
  constructor(containerId, message) {
    super(message);
    this.name = "ContainerPendingError";
    this.containerId = containerId;
  }
}

function isJpeg(buffer) {
  return (
    buffer.length > 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
}

/**
 * Instagram fetches the image. Check the bytes now, so a PNG or WebP gives a
 * clear message here instead of an obscure Meta error.
 */
export async function verifyJpeg(url) {
  const { buffer } = await fetchBytes(url, { maxBytes: 8 * 1024 * 1024 });
  if (!isJpeg(buffer)) {
    throw new Error(
      "Instagram accepts JPEG images only. Upload a .jpg file and use that URL.",
    );
  }
}

export async function publishFacebook(config, page, post) {
  const base = `${GRAPH}/${config.meta.graphVersion}/${page.id}`;

  if (!post.image) {
    const data = await jsonRequest(`${base}/feed`, {
      method: "POST",
      token: page.accessToken,
      body: { message: post.facebook },
    });
    if (!data?.id) throw new Error("Facebook did not return a post id.");
    return { id: String(data.id), url: `https://www.facebook.com/${data.id}` };
  }

  const form = new FormData();
  form.set("message", post.facebook);
  form.set("published", "true");
  form.set("url", post.image);

  const data = await multipartRequest(`${base}/photos`, form, {
    token: page.accessToken,
  });
  const id = data?.post_id || data?.id;
  if (!id) throw new Error("Facebook did not return a post id.");
  return { id: String(id), url: `https://www.facebook.com/${id}` };
}

/**
 * Publish a photo, or a video as a Reel. A Reel container can take longer than
 * one request allows, so a still-processing container comes back as a
 * ContainerPendingError. Pass its id in options.containerId to resume it
 * instead of creating a second container.
 */
export async function publishInstagram(config, account, post, options = {}) {
  const version = config.meta.graphVersion;
  const user = `${GRAPH}/${version}/${account.igUserId}`;
  const video = isVideoUrl(post.image);

  let containerId = options.containerId || null;
  if (!containerId) {
    let fields;
    if (video) {
      fields = {
        media_type: "REELS",
        video_url: post.image,
        caption: post.instagram,
        share_to_feed: "true",
      };
    } else {
      await verifyJpeg(post.image);
      fields = { image_url: post.image, caption: post.instagram };
      if (post.alt) fields.alt_text = post.alt;
    }

    const container = await formRequest(`${user}/media`, fields, {
      token: account.accessToken,
    });
    if (!container?.id) throw new Error("Instagram did not return a container id.");
    containerId = container.id;
  }

  await waitForContainer(config, account.accessToken, containerId, {
    video,
    attempts: video ? 14 : 10,
    intervalMs: video ? (options.pollIntervalMs ?? 3000) : 2000,
  });

  const published = await formRequest(
    `${user}/media_publish`,
    { creation_id: containerId },
    { token: account.accessToken },
  );
  const mediaId = published?.id;
  if (!mediaId) throw new Error("Instagram did not return a media id.");

  let url = null;
  try {
    const detail = await jsonRequest(
      `${GRAPH}/${version}/${mediaId}?fields=permalink`,
      { token: account.accessToken },
    );
    url = detail?.permalink || null;
  } catch {
    // The post exists. A missing permalink is not a failure.
  }

  return { id: String(mediaId), url };
}

async function waitForContainer(
  config,
  token,
  containerId,
  { video = false, attempts = 10, intervalMs = 2000 } = {},
) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const data = await jsonRequest(
      `${GRAPH}/${config.meta.graphVersion}/${containerId}?fields=status_code,status`,
      { token },
    );
    const code = data?.status_code;
    if (!code || code === "FINISHED" || code === "PUBLISHED") return;
    if (code === "ERROR" || code === "EXPIRED") {
      const hint = video
        ? "Check the video is an MP4 or MOV file, 3 seconds to 15 minutes and under 300 MB."
        : "Use a JPEG between 4:5 and 1.91:1.";
      throw new Error(
        `Instagram rejected the ${video ? "video" : "image"}: ${data?.status || code}. ${hint}`,
      );
    }
    await sleep(intervalMs);
  }
  if (video) {
    throw new ContainerPendingError(
      containerId,
      "Instagram is still processing the video. Press Publish again in a minute.",
    );
  }
  throw new Error("Instagram is still processing the image. Try again in a moment.");
}
