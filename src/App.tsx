import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { EraGuideModal } from './components/EraGuideModal';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { QuizOutcome, QuizView } from './components/QuizView';
import { SessionSummaryView } from './components/SessionSummaryView';
import { SettingsModal } from './components/SettingsModal';
import { getQuizStore, resolveEffectiveTheme, toLocalDateKey } from './services/browserStore';
import {
  AppConfig,
  DashboardSummary,
  EraId,
  GradeResult,
  RatingValue,
  SaveTrackNotePayload,
  SessionFilter,
  SessionLength,
  TrackWithStats,
} from './shared/types';

type ViewMode = 'home' | 'quiz' | 'summary' | 'library';

export const App: React.FC = () => {
  const store = useMemo(() => getQuizStore(), []);
  const initial = useMemo(() => store.bootstrap(), [store]);

  const [config, setConfig] = useState<AppConfig>(initial.config);
  const [theme, setTheme] = useState<'light' | 'dark'>(initial.effectiveTheme);
  const [summary, setSummary] = useState<DashboardSummary>(initial.summary);
  const [tracks, setTracks] = useState<TrackWithStats[]>(initial.tracks);

  const [view, setView] = useState<ViewMode>('home');
  const [filter, setFilter] = useState<SessionFilter>('due');
  const [length, setLength] = useState<SessionLength>(5);

  const [queue, setQueue] = useState<TrackWithStats[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [outcomes, setOutcomes] = useState<QuizOutcome[]>([]);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [eraGuideOpen, setEraGuideOpen] = useState(false);
  const [eraGuideHighlight, setEraGuideHighlight] = useState<EraId | null>(null);
  const [libraryFavOnly, setLibraryFavOnly] = useState(false);
  const [toast, setToast] = useState<string>('');

  const allTracks = useMemo(() => store.getTracks(), [store]);

  const openEraGuide = useCallback((highlight: EraId | null = null) => {
    setEraGuideHighlight(highlight);
    setEraGuideOpen(true);
  }, []);

  const openLibrary = useCallback((favoritesOnly = false) => {
    setLibraryFavOnly(favoritesOnly);
    setView('library');
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? '' : cur));
    }, 3200);
  }, []);

  // Sync theme attribute & mobile browser theme-color meta tag
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#202020' : '#f3f3f3');
    }
  }, [theme]);

  // Listen to OS dark mode changes when preference is 'system'
  useEffect(() => {
    if (config.theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setTheme(resolveEffectiveTheme('system'));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [config.theme]);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    const res = store.saveConfig({ ...config, theme: nextTheme });
    setConfig(res.config);
    setTheme(res.effectiveTheme);
    setSummary(res.summary);
  };

  const handleVolumeChange = useCallback(
    (v: number) => {
      setConfig((prev) => {
        const next = { ...prev, volume: v };
        store.saveConfig(next);
        return next;
      });
    },
    [store]
  );

  const handleStartSession = () => {
    const items = store.startSession(filter, length);
    if (items.length === 0) {
      showToast('このカテゴリに出題できる曲がありません。');
      return;
    }
    setQueue(items);
    setQIndex(0);
    setOutcomes([]);
    setView('quiz');
  };

  const handleSubmitRating = (
    rating: RatingValue,
    titleInput: string,
    composerInput: string,
    grade: GradeResult,
    usedHint: boolean,
    extendedAudio: boolean
  ) => {
    const current = queue[qIndex];
    if (!current) return;

    const res = store.rate({
      trackId: current.track.id,
      rating,
      titleInput,
      composerInput,
      titleLevel: grade.titleLevel,
      composerLevel: grade.composerLevel,
      usedHint,
      extendedAudio,
    });

    setSummary(res.summary);
    setTracks((prev) =>
      prev.map((t) => (t.track.id === res.updatedTrack.track.id ? res.updatedTrack : t))
    );

    const nextOutcomes: QuizOutcome[] = [
      ...outcomes,
      {
        trackWithStats: res.updatedTrack,
        titleInput,
        composerInput,
        grade,
        rating,
        usedHint,
      },
    ];
    setOutcomes(nextOutcomes);

    if (qIndex + 1 < queue.length) {
      setQIndex(qIndex + 1);
    } else if (length === 0) {
      const more = store.startSession(filter, 0);
      if (more.length > 0) {
        setQueue(more);
        setQIndex(0);
      } else {
        setView('summary');
      }
    } else {
      setView('summary');
    }
  };

  const handleFinishEarly = () => {
    if (outcomes.length > 0) {
      setView('summary');
    } else {
      setView('home');
    }
  };

  const handleSaveConfig = (next: AppConfig) => {
    const res = store.saveConfig(next);
    setConfig(res.config);
    setTheme(res.effectiveTheme);
    setSummary(res.summary);
    setTracks(res.tracks);
    showToast('設定を保存しました');
  };

  const handleExportBackup = () => {
    const bundle = store.exportBackup();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `classic-music-quiz-backup-${toLocalDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('学習データを書き出しました');
  };

  const handleImportBackup = (jsonText: string) => {
    const res = store.importBackup(jsonText);
    setConfig(res.config);
    setTheme(res.effectiveTheme);
    setSummary(res.summary);
    setTracks(res.tracks);
    const parts = [`FSRS ${res.importedCards}曲`];
    if (res.importedLogs > 0) parts.push(`履歴 ${res.importedLogs}件`);
    if (res.importedNotes > 0) parts.push(`お気に入り・メモ ${res.importedNotes}件`);
    showToast(`学習データを復元しました（${parts.join(' / ')}）`);
  };

  const handleResetTrackProgress = (trackId: string) => {
    const res = store.resetTrackProgress(trackId);
    setSummary(res.summary);
    setTracks(res.tracks);
    showToast('記憶状態をリセットしました');
  };

  const handleResetAllProgress = () => {
    const res = store.resetAllProgress();
    setSummary(res.summary);
    setTracks(res.tracks);
    showToast('全曲の記憶進捗をリセットしました');
  };

  const handleSaveTrackNote = useCallback(
    (payload: SaveTrackNotePayload) => {
      const res = store.saveTrackNote(payload);
      setSummary(res.summary);
      setTracks(res.tracks);
      const updated = res.updatedTrack;
      if (updated) {
        setQueue((prev) =>
          prev.map((item) => (item.track.id === updated.track.id ? updated : item))
        );
        setOutcomes((prev) =>
          prev.map((o) =>
            o.trackWithStats.track.id === updated.track.id
              ? { ...o, trackWithStats: updated }
              : o
          )
        );
      }
    },
    [store]
  );

  const pct = Math.min(
    100,
    Math.round((summary.reviewedToday / Math.max(1, summary.dailyGoal)) * 100)
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="brand-btn"
            onClick={() => setView('home')}
            title="ホームへ戻る"
          >
            <span className="brand-icon">♪</span>
            <span className="brand-name">名曲クイズ</span>
          </button>

          <div
            className="topbar-progress"
            title={`今日の目標 ${summary.reviewedToday}/${summary.dailyGoal} 曲`}
          >
            <span className="today-label">
              {summary.reviewedToday}/{summary.dailyGoal}
            </span>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${pct}%` }} />
            </div>
            {summary.streakDays > 0 && (
              <span className="streak-pill">🔥{summary.streakDays}</span>
            )}
          </div>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="btn-ghost btn-xs topbar-guide-btn"
            onClick={() => openEraGuide(null)}
            aria-label="時代ガイド"
            title="バロック・古典派・ロマン派・近現代の聴き分けガイド"
          >
            <span>📖</span>
            <span className="topbar-guide-label">時代ガイド</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={handleToggleTheme}
            aria-label="テーマ切替"
            title="テーマ切替"
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSettingsOpen(true)}
            aria-label="設定"
            title="設定"
          >
            ⚙
          </button>
        </div>
      </header>

      <main className={`main-area ${view !== 'quiz' ? 'has-bottom-nav' : ''}`}>
        {view === 'home' && (
          <HomeView
            summary={summary}
            filter={filter}
            length={length}
            onFilterChange={setFilter}
            onLengthChange={setLength}
            onStart={handleStartSession}
            onOpenFavorites={() => openLibrary(true)}
            onOpenEraGuide={() => openEraGuide(null)}
          />
        )}

        {view === 'quiz' && queue[qIndex] && (
          <QuizView
            item={queue[qIndex]}
            allTracks={allTracks}
            questionIndex={qIndex}
            totalQuestions={length === 0 ? 0 : queue.length}
            config={config}
            getFsrsOptions={(id) => store.getFsrsOptions(id)}
            onVolumeChange={handleVolumeChange}
            onSubmitRating={handleSubmitRating}
            onSaveTrackNote={handleSaveTrackNote}
            onOpenEraGuide={openEraGuide}
            onFinishEarly={handleFinishEarly}
          />
        )}

        {view === 'summary' && (
          <SessionSummaryView
            outcomes={outcomes}
            allTracks={allTracks}
            onPlayAgain={handleStartSession}
            onGoHome={() => setView('home')}
            onSaveTrackNote={handleSaveTrackNote}
          />
        )}

        {view === 'library' && (
          <LibraryView
            tracks={tracks}
            initialFavoritesOnly={libraryFavOnly}
            onResetTrackProgress={handleResetTrackProgress}
            onSaveTrackNote={handleSaveTrackNote}
          />
        )}
      </main>

      {view !== 'quiz' && (
        <nav className="bottom-nav" aria-label="メインナビゲーション">
          <button
            type="button"
            className={`bottom-nav-btn ${view === 'home' || view === 'summary' ? 'active' : ''}`}
            onClick={() => setView('home')}
          >
            <span className="nav-ico">🏠</span>
            <span className="nav-lbl">ホーム</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-btn ${view === 'library' ? 'active' : ''}`}
            onClick={() => openLibrary(false)}
          >
            <span className="nav-ico">🎼</span>
            <span className="nav-lbl">ライブラリ</span>
          </button>
          <button
            type="button"
            className={`bottom-nav-btn ${settingsOpen ? 'active' : ''}`}
            onClick={() => setSettingsOpen(true)}
          >
            <span className="nav-ico">⚙</span>
            <span className="nav-lbl">設定</span>
          </button>
        </nav>
      )}

      {toast && <div className="toast-banner">{toast}</div>}

      {eraGuideOpen && (
        <EraGuideModal
          highlightEra={eraGuideHighlight}
          onClose={() => setEraGuideOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          config={config}
          onSave={handleSaveConfig}
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          onResetAllProgress={handleResetAllProgress}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
};
