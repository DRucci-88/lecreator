// Membuat compositions/captions.html dari subs/words.json.
// Pakai: node tools/build-captions.mjs
// Adegan yang teksnya sudah tampil besar di layar (hook, penutup) tidak diberi caption.
import { readFileSync, writeFileSync } from "node:fs";

const SKIP_SCENES = new Set(["s01", "s09", "s10"]);
const MAX_WORDS = 4; // 3–5 kata per grup untuk gaya percakapan
const PAUSE_BREAK = 0.15; // jeda ≥150 ms memutus grup

const all = JSON.parse(readFileSync("subs/words.json", "utf8"));
const words = all.filter((w) => !SKIP_SCENES.has(w.scene));

const groups = [];
let cur = [];
for (let i = 0; i < words.length; i++) {
  const w = words[i];
  cur.push(w);
  const next = words[i + 1];
  const sentenceEnd = /[.!?…:]$/.test(w.text);
  const pause = next ? next.start - w.end >= PAUSE_BREAK : true;
  const sceneChange = next ? next.scene !== w.scene : true;
  if (cur.length >= MAX_WORDS || sentenceEnd || pause || sceneChange) {
    groups.push(cur);
    cur = [];
  }
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const r = (n) => Math.round(n * 1000) / 1000;

let html = "";
const data = [];
groups.forEach((g, gi) => {
  const gid = `cap-g${gi}`;
  const open = r(Math.max(0.1, g[0].start - 0.05));
  const nextOpen = groups[gi + 1] ? Math.max(0.1, groups[gi + 1][0].start - 0.05) : Infinity;
  const close = r(Math.min(g[g.length - 1].end + 0.25, nextOpen - 0.02));
  html += `    <div id="${gid}" class="cap-group">${g
    .map((w) => `<span id="cap-${w.id}" class="cap-w">${esc(w.text)}</span>`)
    .join(" ")}</div>\n`;
  data.push([gid, open, close, g.map((w) => [`cap-${w.id}`, r(w.start), r(Math.max(w.end, w.start + 0.07))])]);
});
const out = `<template>
  <!-- DIBUAT OTOMATIS oleh tools/build-captions.mjs dari subs/words.json. Jangan edit manual. -->
  <style>
    @font-face {
      font-family: "Plus Jakarta Sans";
      font-weight: 600;
      src: url("assets/fonts/pjs-600.woff2") format("woff2");
    }
    #root {
      position: absolute;
      inset: 0;
      font-family: "Plus Jakarta Sans", sans-serif;
    }
    .cap-group {
      position: absolute;
      left: 120px;
      top: 1110px;
      width: 660px;
      text-align: center;
      font-weight: 600;
      font-size: 50px;
      line-height: 1.18;
      color: #2b2b2b;
      opacity: 0;
      overflow: visible;
    }
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
${html}  </div>
  <script>
    const tl = gsap.timeline({ paused: true });
    // [id grup, buka, tutup, [[id kata, mulai, selesai], ...]]
    const G = ${JSON.stringify(data)};
    G.forEach(([gid, open, close, words]) => {
      tl.fromTo("#" + gid, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.15, ease: "power2.out" }, open);
      words.forEach(([wid, s, e]) => {
        tl.fromTo("#" + wid, { color: "#2b2b2b" }, { color: "#b3502e", duration: 0.06, ease: "none" }, s);
        tl.fromTo("#" + wid, { color: "#b3502e" }, { color: "#2b2b2b", duration: 0.08, ease: "none", immediateRender: false }, e);
      });
      tl.to("#" + gid, { opacity: 0, duration: 0.12, ease: "power2.in" }, close - 0.12);
      tl.set("#" + gid, { opacity: 0, visibility: "hidden" }, close);
    });
    window.__timelines["captions"] = tl;
  </script>
</template>
`;
writeFileSync("compositions/captions.html", out);
console.log(`compositions/captions.html: ${groups.length} grup caption`);
