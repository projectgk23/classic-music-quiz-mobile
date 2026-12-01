import React, { useEffect, useMemo, useState } from 'react';
import { openExternalLink, resolveAudioUrl } from '../services/browserStore';
import { getGroupsForTrack } from '../shared/musicGroups';
import {
  ERA_LABELS,
  EraId,
  SaveTrackNotePayload,
  Track,
  TrackWithStats,
} from '../shared/types';
import { getComposerWikiUrl, getTrackWikiUrl } from '../shared/wikiLinks';
import { BigThreePanel } from './BigThreePanel';
import { TrackNoteBox } from './TrackNoteBox';

interface Props {
  tracks: TrackWithStats[];
  initialFavoritesOnly?: boolean;
  onResetTrackProgress: (trackId: string) => void;
  onSaveTrackNote: (payload: SaveTrackNotePayload) => void;
}

function formatDueShort(item: TrackWithStats): string {
  if (item.isNew || !item.fsrs) return '未学習';
  if (item.isDue) return '復習期限';
  const d = new Date(item.fsrs.due);
  return `次回 ${d.getMonth() + 1}/${d.getDate()}`;
}

export const LibraryView: React.FC<Props> = ({
  tracks,
  initialFavoritesOnly = false,
  onResetTrackProgress,
  onSaveTrackNote,
}) => {
  const [search, setSearch] = useState('');
  const [eraFilter, setEraFilter] = useState<'all' | EraId>('all');
  const [favoritesOnly, setFavoritesOnly] = useState(initialFavoritesOnly);
  const [memoOnly, setMemoOnly] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setFavoritesOnly(initialFavoritesOnly);
  }, [initialFavoritesOnly]);

  const allTracks: Track[] = useMemo(() => tracks.map((t) => t.track), [tracks]);

  const favoriteCount = useMemo(() => tracks.filter((t) => t.favorite).length, [tracks]);
  const memoCount = useMemo(() => tracks.filter((t) => t.memo.trim().length > 0).length, [tracks]);

  const progressStats = useMemo(() => {
    const total = tracks.length;
    const mastered = tracks.filter((i) => !i.isNew && i.fsrs && i.fsrs.stability >= 7).length;
    const studied = tracks.filter((i) => !i.isNew).length;
    const learning = Math.max(0, studied - mastered);
    const fresh = Math.max(0, total - studied);
    const studiedPct = total > 0 ? Math.round((studied / total) * 100) : 0;
    const masteredPct = total > 0 ? Math.round((mastered / total) * 100) : 0;
    return { total, mastered, learning, fresh, studied, studiedPct, masteredPct };
  }, [tracks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((item) => {
      if (eraFilter !== 'all' && item.track.era !== eraFilter) return false;
      if (favoritesOnly && !item.favorite) return false;
      if (memoOnly && !item.memo.trim()) return false;
      if (!q) return true;
      const hay = [
        item.track.titleJa,
        item.track.subtitleJa,
        item.track.composerJa,
        item.track.instrumentation,
        item.memo,
        ...item.track.titleAliases,
        ...item.track.composerAliases,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [eraFilter, favoritesOnly, memoOnly, search, tracks]);

  const handleReset = (trackId: string, titleJa: string) => {
    if (
      window.confirm(
        `「${titleJa}」の記憶状態（FSRS）を未学習にリセットしますか？\n（お気に入り・メモは保持されます）`
      )
    ) {
      onResetTrackProgress(trackId);
    }
  };

  return (
    <div className="page-scroll">
      <div className="library-container">
        <div className="lib-progress-strip">
          <div className="lib-progress-meta">
            <span>
              全体進捗：
              <strong>
                学習済み {progressStats.studied}/{progressStats.total}曲（{progressStats.studiedPct}%）
              </strong>
              {' '}／ 定着 {progressStats.mastered}曲（{progressStats.masteredPct}%）
            </span>
            <span className="muted-text">未学習 {progressStats.fresh}曲</span>
          </div>
          <div className="stacked-bar" aria-label="全体の学習進捗">
            <div
              className="stacked-seg mastered"
              style={{
                width: `${progressStats.total > 0 ? (progressStats.mastered / progressStats.total) * 100 : 0}%`,
              }}
              title={`定着済み ${progressStats.mastered}曲`}
            />
            <div
              className="stacked-seg learning"
              style={{
                width: `${progressStats.total > 0 ? (progressStats.learning / progressStats.total) * 100 : 0}%`,
              }}
              title={`学習中 ${progressStats.learning}曲`}
            />
          </div>
        </div>

        <section className="panel-card library-filter-card">
          <div className="library-header-row">
            <h1 className="library-title">収録楽曲ライブラリ</h1>
            <span className="muted-text">
              {filtered.length} / {tracks.length} 曲
            </span>
          </div>

          <input
            type="search"
            className="text-input"
            placeholder="曲名・作曲家・楽器・メモで検索..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="era-tab-row">
            <button
              type="button"
              className={`era-tab ${eraFilter === 'all' ? 'active' : ''}`}
              onClick={() => setEraFilter('all')}
            >
              すべて
            </button>
            {(['baroque', 'classical', 'romantic', 'modern'] as EraId[]).map((era) => (
              <button
                key={era}
                type="button"
                className={`era-tab ${eraFilter === era ? 'active' : ''}`}
                onClick={() => setEraFilter(era)}
              >
                {ERA_LABELS[era]}
              </button>
            ))}
          </div>

          <div className="note-filter-row">
            <button
              type="button"
              className={`era-tab pill-fav ${favoritesOnly ? 'active' : ''}`}
              onClick={() => setFavoritesOnly((v) => !v)}
            >
              ★ お気に入り（{favoriteCount}）
            </button>
            <button
              type="button"
              className={`era-tab ${memoOnly ? 'active' : ''}`}
              onClick={() => setMemoOnly((v) => !v)}
            >
              📝 メモあり（{memoCount}）
            </button>
          </div>
        </section>

        <div className="track-list">
          {filtered.length === 0 ? (
            <div className="panel-card empty-state">条件に一致する楽曲がありません。</div>
          ) : (
            filtered.map((item) => {
              const { track } = item;
              const isOpen = expandedId === track.id;
              const workGroups = getGroupsForTrack(track.id).filter((g) => g.kind === 'work');

              return (
                <article key={track.id} className={`track-card ${isOpen ? 'expanded' : ''}`}>
                  <div className="track-card-head-wrap">
                    <button
                      type="button"
                      className={`fav-icon-btn ${item.favorite ? 'active' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSaveTrackNote({
                          trackId: track.id,
                          favorite: !item.favorite,
                          memo: item.memo,
                        });
                      }}
                      aria-label={item.favorite ? 'お気に入りから外す' : 'お気に入りに追加'}
                      title={item.favorite ? 'お気に入りから外す' : 'お気に入りに追加'}
                    >
                      {item.favorite ? '★' : '☆'}
                    </button>

                    <button
                      type="button"
                      className="track-card-head"
                      onClick={() => setExpandedId(isOpen ? null : track.id)}
                    >
                      <div className="track-card-info">
                        <div className="track-card-title">{track.titleJa}</div>
                        <div className="track-card-sub">
                          {track.composerJa}
                          {track.subtitleJa ? ` ／ ${track.subtitleJa}` : ''}
                        </div>
                        <div className="track-card-pills">
                          <span className="pill-era">{ERA_LABELS[track.era]}</span>
                          <span
                            className={`pill-status ${
                              item.isDue ? 'due' : item.isNew ? 'new' : ''
                            }`}
                          >
                            {formatDueShort(item)}
                          </span>
                          {item.totalAttempts > 0 && (
                            <span className="badge-subtle">
                              正解 {item.perfectCount}/{item.totalAttempts}
                            </span>
                          )}
                          {item.memo.trim() && (
                            <span className="pill-memo">📝 メモあり</span>
                          )}
                          {workGroups.map((g) => (
                            <span key={g.id} className="pill-big3">
                              🏆 {g.name}
                            </span>
                          ))}
                        </div>
                        {item.memo.trim() && !isOpen && (
                          <div className="memo-preview-line">📝 {item.memo}</div>
                        )}
                      </div>
                      <span className="track-chevron">{isOpen ? '▲' : '▼'}</span>
                    </button>
                  </div>

                  {isOpen && (
                    <div className="track-card-body">
                      <audio
                        controls
                        autoPlay
                        playsInline
                        src={resolveAudioUrl(track.audioFile)}
                        style={{ width: '100%', height: 38, marginBottom: 10 }}
                      />

                      <div className="track-meta-line">
                        {track.instrumentation}
                        {track.year ? ` ／ ${track.year}` : ''}
                      </div>

                      {track.trivia && (
                        <div className="trivia-box" style={{ marginTop: 10 }}>
                          <div className="trivia-heading">🎻 豆知識</div>
                          <p className="trivia-body">{track.trivia}</p>
                        </div>
                      )}

                      <BigThreePanel trackId={track.id} allTracks={allTracks} compact />

                      <TrackNoteBox
                        trackId={track.id}
                        favorite={item.favorite}
                        memo={item.memo}
                        onSave={onSaveTrackNote}
                        compact
                      />

                      <div className="credit-line">
                        音源：{track.credit}（{track.license}）
                      </div>

                      <div className="track-card-actions">
                        <button
                          type="button"
                          className="wiki-btn"
                          onClick={() =>
                            openExternalLink(
                              getTrackWikiUrl(track.id, track.titleJa, track.composerJa)
                            )
                          }
                        >
                          📖 曲の Wikipedia
                        </button>
                        <button
                          type="button"
                          className="wiki-btn"
                          onClick={() => openExternalLink(getComposerWikiUrl(track.composerJa))}
                        >
                          👤 作曲家 Wikipedia
                        </button>
                        {!item.isNew && (
                          <button
                            type="button"
                            className="btn-danger-ghost btn-xs"
                            onClick={() => handleReset(track.id, track.titleJa)}
                          >
                            記憶をリセット
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
