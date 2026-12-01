import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { openExternalLink, resolveAudioUrl } from '../services/browserStore';
import { getEraGuide } from '../shared/eraGuide';
import { gradeAnswer } from '../shared/matcher';
import { getGroupsForTrack } from '../shared/musicGroups';
import {
  AppConfig,
  ERA_LABELS,
  EraId,
  FieldMatchLevel,
  FsrsOptionPreview,
  GradeResult,
  RatingValue,
  SaveTrackNotePayload,
  Track,
  TrackWithStats,
} from '../shared/types';
import { getComposerWikiUrl, getTrackWikiUrl } from '../shared/wikiLinks';
import {
  getComposerOriginalName,
  getComposerYoutubeSearchUrl,
  getTrackOriginalTitle,
  getTrackYoutubeSearchUrl,
} from '../shared/youtubeLinks';
import { AudioPlayer } from './AudioPlayer';
import { BigThreePanel } from './BigThreePanel';
import { ComposerPortrait } from './ComposerPortrait';
import { TrackNoteBox } from './TrackNoteBox';

export interface QuizOutcome {
  trackWithStats: TrackWithStats;
  titleInput: string;
  composerInput: string;
  grade: GradeResult;
  rating: RatingValue;
  usedHint: boolean;
}

interface Props {
  item: TrackWithStats;
  allTracks: Track[];
  questionIndex: number;
  totalQuestions: number; // 0 if endless
  config: AppConfig;
  getFsrsOptions: (trackId: string) => FsrsOptionPreview[];
  onVolumeChange: (v: number) => void;
  onSubmitRating: (
    rating: RatingValue,
    titleInput: string,
    composerInput: string,
    grade: GradeResult,
    usedHint: boolean,
    extendedAudio: boolean
  ) => void;
  onSaveTrackNote: (payload: SaveTrackNotePayload) => void;
  onOpenEraGuide: (highlight?: EraId | null) => void;
  onFinishEarly: () => void;
}

function levelBadge(level: FieldMatchLevel): { text: string; cls: string } {
  switch (level) {
    case 'exact':
      return { text: '◎ 正解', cls: 'badge-ok' };
    case 'close':
      return { text: '△ 1文字違い', cls: 'badge-warn' };
    case 'miss':
      return { text: '✕ 不正解', cls: 'badge-miss' };
  }
}

export const QuizView: React.FC<Props> = ({
  item,
  allTracks,
  questionIndex,
  totalQuestions,
  config,
  getFsrsOptions,
  onVolumeChange,
  onSubmitRating,
  onSaveTrackNote,
  onOpenEraGuide,
  onFinishEarly,
}) => {
  const { track } = item;

  const [titleInput, setTitleInput] = useState('');
  const [composerInput, setComposerInput] = useState('');
  const [hintShown, setHintShown] = useState(false);
  const [durationRevealed, setDurationRevealed] = useState(false);
  const [extraSec, setExtraSec] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [options, setOptions] = useState<FsrsOptionPreview[]>([]);
  const [replaySignal, setReplaySignal] = useState(0);
  const [pauseSignal, setPauseSignal] = useState(0);
  const [composerBlankConfirm, setComposerBlankConfirm] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const revealedAtRef = useRef<number>(0);

  const audioSrc = useMemo(() => resolveAudioUrl(track.audioFile), [track.audioFile]);

  const workGroups = useMemo(
    () => getGroupsForTrack(track.id).filter((g) => g.kind === 'work'),
    [track.id]
  );

  const eraGuide = useMemo(() => getEraGuide(track.era), [track.era]);
  const originalTitle = useMemo(() => getTrackOriginalTitle(track), [track]);
  const originalComposer = useMemo(
    () => getComposerOriginalName(track.composerJa, track.composerAliases),
    [track.composerAliases, track.composerJa]
  );

  // Reset per question & scroll to top
  useEffect(() => {
    setTitleInput('');
    setComposerInput('');
    setHintShown(false);
    setDurationRevealed(false);
    setExtraSec(0);
    setRevealed(false);
    setGrade(null);
    setOptions([]);
    setReplaySignal(0);
    setPauseSignal(0);
    setComposerBlankConfirm(false);
    revealedAtRef.current = 0;
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, [track.id, questionIndex]);

  const usedAnyHint = hintShown || durationRevealed;

  const activePhraseSec =
    revealed || config.defaultPhraseSec <= 0
      ? null
      : Math.min(
          track.totalDurationSec ?? 600,
          Math.max(config.defaultPhraseSec, 10) + extraSec
        );
  const maxClipSec = track.totalDurationSec ?? 600;
  const canExtend = !revealed && activePhraseSec !== null && activePhraseSec < maxClipSec - 2;

  const doReveal = useCallback(() => {
    if (revealed) return;
    // Dismiss mobile soft keyboard cleanly
    titleRef.current?.blur();
    composerRef.current?.blur();
    setComposerBlankConfirm(false);
    const res = gradeAnswer(track, titleInput, composerInput, usedAnyHint);
    revealedAtRef.current = Date.now();
    setGrade(res);
    setRevealed(true);
    setOptions(getFsrsOptions(track.id));
  }, [composerInput, getFsrsOptions, revealed, titleInput, track, usedAnyHint]);

  const doRate = useCallback(
    (rating: RatingValue) => {
      if (!revealed || !grade || options.length === 0) return;
      onSubmitRating(rating, titleInput, composerInput, grade, usedAnyHint, extraSec > 0);
    },
    [composerInput, extraSec, grade, onSubmitRating, options.length, revealed, titleInput, usedAnyHint]
  );

  // Desktop keyboard convenience shortcuts (guarded against modals and text inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (document.querySelector('.modal-backdrop')) return;

      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setReplaySignal((n) => n + 1);
        return;
      }
      if (!revealed) return;
      if (e.repeat || Date.now() - revealedAtRef.current < 450) return;

      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        return;
      }
      if ((activeTag === 'BUTTON' || activeTag === 'A' || activeTag === 'AUDIO') && e.key === 'Enter') {
        return;
      }

      if (e.key === 'Enter' && grade && options.length > 0) {
        e.preventDefault();
        doRate(grade.recommendedRating);
      } else if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        doRate(Number(e.key) as RatingValue);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [doRate, grade, options.length, revealed]);

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      composerRef.current?.focus();
    }
  };

  const handleComposerKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      if (e.repeat) return;
      if (!composerInput.trim() && !composerBlankConfirm) {
        setComposerBlankConfirm(true);
        return;
      }
      doReveal();
    }
  };

  const handleOpenTrackYoutube = () => {
    setPauseSignal((n) => n + 1);
    openExternalLink(getTrackYoutubeSearchUrl(track));
  };

  const handleOpenComposerYoutube = () => {
    setPauseSignal((n) => n + 1);
    openExternalLink(getComposerYoutubeSearchUrl(track.composerJa, track.composerAliases));
  };

  const statusTag = item.isNew
    ? '新規'
    : item.isDue
    ? '復習期限'
    : `復習 ${item.fsrs?.reps ?? 0}回目`;

  return (
    <div ref={scrollContainerRef} className="page-scroll">
      <div className="quiz-container">
        <div className="quiz-meta-bar">
          <div className="quiz-meta-left">
            <span className="q-counter">
              {totalQuestions > 0
                ? `${questionIndex + 1} / ${totalQuestions}`
                : `第 ${questionIndex + 1} 問`}
            </span>
            <span className={`pill-status ${item.isDue ? 'due' : item.isNew ? 'new' : ''}`}>
              {statusTag}
            </span>
            {revealed && <span className="pill-era">{ERA_LABELS[track.era]}</span>}
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={onFinishEarly}>
            終了
          </button>
        </div>

        <AudioPlayer
          src={audioSrc}
          track={track}
          startSec={track.startSec}
          phraseLimitSec={activePhraseSec}
          autoPlay={config.autoPlayOnQuestion}
          volume={config.volume}
          onVolumeChange={onVolumeChange}
          revealed={revealed}
          durationRevealed={durationRevealed}
          onRevealDuration={() => setDurationRevealed(true)}
          canExtend={canExtend}
          onExtend={() => setExtraSec((s) => s + 10)}
          replaySignal={replaySignal}
          pauseSignal={pauseSignal}
        />

        {!revealed ? (
          <section className="panel-card answer-form-card">
            <div className="form-header-row">
              <h2 className="section-title" style={{ margin: 0 }}>
                曲名と作曲家を入力
              </h2>
              <div className="form-header-actions">
                <button
                  type="button"
                  tabIndex={-1}
                  className="btn-ghost btn-sm"
                  onClick={() => onOpenEraGuide(hintShown ? track.era : null)}
                  title="バロック・古典派・ロマン派・近現代の聴き分けガイドを見る"
                >
                  📖 時代の特徴
                </button>
                {!hintShown && (
                  <button
                    type="button"
                    tabIndex={-1}
                    className="btn-ghost btn-sm"
                    onClick={() => setHintShown(true)}
                  >
                    💡 ヒント
                  </button>
                )}
              </div>
            </div>

            {hintShown && (
              <div className="hint-box">
                <div className="hint-tags">
                  <span className="pill-era">{ERA_LABELS[track.era]}</span>
                  <span className="badge-subtle">{track.instrumentation}</span>
                  {track.year && <span className="badge-subtle">{track.year}</span>}
                </div>
                {track.hint && <p className="hint-text">{track.hint}</p>}
                {eraGuide && (
                  <div className="hint-era-summary">
                    <span>
                      <strong>{eraGuide.name}の特徴：</strong>
                      {eraGuide.shortHint}
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      className="inline-link-btn"
                      onClick={() => onOpenEraGuide(track.era)}
                    >
                      詳しく見る
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="input-stack">
              <label className="field-group">
                <span className="field-label">曲名（愛称・通称でもOK）</span>
                <input
                  ref={titleRef}
                  type="text"
                  enterKeyHint="next"
                  className="text-input"
                  placeholder="例：運命、エリーゼのために..."
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  onKeyDown={handleTitleKeyDown}
                  autoComplete="off"
                  autoCorrect="off"
                />
              </label>

              <label className="field-group">
                <span className="field-label">作曲家（姓だけでもOK）</span>
                <input
                  ref={composerRef}
                  type="text"
                  enterKeyHint="done"
                  className="text-input"
                  placeholder="例：ベートーヴェン、ショパン..."
                  value={composerInput}
                  onChange={(e) => {
                    setComposerInput(e.target.value);
                    if (composerBlankConfirm) setComposerBlankConfirm(false);
                  }}
                  onKeyDown={handleComposerKeyDown}
                  autoComplete="off"
                  autoCorrect="off"
                />
              </label>
            </div>

            {composerBlankConfirm && (
              <div className="blank-confirm-banner">
                作曲家欄が空欄です。このまま答え合わせする場合は<strong>もう一度確定</strong>を押してください。
              </div>
            )}

            <div className="form-footer">
              <button type="button" className="btn-primary btn-full" onClick={doReveal}>
                {titleInput.trim() || composerInput.trim() ? '回答を判定する' : '答えを見る'}
              </button>
            </div>
          </section>
        ) : (
          grade && (
            <section className="panel-card result-card">
              <div className={`result-banner ${grade.overall}`}>
                <span className="result-banner-title">
                  {grade.overall === 'perfect'
                    ? '🎉 パーフェクト！'
                    : grade.overall === 'partial'
                    ? '✨ 惜しい！（部分正解）'
                    : '📝 答え合わせ'}
                </span>
                <button
                  type="button"
                  className={`fav-pill-btn ${item.favorite ? 'active' : ''}`}
                  onClick={() =>
                    onSaveTrackNote({
                      trackId: track.id,
                      favorite: !item.favorite,
                      memo: item.memo,
                    })
                  }
                  title={item.favorite ? 'お気に入りから外す' : 'お気に入りに追加'}
                >
                  {item.favorite ? '★ お気に入り' : '☆ お気に入り'}
                </button>
              </div>

              {workGroups.length > 0 && (
                <div className="work-group-pills">
                  {workGroups.map((g) => (
                    <span key={g.id} className="pill-big3">
                      🏆 {g.name}
                    </span>
                  ))}
                </div>
              )}

              <div className="answer-reveal-grid">
                <div className="reveal-item">
                  <div className="reveal-label-row">
                    <span className="reveal-label">曲名</span>
                    <span className={`judge-badge ${levelBadge(grade.titleLevel).cls}`}>
                      {levelBadge(grade.titleLevel).text}
                    </span>
                  </div>
                  <div className="reveal-main">{track.titleJa}</div>
                  {track.subtitleJa && <div className="reveal-sub">{track.subtitleJa}</div>}
                  {originalTitle !== track.titleJa && (
                    <div className="reveal-orig-title" title="原題">
                      {originalTitle}
                    </div>
                  )}
                  <div className="reveal-wiki-row">
                    <button
                      type="button"
                      className="wiki-btn"
                      onClick={() =>
                        openExternalLink(getTrackWikiUrl(track.id, track.titleJa, track.composerJa))
                      }
                    >
                      📖 曲の Wikipedia を開く
                    </button>
                  </div>
                  <div className="reveal-yt-row">
                    <button
                      type="button"
                      className="yt-btn"
                      onClick={handleOpenTrackYoutube}
                      title={`YouTube で原題検索：${originalComposer} ${originalTitle}`}
                    >
                      ▶ 原題で YouTube 検索
                    </button>
                  </div>
                  <div className="user-typed">
                    入力：{titleInput.trim() ? titleInput : '（未入力）'}
                  </div>
                </div>

                <div className="reveal-item">
                  <div className="reveal-label-row">
                    <span className="reveal-label">作曲家</span>
                    <span className={`judge-badge ${levelBadge(grade.composerLevel).cls}`}>
                      {levelBadge(grade.composerLevel).text}
                    </span>
                  </div>
                  <div className="composer-reveal-body">
                    <ComposerPortrait composerJa={track.composerJa} />
                    <div className="composer-reveal-info">
                      <div className="reveal-main">{track.composerJa}</div>
                      <div className="reveal-sub">
                        {ERA_LABELS[track.era]} ／ {track.instrumentation}
                        {track.year ? ` ／ ${track.year}` : ''}
                      </div>
                      <div className="reveal-wiki-row">
                        <button
                          type="button"
                          className="wiki-btn"
                          onClick={() => openExternalLink(getComposerWikiUrl(track.composerJa))}
                        >
                          📖 作曲家の Wikipedia
                        </button>
                        {eraGuide && (
                          <button
                            type="button"
                            className="wiki-btn"
                            onClick={() => onOpenEraGuide(track.era)}
                            title={`${eraGuide.name}の特徴を見る`}
                          >
                            🎼 {eraGuide.name}の特徴
                          </button>
                        )}
                      </div>
                      <div className="reveal-yt-row">
                        <button
                          type="button"
                          className="yt-btn"
                          onClick={handleOpenComposerYoutube}
                          title={`YouTube で作曲家を検索：${originalComposer}`}
                        >
                          ▶ YouTube で作曲家を検索
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="user-typed">
                    入力：{composerInput.trim() ? composerInput : '（未入力）'}
                  </div>
                </div>
              </div>

              <div className="fsrs-section">
                <div className="fsrs-prompt">忘却曲線（FSRS）の評価を選んで次へ</div>
                <div className="rating-grid">
                  {options.map((opt) => {
                    const isRec = opt.rating === grade.recommendedRating;
                    return (
                      <button
                        key={opt.rating}
                        type="button"
                        className={`rate-btn rate-${opt.rating} ${isRec ? 'recommended' : ''}`}
                        onClick={() => doRate(opt.rating)}
                      >
                        <div className="rate-top">
                          <span className="rate-name">{opt.label}</span>
                          {isRec && <span className="rec-pill">推奨</span>}
                        </div>
                        <div className="rate-interval">次回 {opt.intervalText}後</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <BigThreePanel trackId={track.id} allTracks={allTracks} />

              {track.trivia && (
                <div className="trivia-box">
                  <div className="trivia-heading">🎻 豆知識・曲の背景</div>
                  <p className="trivia-body">{track.trivia}</p>
                </div>
              )}

              <TrackNoteBox
                trackId={track.id}
                favorite={item.favorite}
                memo={item.memo}
                onSave={onSaveTrackNote}
              />

              <div className="credit-line">
                音源：{track.credit}（{track.license}）
              </div>
            </section>
          )
        )}
      </div>
    </div>
  );
};
