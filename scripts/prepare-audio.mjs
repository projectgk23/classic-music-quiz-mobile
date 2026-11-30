import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MOBILE_ROOT = path.resolve(import.meta.dirname, '..');
const DESKTOP_ROOT = path.resolve(MOBILE_ROOT, '..', 'classic-music-quiz');
const DESKTOP_CATALOG_PATH = path.join(DESKTOP_ROOT, 'assets', 'catalog.json');
const DESKTOP_AUDIO_DIR = path.join(DESKTOP_ROOT, 'audio');
const DESKTOP_AUDIO_META_PATH = path.join(DESKTOP_AUDIO_DIR, 'audio-meta.json');
const DESKTOP_BUILD_SCRIPT_PATH = path.join(DESKTOP_ROOT, 'scripts', 'build-catalog.mjs');

const OUT_AUDIO_DIR = path.join(MOBILE_ROOT, 'public', 'audio');
const OUT_CATALOG_PATH = path.join(MOBILE_ROOT, 'src', 'data', 'catalog.json');
const TMP_DIR = path.join(MOBILE_ROOT, 'scripts', 'tmp-audio');

fs.mkdirSync(OUT_AUDIO_DIR, { recursive: true });
fs.mkdirSync(path.dirname(OUT_CATALOG_PATH), { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

function parseWikimediaUrls(buildScriptText) {
  const urlMap = new Map();
  const blockRegex = /id:\s*'([^']+)'[\s\S]*?url:\s*'([^']+)'/g;
  let match;
  while ((match = blockRegex.exec(buildScriptText)) !== null) {
    urlMap.set(match[1], match[2]);
  }
  return urlMap;
}

async function downloadFile(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 20000) {
    return;
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'ClassicMusicQuizMobile/1.0 (https://github.com/projectgk23; educational)',
      },
    });
    if (res.status === 429 || res.status >= 500) {
      const waitMs = 3000 * (attempt + 1);
      console.log(`  Retrying (${res.status}) in ${waitMs}ms...`);
      await new Promise((r) => setTimeout(r, waitMs));
      continue;
    }
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    const buf = Buffer.from(await res.arrayBuffer());
    fs.writeFileSync(dest, buf);
    return;
  }
  throw new Error(`Failed after retries: ${url}`);
}

async function detectLeadingSilenceSec(inputFile) {
  try {
    const { stderr } = await execFileAsync(
      'ffmpeg',
      [
        '-hide_banner',
        '-i',
        inputFile,
        '-t',
        '15',
        '-af',
        'silencedetect=noise=-38dB:d=0.1',
        '-f',
        'null',
        '-',
      ],
      { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 }
    );
    const startMatch = /silence_start:\s*([0-9.]+)/.exec(stderr);
    const endMatch = /silence_end:\s*([0-9.]+)/.exec(stderr);
    if (startMatch && endMatch) {
      const st = parseFloat(startMatch[1]);
      const en = parseFloat(endMatch[1]);
      if (st <= 0.3 && en > 0.15 && en < 14.5) {
        return Math.max(0, en - 0.06);
      }
    }
  } catch {
    // Fallback to silenceremove filter
  }
  return 0;
}

async function transcodeTrack(inputFile, outputFile, startSec) {
  const args = ['-y', '-hide_banner', '-loglevel', 'error'];
  if (startSec > 0.05) {
    args.push('-ss', startSec.toFixed(2));
  }
  args.push(
    '-i',
    inputFile,
    '-af',
    'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-38dB,loudnorm=I=-16:TP=-1.5:LRA=11',
    '-ac',
    '2',
    '-ar',
    '44100',
    '-b:a',
    '96k',
    outputFile
  );
  await execFileAsync('ffmpeg', args, { maxBuffer: 8 * 1024 * 1024 });
}

async function probeDurationSec(file) {
  const { stdout } = await execFileAsync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', file],
    { encoding: 'utf8' }
  );
  const v = parseFloat(stdout.trim());
  if (!Number.isFinite(v) || v <= 0) {
    throw new Error(`Invalid audio duration for ${file}`);
  }
  return Math.round(v * 10) / 10;
}

async function main() {
  const catalog = JSON.parse(fs.readFileSync(DESKTOP_CATALOG_PATH, 'utf8'));
  const customOverrides = fs.existsSync(DESKTOP_AUDIO_META_PATH)
    ? JSON.parse(fs.readFileSync(DESKTOP_AUDIO_META_PATH, 'utf8'))
    : {};
  const overrideIds = new Set(Object.keys(customOverrides));
  const wikimediaUrls = parseWikimediaUrls(fs.readFileSync(DESKTOP_BUILD_SCRIPT_PATH, 'utf8'));

  console.log(`Catalog entries: ${catalog.length}`);
  console.log(`Custom-overridden tracks to regenerate from Wikimedia: ${overrideIds.size}`);

  const updatedCatalog = [];
  let copiedCount = 0;
  let regeneratedCount = 0;

  for (let i = 0; i < catalog.length; i++) {
    const track = catalog[i];
    const outFileName = `${track.id}.mp3`;
    const outPath = path.join(OUT_AUDIO_DIR, outFileName);
    const desktopAudioPath = path.join(DESKTOP_AUDIO_DIR, track.audioFile);

    const needsRegen = overrideIds.has(track.id) || !fs.existsSync(desktopAudioPath);

    if (!needsRegen) {
      fs.copyFileSync(desktopAudioPath, outPath);
      copiedCount++;
    } else {
      const url = wikimediaUrls.get(track.id);
      if (!url) {
        throw new Error(`Missing Wikimedia URL for ${track.id}`);
      }
      const ext = path.extname(new URL(url).pathname) || '.ogg';
      const rawPath = path.join(TMP_DIR, `${track.id}${ext}`);
      console.log(`[Regen ${regeneratedCount + 1}/${overrideIds.size}] ${track.id} <- ${url}`);
      await downloadFile(url, rawPath);
      const trimmedSec = await detectLeadingSilenceSec(rawPath);
      await transcodeTrack(rawPath, outPath, trimmedSec);
      regeneratedCount++;
      await new Promise((r) => setTimeout(r, 350));
    }

    const durationSec = await probeDurationSec(outPath);
    updatedCatalog.push({
      id: track.id,
      titleJa: track.titleJa,
      subtitleJa: track.subtitleJa,
      titleAliases: track.titleAliases,
      composerJa: track.composerJa,
      composerAliases: track.composerAliases,
      era: track.era,
      instrumentation: track.instrumentation,
      year: track.year,
      trivia: track.trivia,
      hint: track.hint,
      audioFile: outFileName,
      startSec: 0,
      phraseDurationSec: Math.round(durationSec),
      totalDurationSec: durationSec,
      credit: track.credit,
      license: track.license,
    });
  }

  fs.writeFileSync(OUT_CATALOG_PATH, JSON.stringify(updatedCatalog, null, 2), 'utf8');

  // Verify sizes
  let totalBytes = 0;
  let maxBytes = 0;
  let maxFile = '';
  for (const item of updatedCatalog) {
    const stat = fs.statSync(path.join(OUT_AUDIO_DIR, item.audioFile));
    totalBytes += stat.size;
    if (stat.size > maxBytes) {
      maxBytes = stat.size;
      maxFile = item.audioFile;
    }
  }

  console.log('\n=== Audio Preparation Complete ===');
  console.log(`Copied Wikimedia MP3s: ${copiedCount}`);
  console.log(`Regenerated from Wikimedia: ${regeneratedCount}`);
  console.log(`Total tracks: ${updatedCatalog.length}`);
  console.log(`Total audio size: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Largest file: ${maxFile} (${(maxBytes / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
