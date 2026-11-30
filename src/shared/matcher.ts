import { FieldMatchLevel, GradeResult, RatingValue, Track } from './types';

/**
 * Normalize Japanese & Western classical music names for clean spelling-variant matching.
 * Handles legitimate spelling variants ONLY (not typos):
 * - Full-width/half-width ASCII & spaces
 * - Hiragana -> Katakana unification
 * - Voiced 'ヴ' -> 'バ行' unification (ベートーヴェン / ベートーベン, ヴィヴァルディ / ビバルディ)
 * - Small kana spelling variants (ツァ -> ツア, ティ -> テイ, etc.)
 * - Punctuation, brackets, middle dots, hyphens, quotes, long vowel marks removal
 * - Common symphony/opus number formats (第5番 == 5番 == 5)
 */
export function normalizeAnswer(raw: string): string {
  if (!raw) return '';
  let s = raw.normalize('NFKC').toLowerCase().trim();

  // Convert Hiragana (U+3041..U+3096) to Katakana (U+30A1..U+30F6)
  s = s.replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));

  // Unify ヴ-series to バ-series
  s = s
    .replace(/ヴァ/g, 'バ')
    .replace(/ヴィ/g, 'ビ')
    .replace(/ヴェ/g, 'ベ')
    .replace(/ヴォ/g, 'ボ')
    .replace(/ヴ/g, 'ブ');

  // Unify common Japanese katakana spelling variants in foreign names
  s = s
    .replace(/ツァ/g, 'ツア')
    .replace(/ツェ/g, 'ツエ')
    .replace(/ツォ/g, 'ツオ')
    .replace(/ティ/g, 'テイ')
    .replace(/ディ/g, 'デイ')
    .replace(/ファ/g, 'フア')
    .replace(/フィ/g, 'フイ')
    .replace(/フェ/g, 'フエ')
    .replace(/フォ/g, 'フオ')
    .replace(/デュ/g, 'デユ')
    .replace(/トゥ/g, 'トウ')
    .replace(/ドゥ/g, 'ドウ')
    .replace(/シェ/g, 'シエ')
    .replace(/ジェ/g, 'ジエ')
    .replace(/チェ/g, 'チエ')
    .replace(/ウィ/g, 'ウイ')
    .replace(/ウェ/g, 'ウエ')
    .replace(/ウォ/g, 'ウオ');

  // Symphony / catalog number unification
  s = s
    .replace(/第?([0-9]+)番/g, '$1')
    .replace(/第([0-9]+)/g, '$1')
    .replace(/no\.?\s*([0-9]+)/g, '$1')
    .replace(/op\.?\s*([0-9]+)/g, 'op$1')
    .replace(/bwv\.?\s*([0-9]+)/g, 'bwv$1')
    .replace(/kv?\.?\s*([0-9]+)/g, 'k$1');

  // Strip accents from Latin characters ONLY (preserve Japanese voiced marks)
  s = s.replace(/[A-Za-z\u00C0-\u024F]/g, (ch) =>
    ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  );

  // Remove punctuation, brackets, spaces, hyphens, middle dots, equals
  s = s.replace(/[\s・･.,:;!?'"`´’‘“”「」『』《》〈〉()（）\[\]【】\-ー−―‐=＝~〜/／\\&＆+＋]/g, '');

  return s;
}

/** Standard Levenshtein edit distance */
export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Strict written-answer matcher:
 * - 'exact': Exact match after spelling-variant normalization against title/composer or aliases.
 * - 'close': Exactly 1-character typo on an answer of 5+ normalized characters.
 * - 'miss': Everything else.
 */
export function matchField(
  input: string,
  candidates: string[]
): { level: FieldMatchLevel; matchedBy: string | null } {
  const normInput = normalizeAnswer(input);
  if (!normInput) {
    return { level: 'miss', matchedBy: null };
  }

  const normalizedCandidates = candidates
    .map((raw) => ({ raw, norm: normalizeAnswer(raw) }))
    .filter((c) => c.norm.length > 0);

  for (const c of normalizedCandidates) {
    if (normInput === c.norm) {
      return { level: 'exact', matchedBy: c.raw };
    }
  }

  for (const c of normalizedCandidates) {
    const maxLen = Math.max(normInput.length, c.norm.length);
    if (maxLen < 5) continue;
    if (levenshtein(normInput, c.norm) === 1) {
      return { level: 'close', matchedBy: c.raw };
    }
  }

  return { level: 'miss', matchedBy: null };
}

export function gradeAnswer(
  track: Track,
  titleInput: string,
  composerInput: string,
  usedHint = false
): GradeResult {
  const titleCandidates = [track.titleJa, ...track.titleAliases];
  const composerCandidates = [track.composerJa, ...track.composerAliases];

  const titleRes = matchField(titleInput, titleCandidates);
  const composerRes = matchField(composerInput, composerCandidates);

  let overall: 'perfect' | 'partial' | 'miss';
  let recommendedRating: RatingValue;

  if (titleRes.level === 'exact' && composerRes.level === 'exact') {
    overall = 'perfect';
    recommendedRating = usedHint ? 2 : 3;
  } else if (titleRes.level === 'exact' || composerRes.level === 'exact') {
    overall = 'partial';
    recommendedRating = 2;
  } else if (titleRes.level === 'close' || composerRes.level === 'close') {
    overall = 'partial';
    recommendedRating = 1;
  } else {
    overall = 'miss';
    recommendedRating = 1;
  }

  return {
    titleLevel: titleRes.level,
    composerLevel: composerRes.level,
    titleMatchedBy: titleRes.matchedBy,
    composerMatchedBy: composerRes.matchedBy,
    overall,
    recommendedRating,
  };
}
