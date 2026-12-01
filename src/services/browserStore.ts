import {
  Card as TsFsrsCard,
  Grade,
  Rating,
  State,
  createEmptyCard,
  fsrs,
  generatorParameters,
} from 'ts-fsrs';
import catalogData from '../data/catalog.json';
import {
  AppConfig,
  BackupBundleV1,
  DashboardSummary,
  ERA_LABELS,
  EraId,
  EraSummary,
  FsrsCardState,
  FsrsOptionPreview,
  RatePayload,
  RateResponse,
  RatingValue,
  ReviewLogEntry,
  SaveTrackNotePayload,
  SessionFilter,
  SessionLength,
  ThemePreference,
  Track,
  TrackUserNote,
  TrackWithStats,
} from '../shared/types';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEYS = {
  config: 'cmq_mobile_config_v1',
  fsrs: 'cmq_mobile_fsrs_state_v1',
  logs: 'cmq_mobile_review_log_v1',
  notes: 'cmq_mobile_track_notes_v1',
} as const;

export const DEFAULT_CONFIG: AppConfig = {
  theme: 'system',
  autoPlayOnQuestion: true,
  defaultPhraseSec: 0, // 0 = full playback
  volume: 0.9,
  dailyGoal: 10,
};

const scheduler = fsrs(
  generatorParameters({
    enable_fuzz: true,
    enable_short_term: true,
  })
);

const RATING_META: Array<{ rating: RatingValue; grade: Grade; label: string }> = [
  { rating: 1, grade: Rating.Again, label: 'Again' },
  { rating: 2, grade: Rating.Hard, label: 'Hard' },
  { rating: 3, grade: Rating.Good, label: 'Good' },
  { rating: 4, grade: Rating.Easy, label: 'Easy' },
];

export function resolveAudioUrl(audioFile: string): string {
  return `./audio/${encodeURIComponent(audioFile)}`;
}

export function resolveTrackAudioUrl(trackId: string, tracks: Track[]): string {
  const found = tracks.find((t) => t.id === trackId);
  return resolveAudioUrl(found ? found.audioFile : `${trackId}.mp3`);
}

export function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function humanInterval(dueIso: string, nowMs: number): string {
  const sec = Math.max(0, (Date.parse(dueIso) - nowMs) / 1000);
  if (sec < 3600) return `${Math.max(1, Math.round(sec / 60))}分`;
  if (sec < 86400) return `${Math.round(sec / 3600)}時間`;
  const days = sec / 86400;
  if (days < 30) return `${Math.round(days)}日`;
  if (days < 365) return `${(days / 30).toFixed(1)}か月`;
  return `${(days / 365).toFixed(1)}年`;
}

function toTsFsrsCard(saved: FsrsCardState | null, now: Date): TsFsrsCard {
  if (!saved) {
    return createEmptyCard(now);
  }
  return {
    due: new Date(saved.due),
    stability: saved.stability,
    difficulty: saved.difficulty,
    elapsed_days: saved.elapsed_days,
    scheduled_days: saved.scheduled_days,
    learning_steps: saved.learning_steps ?? 0,
    reps: saved.reps,
    lapses: saved.lapses,
    state: saved.state as State,
    last_review: saved.last_review ? new Date(saved.last_review) : undefined,
  };
}

function fromTsFsrsCard(card: TsFsrsCard): FsrsCardState {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: Number(card.state),
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  };
}

function isValidFsrsCard(obj: unknown): obj is FsrsCardState {
  if (!obj || typeof obj !== 'object') return false;
  const c = obj as Record<string, unknown>;
  return (
    typeof c.due === 'string' &&
    !Number.isNaN(Date.parse(c.due)) &&
    typeof c.stability === 'number' &&
    typeof c.difficulty === 'number' &&
    typeof c.reps === 'number' &&
    typeof c.lapses === 'number' &&
    typeof c.state === 'number'
  );
}

function sanitizeTrackNote(obj: unknown): TrackUserNote | null {
  if (!obj || typeof obj !== 'object') return null;
  const n = obj as Record<string, unknown>;
  const favorite = Boolean(n.favorite);
  const memo = typeof n.memo === 'string' ? n.memo.replace(/\r\n/g, '\n') : '';
  if (!favorite && memo.trim().length === 0) return null;
  const updatedAt =
    typeof n.updatedAt === 'string' && !Number.isNaN(Date.parse(n.updatedAt))
      ? n.updatedAt
      : new Date().toISOString();
  return { favorite, memo, updatedAt };
}

function sanitizeConfig(raw: Partial<AppConfig> | null | undefined): AppConfig {
  const theme: ThemePreference =
    raw?.theme === 'light' || raw?.theme === 'dark' || raw?.theme === 'system'
      ? raw.theme
      : DEFAULT_CONFIG.theme;
  const defaultPhraseSec =
    typeof raw?.defaultPhraseSec === 'number' && Number.isFinite(raw.defaultPhraseSec)
      ? Math.max(0, Math.round(raw.defaultPhraseSec))
      : DEFAULT_CONFIG.defaultPhraseSec;
  const volume =
    typeof raw?.volume === 'number' && Number.isFinite(raw.volume)
      ? Math.max(0, Math.min(1, raw.volume))
      : DEFAULT_CONFIG.volume;
  const dailyGoal =
    typeof raw?.dailyGoal === 'number' && Number.isFinite(raw.dailyGoal)
      ? Math.max(1, Math.min(100, Math.round(raw.dailyGoal)))
      : DEFAULT_CONFIG.dailyGoal;

  return {
    theme,
    autoPlayOnQuestion:
      typeof raw?.autoPlayOnQuestion === 'boolean'
        ? raw.autoPlayOnQuestion
        : DEFAULT_CONFIG.autoPlayOnQuestion,
    defaultPhraseSec,
    volume,
    dailyGoal,
  };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function resolveEffectiveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'light' || pref === 'dark') return pref;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

export class BrowserQuizStore {
  private readonly storage: StorageLike;
  private readonly tracks: Track[];
  private config: AppConfig = { ...DEFAULT_CONFIG };
  private states: Record<string, FsrsCardState> = {};
  private logs: ReviewLogEntry[] = [];
  private notes: Record<string, TrackUserNote> = {};

  constructor(storage: StorageLike, tracks: Track[] = catalogData as Track[]) {
    this.storage = storage;
    this.tracks = tracks;
    this.load();
  }

  private load(): void {
    const rawConfig = this.storage.getItem(STORAGE_KEYS.config);
    if (rawConfig) {
      try {
        this.config = sanitizeConfig(JSON.parse(rawConfig) as Partial<AppConfig>);
      } catch (err) {
        console.warn('Failed to parse stored config, falling back to default:', err);
        this.config = { ...DEFAULT_CONFIG };
      }
    }

    const rawFsrs = this.storage.getItem(STORAGE_KEYS.fsrs);
    if (rawFsrs) {
      try {
        const parsed = JSON.parse(rawFsrs) as Record<string, unknown>;
        const clean: Record<string, FsrsCardState> = {};
        if (parsed && typeof parsed === 'object') {
          for (const [k, v] of Object.entries(parsed)) {
            if (isValidFsrsCard(v)) {
              clean[k] = v;
            }
          }
        }
        this.states = clean;
      } catch (err) {
        console.warn('Failed to parse stored FSRS states:', err);
        this.states = {};
      }
    }

    const rawLogs = this.storage.getItem(STORAGE_KEYS.logs);
    if (rawLogs) {
      try {
        const parsed = JSON.parse(rawLogs);
        if (Array.isArray(parsed)) {
          this.logs = parsed.filter(
            (entry): entry is ReviewLogEntry =>
              entry && typeof entry === 'object' && typeof entry.trackId === 'string' && typeof entry.timestamp === 'string'
          );
        }
      } catch (err) {
        console.warn('Failed to parse stored review logs:', err);
        this.logs = [];
      }
    }

    const rawNotes = this.storage.getItem(STORAGE_KEYS.notes);
    if (rawNotes) {
      try {
        const parsed = JSON.parse(rawNotes) as Record<string, unknown>;
        const clean: Record<string, TrackUserNote> = {};
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const [k, v] of Object.entries(parsed)) {
            const sanitized = sanitizeTrackNote(v);
            if (sanitized) {
              clean[k] = sanitized;
            }
          }
        }
        this.notes = clean;
      } catch (err) {
        console.warn('Failed to parse stored track notes:', err);
        this.notes = {};
      }
    }
  }

  private persistConfig(): void {
    this.storage.setItem(STORAGE_KEYS.config, JSON.stringify(this.config));
  }

  private persistFsrs(): void {
    this.storage.setItem(STORAGE_KEYS.fsrs, JSON.stringify(this.states));
  }

  private persistLogs(): void {
    // Keep up to 5000 most recent logs to stay well within localStorage quota
    const trimmed = this.logs.length > 5000 ? this.logs.slice(-5000) : this.logs;
    this.logs = trimmed;
    this.storage.setItem(STORAGE_KEYS.logs, JSON.stringify(this.logs));
  }

  private persistNotes(): void {
    this.storage.setItem(STORAGE_KEYS.notes, JSON.stringify(this.notes));
  }

  getTracks(): Track[] {
    return this.tracks;
  }

  getConfig(): AppConfig {
    return { ...this.config };
  }

  saveConfig(next: AppConfig): {
    config: AppConfig;
    effectiveTheme: 'light' | 'dark';
    summary: DashboardSummary;
    tracks: TrackWithStats[];
  } {
    this.config = sanitizeConfig(next);
    this.persistConfig();
    return {
      config: this.getConfig(),
      effectiveTheme: resolveEffectiveTheme(this.config.theme),
      summary: this.buildDashboardSummary(),
      tracks: this.buildTracksWithStats(),
    };
  }

  bootstrap(now = new Date()): {
    config: AppConfig;
    effectiveTheme: 'light' | 'dark';
    summary: DashboardSummary;
    tracks: TrackWithStats[];
  } {
    return {
      config: this.getConfig(),
      effectiveTheme: resolveEffectiveTheme(this.config.theme),
      summary: this.buildDashboardSummary(now),
      tracks: this.buildTracksWithStats(now),
    };
  }

  getCardState(trackId: string): FsrsCardState | null {
    return this.states[trackId] ?? null;
  }

  getFsrsOptions(trackId: string, now = new Date()): FsrsOptionPreview[] {
    const card = toTsFsrsCard(this.getCardState(trackId), now);
    const recordLog = scheduler.repeat(card, now);
    const nowMs = now.getTime();
    return RATING_META.map(({ rating, grade, label }) => {
      const nextCard = recordLog[grade].card;
      const dueIso = nextCard.due.toISOString();
      return {
        rating,
        label,
        intervalText: humanInterval(dueIso, nowMs),
        dueIso,
      };
    });
  }

  rate(payload: RatePayload, now = new Date()): RateResponse {
    const entry: ReviewLogEntry = {
      timestamp: now.toISOString(),
      trackId: payload.trackId,
      titleInput: payload.titleInput,
      composerInput: payload.composerInput,
      titleLevel: payload.titleLevel,
      composerLevel: payload.composerLevel,
      rating: payload.rating,
      usedHint: payload.usedHint,
      extendedAudio: payload.extendedAudio,
    };

    const card = toTsFsrsCard(this.getCardState(entry.trackId), now);
    const grade = RATING_META.find((m) => m.rating === entry.rating)?.grade ?? Rating.Good;
    const result = scheduler.next(card, now, grade);
    this.states[entry.trackId] = fromTsFsrsCard(result.card);
    this.persistFsrs();

    this.logs.push(entry);
    this.persistLogs();

    const allWithStats = this.buildTracksWithStats(now);
    const updatedTrack = allWithStats.find((t) => t.track.id === entry.trackId);
    if (!updatedTrack) {
      throw new Error(`Track not found: ${entry.trackId}`);
    }

    return {
      summary: this.buildDashboardSummary(now),
      updatedTrack,
    };
  }

  resetTrackProgress(trackId: string): { summary: DashboardSummary; tracks: TrackWithStats[] } {
    if (this.states[trackId]) {
      delete this.states[trackId];
      this.persistFsrs();
    }
    return {
      summary: this.buildDashboardSummary(),
      tracks: this.buildTracksWithStats(),
    };
  }

  resetAllProgress(): { summary: DashboardSummary; tracks: TrackWithStats[] } {
    this.states = {};
    this.persistFsrs();
    return {
      summary: this.buildDashboardSummary(),
      tracks: this.buildTracksWithStats(),
    };
  }

  getTrackNote(trackId: string): TrackUserNote | null {
    return this.notes[trackId] ?? null;
  }

  saveTrackNote(
    payload: SaveTrackNotePayload,
    now = new Date()
  ): {
    summary: DashboardSummary;
    tracks: TrackWithStats[];
    updatedTrack: TrackWithStats | null;
  } {
    const normalizedMemo = payload.memo.replace(/\r\n/g, '\n');
    const favorite = Boolean(payload.favorite);
    if (!favorite && normalizedMemo.trim().length === 0) {
      if (this.notes[payload.trackId]) {
        delete this.notes[payload.trackId];
      }
    } else {
      this.notes[payload.trackId] = {
        favorite,
        memo: normalizedMemo,
        updatedAt: now.toISOString(),
      };
    }
    this.persistNotes();
    const tracks = this.buildTracksWithStats(now);
    const updatedTrack = tracks.find((t) => t.track.id === payload.trackId) ?? null;
    return {
      summary: this.buildDashboardSummary(now),
      tracks,
      updatedTrack,
    };
  }

  buildTracksWithStats(now = new Date()): TrackWithStats[] {
    const nowMs = now.getTime();
    const attemptsMap = new Map<string, { total: number; perfect: number }>();
    for (const log of this.logs) {
      const cur = attemptsMap.get(log.trackId) ?? { total: 0, perfect: 0 };
      cur.total += 1;
      if (log.titleLevel === 'exact' && log.composerLevel === 'exact') {
        cur.perfect += 1;
      }
      attemptsMap.set(log.trackId, cur);
    }

    return this.tracks.map((track) => {
      const state = this.getCardState(track.id);
      const isNew = !state || state.reps === 0;
      const isDue = !isNew && Date.parse(state.due) <= nowMs;
      const counts = attemptsMap.get(track.id) ?? { total: 0, perfect: 0 };
      const note = this.notes[track.id];
      return {
        track,
        fsrs: state,
        isDue,
        isNew,
        totalAttempts: counts.total,
        perfectCount: counts.perfect,
        favorite: Boolean(note?.favorite),
        memo: note?.memo ?? '',
      };
    });
  }

  buildDashboardSummary(now = new Date()): DashboardSummary {
    const items = this.buildTracksWithStats(now);
    const eras: EraId[] = ['baroque', 'classical', 'romantic', 'modern'];

    const eraSummaries: EraSummary[] = eras.map((era) => {
      const subset = items.filter((i) => i.track.era === era);
      return {
        era,
        label: ERA_LABELS[era],
        total: subset.length,
        due: subset.filter((i) => i.isDue).length,
        newCount: subset.filter((i) => i.isNew).length,
        mastered: subset.filter((i) => !i.isNew && i.fsrs && i.fsrs.stability >= 7).length,
      };
    });

    const todayKey = toLocalDateKey(now);
    const byDate = new Map<string, { count: number; perfect: number }>();
    for (const log of this.logs) {
      const d = new Date(log.timestamp);
      if (Number.isNaN(d.getTime())) continue;
      const key = toLocalDateKey(d);
      const cur = byDate.get(key) ?? { count: 0, perfect: 0 };
      cur.count += 1;
      if (log.titleLevel === 'exact' && log.composerLevel === 'exact') {
        cur.perfect += 1;
      }
      byDate.set(key, cur);
    }

    const todayStats = byDate.get(todayKey) ?? { count: 0, perfect: 0 };

    let streakDays = 0;
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!byDate.has(toLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (byDate.has(toLocalDateKey(cursor))) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    const recentDays: Array<{ date: string; count: number; perfect: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = toLocalDateKey(d);
      const st = byDate.get(key) ?? { count: 0, perfect: 0 };
      recentDays.push({ date: key, count: st.count, perfect: st.perfect });
    }

    return {
      totalTracks: items.length,
      dueCount: items.filter((i) => i.isDue).length,
      newCount: items.filter((i) => i.isNew).length,
      masteredCount: items.filter((i) => !i.isNew && i.fsrs && i.fsrs.stability >= 7).length,
      favoriteCount: items.filter((i) => i.favorite).length,
      reviewedToday: todayStats.count,
      dailyGoal: this.config.dailyGoal,
      streakDays,
      todayAccuracy:
        todayStats.count > 0 ? Math.round((todayStats.perfect / todayStats.count) * 100) : null,
      eraSummaries,
      recentDays,
    };
  }

  startSession(filter: SessionFilter, length: SessionLength, now = new Date()): TrackWithStats[] {
    let items = this.buildTracksWithStats(now);

    if (filter === 'due') {
      const dueOrNew = items.filter((i) => i.isDue || i.isNew);
      if (dueOrNew.length > 0) {
        items = dueOrNew;
      }
    } else if (filter === 'favorites') {
      items = items.filter((i) => i.favorite);
    } else if (filter !== 'all') {
      items = items.filter((i) => i.track.era === filter);
    }

    const due = items
      .filter((i) => i.isDue)
      .sort((a, b) => Date.parse(a.fsrs!.due) - Date.parse(b.fsrs!.due));
    const fresh = shuffleArray(items.filter((i) => i.isNew));
    const upcoming = items
      .filter((i) => !i.isDue && !i.isNew)
      .sort((a, b) => Date.parse(a.fsrs!.due) - Date.parse(b.fsrs!.due));

    const combined = [...due, ...fresh, ...upcoming];
    if (length === 0) {
      return combined;
    }
    return combined.slice(0, length);
  }

  exportBackup(now = new Date()): BackupBundleV1 {
    return {
      version: 1,
      app: 'classic-music-quiz-mobile',
      exportedAt: now.toISOString(),
      config: this.getConfig(),
      fsrsStates: { ...this.states },
      reviewLogs: [...this.logs],
      trackNotes: { ...this.notes },
    };
  }

  /**
   * Imports either a full BackupBundleV1 JSON or a desktop `fsrs-state.json` map.
   */
  importBackup(jsonText: string): {
    importedCards: number;
    importedLogs: number;
    importedNotes: number;
    config: AppConfig;
    effectiveTheme: 'light' | 'dark';
    summary: DashboardSummary;
    tracks: TrackWithStats[];
  } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      throw new Error('JSON の形式が正しくありません。');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('有効なバックアップデータではありません。');
    }

    const obj = parsed as Record<string, unknown>;
    let importedCards = 0;
    let importedLogs = 0;
    let importedNotes = 0;

    // Case 1: Mobile BackupBundleV1
    if (obj.version === 1 && obj.fsrsStates && typeof obj.fsrsStates === 'object') {
      const nextStates: Record<string, FsrsCardState> = {};
      for (const [trackId, card] of Object.entries(obj.fsrsStates as Record<string, unknown>)) {
        if (isValidFsrsCard(card)) {
          nextStates[trackId] = card;
          importedCards++;
        }
      }
      this.states = nextStates;
      this.persistFsrs();

      if (Array.isArray(obj.reviewLogs)) {
        const nextLogs = obj.reviewLogs.filter(
          (entry): entry is ReviewLogEntry =>
            entry &&
            typeof entry === 'object' &&
            typeof (entry as ReviewLogEntry).trackId === 'string' &&
            typeof (entry as ReviewLogEntry).timestamp === 'string'
        );
        this.logs = nextLogs;
        importedLogs = nextLogs.length;
        this.persistLogs();
      }

      if (obj.trackNotes && typeof obj.trackNotes === 'object' && !Array.isArray(obj.trackNotes)) {
        const nextNotes: Record<string, TrackUserNote> = {};
        for (const [trackId, rawNote] of Object.entries(obj.trackNotes as Record<string, unknown>)) {
          const sanitized = sanitizeTrackNote(rawNote);
          if (sanitized) {
            nextNotes[trackId] = sanitized;
            importedNotes++;
          }
        }
        this.notes = nextNotes;
        this.persistNotes();
      }

      if (obj.config && typeof obj.config === 'object') {
        this.config = sanitizeConfig(obj.config as Partial<AppConfig>);
        this.persistConfig();
      }
    } else {
      // Case 2: Desktop `fsrs-state.json` (Record<trackId, FsrsCardState>)
      const nextStates: Record<string, FsrsCardState> = {};
      for (const [trackId, card] of Object.entries(obj)) {
        if (isValidFsrsCard(card)) {
          nextStates[trackId] = card;
          importedCards++;
        }
      }
      if (importedCards === 0) {
        throw new Error('復元可能な FSRS データが見つかりませんでした。');
      }
      this.states = nextStates;
      this.persistFsrs();
    }

    return {
      importedCards,
      importedLogs,
      importedNotes,
      config: this.getConfig(),
      effectiveTheme: resolveEffectiveTheme(this.config.theme),
      summary: this.buildDashboardSummary(),
      tracks: this.buildTracksWithStats(),
    };
  }
}

let singletonStore: BrowserQuizStore | null = null;

export function getQuizStore(): BrowserQuizStore {
  if (!singletonStore) {
    singletonStore = new BrowserQuizStore(window.localStorage);
  }
  return singletonStore;
}

export function openExternalLink(url: string): void {
  window.open(url, '_blank', 'noopener,noreferrer');
}
