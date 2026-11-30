import React, { useState } from 'react';
import { openExternalLink, resolveTrackAudioUrl } from '../services/browserStore';
import { BigThreeGroup, getGroupsForTrack } from '../shared/musicGroups';
import { Track } from '../shared/types';
import { wikiArticleUrl } from '../shared/wikiLinks';

interface Props {
  trackId: string;
  allTracks: Track[];
  compact?: boolean;
}

export const BigThreePanel: React.FC<Props> = ({ trackId, allTracks, compact = false }) => {
  const groups: BigThreeGroup[] = getGroupsForTrack(trackId);
  const [previewKey, setPreviewKey] = useState<string | null>(null);

  if (groups.length === 0) return null;

  return (
    <div className={`big3-wrap ${compact ? 'compact' : ''}`}>
      {groups.map((group) => (
        <div key={group.id} className="big3-card">
          <div className="big3-header">
            <span className="big3-badge">🏆 {group.name}</span>
            {!compact && <span className="big3-desc">{group.description}</span>}
          </div>

          <div className="big3-members">
            {group.members.map((member) => {
              const isCurrent = member.trackIds.includes(trackId);
              const sampleId =
                member.trackIds.find((id) => id !== trackId) ?? member.trackIds[0] ?? null;
              const isPreviewing = sampleId !== null && previewKey === `${group.id}:${sampleId}`;

              return (
                <div
                  key={`${group.id}-${member.label}`}
                  className={`big3-member ${isCurrent ? 'current' : ''}`}
                >
                  <div className="big3-member-row">
                    <div className="big3-member-info">
                      <span className="big3-member-title">{member.label}</span>
                      {group.kind === 'work' && (
                        <span className="big3-member-composer">（{member.composerJa}）</span>
                      )}
                      {isCurrent && <span className="big3-current-pill">この曲</span>}
                      {!isCurrent && member.trackIds.length === 0 && (
                        <span className="big3-unbundled-pill">未収録</span>
                      )}
                    </div>

                    <div className="big3-member-actions">
                      {!isCurrent && sampleId && (
                        <button
                          type="button"
                          className="btn-secondary btn-xs"
                          onClick={() =>
                            setPreviewKey(isPreviewing ? null : `${group.id}:${sampleId}`)
                          }
                        >
                          {isPreviewing ? '閉じる' : '🎧 聴き比べ'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="wiki-btn"
                        onClick={() => openExternalLink(wikiArticleUrl(member.wikiTitle))}
                      >
                        📖 Wiki
                      </button>
                    </div>
                  </div>

                  {isPreviewing && sampleId && (
                    <div className="big3-audio-preview">
                      <audio
                        controls
                        autoPlay
                        playsInline
                        src={resolveTrackAudioUrl(sampleId, allTracks)}
                        style={{ width: '100%', height: 36 }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
