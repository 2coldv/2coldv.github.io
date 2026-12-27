// Runs last in the build, after PurgeCSS, and finishes every page so that it opens with as few requests as possible.
//
// GitHub Pages takes 0.25 s or more for each step a first visit has to wait for. A page used to need three stylesheets
// before anything was drawn and ten small scripts besides its pictures. Now the page brings them along:
//   1. this site's own stylesheets go inside the page;
//   2. so do its own small scripts, in the order in which they ran before;
//   3. a picture without a size gets its real one, so the text below does not move when the picture arrives (the list
//      thumbnails, pj-img, have their place reserved in the stylesheet);
//   4. a page described to search engines only as "Notes" gets its first sentences as the description;
//   5. the photo on Home is described by a name instead of its file name.
// What the template would publish but this site does not use, a sample résumé and an empty page, is left out.
// The files in assets/css and assets/js stay where they are; only the links to them in the pages are replaced.
const fs = require("fs");
const path = require("path");

const site = path.resolve(process.argv[2] || "_site");
const cache = new Map();

function read(address, prepare) {
  const file = path.join(site, decodeURI(address));
  if (!cache.has(file)) cache.set(file, fs.existsSync(file) ? prepare(file) : null);
  return cache.get(file);
}

const style = (file) => {
  const css = fs
    .readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/url\((["']?)\.\.\//g, "url($1/assets/")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
  if (/<\/style/i.test(css)) throw new Error(`${file} cannot be placed in a page`);
  return css;
};

const script = (file) => {
  const js = fs.readFileSync(file, "utf8").trim();
  if (/<\/script|<!--/i.test(js)) throw new Error(`${file} cannot be placed in a page`);
  return js;
};

// Width and height from the first bytes of a PNG or JPEG file.
const size = (file) => {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (b.readUInt16BE(0) !== 0xffd8) return null;
  for (let i = 2; i + 9 < b.length; i += 2 + b.readUInt16BE(i + 2)) {
    const kind = b[i + 1];
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
  }
  return null;
};

function finish(html) {
  html = html.replace(/<link rel="stylesheet" href="(\/assets\/css\/[\w-]+\.css)(?:\?[^"]*)?">/g, (tag, address) => {
    const css = read(address, style);
    return css === null ? tag : `<style>${css}</style>`;
  });

  // A deferred script runs once the page has been read: at the end of the page, that is where it stands.
  const last = [];
  html = html.replace(/<script\b([^>]*)\bsrc="(\/assets\/js\/[\w-]+\.js)(?:\?[^"]*)?"([^>]*)><\/script>/g, (tag, before, address, after) => {
    const js = read(address, script);
    if (js === null) return tag;
    const then = /\bonload="([^"]*)"/.exec(before + after);
    const inside = `<script>${js}${then ? `\n${then[1]};` : ""}</script>`;
    if (!/\bdefer\b/.test(before + after)) return inside;
    last.push(inside);
    return "";
  });
  if (last.length) html = html.replace("</body>", () => `${last.join("\n")}\n</body>`);

  html = html.replace(/<img\b[^>]*>/g, (tag) => {
    const address = /\bsrc="(\/assets\/img\/[^"?]+\.(?:png|jpe?g))/.exec(tag);
    if (!address || /\b(?:width|height)=|\bpj-img\b/.test(tag)) return tag;
    const wh = read(address[1], size);
    return wh ? tag.replace("<img", `<img width="${wh[0]}" height="${wh[1]}"`) : tag;
  });

  html = html.replace('alt="profile.jpg"', 'alt="Chanseung Lee"');

  const short = /(<meta (?:name|property)="(?:og:|twitter:)?description" content=")[^"]{0,20}(">)/g;
  if (short.test(html)) {
    let about = "";
    for (const [, inner] of html.slice(html.indexOf("<article")).matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
      const text = inner.replace(/<(svg|script|style)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").replace(/ \( ?\)/g, "").trim();
      if (text.length > 60) about = `${about} ${text}`.trim();
      if (about.length > 120) break;
    }
    if (about.length > 160) about = `${about.slice(0, 157).replace(/\s+\S*$/, "").replace(/[,;:.]$/, "")}…`;
    if (about) html = html.replace(short, (tag, open, close) => open + about.replace(/"/g, "&quot;") + close);
  }
  return html;
}

for (const unused of ["assets/json/resume.json", "_pages"]) fs.rmSync(path.join(site, unused), { recursive: true, force: true });

let pages = 0;
for (const entry of fs.readdirSync(site, { recursive: true })) {
  if (!entry.endsWith(".html")) continue;
  const file = path.join(site, entry);
  const html = fs.readFileSync(file, "utf8");
  const done = finish(html);
  if (done === html) continue;
  fs.writeFileSync(file, done);
  pages += 1;
}
if (!pages) throw new Error("no page was changed: check the links to the stylesheets and scripts");
console.log(`Finished ${pages} pages.`);
