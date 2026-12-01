import React, { useEffect, useRef } from 'react';
import { ERA_GUIDE_ITEMS, LISTENING_FLOW_TIPS } from '../shared/eraGuide';
import { EraId } from '../shared/types';

interface Props {
  highlightEra?: EraId | null;
  onClose: () => void;
}

export const EraGuideModal: React.FC<Props> = ({ highlightEra, onClose }) => {
  const highlightedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (highlightEra && highlightedRef.current) {
      highlightedRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [highlightEra]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-guide"
        role="dialog"
        aria-modal="true"
        aria-label="時代区分の特徴・聴き分けガイド"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <h2>📖 時代区分の特徴・聴き分けガイド</h2>
            <p className="muted-text" style={{ margin: '3px 0 0', fontSize: 12 }}>
              バロック・古典派・ロマン派・近現代の違いを押さえると、作曲家や曲名の絞り込みに役立ちます。
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="閉じる">
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="guide-flow-box">
            <div className="guide-flow-title">🎧 曲を聴いて時代を推測する 3 ステップ</div>
            <div className="guide-flow-grid">
              {LISTENING_FLOW_TIPS.map((tip) => (
                <div key={tip.step} className="guide-flow-card">
                  <div className="guide-flow-step">{tip.step}</div>
                  <div className="guide-flow-q">{tip.question}</div>
                  <p className="guide-flow-clues">{tip.clues}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="era-guide-list">
            {ERA_GUIDE_ITEMS.map((item) => {
              const isHighlighted = highlightEra === item.era;
              return (
                <section
                  key={item.era}
                  ref={isHighlighted ? highlightedRef : undefined}
                  className={`era-guide-card ${isHighlighted ? 'highlighted' : ''}`}
                >
                  <div className="era-guide-head">
                    <span className="pill-era">{item.name}</span>
                    <span className="era-guide-period">{item.period}</span>
                    {isHighlighted && <span className="era-guide-current">参照中</span>}
                  </div>
                  <div className="era-guide-tagline">{item.tagline}</div>

                  <ul className="era-guide-traits">
                    {item.soundTraits.map((trait) => (
                      <li key={trait}>{trait}</li>
                    ))}
                  </ul>

                  <div className="era-guide-tip">
                    <strong>💡 クイズでの判断ヒント：</strong>
                    {item.quizTip}
                  </div>

                  <div className="era-guide-composers">
                    <span className="era-guide-composers-label">主な収録作曲家：</span>
                    {item.composers.join(' / ')}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        <div className="modal-footer modal-footer-sticky">
          <button type="button" className="btn-primary btn-full" onClick={onClose}>
            閉じる
          </button>
        </div>
      </div>
    </div>
  );
};
