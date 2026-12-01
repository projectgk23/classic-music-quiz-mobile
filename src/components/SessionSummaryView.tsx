import React, { useState } from 'react';
import { openExternalLink, resolveAudioUrl } from '../services/browserStore';
import { getGroupsForTrack } from '../shared/musicGroups';
import { ERA_LABELS, SaveTrackNotePayload, Track } from '../shared/types';
import { getComposerWikiUrl, getTrackWikiUrl } from '../shared/wikiLinks';
import { BigThreePanel } from './BigThreePanel';
import { QuizOutcome } from './QuizView';
import { TrackNoteBox } from './TrackNoteBox';

interface Props {
  outcomes: QuizOutcome[];
  allTracks: Track[];
  onPlayAgain: () => void;
  onGoHome: () => void;
  onSaveTrackNote: (payload: SaveTrackNotePayload) => void;
}

export const SessionSummaryView: React.FC<Props> = ({
  outcomes,
  allTracks,
  onPlayAgain,
  onGoHome,
  onSaveTrackNote,
}) => {
  const [openKey, setOpenKey] = useState<string | null>(null);

  const perfect = outcomes.filter((o) => o.grade.overall === 'perfect').length;
  const partial = outcomes.filter((o) => o.grade.overall === 'partial').length;
  const miss = outcomes.filter((o) => o.grade.overall === 'miss').length;
  const acc = outcomes.length > 0 ? Math.round((perfect / outcomes.length) * 100) : 0;

  return (
    <div className="page-scroll">
      <div className="summary-container">
        <section className="hero-card">
          <h1 className="hero-title">セッション完了！</h1>
          <p className="hero-subtitle">
            全 {outcomes.length} 曲を学習し、FSRS スケジュールを更新しました。
          </p>

          <div className="stat-grid">
            <div className="stat-box">
              <div className="stat-value success">{perfect}</div>
              <div className="stat-label">完全正解</div>
            </div>
            <div className="stat-box">
              <div className="stat-value warn">{partial}</div>
              <div className="stat-label">部分正解</div>
            </div>
            <div className="stat-box">
              <div className="stat-value miss">{miss}</div>
              <div className="stat-label">不正解</div>
            </div>
            <div className="stat-box">
              <div className="stat-value accent">{acc}%</div>
              <div className="stat-label">完全正答率</div>
            </div>
          </div>

          <div className="summary-actions">
            <button type="button" className="btn-primary" onClick={onPlayAgain}>
              ▶ もう一度遊ぶ
            </button>
            <button type="button" className="btn-secondary" onClick={onGoHome}>
              ホームへ戻る
            </button>
          </div>
        </section>

        <section className="panel-card">
          <h2 className="section-title">今回の出題リスト</h2>
          <div className="outcome-list">
            {outcomes.map((o, idx) => {
              const t = o.trackWithStats.track;
              const rowKey = `${idx}-${t.id}`;
              const isOpen = openKey === rowKey;
              const workGroups = getGroupsForTrack(t.id).filter((g) => g.kind === 'work');
              return (
                <div key={rowKey} className="outcome-row">
                  <div className="outcome-main">
                    <div className="outcome-title-line">
                      <span className={`dot-outcome ${o.grade.overall}`} />
                      <strong>{t.titleJa}</strong>
                      <span className="muted-text">— {t.composerJa}</span>
                    </div>
                    <div className="outcome-tags">
                      <span className="pill-era">{ERA_LABELS[t.era]}</span>
                      {workGroups.map((g) => (
                        <span key={g.id} className="pill-big3">
                          🏆 {g.name}
                        </span>
                      ))}
                      {o.trackWithStats.memo.trim() && (
                        <span className="pill-memo" title={o.trackWithStats.memo}>
                          📝 メモあり
                        </span>
                      )}
                    </div>
                    <div className="outcome-typed">
                      入力：曲名「{o.titleInput || '—'}」／ 作曲家「{o.composerInput || '—'}」
                    </div>
                    {o.trackWithStats.memo.trim() && !isOpen && (
                      <div className="memo-preview-line">📝 {o.trackWithStats.memo}</div>
                    )}
                  </div>
                  <div className="outcome-actions">
                    <button
                      type="button"
                      className={`fav-icon-btn ${o.trackWithStats.favorite ? 'active' : ''}`}
                      onClick={() =>
                        onSaveTrackNote({
                          trackId: t.id,
                          favorite: !o.trackWithStats.favorite,
                          memo: o.trackWithStats.memo,
                        })
                      }
                      aria-label={o.trackWithStats.favorite ? 'お気に入りから外す' : 'お気に入りに追加'}
                      title={o.trackWithStats.favorite ? 'お気に入りから外す' : 'お気に入りに追加'}
                    >
                      {o.trackWithStats.favorite ? '★' : '☆'}
                    </button>
                    <button
                      type="button"
                      className="wiki-btn"
                      onClick={() =>
                        openExternalLink(getTrackWikiUrl(t.id, t.titleJa, t.composerJa))
                      }
                    >
                      📖 曲Wiki
                    </button>
                    <button
                      type="button"
                      className="wiki-btn"
                      onClick={() => openExternalLink(getComposerWikiUrl(t.composerJa))}
                    >
                      👤 作曲家Wiki
                    </button>
                    <button
                      type="button"
                      className="btn-secondary btn-xs"
                      onClick={() => setOpenKey(isOpen ? null : rowKey)}
                    >
                      {isOpen ? '閉じる' : '🎧 試聴・メモ'}
                    </button>
                  </div>
                  {isOpen && (
                    <div className="outcome-detail">
                      <audio
                        controls
                        playsInline
                        src={resolveAudioUrl(t.audioFile)}
                        style={{ width: '100%', height: 36, marginBottom: 10 }}
                      />
                      <BigThreePanel trackId={t.id} allTracks={allTracks} compact />
                      {t.trivia && (
                        <p className="trivia-body" style={{ marginBottom: 10 }}>
                          {t.trivia}
                        </p>
                      )}
                      <TrackNoteBox
                        trackId={t.id}
                        favorite={o.trackWithStats.favorite}
                        memo={o.trackWithStats.memo}
                        onSave={onSaveTrackNote}
                        compact
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
