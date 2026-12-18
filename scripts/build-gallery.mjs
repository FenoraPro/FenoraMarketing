// Build the public poster galleries from content/campaigns/clean.json and christmas.json.
//   public/campaigns/clean/index.html      all 23 posters, in two sections
//   public/campaigns/christmas/index.html  the 9 Christmas posters only
// Run: node scripts/build-gallery.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const clean = JSON.parse(fs.readFileSync(path.join(ROOT, "content/campaigns/clean.json"), "utf8"));
const christmas = JSON.parse(fs.readFileSync(path.join(ROOT, "content/campaigns/christmas.json"), "utf8"));

const esc = (text) =>
  String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function card(post, { num, eager = false } = {}) {
  const title = post.name.replace(/^[NX]\d+\s*·\s*/, "");
  const file = `campaigns/${post.image}`;
  return `          <li class="poster">
            <a href="/${esc(file)}" target="_blank" rel="noopener">
              <img src="/${esc(file)}" alt="${esc(post.alt)}" width="1080" height="1350" loading="${eager ? "eager" : "lazy"}" decoding="async" />
            </a>
            <p class="cap"><span class="num">${esc(num)}</span> <span class="title">${esc(title)}</span></p>
          </li>`;
}

const cleanItems = clean.map((post, i) =>
  card(post, { num: post.key.replace(/^N/, "").padStart(2, "0"), eager: i === 0 }),
);
const christmasItems = christmas.map((post) => card(post, { num: post.key }));
const total = clean.length + christmas.length;
const cleanTag = `N01 to N${String(clean.length).padStart(2, "0")}`;
const christmasTag = `X01 to X${String(christmas.length).padStart(2, "0")}`;

const head = (title, description) => `<!doctype html>
<html lang="en-GB">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="/campaigns/clean/gallery.css" />
  </head>
  <body>
    <div class="wrap">
      <header class="bar">
        <a class="brand" href="/campaigns/clean/">
          <img src="/campaigns/clean/logo-white.png" alt="" width="28" height="30" />
          <span>FENORA</span>
        </a>`;

const fullHtml = `${head(
  "Fenora posters · Clean campaign and Christmas special",
  `The Fenora poster campaigns: ${clean.length} clean posters and ${christmas.length} Christmas posters for Facebook and Instagram.`,
)}
        <p class="tag">${cleanTag} · ${christmasTag}</p>
      </header>

      <section class="hero">
        <h1>${total === 23 ? "Twenty-three posters." : `${total} posters.`}</h1>
        <p>Two campaigns for Facebook and Instagram in one clean system. Every poster is 1080 × 1350. Select a poster to open it at full size. All ${total} are scheduled in the desk: the clean campaign from 18 to 22 December, and the Christmas special on 23, 24 and 25 December.</p>
      </section>

      <main>
        <div class="section-head">
          <h2>The clean campaign</h2>
          <p class="tag">${cleanTag} · 18 to 22 December</p>
        </div>
        <ul class="grid">
${cleanItems.join("\n")}
        </ul>

        <div class="section-head">
          <h2>Christmas special</h2>
          <a class="tag" href="/christmas">${christmasTag} · 23 to 25 December</a>
        </div>
        <ul class="grid">
${christmasItems.join("\n")}
        </ul>
      </main>

      <footer class="foot">
        <span>fenora.pro</span>
        <a href="/">Open the desk</a>
        <span>Scheduled · 18 to 25 December</span>
      </footer>
    </div>
  </body>
</html>
`;

const christmasHtml = `${head(
  "Fenora posters · Christmas special",
  `The Fenora Christmas special: ${christmas.length} posters for Facebook and Instagram.`,
)}
        <p class="tag">Christmas special · ${christmasTag}</p>
      </header>

      <section class="hero">
        <h1>${christmas.length === 9 ? "Nine Christmas posters." : `${christmas.length} Christmas posters.`}</h1>
        <p>The Christmas special for Facebook and Instagram, in the same clean system. Every poster is 1080 × 1350. Select a poster to open it at full size. All ${christmas.length} are scheduled in the desk on 23, 24 and 25 December at 08:00, 17:30 and 21:00 UK time.</p>
      </section>

      <main>
        <ul class="grid">
${christmasItems.join("\n")}
        </ul>
      </main>

      <footer class="foot">
        <span>fenora.pro</span>
        <a href="/campaigns/clean/">All ${total} posters</a>
        <a href="/">Open the desk</a>
        <span>Scheduled · 23 to 25 December</span>
      </footer>
    </div>
  </body>
</html>
`;

const fullOut = path.join(ROOT, "public/campaigns/clean/index.html");
const christmasOut = path.join(ROOT, "public/campaigns/christmas/index.html");
fs.writeFileSync(fullOut, fullHtml);
fs.writeFileSync(christmasOut, christmasHtml);
console.log(`Wrote ${fullOut} with ${total} posters (${clean.length} clean, ${christmas.length} Christmas).`);
console.log(`Wrote ${christmasOut} with ${christmas.length} Christmas posters.`);
