import crypto from "node:crypto";

export const LIMITS = {
  facebook: 63_206,
  instagram: 2_200,
};

const NON_JPEG = /\.(png|webp|gif|avif|heic|bmp|tiff)$/i;
const VIDEO = /\.(mp4|mov|m4v|webm)(?:$|[?#])/i;

/** True when the media URL points at a video file. */
export function isVideoUrl(url) {
  return typeof url === "string" && VIDEO.test(url);
}
const ISO_SCHEDULE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/;

export class ValidationError extends Error {
  constructor(problems) {
    super(problems.join(" "));
    this.name = "ValidationError";
    this.problems = problems;
  }
}

const text = (value) =>
  typeof value === "string" ? value.trim() : "";

/**
 * Read an optional schedule time. It must carry a time zone, so the same
 * value means the same moment on the server and in the browser.
 */
function parseSchedule(value) {
  if (value === undefined || value === null) return { value: null };
  if (typeof value !== "string") {
    return { error: "The schedule time must be an ISO date with a time zone." };
  }
  const raw = value.trim();
  if (!raw) return { value: null };

  const match = ISO_SCHEDULE.exec(raw);
  if (!match) {
    return {
      error:
        "The schedule time must be an ISO date with a time zone, for example 2026-12-16T14:00:00Z.",
    };
  }
  const [, year, month, day, hour, minute, second = "0"] = match;
  const daysInMonth = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
  if (
    Number(month) < 1 ||
    Number(month) > 12 ||
    Number(day) < 1 ||
    Number(day) > daysInMonth ||
    Number(hour) > 23 ||
    Number(minute) > 59 ||
    Number(second) > 59
  ) {
    return { error: "The schedule time is not a real date and time." };
  }

  const when = new Date(raw);
  if (Number.isNaN(when.getTime())) {
    return { error: "The schedule time is not a real date and time." };
  }
  return { value: when.toISOString() };
}

/**
 * Validate a post from the UI or the agent.
 * Instagram is checked for an image here. The JPEG bytes are checked at
 * publish time, when the URL can be fetched.
 */
export function buildPost(input, now = new Date(), { allowPastSchedule = false } = {}) {
  const problems = [];

  const facebook = text(input.facebook);
  const instagram = text(input.instagram);
  const image = text(input.image);
  const schedule = parseSchedule(input.scheduledAt);

  if (!facebook && !instagram) {
    problems.push("Add text for Facebook or Instagram.");
  }
  if (facebook.length > LIMITS.facebook) {
    problems.push("The Facebook text is longer than 63,206 characters.");
  }
  if (instagram.length > LIMITS.instagram) {
    problems.push("The Instagram caption is longer than 2,200 characters.");
  }
  if (instagram && !image) {
    problems.push("Instagram needs an image URL or a video URL.");
  }
  if (image && !/^https:\/\//i.test(image)) {
    problems.push("The media URL must start with https://.");
  }
  const video = isVideoUrl(image);
  if (video && !instagram) {
    problems.push(
      "A video is posted to Instagram as a Reel. Add the Instagram caption.",
    );
  }
  if (schedule.error) problems.push(schedule.error);
  if (
    schedule.value &&
    !allowPastSchedule &&
    new Date(schedule.value).getTime() <= now.getTime()
  ) {
    problems.push("The schedule time must be in the future.");
  }
  if (problems.length) throw new ValidationError(problems);

  // A video goes to Instagram only. Any Facebook text stays on the post but
  // is not used, so a pasted caption in both boxes never blocks a save.
  const platforms = [];
  if (facebook && !video) platforms.push("facebook");
  if (instagram) platforms.push("instagram");

  const name = text(input.name).slice(0, 120) || defaultName(now);

  return {
    id: crypto.randomUUID(),
    name,
    facebook: facebook || null,
    instagram: instagram || null,
    image: image || null,
    alt: text(input.alt).slice(0, 1000) || null,
    platforms,
    scheduledAt: schedule.value,
    status: schedule.value ? "scheduled" : "draft",
    pending: null,
    results: null,
    createdAt: now.toISOString(),
    publishedAt: null,
  };
}

function defaultName(now) {
  const stamp = now.toISOString().slice(0, 16).replace("T", " ");
  return `Post ${stamp}`;
}

/** Warnings the UI shows before publishing. */
export function postWarnings(post) {
  const warnings = [];
  if (
    post.instagram &&
    post.image &&
    !isVideoUrl(post.image) &&
    NON_JPEG.test(post.image)
  ) {
    warnings.push("Instagram accepts JPEG only. This image link is not a .jpg.");
  }
  if (isVideoUrl(post.image) && post.facebook) {
    warnings.push(
      "A video is posted to Instagram as a Reel. The Facebook text is not used.",
    );
  }
  return warnings;
}
