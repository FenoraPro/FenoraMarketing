import crypto from "node:crypto";

export const LIMITS = {
  facebook: 63_206,
  instagram: 2_200,
};

const NON_JPEG = /\.(png|webp|gif|avif|heic|bmp|tiff)$/i;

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
 * Validate a post from the UI or the agent.
 * Instagram is checked for an image here. The JPEG bytes are checked at
 * publish time, when the URL can be fetched.
 */
export function buildPost(input, now = new Date()) {
  const problems = [];

  const facebook = text(input.facebook);
  const instagram = text(input.instagram);
  const image = text(input.image);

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
    problems.push("Instagram needs an image URL.");
  }
  if (image && !/^https:\/\//i.test(image)) {
    problems.push("The image URL must start with https://.");
  }
  if (problems.length) throw new ValidationError(problems);

  const platforms = [];
  if (facebook) platforms.push("facebook");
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
    status: "draft",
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
  if (post.instagram && post.image && NON_JPEG.test(post.image)) {
    warnings.push("Instagram accepts JPEG only. This image link is not a .jpg.");
  }
  return warnings;
}
