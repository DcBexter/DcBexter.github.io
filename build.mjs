// Erzeugt dist/index.html (deutsch) und dist/en/index.html (englisch) aus den öffentlichen Repos. Aufruf: GITHUB_TOKEN=… node build.mjs
import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const USER = 'DcBexter';

// Forks bleiben draußen, außer diesen:
const EXTRA = ['conv2x265-ps'];
// Repos, die trotz Release nicht auf die Seite sollen:
const HIDE = ['egui-look'];
// Mods und Erweiterungen, die trotz Windows- oder Linux-Datei nicht zu den Desktop-Programmen gehören:
const ADDON = ['subspace-toolkit'];
// Übersetzungen für Repos ohne <!-- en: … --> oder <!-- de: … --> in der README. Fehlt beides, gilt die Beschreibung auf GitHub.
const TEXT = {
  'platzwart': { en: 'Shows which files and folders take up the most space' },
  'pixel-panel': { en: 'Fast image viewer for Windows and Linux' },
  'twin-panel': { en: 'Two-pane file manager for Windows and Linux' },
  'JustizBeleg': { en: 'Creates German e-invoices (ZUGFeRD and XRechnung), including billing under the JVEG, the German law on paying court experts and interpreters' },
  'subspace-toolkit': { en: 'A better overview in Star Trek: Outposts Unknown: zoom out further and build more easily' },
  'project-hardening-loop': { en: 'Evidence-based optimization and hardening loop as a portable agent skill (performance, UI/UX, deep modules, zero-warning SonarQube, security, privacy, PR and HTML report)' },
  'MetaboliteDetector': { de: 'Findet, bestimmt und quantifiziert Substanzen in GC/MS-Messungen' },
  'newstockscanner': { de: 'Findet neue Börsennotierungen in Frankfurt, Hongkong und an der NASDAQ und meldet sie per Telegram' },
  'conv2x265-ps': { de: 'Wandelt eine ganze Videosammlung in H.265 um, damit sie weniger Platz braucht' },
  'jenkins-json-notifier': { de: 'Jenkins-Plugin, das nach einem erfolgreichen Build eine JSON-Nachricht an eine beliebige Adresse schickt' },
  '500miles': { de: 'Addon für World of Warcraft, das beim automatischen Laufen ein zufälliges Lied spielt' },
};

const LANG = {
  de: {
    root: '', other: ['en', 'en/', 'English'], locale: 'de-DE',
    title: `Programme von ${USER}`,
    intro: `Hier finden Sie die Programme, die ich entwickle: zum Aufräumen der Festplatte, für Bilder und Dateien, für E\u2011Rechnungen und für manches Spezielle.
Alles ist kostenlos, der Quellcode liegt auf GitHub. Wenn etwas nicht funktioniert oder Ihnen etwas fehlt, schreiben Sie mir dort gern beim jeweiligen Programm.`,
    about: 'Kostenlose Programme und Werkzeuge', apps: 'Desktop-Programme', rest: 'Erweiterungen, Skripte und Dienste',
    version: (v, d) => `Version ${v} vom ${d}`, fork: 'Weiterentwicklung von', windows: 'Für Windows',
    download: 'Herunterladen', github: 'Auf GitHub', shot: 'Bildschirmfoto', kofi: 'Auf Ko-fi unterstützen', updated: 'Stand',
  },
  en: {
    root: '../', other: ['de', '../', 'Deutsch'], locale: 'en-GB',
    title: `Software by ${USER}`,
    intro: `This is the software I develop: for cleaning up your hard drive, for images and files, for German e\u2011invoices and for a few special cases.
Everything is free, and the source code is on GitHub. If something doesn’t work or you’re missing a feature, feel free to write to me there on the program’s page.`,
    about: 'Free programs and tools', apps: 'Desktop programs', rest: 'Add-ons, scripts and services',
    version: (v, d) => `Version ${v}, ${d}`, fork: 'Based on', windows: 'For Windows',
    download: 'Download', github: 'On GitHub', shot: 'Screenshot', kofi: 'Support me on Ko-fi', updated: 'Updated',
  },
};

const QUERY = `query($login:String!){user(login:$login){repositories(first:100,privacy:PUBLIC,ownerAffiliations:OWNER){
  pageInfo{hasNextPage} nodes{name description url isFork isArchived parent{nameWithOwner url}
  latestRelease{tagName publishedAt url releaseAssets(first:100){nodes{name downloadUrl}}}}}}}`;

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const wanted = r =>
  !!r.latestRelease && !r.isArchived && !HIDE.includes(r.name) && (!r.isFork || EXTRA.includes(r.name));

/** Ordnet die Release-Dateien den Knöpfen zu. */
export function downloads(assets) {
  const files = assets.filter(a => !/\.(txt|json|sha256|sig|asc)$|-cli\b/i.test(a.name));
  const find = re => files.find(a => re.test(a.name));
  const windows = find(/setup.*\.exe$/i) ?? find(/\.msi$/i) ?? find(/\.exe$/i) ?? find(/windows.*\.zip$/i);
  const linux = [['.deb', find(/\.deb$/i)], ['.rpm', find(/\.rpm$/i)], ['.tar.gz', find(/linux.*\.tar\.gz$/i)]]
    .filter(([, a]) => a);
  return { windows, linux, other: windows || linux.length ? undefined : files[0] };
}

/** Desktop-Programm ist, was eine Windows- oder Linux-Datei hat. Alles andere steht unten bei den Erweiterungen. */
export const isApp = t => !ADDON.includes(t.repo) && !!(t.files.windows || t.files.linux.length);

/** Liest Name, Übersetzung, Banner und Bildschirmfoto aus der README. */
export function fromReadme(repo, md = '') {
  const base = `https://raw.githubusercontent.com/${USER}/${repo}/HEAD/`;
  const h1 = md.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? md.match(/^# (.+)$/m)?.[1] ?? '';
  const name = h1.match(/alt="([^"]+)"/)?.[1] ?? (h1.replace(/<[^>]*>/g, '').trim() || repo);
  const images = [...md.matchAll(/<img[^>]*?src="([^"]+)"[^>]*>|!\[[^\]]*\]\(([^)\s]+)[^)]*\)/gi)]
    .map(m => ({
      src: new URL(m[1] ?? m[2], base).href,
      alt: m[0].match(/alt="([^"]*)"/)?.[1] ?? m[0].match(/^!\[([^\]]*)/)?.[1] ?? '',
    }))
    .filter(i => i.src.startsWith(`https://raw.githubusercontent.com/${USER}/`)); // keine Badges, nichts Fremdes
  const texts = Object.fromEntries([...md.matchAll(/<!--\s*(de|en):\s*(.+?)\s*-->/g)].map(m => [m[1], m[2]]));
  const isLogo = i => /logo[^/]*$/i.test(i.src);
  return { name, texts, logo: images.find(isLogo), shot: images.find(i => !isLogo(i)) };
}

/** Lädt eine Adresse. Bei Netzfehlern, 429 und 5xx bis zu vier Versuche mit wachsender Pause. */
export async function get(url, options, pause = 2000) {
  for (let left = 3; ; left--, pause *= 2) {
    try {
      const res = await fetch(url, { ...options, signal: AbortSignal.timeout(30_000) });
      if (res.ok) return res;
      throw Object.assign(new Error(`${res.status} ${url}`), { status: res.status });
    } catch (e) {
      if (!left || (e.status && e.status !== 429 && e.status < 500)) throw e;
      console.warn(`Neuer Versuch in ${pause / 1000} s: ${e.message}`);
      await new Promise(done => setTimeout(done, pause));
    }
  }
}

/** GitHub findet die README auch als README.MD oder in einem Unterordner. */
async function readme(repo, token) {
  try {
    return await (await get(`https://api.github.com/repos/${USER}/${repo}/readme`, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github.raw', 'user-agent': 'portfolio-build' },
    })).text();
  } catch (e) {
    if (e.status === 404) return '';
    throw e;
  }
}

async function save(image, file) {
  if (!image) return;
  try {
    const path = `img/${file}${extname(new URL(image.src).pathname)}`;
    await writeFile(`dist/${path}`, Buffer.from(await (await get(image.src)).arrayBuffer()));
    return { path, alt: image.alt };
  } catch (e) {
    if (e.status !== 404) throw e; // GitHub gestört: Lauf bricht ab, die bisherige Seite bleibt online
    console.log(`::warning::Bild fehlt: ${e.message}`); // die Karte erscheint dann mit Schriftzug statt Bild
  }
}

const date = (iso, L) => new Date(iso).toLocaleDateString(L.locale, { dateStyle: 'long', timeZone: 'Europe/Berlin' });
const link = (a, text, cls = '') => `<a${cls && ` class="${cls}"`} href="${esc(a)}">${text}</a>`;

function card(t, lang) {
  const L = LANG[lang];
  const { windows, linux, other } = t.files;
  const name = esc(t.name);
  return `<article>
  <a class="pic" href="${esc(t.url)}" tabindex="-1" aria-hidden="true">${t.logo ? `<img class="banner" src="${L.root}${esc(t.logo.path)}" alt="" width="1200" height="400">` : `<span class="banner">${name}</span>`}</a>
  <h3>${name}</h3>
  <p>${esc(t.texts[lang] ?? t.text)}</p>
  <p class="meta">${L.version(esc(t.version), date(t.date, L))}${t.parent ? `<br>${L.fork} ${link(t.parent.url, esc(t.parent.nameWithOwner))}` : ''}</p>
  <div class="get">
    ${windows ? link(windows.downloadUrl, `${L.windows}<span class="sr">: ${name}</span>`, 'button') : ''}
    ${linux.length ? `<span class="linux">Linux: ${linux.map(([ext, a]) => link(a.downloadUrl, `<span class="sr">${name} </span>${ext}`)).join(' ')}</span>` : ''}
    ${other ? link(other.downloadUrl, `${L.download}<span class="sr">: ${name}</span>`, 'button') : ''}
    ${link(t.url, `${L.github}<span class="sr">: ${name}</span>`, windows || other || linux.length ? '' : 'button')}
  </div>
  ${t.shot ? `<details><summary>${L.shot}<span class="sr">: ${name}</span></summary><a href="${L.root}${esc(t.shot.path)}"><img src="${L.root}${esc(t.shot.path)}" alt="${esc(t.shot.alt)}" loading="lazy"></a></details>` : ''}
</article>`;
}

const section = (title, tools, cls, lang) =>
  tools.length ? `<section class="${cls}"><h2>${title}</h2><div class="grid">${tools.map(t => card(t, lang)).join('\n')}</div></section>` : '';

const page = (apps, rest, lang, L = LANG[lang]) => `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>${L.title}</title>
<link rel="alternate" hreflang="de" href="https://${USER.toLowerCase()}.github.io/">
<link rel="alternate" hreflang="en" href="https://${USER.toLowerCase()}.github.io/en/">
<meta name="description" content="${L.about}: ${esc([...apps, ...rest].map(t => t.name).join(', '))}">
<link rel="icon" href="/img/favicon.png">
<style>
:root{color-scheme:dark;--bg:#0a0f1e;--ink:#fff;--soft:#c5cee4;--line:#4a5a88;--button:#8fc0ff;--on-button:#0a0f1e}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif}
header,main,footer{padding-inline:max(5vw,16px)}
header>div,main>*,footer>*{max-width:1240px;margin-inline:auto}
header{padding-block:16px 150px;background:linear-gradient(90deg,var(--bg) 0,#0a0f1ed9 42%,#0a0f1e00 62%),linear-gradient(0deg,var(--bg),#0a0f1e00 40%),url(/img/kopf.webp) right 48%/cover}
nav{text-align:right;margin-bottom:clamp(8px,3vw,36px)}
nav a{display:inline-block;padding:10px 0}
h1{font-size:clamp(34px,5vw,56px);line-height:1.05;letter-spacing:-.02em;margin-block:0 14px;text-wrap:balance}
header p{margin-block:0;font-size:19px;max-width:min(66ch,50%);text-wrap:pretty}
@media(max-width:1000px){header{background:linear-gradient(0deg,var(--bg),#0a0f1e00 45%) 0 0/100% 260px no-repeat,linear-gradient(90deg,var(--bg) calc(100% - 462px),#0a0f1e00 calc(100% - 300px)) 0 0/100% 260px no-repeat,url(/img/kopf.webp) right 0/auto 260px no-repeat}nav{margin-bottom:200px}header p{max-width:66ch}}
main{margin-top:-104px}
section+section{margin-top:72px}
h2{font-size:26px;line-height:1.2;margin:0 0 20px}
.grid{display:grid;gap:44px 32px;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));align-items:start}
.rest .grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))}
.banner{display:block;width:100%;height:auto;aspect-ratio:3/1;object-fit:contain;background:#0f172a;border-radius:14px;box-shadow:0 0 0 1px var(--line)}
span.banner{display:grid;place-items:center;background:#131a2e;color:#fff;font-size:clamp(20px,2.2vw,28px);font-weight:700;padding:16px;text-align:center}
.pic{display:block;text-decoration:none}
.pic:hover .banner{box-shadow:0 0 0 2px var(--button)}
h3{font-size:22px;line-height:1.25;margin:18px 0 4px}
article p{margin:0 0 8px;max-width:60ch}
.meta{color:var(--soft);font-size:15px}
a{color:inherit;text-underline-offset:3px}
.get{display:flex;flex-wrap:wrap;align-items:center;gap:4px 20px;margin-top:12px}
.get a{display:inline-flex;align-items:center;min-height:44px}
.linux a{margin-left:8px}
.get .button{background:var(--button);color:var(--on-button);padding-inline:20px;border-radius:10px;font-weight:600;text-decoration:none}
.get .button:hover{text-decoration:underline}
:focus-visible{outline:3px solid #ffd6f0;outline-offset:3px;border-radius:4px}
summary{cursor:pointer;padding-block:10px;width:fit-content}
details img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px}
footer{margin-top:80px;padding-block:28px;border-top:1px solid var(--line);color:var(--soft)}
footer p{margin-block:0}
footer a{display:inline-block;padding-block:10px;margin-right:20px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
</style>
</head>
<body>
<header><div><nav><a href="${L.other[1]}" lang="${L.other[0]}" hreflang="${L.other[0]}">${L.other[2]}</a></nav><h1>${L.title}</h1><p>${L.intro}</p></div></header>
<main>
${section(L.apps, apps, 'apps', lang)}
${section(L.rest, rest, 'rest', lang)}
</main>
<footer><p>${link(`https://github.com/${USER}`, 'GitHub')}${link(`https://ko-fi.com/${USER}`, L.kofi)}</p><p>${L.updated}: ${date(Date.now(), L)}</p></footer>
</body>
</html>
`;

/** Text der Profilseite auf GitHub, das Repo DcBexter/DcBexter holt ihn täglich ab. GitHub erlaubt dort kein CSS. */
export function profile(apps, rest) {
  const site = `https://${USER.toLowerCase()}.github.io`;
  const badge = (label, color, href, logo = '') =>
    `<a href="${href}"><img src="https://img.shields.io/badge/${encodeURIComponent(label).replaceAll('-', '--')}-${color}?style=for-the-badge${logo}" alt="${esc(label)}"></a>`;
  const gallery = (tools, width) => `<p align="center">\n${[...tools].sort((x, y) => !x.logo - !y.logo).map(t => `<a href="${esc(t.url)}">${t.logo
    ? `<img src="${site}/${esc(t.logo.path)}" alt="${esc(t.name)}" title="${esc(t.texts.de ?? t.text)}" width="${width}">`
    : esc(t.name)}</a>`).join('\n')}\n</p>`;
  return `<!-- Wird täglich überschrieben. Änderungen gehören in build.mjs in ${USER}/${USER}.github.io -->
<h1 align="center">Programme von ${USER}</h1>

<p align="center">Kostenlos, mit Quellcode, für Windows und Linux<br>
<i>Free software with source code for Windows and Linux</i></p>

<p align="center">
${badge('Alle Programme', '1f5fd0', `${site}/`)}
${badge('English', '263a73', `${site}/en/`)}
${badge('Ko-fi', 'FF5E5B', `https://ko-fi.com/${USER}`, '&amp;logo=kofi&amp;logoColor=white')}
</p>

${gallery(apps, '49%')}

<h3 align="center">Erweiterungen, Skripte und Dienste · Add-ons, scripts and services</h3>

${gallery(rest, '32%')}
`;
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('GITHUB_TOKEN fehlt');
  const { data, errors } = await (await get('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'user-agent': 'portfolio-build' },
    body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
  })).json();
  if (errors) throw new Error(JSON.stringify(errors));
  const { repositories } = data.user;
  // ponytail: eine Abfrage reicht für 100 Repos, danach Seitenweise laden
  if (repositories.pageInfo.hasNextPage) throw new Error('Mehr als 100 Repos: Abfrage um Seiten erweitern');

  const repos = repositories.nodes.filter(wanted);
  if (!repos.length) throw new Error('Kein passendes Repo gefunden, Seite bleibt unverändert');

  await rm('dist', { recursive: true, force: true });
  await mkdir('dist/img', { recursive: true });
  await mkdir('dist/en');
  await copyFile('kopf.webp', 'dist/img/kopf.webp');
  await copyFile('favicon.png', 'dist/img/favicon.png');
  const tools = await Promise.all(repos.map(async r => {
    const { name, texts: own, logo, shot } = fromReadme(r.name, await readme(r.name, token));
    const texts = { ...TEXT[r.name], ...own };
    if (!texts.de && !texts.en) console.log(`::warning::${r.name}: Übersetzung fehlt, siehe Checkliste in der README`);
    return {
      repo: r.name, name, url: r.url, parent: r.parent, text: r.description, texts,
      version: r.latestRelease.tagName.replace(/^v/, ''), date: r.latestRelease.publishedAt,
      files: downloads(r.latestRelease.releaseAssets.nodes),
      logo: await save(logo, `${r.name}-logo`), shot: await save(shot, `${r.name}-bild`),
    };
  }));
  tools.sort((a, b) => b.date.localeCompare(a.date)); // zuletzt aktualisiert zuerst
  await writeFile('dist/profil.md', profile(tools.filter(isApp), tools.filter(t => !isApp(t))));
  for (const [lang, file] of [['de', 'dist/index.html'], ['en', 'dist/en/index.html']])
    await writeFile(file, page(tools.filter(isApp), tools.filter(t => !isApp(t)), lang));
  console.log(`${tools.length} Programme: ${tools.map(t => t.name).join(', ')}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
