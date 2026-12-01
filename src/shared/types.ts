export type ThemePreference = 'system' | 'light' | 'dark';
export type EraId = 'baroque' | 'classical' | 'romantic' | 'modern';
export type SessionLength = 5 | 10 | 20 | 0; // 0 = endless
export type SessionFilter = 'all' | 'due' | 'favorites' | EraId;
export type RatingValue = 1 | 2 | 3 | 4; // 1=Again, 2=Hard, 3=Good, 4=Easy

export interface Track {
  id: string;
  /** Primary display title in Japanese */
  titleJa: string;
  /** Official or subtitle (e.g. movement, catalog number) */
  subtitleJa: string;
  /** Accepted title aliases for written answer matching */
  titleAliases: string[];
  /** Primary display composer in Japanese */
  composerJa: string;
  /** Accepted composer aliases */
  composerAliases: string[];
  /** Musical era category */
  era: EraId;
  /** Instrumentation / genre hint */
  instrumentation: string;
  /** Year composed (display) */
  year: string;
  /** Trivia / explanation displayed after answering */
  trivia: string;
  /** Hint text shown optionally before answering */
  hint: string;
  /** Relative filename inside public/audio/ */
  audioFile: string;
  /** Phrase playback start in seconds */
  startSec: number;
  /** Default quiz phrase duration in seconds */
  phraseDurationSec: number;
  /** Total clip duration in seconds */
  totalDurationSec?: number;
  /** Attribution & license credit */
  credit: string;
  license: string;
}

export interface FsrsCardState {
  due: string; // ISO string
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps?: number;
  reps: number;
  lapses: number;
  state: number; // 0=New, 1=Learning, 2=Review, 3=Relearning
  last_review?: string;
}

export interface TrackUserNote {
  favorite: boolean;
  memo: string;
  updatedAt: string; // ISO 8601
}

export interface SaveTrackNotePayload {
  trackId: string;
  favorite: boolean;
  memo: string;
}

export interface TrackWithStats {
  track: Track;
  fsrs: FsrsCardState | null;
  isDue: boolean;
  isNew: boolean;
  totalAttempts: number;
  perfectCount: number;
  favorite: boolean;
  memo: string;
}

export interface FsrsOptionPreview {
  rating: RatingValue;
  label: string;
  intervalText: string;
  dueIso: string;
}

export type FieldMatchLevel = 'exact' | 'close' | 'miss';

export interface GradeResult {
  titleLevel: FieldMatchLevel;
  composerLevel: FieldMatchLevel;
  titleMatchedBy: string | null;
  composerMatchedBy: string | null;
  overall: 'perfect' | 'partial' | 'miss';
  recommendedRating: RatingValue;
}

export interface AppConfig {
  theme: ThemePreference;
  autoPlayOnQuestion: boolean;
  defaultPhraseSec: number;
  volume: number; // 0.0 - 1.0
  dailyGoal: number;
}

export interface EraSummary {
  era: EraId;
  label: string;
  total: number;
  due: number;
  newCount: number;
  mastered: number;
}

export interface DashboardSummary {
  totalTracks: number;
  dueCount: number;
  newCount: number;
  masteredCount: number;
  favoriteCount: number;
  reviewedToday: number;
  dailyGoal: number;
  streakDays: number;
  todayAccuracy: number | null;
  eraSummaries: EraSummary[];
  recentDays: Array<{ date: string; count: number; perfect: number }>;
}

export interface ReviewLogEntry {
  timestamp: string;
  trackId: string;
  titleInput: string;
  composerInput: string;
  titleLevel: FieldMatchLevel;
  composerLevel: FieldMatchLevel;
  rating: RatingValue;
  usedHint: boolean;
  extendedAudio: boolean;
}

export interface RatePayload {
  trackId: string;
  rating: RatingValue;
  titleInput: string;
  composerInput: string;
  titleLevel: FieldMatchLevel;
  composerLevel: FieldMatchLevel;
  usedHint: boolean;
  extendedAudio: boolean;
}

export interface RateResponse {
  summary: DashboardSummary;
  updatedTrack: TrackWithStats;
}

export interface BackupBundleV1 {
  version: 1;
  app: 'classic-music-quiz-mobile';
  exportedAt: string;
  config: AppConfig;
  fsrsStates: Record<string, FsrsCardState>;
  reviewLogs: ReviewLogEntry[];
  trackNotes?: Record<string, TrackUserNote>;
}

export const ERA_LABELS: Record<EraId, string> = {
  baroque: 'バロック',
  classical: '古典派',
  romantic: 'ロマン派',
  modern: '近現代',
};
