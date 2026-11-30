import React, { useMemo, useState } from 'react';
import { openExternalLink, resolveAudioUrl } from '../services/browserStore';
import { getGroupsForTrack } from '../shared/musicGroups';
import { ERA_LABELS, EraId, Track, TrackWithStats } from '../shared/types';
import { getComposerWikiUrl, getTrackWikiUrl } from '../shared/wikiLinks';
import { BigThreePanel } from './BigThreePanel';

interface Props {
  tracks: TrackWithStats[];
  onResetTrackProgress: (trackId: string) => void;
}

function formatDueShort(item: TrackWithStats): string {
  if (item.isNew || !item.fsrs) return '未学習';
  if (item.isDue) return '復習期限';
  const d = new Date(item.fsrs.due);
  return `次回 ${d.getMonth() + 1}/${d.getDate()}`;
}

export const LibraryView: React.FC<Props> = ({ tracks, onResetTrackProgress }) => {
  const [search, setSearch] = useState('');
  const [eraFilter, setEraFilter] = useState<'all' | EraId>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const allTracks: Track[] = useMemo(() => tracks.map((t) => t.track), [tracks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((item) => {
      if (eraFilter !== 'all' && item.track.era !== eraFilter) return false;
      if (!q) return true;
      const hay = [
        item.track.titleJa,
        item.track.subtitleJa,
        item.track.composerJa,
        item.track.instrumentation,
        ...item.track.titleAliases,
        ...item.track.composerAliases,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [eraFilter, search, tracks]);

  const handleReset = (trackId: string, titleJa: string) => {
    if (window.confirm(`「${titleJa}」の記憶状態（FSRS）を未学習にリセットしますか？`)) {
      onResetTrackProgress(trackId);
    }
  };

  return (
    <div className="page-scroll">
      <div className="library-container">
        <section className="panel-card library-filter-card">
          <div className="library-header-row">
            <h1 className="library-title">収録楽曲ライブラリ</h1>
            <span className="muted-text">{filtered.length} / {tracks.length} 曲</span>
          </div>

          <input
            type="search"
            className="text-input"
            placeholder="曲名・作曲家・楽器で検索..."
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
                        {workGroups.map((g) => (
                          <span key={g.id} className="pill-big3">
                            🏆 {g.name}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="track-chevron">{isOpen ? '▲' : '▼'}</span>
                  </button>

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
