import React, { useEffect, useState } from 'react';
import { resolvePortraitUrl } from '../shared/portraits';

interface Props {
  composerJa: string;
}

export const ComposerPortrait: React.FC<Props> = ({ composerJa }) => {
  const src = resolvePortraitUrl(composerJa);
  const [failed, setFailed] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    setFailed(false);
    setZoomOpen(false);
  }, [composerJa]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setZoomOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomOpen]);

  const initial = composerJa.trim().slice(0, 1) || '♪';

  if (!src || failed) {
    return (
      <div className="portrait-frame portrait-fallback" title={`${composerJa}の肖像画（画像なし）`}>
        <span className="portrait-fallback-note">♪</span>
        <span className="portrait-fallback-initial">{initial}</span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        className="portrait-frame portrait-btn"
        onClick={() => setZoomOpen(true)}
        aria-label={`${composerJa}の肖像画を拡大表示`}
        title={`${composerJa}の肖像画（タップで拡大）`}
      >
        <img
          src={src}
          alt={`${composerJa}の肖像画`}
          className="portrait-img"
          onError={() => setFailed(true)}
        />
      </button>

      {zoomOpen && (
        <div className="modal-backdrop modal-backdrop-center" onClick={() => setZoomOpen(false)}>
          <div
            className="portrait-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={`${composerJa}の肖像画`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="portrait-lightbox-head">
              <span className="portrait-lightbox-name">{composerJa}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setZoomOpen(false)}
                aria-label="閉じる"
              >
                ✕
              </button>
            </div>
            <img src={src} alt={`${composerJa}の肖像画`} className="portrait-lightbox-img" />
          </div>
        </div>
      )}
    </>
  );
};
