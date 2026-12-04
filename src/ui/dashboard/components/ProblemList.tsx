import React, { useMemo, useState } from 'react';
import { ProblemSummaryEntry } from '../../../core/types/sync-index';
import { getReviewUrgency } from '../../../core/revision/scheduler';
import { getLanguageConfig } from '../../../core/utils/languages';
import { IconPlus, IconSearch } from '../../common/icons';

interface Props {
  problems: ProblemSummaryEntry[];
  onOpenProblem: (id: string) => void;
  onOpenManualImport: () => void;
}

type Diff = 'all' | 'Easy' | 'Medium' | 'Hard';
type SortKey = 'id' | 'recent' | 'due';

export const ProblemList: React.FC<Props> = ({ problems, onOpenProblem, onOpenManualImport }) => {
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<Diff>('all');
  const [language, setLanguage] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('recent');

  const allLanguages = useMemo(
    () => Array.from(new Set(problems.flatMap((p) => p.languages || []))).sort(),
    [problems]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = problems.filter((p) => {
      const matchSearch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.id.includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q));
      const matchDiff = difficulty === 'all' || p.difficulty === difficulty;
      const matchLang = language === 'all' || (p.languages || []).includes(language as any);
      return matchSearch && matchDiff && matchLang;
    });
    return list.sort((a, b) => {
      if (sort === 'id') return (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0);
      if (sort === 'due') return (a.nextReviewDate || '').localeCompare(b.nextReviewDate || '');
      return (b.lastSyncedAt || '').localeCompare(a.lastSyncedAt || '');
    });
  }, [problems, search, difficulty, language, sort]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <div className="eyebrow">Library</div>
          <h1 className="page-title" style={{ marginTop: 4 }}>
            Problems <span className="faint num" style={{ fontWeight: 400 }}>{problems.length}</span>
          </h1>
        </div>
        <button onClick={onOpenManualImport}>
          <IconPlus size={14} /> Add solution
        </button>
      </header>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 340 }}>
          <IconSearch
            size={14}
            style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }}
          />
          <input
            type="text"
            placeholder="Search title, number or topic"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ paddingLeft: 28 }}
          />
        </div>

        <div className="segmented">
          {(['all', 'Easy', 'Medium', 'Hard'] as Diff[]).map((d) => (
            <button key={d} aria-pressed={difficulty === d} onClick={() => setDifficulty(d)} className="sm">
              {d === 'all' ? 'All' : d}
            </button>
          ))}
        </div>

        <select value={language} onChange={(e) => setLanguage(e.target.value)} style={{ width: 'auto' }}>
          <option value="all">All languages</option>
          {allLanguages.map((l) => (
            <option key={l} value={l}>
              {getLanguageConfig(l as any).name}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as SortKey)}
          style={{ width: 'auto', marginLeft: 'auto' }}
        >
          <option value="recent">Recently solved</option>
          <option value="id">Number</option>
          <option value="due">Next review</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div
          className="faint"
          style={{ padding: '40px 0', textAlign: 'center', border: '1px dashed var(--line-strong)', borderRadius: 8 }}
        >
          {problems.length === 0
            ? 'No problems yet. Solve one on LeetCode, or add a solution manually.'
            : 'No problems match these filters.'}
        </div>
      ) : (
        <table className="data">
          <thead>
            <tr>
              <th style={{ width: 60 }}>#</th>
              <th>Title</th>
              <th style={{ width: 90 }}>Difficulty</th>
              <th>Languages</th>
              <th style={{ width: 90 }}>Confidence</th>
              <th style={{ width: 110, textAlign: 'right' }}>Next review</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((p) => {
              const urgency = getReviewUrgency(p.nextReviewDate);
              const diffClass =
                p.difficulty === 'Easy' ? 'badge-easy' : p.difficulty === 'Hard' ? 'badge-hard' : 'badge-medium';
              return (
                <tr key={p.id} onClick={() => onOpenProblem(p.id)}>
                  <td className="faint mono num" style={{ fontSize: 12 }}>{p.id}</td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{p.title}</div>
                    {(p.tags || []).length > 0 && (
                      <div className="faint" style={{ fontSize: 11.5, marginTop: 1 }}>
                        {p.tags.slice(0, 3).join(' · ')}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${diffClass}`}>{p.difficulty}</span>
                  </td>
                  <td className="muted" style={{ fontSize: 12 }}>
                    {(p.languages || []).map((l) => getLanguageConfig(l as any).name).join(', ')}
                  </td>
                  <td>
                    <ConfidenceDots value={p.confidenceRating} />
                  </td>
                  <td
                    className="num"
                    style={{
                      textAlign: 'right',
                      fontSize: 12,
                      color: urgency.isOverdue
                        ? 'var(--danger)'
                        : urgency.isDueToday
                        ? 'var(--accent)'
                        : 'var(--text-3)',
                    }}
                  >
                    {p.nextReviewDate || '-'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
};

const ConfidenceDots: React.FC<{ value?: number }> = ({ value }) => {
  const v = Math.max(0, Math.min(5, value || 0));
  return (
    <span style={{ display: 'inline-flex', gap: 3 }} title={v ? `Confidence ${v}/5` : 'Not rated'}>
      {Array.from({ length: 5 }, (_, i) => (
        <span
          key={i}
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            background: i < v ? 'var(--accent)' : 'var(--bg-active)',
          }}
        />
      ))}
    </span>
  );
};
