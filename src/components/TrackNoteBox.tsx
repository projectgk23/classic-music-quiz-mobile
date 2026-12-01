import React, { useEffect, useRef, useState } from 'react';
import { SaveTrackNotePayload } from '../shared/types';

interface Props {
  trackId: string;
  favorite: boolean;
  memo: string;
  onSave: (payload: SaveTrackNotePayload) => void | Promise<void>;
  compact?: boolean;
}

export const TrackNoteBox: React.FC<Props> = ({
  trackId,
  favorite,
  memo,
  onSave,
  compact = false,
}) => {
  const [draftMemo, setDraftMemo] = useState(memo);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftMemo(memo);
    setSavedNotice(false);
  }, [trackId, memo]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const flashSaved = () => {
    setSavedNotice(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const isDirty = draftMemo !== memo;

  const handleToggleFavorite = async () => {
    setSaving(true);
    try {
      await onSave({ trackId, favorite: !favorite, memo: draftMemo });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveMemo = async () => {
    setSaving(true);
    try {
      await onSave({ trackId, favorite, memo: draftMemo });
      flashSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleClearMemo = async () => {
    setDraftMemo('');
    setSaving(true);
    try {
      await onSave({ trackId, favorite, memo: '' });
      flashSaved();
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      if (isDirty && !saving) {
        void handleSaveMemo();
      }
    }
  };

  const handleFocus = () => {
    // Keep textarea and save controls visible above mobile soft keyboard
    window.setTimeout(() => {
      boxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 180);
  };

  return (
    <div ref={boxRef} className={`note-box ${compact ? 'compact' : ''}`}>
      <div className="note-box-header">
        <div className="note-box-title">⭐ お気に入り・マイメモ</div>
        <button
          type="button"
          className={`fav-toggle-btn ${favorite ? 'active' : ''}`}
          disabled={saving}
          onClick={() => void handleToggleFavorite()}
          title={favorite ? 'お気に入りから外す' : 'お気に入りに登録する'}
        >
          {favorite ? '★ お気に入り登録済み' : '☆ お気に入りに追加'}
        </button>
      </div>

      <textarea
        className="text-input textarea-input note-textarea"
        rows={compact ? 2 : 3}
        value={draftMemo}
        onChange={(e) => {
          setDraftMemo(e.target.value);
          if (savedNotice) setSavedNotice(false);
        }}
        onKeyDown={handleKeyDown}
        onFocus={handleFocus}
        placeholder="好きなポイント、聴き分けのコツ、印象に残った場面などを自由にメモ..."
      />

      <div className="note-box-footer">
        <span className="note-status">
          {saving
            ? '保存中...'
            : savedNotice
            ? '✓ メモを保存しました'
            : isDirty
            ? '未保存の変更があります'
            : memo.trim()
            ? '保存済み'
            : 'メモはライブラリからいつでも見返せます'}
        </span>
        <div className="note-footer-actions">
          {draftMemo.trim().length > 0 && (
            <button
              type="button"
              className="btn-ghost btn-xs"
              disabled={saving}
              onClick={() => void handleClearMemo()}
            >
              メモを消去
            </button>
          )}
          <button
            type="button"
            className="btn-secondary btn-sm"
            disabled={saving || !isDirty}
            onClick={() => void handleSaveMemo()}
          >
            メモを保存
          </button>
        </div>
      </div>
    </div>
  );
};
