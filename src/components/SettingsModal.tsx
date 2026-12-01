import React, { useRef, useState } from 'react';
import { AppConfig, ThemePreference } from '../shared/types';

interface Props {
  config: AppConfig;
  onSave: (next: AppConfig) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onResetAllProgress: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  config,
  onSave,
  onExportBackup,
  onImportBackup,
  onResetAllProgress,
  onClose,
}) => {
  const [draft, setDraft] = useState<AppConfig>({ ...config });
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      onImportBackup(text);
      onClose();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : 'バックアップの読み込みに失敗しました。'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleResetAll = () => {
    if (
      window.confirm(
        '全 77 曲の記憶進捗（FSRS）を未学習へリセットしますか？\nお気に入り・メモは保持されます。この操作は取り消せません。'
      )
    ) {
      onResetAllProgress();
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>設定・データ管理</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="閉じる">
            ✕
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSubmit}>
          <label className="field-group">
            <span className="field-label">テーマ</span>
            <select
              className="text-input"
              value={draft.theme}
              onChange={(e) => setDraft({ ...draft, theme: e.target.value as ThemePreference })}
            >
              <option value="system">端末の設定に合わせる</option>
              <option value="light">ライト</option>
              <option value="dark">ダーク</option>
            </select>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={draft.autoPlayOnQuestion}
              onChange={(e) => setDraft({ ...draft, autoPlayOnQuestion: e.target.checked })}
            />
            <span>問題に切り替わったら自動再生を試みる</span>
          </label>

          <label className="field-group">
            <span className="field-label">
              出題時の再生長さ（
              {draft.defaultPhraseSec === 0 ? 'フル再生' : `${draft.defaultPhraseSec}秒まで`}）
            </span>
            <select
              className="text-input"
              value={draft.defaultPhraseSec}
              onChange={(e) => setDraft({ ...draft, defaultPhraseSec: Number(e.target.value) })}
            >
              <option value={0}>フル再生（おすすめ・制限なし）</option>
              <option value={15}>15秒まで</option>
              <option value={30}>30秒まで</option>
              <option value={60}>60秒まで</option>
            </select>
          </label>

          <label className="field-group">
            <span className="field-label">1日の目標曲数</span>
            <input
              type="number"
              min={1}
              max={100}
              className="text-input"
              value={draft.dailyGoal}
              onChange={(e) =>
                setDraft({ ...draft, dailyGoal: Math.max(1, Number(e.target.value) || 10) })
              }
            />
          </label>

          <div className="settings-divider" />

          <div className="field-group">
            <span className="field-label">学習データのバックアップ・引き継ぎ</span>
            <p className="muted-text" style={{ margin: '2px 0 8px', fontSize: 13 }}>
              進捗やお気に入り・メモは端末ブラウザ内に保存されます。JSON で保存・復元でき、PC 版の <code>fsrs-state.json</code> からの移行読み込みにも対応しています。
            </p>
            <div className="backup-btn-row">
              <button type="button" className="btn-secondary btn-sm" onClick={onExportBackup}>
                📤 JSON を書き出す
              </button>
              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => fileInputRef.current?.click()}
              >
                📥 JSON を読み込む
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: 'none' }}
                onChange={(e) => void handleFileChange(e)}
              />
            </div>
            {importError && <div className="player-error" style={{ marginTop: 8 }}>{importError}</div>}
          </div>

          <div className="settings-divider" />

          <div className="danger-zone">
            <button type="button" className="btn-danger-ghost btn-sm" onClick={handleResetAll}>
              全曲の記憶進捗をリセット
            </button>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-ghost" onClick={onClose}>
              キャンセル
            </button>
            <button type="submit" className="btn-primary">
              保存する
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
