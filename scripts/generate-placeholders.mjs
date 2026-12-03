// Generates the placeholder artwork used by the demo data / seed script:
//   public/placeholders/covers/<slug>.svg    (1600×560 storefront banners)
//   public/placeholders/logos/<slug>.svg     (256×256 app-icon style logos)
//   public/placeholders/products/<key>.svg   (800×800 product tiles)
// Run: node scripts/generate-placeholders.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "placeholders");
const EMOJI_FONT = "Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, Twemoji Mozilla, sans-serif";

const companies = [
  { slug: "ecowrap-uf", colors: ["#d1fae5", "#6ee7b7", "#047857"], logo: "🐝", motifs: ["🐝", "🍯", "🌿", "🥖", "🌼"] },
  { slug: "rebag-stockholm-uf", colors: ["#e0f2fe", "#93c5fd", "#1e3a8a"], logo: "⛵", motifs: ["⛵", "👜", "👖", "🧵", "♻️"] },
  { slug: "kaffekultur-uf", colors: ["#fef3c7", "#f5c38b", "#7c2d12"], logo: "☕", motifs: ["☕", "🫘", "🥐", "🍪", "🧊"] },
  { slug: "kodkraft-uf", colors: ["#ede9fe", "#a5b4fc", "#312e81"], logo: "💻", motifs: ["💻", "⚡", "📱", "🚀", "🧩"] },
  { slug: "cykelfixarna-uf", colors: ["#fce7f3", "#f9a8d4", "#831843"], logo: "🚲", motifs: ["🚲", "🔧", "💡", "🛞", "🌧️"] },
  { slug: "festfabriken-uf", colors: ["#ffedd5", "#fdba74", "#9a3412"], logo: "🎉", motifs: ["🎉", "🎧", "📸", "🎈", "✨"] },
];

const products = [
  ["ecowrap-3-pack", "🐝", ["#ecfdf5", "#a7f3d0"]],
  ["ecowrap-brodpase", "🥖", ["#fefce8", "#fde68a"]],
  ["ecowrap-vegansk", "🌻", ["#f7fee7", "#bef264"]],
  ["ecowrap-workshop", "🧑‍🏫", ["#ecfeff", "#a5f3fc"]],
  ["rebag-seglarvaska", "⛵", ["#eff6ff", "#bfdbfe"]],
  ["rebag-jeans-tote", "👖", ["#eef2ff", "#a5b4fc"]],
  ["rebag-necessar", "👝", ["#fdf2f8", "#fbcfe8"]],
  ["rebag-laptopfodral", "💼", ["#f8fafc", "#cbd5e1"]],
  ["kaffe-fyris", "☕", ["#fffbeb", "#fcd34d"]],
  ["kaffe-espresso", "🫘", ["#fff7ed", "#fdba74"]],
  ["kaffe-cold-brew", "🧊", ["#f0f9ff", "#7dd3fc"]],
  ["kaffe-presentlada", "🎁", ["#fef2f2", "#fca5a5"]],
  ["kod-hemsida-start", "🖥️", ["#f5f3ff", "#c4b5fd"]],
  ["kod-hemsida-plus", "🚀", ["#eef2ff", "#818cf8"]],
  ["kod-pluggplan", "📚", ["#ecfdf5", "#6ee7b7"]],
  ["kod-it-hjalp", "🛠️", ["#f0fdfa", "#5eead4"]],
  ["cykel-service", "🚲", ["#fdf2f8", "#f9a8d4"]],
  ["cykel-punktering", "🛞", ["#f8fafc", "#94a3b8"]],
  ["cykel-vinterkoll", "❄️", ["#f0f9ff", "#bae6fd"]],
  ["cykel-lampset", "💡", ["#fefce8", "#fde047"]],
  ["fest-dj", "🎧", ["#faf5ff", "#d8b4fe"]],
  ["fest-fotobas", "📸", ["#fff1f2", "#fda4af"]],
  ["fest-festkit", "🎈", ["#fff7ed", "#fed7aa"]],
  ["fest-studentskylt", "🎓", ["#f0fdf4", "#86efac"]],
];

function write(path, svg) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, svg.replace(/\n\s*/g, "\n").trim() + "\n");
}

function productSvg(emoji, [c1, c2]) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" width="800" height="800">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <radialGradient id="shadow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#1a202c" stop-opacity="0.22"/><stop offset="1" stop-color="#1a202c" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="800" fill="url(#bg)"/>
    <circle cx="660" cy="130" r="190" fill="#ffffff" opacity="0.35"/>
    <circle cx="90" cy="720" r="230" fill="#ffffff" opacity="0.22"/>
    <ellipse cx="400" cy="610" rx="200" ry="34" fill="url(#shadow)"/>
    <text x="400" y="420" font-size="290" text-anchor="middle" dominant-baseline="middle" font-family="${EMOJI_FONT}">${emoji}</text>
  </svg>`;
}

function logoSvg(emoji, [c1, c2]) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>
    <rect width="256" height="256" rx="64" fill="url(#bg)"/>
    <circle cx="200" cy="56" r="54" fill="#ffffff" opacity="0.35"/>
    <text x="128" y="138" font-size="132" text-anchor="middle" dominant-baseline="middle" font-family="${EMOJI_FONT}">${emoji}</text>
  </svg>`;
}

function coverSvg(motifs, [c1, c2, ink]) {
  const spots = [
    [140, 150, 120, -12], [420, 420, 90, 10], [700, 140, 70, 8], [980, 400, 130, -6],
    [1240, 170, 100, 14], [1480, 430, 90, -10], [1500, 120, 60, 0], [260, 470, 60, 18],
  ];
  const glyphs = spots
    .map(([x, y, size, rot], i) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${rot} ${x} ${y})" opacity="0.9" font-family="${EMOJI_FONT}">${motifs[i % motifs.length]}</text>`)
    .join("\n");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 560" width="1600" height="560" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>
      <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="2" fill="${ink}" opacity="0.08"/></pattern>
    </defs>
    <rect width="1600" height="560" fill="url(#bg)"/>
    <rect width="1600" height="560" fill="url(#dots)"/>
    <circle cx="1350" cy="-40" r="320" fill="#ffffff" opacity="0.28"/>
    <circle cx="180" cy="620" r="300" fill="#ffffff" opacity="0.22"/>
    ${glyphs}
  </svg>`;
}

for (const c of companies) {
  write(join(root, "covers", `${c.slug}.svg`), coverSvg(c.motifs, c.colors));
  write(join(root, "logos", `${c.slug}.svg`), logoSvg(c.logo, [c.colors[1], c.colors[0]]));
}
for (const [key, emoji, colors] of products) {
  write(join(root, "products", `${key}.svg`), productSvg(emoji, colors));
}
console.log(`Wrote ${companies.length * 2 + products.length} placeholder SVGs to ${root}`);
