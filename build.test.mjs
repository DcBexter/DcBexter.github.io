import test from 'node:test';
import assert from 'node:assert/strict';
import { downloads, esc, fromReadme, get, isApp, profile, wanted } from './build.mjs';

const files = (...names) => downloads(names.map(name => ({ name })));

test('nur eigene, aktive Repos mit Release', () => {
  const repo = { name: 'x', latestRelease: {}, isFork: false, isArchived: false };
  assert.equal(wanted(repo), true);
  assert.equal(wanted({ ...repo, latestRelease: null }), false);
  assert.equal(wanted({ ...repo, isArchived: true }), false);
  assert.equal(wanted({ ...repo, name: 'egui-look' }), false);
  assert.equal(wanted({ ...repo, isFork: true }), false);
  assert.equal(wanted({ ...repo, isFork: true, name: 'conv2x265-ps' }), true);
});

test('Setup geht vor portabler Datei, Kommandozeile und Prüfsummen zählen nicht', () => {
  const d = files('LIZENZEN.txt', 'platzwart-cli.exe', 'Platzwart-Linux-amd64.deb', 'Platzwart-Setup.exe', 'Platzwart.exe');
  assert.equal(d.windows.name, 'Platzwart-Setup.exe');
  assert.deepEqual(d.linux.map(l => l[0]), ['.deb']);
  assert.equal(files('a-portable.exe', 'a.msi').windows.name, 'a.msi');
  assert.equal(files('Tool-windows-x64.zip').windows.name, 'Tool-windows-x64.zip');
  assert.equal(files('500miles.zip', '500miles.zip.sha256').other.name, '500miles.zip');
  assert.equal(files().other, undefined);
});

test('Desktop-Programm nur mit Windows- oder Linux-Datei, Mods nie', () => {
  assert.equal(isApp({ repo: 'x', files: files('x-Setup.exe') }), true);
  assert.equal(isApp({ repo: 'x', files: files('x.deb') }), true);
  assert.equal(isApp({ repo: 'x', files: files('x.zip') }), false);
  assert.equal(isApp({ repo: 'subspace-toolkit', files: files('Subspace-Toolkit-Setup.exe') }), false);
});

test('README: Name, Banner und Bild, aber keine Badges', () => {
  const r = fromReadme('t', '<h1 align="center"><img src="a/logo.png" alt="Mein Tool"></h1><img src="https://img.shields.io/x"> ![Bild](b/c.png)');
  assert.equal(r.name, 'Mein Tool');
  assert.match(r.logo.src, /\/t\/HEAD\/a\/logo\.png$/);
  assert.match(r.shot.src, /b\/c\.png$/);
  assert.equal(fromReadme('t', '<h1>500miles</h1>').name, '500miles');
  assert.equal(fromReadme('t').name, 't');
});

test('README: Übersetzung aus dem Kommentar', () => {
  assert.deepEqual(fromReadme('t', '<!-- en: Sorts photos -->\n# T\n<!-- anderes: x -->').texts, { en: 'Sorts photos' });
  assert.deepEqual(fromReadme('t').texts, {});
});

test('Störung: neuer Versuch, bei 404 sofort Schluss', async t => {
  t.mock.method(console, 'warn', () => {});
  const answers = (...list) => t.mock.method(globalThis, 'fetch', async () => {
    const status = list.length > 1 ? list.shift() : list[0];
    if (!status) throw new TypeError('fetch failed');
    return new Response('', { status });
  }).mock;
  answers(503, 0, 429, 200);
  assert.equal((await get('https://x/', {}, 1)).status, 200);
  let calls = answers(404);
  await assert.rejects(get('https://x/', {}, 1), { status: 404 });
  assert.equal(calls.callCount(), 1);
  calls = answers(503);
  await assert.rejects(get('https://x/', {}, 1), { status: 503 });
  assert.equal(calls.callCount(), 4);
});

test('HTML wird maskiert', () => assert.equal(esc('<a "b">'), '&#60;a &#34;b&#34;&#62;'));

test('Profil: Banner mit Link, ohne Banner der Name', () => {
  const p = profile([{ name: 'A & B', url: 'https://x/a', text: 't', texts: {}, logo: { path: 'img/a.png' } }], [{ name: 'C', url: 'https://x/c', text: 't', texts: {} }]);
  assert.match(p, /<a href="https:\/\/x\/a"><img src="https:\/\/dcbexter\.github\.io\/img\/a\.png" alt="A &#38; B"/);
  assert.match(p, /<a href="https:\/\/x\/c">C<\/a>/);
});
