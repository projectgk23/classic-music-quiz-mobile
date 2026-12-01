import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(import.meta.dirname, '..');
const TMP_BUNDLE_DIR = path.join(ROOT, 'scripts', 'tmp-test-bundle');
fs.mkdirSync(TMP_BUNDLE_DIR, { recursive: true });

async function bundleModule(entryRelPath, outName) {
  const outFile = path.join(TMP_BUNDLE_DIR, outName);
  await build({
    entryPoints: [path.join(ROOT, entryRelPath)],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node20',
  });
  return import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
}

class MemoryStorage {
  constructor() {
    this.map = new Map();
  }
  getItem(k) {
    return this.map.has(k) ? this.map.get(k) : null;
  }
  setItem(k, v) {
    this.map.set(k, String(v));
  }
  removeItem(k) {
    this.map.delete(k);
  }
}

async function run() {
  const { normalizeAnswer, matchField, gradeAnswer } = await bundleModule(
    'src/shared/matcher.ts',
    'matcher.mjs'
  );
  const { BrowserQuizStore, resolveAudioUrl } = await bundleModule(
    'src/services/browserStore.ts',
    'browserStore.mjs'
  );
  const { ERA_GUIDE_ITEMS, LISTENING_FLOW_TIPS, getEraGuide } = await bundleModule(
    'src/shared/eraGuide.ts',
    'eraGuide.mjs'
  );
  const {
    TRACK_ORIGINAL_TITLE,
    COMPOSER_ORIGINAL_NAME,
    getTrackOriginalTitle,
    getTrackYoutubeSearchUrl,
    getComposerYoutubeSearchUrl,
  } = await bundleModule('src/shared/youtubeLinks.ts', 'youtubeLinks.mjs');
  const { resolvePortraitUrl } = await bundleModule('src/shared/portraits.ts', 'portraits.mjs');

  // 1. Catalog & Audio Integrity (77 tracks, all MP3 present, within GitHub 100MB limit)
  const catalogPath = path.join(ROOT, 'src', 'data', 'catalog.json');
  const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
  assert.equal(catalog.length, 77, 'Catalog must contain 77 tracks');

  const ids = new Set();
  let totalBytes = 0;
  for (const track of catalog) {
    assert.ok(!ids.has(track.id), `Duplicate track id: ${track.id}`);
    ids.add(track.id);
    const mp3Path = path.join(ROOT, 'public', 'audio', track.audioFile);
    assert.ok(fs.existsSync(mp3Path), `Missing MP3 file: ${track.audioFile}`);
    const size = fs.statSync(mp3Path).size;
    assert.ok(size > 10_000, `MP3 file too small: ${track.audioFile}`);
    assert.ok(size < 25 * 1024 * 1024, `MP3 file exceeds 25MB: ${track.audioFile}`);
    assert.ok(track.license !== 'Custom audio', `Non-public audio license in ${track.id}`);
    totalBytes += size;
  }
  assert.ok(totalBytes < 900 * 1024 * 1024, 'Total audio size must fit comfortably within GitHub Pages 1GB limit');
  console.log(`PASS: Catalog & audio integrity (77 tracks, ${(totalBytes / 1024 / 1024).toFixed(1)} MB)`);

  // 2. Written-answer matcher tests
  assert.equal(normalizeAnswer('ベートーヴェン'), normalizeAnswer('ベートーベン'));
  assert.equal(normalizeAnswer('交響曲第5番'), normalizeAnswer('交響曲5番'));
  assert.equal(normalizeAnswer('ヴィヴァルディ'), normalizeAnswer('ビバルディ'));

  const sym5 = catalog.find((t) => t.id === 'beethoven-sym5');
  assert.ok(sym5);
  const gPerfect = gradeAnswer(sym5, '運命', 'ベートーベン', false);
  assert.equal(gPerfect.overall, 'perfect');
  assert.equal(gPerfect.recommendedRating, 3);

  const gHint = gradeAnswer(sym5, '運命', 'ベートーヴェン', true);
  assert.equal(gHint.overall, 'perfect');
  assert.equal(gHint.recommendedRating, 2);

  const closeRes = matchField('モーツァルツ', ['モーツァルト']);
  assert.equal(closeRes.level, 'close');

  const shortMissRes = matchField('ベートーヴェソ', ['ベートーヴェン']);
  assert.equal(shortMissRes.level, 'miss');

  const missRes = matchField('モーツァルト', ['ベートーヴェン']);
  assert.equal(missRes.level, 'miss');
  console.log('PASS: Written-answer matcher');

  // 3. BrowserQuizStore FSRS scheduling, session prioritization & persistence
  const mem = new MemoryStorage();
  const store = new BrowserQuizStore(mem, catalog);
  const baseNow = new Date('2026-12-01T00:00:00.000Z');

  const boot = store.bootstrap(baseNow);
  assert.equal(boot.summary.totalTracks, 77);
  assert.equal(boot.summary.newCount, 77);
  assert.equal(boot.summary.dueCount, 0);

  const opts = store.getFsrsOptions('beethoven-sym5', baseNow);
  assert.equal(opts.length, 4);

  const rateRes = store.rate(
    {
      trackId: 'beethoven-sym5',
      rating: 3,
      titleInput: '運命',
      composerInput: 'ベートーヴェン',
      titleLevel: 'exact',
      composerLevel: 'exact',
      usedHint: false,
      extendedAudio: false,
    },
    baseNow
  );
  assert.equal(rateRes.summary.reviewedToday, 1);
  assert.equal(rateRes.summary.newCount, 76);
  assert.equal(rateRes.summary.todayAccuracy, 100);
  assert.equal(resolveAudioUrl(sym5.audioFile), './audio/beethoven-sym5.mp3');

  // Reload from same storage and verify persistence
  const reloaded = new BrowserQuizStore(mem, catalog);
  const futureDate = new Date(Date.parse(rateRes.updatedTrack.fsrs.due) + 60_000);
  const dueQueue = reloaded.startSession('due', 5, futureDate);
  assert.equal(dueQueue.length, 5);
  assert.equal(dueQueue[0].track.id, 'beethoven-sym5', 'Overdue card must be prioritized first');
  console.log('PASS: FSRS store, persistence, and due queue ordering');

  // 4. Backup export/import & Desktop fsrs-state.json compatibility
  const exportedJson = JSON.stringify(reloaded.exportBackup(baseNow));
  const freshMem = new MemoryStorage();
  const restored = new BrowserQuizStore(freshMem, catalog);
  const importRes = restored.importBackup(exportedJson);
  assert.equal(importRes.importedCards, 1);
  assert.equal(importRes.importedLogs, 1);
  assert.ok(restored.getCardState('beethoven-sym5'));

  // Desktop fsrs-state.json compatibility (plain Record<trackId, FsrsCardState>)
  const desktopJson = JSON.stringify({
    'bach-air': rateRes.updatedTrack.fsrs,
  });
  const desktopImportRes = restored.importBackup(desktopJson);
  assert.equal(desktopImportRes.importedCards, 1);
  assert.ok(restored.getCardState('bach-air'));

  // Invalid JSON must throw (no silent swallowing)
  assert.throws(() => restored.importBackup('{invalid-json'), /JSON/);
  assert.throws(() => restored.importBackup('{"foo": "bar"}'), /FSRS/);
  console.log('PASS: Backup export/import & desktop compatibility');

  // 5. Favorites, personal notes, progress reset preservation & backup roundtrip
  const noteMem = new MemoryStorage();
  const noteStore = new BrowserQuizStore(noteMem, catalog);
  assert.equal(noteStore.bootstrap(baseNow).summary.favoriteCount, 0);

  const favRes = noteStore.saveTrackNote(
    { trackId: 'beethoven-sym5', favorite: true, memo: '冒頭の動機が印象的' },
    baseNow
  );
  assert.equal(favRes.summary.favoriteCount, 1);
  assert.equal(favRes.updatedTrack.favorite, true);
  assert.equal(favRes.updatedTrack.memo, '冒頭の動機が印象的');

  // Favorites session filter returns only favorited tracks
  const favQueue = noteStore.startSession('favorites', 5, baseNow);
  assert.equal(favQueue.length, 1);
  assert.equal(favQueue[0].track.id, 'beethoven-sym5');

  // Progress resets must NOT erase favorites or memos
  noteStore.rate(
    {
      trackId: 'beethoven-sym5',
      rating: 3,
      titleInput: '運命',
      composerInput: 'ベートーヴェン',
      titleLevel: 'exact',
      composerLevel: 'exact',
      usedHint: false,
      extendedAudio: false,
    },
    baseNow
  );
  noteStore.resetTrackProgress('beethoven-sym5');
  assert.equal(noteStore.getTrackNote('beethoven-sym5')?.favorite, true);
  assert.equal(noteStore.getTrackNote('beethoven-sym5')?.memo, '冒頭の動機が印象的');
  noteStore.resetAllProgress();
  assert.equal(noteStore.getTrackNote('beethoven-sym5')?.favorite, true);
  assert.equal(noteStore.getTrackNote('beethoven-sym5')?.memo, '冒頭の動機が印象的');

  // Persistence across store reload & backup roundtrip
  const noteReloaded = new BrowserQuizStore(noteMem, catalog);
  assert.equal(noteReloaded.bootstrap(baseNow).summary.favoriteCount, 1);
  const noteBackupJson = JSON.stringify(noteReloaded.exportBackup(baseNow));
  const restoredNoteStore = new BrowserQuizStore(new MemoryStorage(), catalog);
  const restoredNoteRes = restoredNoteStore.importBackup(noteBackupJson);
  assert.equal(restoredNoteRes.importedNotes, 1);
  assert.equal(restoredNoteStore.getTrackNote('beethoven-sym5')?.memo, '冒頭の動機が印象的');

  // Clearing both favorite and memo removes the entry cleanly
  noteReloaded.saveTrackNote({ trackId: 'beethoven-sym5', favorite: false, memo: '   ' }, baseNow);
  assert.equal(noteReloaded.getTrackNote('beethoven-sym5'), null);
  assert.equal(noteReloaded.bootstrap(baseNow).summary.favoriteCount, 0);
  console.log('PASS: Favorites, memos, reset safety, and backup roundtrip');

  // 6. Portraits, Era Guide & YouTube Search Links integrity
  const composers = [...new Set(catalog.map((t) => t.composerJa))];
  assert.equal(composers.length, 36, 'Catalog must contain 36 unique composers');
  const portraitManifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'src', 'data', 'portraitManifest.json'), 'utf8')
  );
  for (const composer of composers) {
    assert.ok(portraitManifest[composer], `Missing portrait manifest entry for ${composer}`);
    const filePath = path.join(ROOT, 'public', 'portraits', portraitManifest[composer].file);
    assert.ok(fs.existsSync(filePath), `Missing portrait file: ${portraitManifest[composer].file}`);
    assert.ok(fs.statSync(filePath).size > 2000, `Portrait file too small: ${portraitManifest[composer].file}`);
    assert.equal(
      resolvePortraitUrl(composer),
      `./portraits/${encodeURIComponent(portraitManifest[composer].file)}`
    );
    assert.ok(COMPOSER_ORIGINAL_NAME[composer], `Missing original composer name for ${composer}`);
    assert.ok(
      getComposerYoutubeSearchUrl(composer).startsWith('https://www.youtube.com/results?search_query=')
    );
  }
  assert.equal(resolvePortraitUrl('存在しない作曲家'), null);

  for (const track of catalog) {
    assert.ok(TRACK_ORIGINAL_TITLE[track.id], `Missing original title for ${track.id}`);
    assert.ok(getTrackOriginalTitle(track).length > 0);
    assert.ok(
      getTrackYoutubeSearchUrl(track).startsWith('https://www.youtube.com/results?search_query=')
    );
  }

  assert.equal(ERA_GUIDE_ITEMS.length, 4);
  assert.equal(LISTENING_FLOW_TIPS.length, 3);
  for (const era of ['baroque', 'classical', 'romantic', 'modern']) {
    assert.ok(getEraGuide(era), `Missing era guide for ${era}`);
  }
  console.log('PASS: Portraits (36 composers), Era Guide (4 eras), and YouTube links (77 tracks)');

  // Clean up temporary bundle
  fs.rmSync(TMP_BUNDLE_DIR, { recursive: true, force: true });
  console.log('\nAll mobile core tests passed!');
}

run().catch((err) => {
  fs.rmSync(TMP_BUNDLE_DIR, { recursive: true, force: true });
  console.error(err);
  process.exit(1);
});
