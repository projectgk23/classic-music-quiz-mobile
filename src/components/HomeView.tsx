import React from 'react';
import {
  DashboardSummary,
  ERA_LABELS,
  SessionFilter,
  SessionLength,
} from '../shared/types';

interface Props {
  summary: DashboardSummary;
  filter: SessionFilter;
  length: SessionLength;
  onFilterChange: (f: SessionFilter) => void;
  onLengthChange: (l: SessionLength) => void;
  onStart: () => void;
  onOpenFavorites: () => void;
  onOpenEraGuide: () => void;
}

const LENGTH_OPTIONS: Array<{ value: SessionLength; label: string }> = [
  { value: 5, label: '5問' },
  { value: 10, label: '10問' },
  { value: 20, label: '20問' },
  { value: 0, label: 'エンドレス' },
];

export const HomeView: React.FC<Props> = ({
  summary,
  filter,
  length,
  onFilterChange,
  onLengthChange,
  onStart,
  onOpenFavorites,
  onOpenEraGuide,
}) => {
  const maxDayCount = Math.max(1, ...summary.recentDays.map((d) => d.count));

  const filterChips: Array<{ id: SessionFilter; label: string; count: number; badge?: string }> = [
    {
      id: 'due',
      label: '復習優先（FSRS）',
      count: summary.dueCount + summary.newCount,
      badge: summary.dueCount > 0 ? `期限 ${summary.dueCount}` : undefined,
    },
    { id: 'all', label: '全曲ミックス', count: summary.totalTracks },
    { id: 'favorites', label: '★ お気に入り', count: summary.favoriteCount },
    ...summary.eraSummaries.map((e) => ({
      id: e.era as SessionFilter,
      label: ERA_LABELS[e.era],
      count: e.total,
      badge: e.due > 0 ? `期限 ${e.due}` : undefined,
    })),
  ];

  const selectedChip = filterChips.find((c) => c.id === filter) ?? filterChips[0];

  const totalTracks = summary.totalTracks;
  const studiedCount = Math.max(0, totalTracks - summary.newCount);
  const learningCount = Math.max(0, studiedCount - summary.masteredCount);
  const studiedPct = totalTracks > 0 ? Math.round((studiedCount / totalTracks) * 100) : 0;
  const masteredPct = totalTracks > 0 ? Math.round((summary.masteredCount / totalTracks) * 100) : 0;
  const masteredBarPct = totalTracks > 0 ? (summary.masteredCount / totalTracks) * 100 : 0;
  const learningBarPct = totalTracks > 0 ? (learningCount / totalTracks) * 100 : 0;

  return (
    <div className="page-scroll">
      <div className="home-container">
        <section className="hero-card">
          <div className="hero-top">
            <div className="hero-header-row">
              <h1 className="hero-title" style={{ margin: 0 }}>
                クラシック名曲クイズ
              </h1>
              <button
                type="button"
                className="btn-secondary btn-xs"
                onClick={onOpenFavorites}
                title="お気に入り・メモ一覧をライブラリで開く"
              >
                ★ お気に入り・メモ（{summary.favoriteCount}）
              </button>
            </div>
            <p className="hero-subtitle">
              実演奏を聴いて<strong>曲名</strong>と<strong>作曲家</strong>を記述解答。FSRS 忘却曲線が最適なタイミングで復習を出題します。
            </p>
          </div>

          <div className="stat-grid">
            <div className="stat-box">
              <div className="stat-value accent">{summary.dueCount}</div>
              <div className="stat-label">復習期限</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">{summary.newCount}</div>
              <div className="stat-label">未学習</div>
            </div>
            <div className="stat-box">
              <div className="stat-value success">{summary.masteredCount}</div>
              <div className="stat-label">定着（7日+）</div>
            </div>
            <div className="stat-box">
              <div className="stat-value">
                {summary.todayAccuracy !== null ? `${summary.todayAccuracy}%` : '—'}
              </div>
              <div className="stat-label">今日の正答率</div>
            </div>
          </div>

          <div className="overall-progress-section">
            <div className="overall-progress-head">
              <div className="overall-progress-title">全体の学習進捗（全 {totalTracks} 曲）</div>
              <div className="overall-progress-numbers">
                <span>
                  学習済み <strong>{studiedCount}/{totalTracks}</strong>（{studiedPct}%）
                </span>
                <span className="muted-text">／</span>
                <span className="progress-mastered-text">
                  定着済み <strong>{summary.masteredCount}曲</strong>（{masteredPct}%）
                </span>
              </div>
            </div>

            <div className="stacked-bar stacked-bar-lg" aria-label="全体の学習進捗バー">
              <div
                className="stacked-seg mastered"
                style={{ width: `${masteredBarPct}%` }}
                title={`定着済み：${summary.masteredCount}曲`}
              />
              <div
                className="stacked-seg learning"
                style={{ width: `${learningBarPct}%` }}
                title={`学習中：${learningCount}曲`}
              />
            </div>

            <div className="progress-legend">
              <span className="legend-item">
                <span className="legend-dot mastered" />
                定着済み {summary.masteredCount}曲
              </span>
              <span className="legend-item">
                <span className="legend-dot learning" />
                学習中 {learningCount}曲
              </span>
              <span className="legend-item">
                <span className="legend-dot fresh" />
                未学習 {summary.newCount}曲
              </span>
            </div>

            {summary.eraSummaries.length > 0 && (
              <div className="era-progress-grid">
                {summary.eraSummaries.map((e) => {
                  const eStudied = Math.max(0, e.total - e.newCount);
                  const eLearning = Math.max(0, eStudied - e.mastered);
                  const eStudiedPct = e.total > 0 ? Math.round((eStudied / e.total) * 100) : 0;
                  const eMasteredW = e.total > 0 ? (e.mastered / e.total) * 100 : 0;
                  const eLearningW = e.total > 0 ? (eLearning / e.total) * 100 : 0;
                  return (
                    <button
                      key={e.era}
                      type="button"
                      className={`era-progress-item ${filter === e.era ? 'active' : ''}`}
                      onClick={() => onFilterChange(e.era)}
                      title={`${e.label}を出題カテゴリに選択`}
                    >
                      <div className="era-progress-top">
                        <span className="era-progress-name">{e.label}</span>
                        <span className="era-progress-stat">
                          {eStudied}/{e.total}曲（{eStudiedPct}%）
                        </span>
                      </div>
                      <div className="stacked-bar">
                        <div className="stacked-seg mastered" style={{ width: `${eMasteredW}%` }} />
                        <div className="stacked-seg learning" style={{ width: `${eLearningW}%` }} />
                      </div>
                      <div className="era-progress-sub">
                        定着 {e.mastered} ・ 学習中 {eLearning} ・ 未学習 {e.newCount}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="panel-card">
          <div className="section-header-row">
            <h2 className="section-title" style={{ margin: 0 }}>
              出題カテゴリ
            </h2>
            <button
              type="button"
              className="btn-ghost btn-sm"
              onClick={onOpenEraGuide}
              title="バロック・古典派・ロマン派・近現代の聴き分け方を見る"
            >
              📖 時代の特徴・聴き分けガイドを見る
            </button>
          </div>
          <div className="chip-grid">
            {filterChips.map((chip) => {
              const active = chip.id === filter;
              return (
                <button
                  key={chip.id}
                  type="button"
                  className={`filter-chip ${active ? 'active' : ''}`}
                  onClick={() => onFilterChange(chip.id)}
                >
                  <span className="chip-name">{chip.label}</span>
                  <span className="chip-meta">
                    {chip.badge && <span className="chip-due">{chip.badge}</span>}
                    <span className="chip-count">{chip.count}曲</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="session-controls">
            <div>
              <div className="section-title" style={{ marginBottom: 8 }}>
                出題数
              </div>
              <div className="segmented">
                {LENGTH_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    className={`seg-btn ${length === opt.value ? 'active' : ''}`}
                    onClick={() => onLengthChange(opt.value)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              className="btn-primary start-btn"
              onClick={onStart}
              disabled={summary.totalTracks === 0 || (filter !== 'due' && selectedChip.count === 0)}
            >
              ▶ クイズを始める
            </button>
          </div>
        </section>

        <section className="panel-card">
          <div className="section-header-row">
            <h2 className="section-title" style={{ margin: 0 }}>
              直近 14 日間の学習記録
            </h2>
            <span className="muted-text">
              連続 {summary.streakDays}日 ／ 全 {summary.totalTracks}曲
            </span>
          </div>
          <div className="activity-bars">
            {summary.recentDays.map((day) => {
              const h = day.count > 0 ? Math.max(10, Math.round((day.count / maxDayCount) * 56)) : 4;
              const shortDay = day.date.slice(8);
              return (
                <div
                  key={day.date}
                  className="activity-col"
                  title={`${day.date}: ${day.count}問（完全正解 ${day.perfect}問）`}
                >
                  <div className="activity-bar-wrap">
                    <div
                      className={`activity-bar ${day.count > 0 ? 'filled' : ''}`}
                      style={{ height: `${h}px` }}
                    />
                  </div>
                  <span className="activity-date">{shortDay}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
