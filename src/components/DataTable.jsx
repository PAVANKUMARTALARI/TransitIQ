import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';

export function DataTable({
  columns,
  data = [],
  keyField = 'id',
  searchable = false,
  searchPlaceholder = 'Search records...',
  emptyMessage = 'No records match your filters.',
  maxHeight,
  compact = false,
}) {
  const [query, setQuery] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const handleSort = (key) => {
    setSortConfig((prev) =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: 'asc' }
    );
  };

  const processedData = useMemo(() => {
    let rows = [...data];
    if (searchable && query.trim()) {
      const q = query.trim().toLowerCase();
      rows = rows.filter((row) =>
        Object.values(row).some((val) => val !== null && val !== undefined && String(val).toLowerCase().includes(q))
      );
    }
    if (sortConfig.key) {
      rows.sort((a, b) => {
        const av = a[sortConfig.key];
        const bv = b[sortConfig.key];
        if (av === bv) return 0;
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortConfig.direction === 'asc' ? av - bv : bv - av;
        }
        return sortConfig.direction === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
    }
    return rows;
  }, [data, query, searchable, sortConfig]);

  return (
    <div className="w-full">
      {searchable && (
        <div className="px-6 pb-3 flex items-center justify-between gap-3">
          <div className="relative w-full max-w-xs">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-slate-200 bg-lavender-soft/60 text-navy placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-purple/30 focus:border-purple/40"
            />
          </div>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            {processedData.length} {processedData.length === 1 ? 'row' : 'rows'}
          </span>
        </div>
      )}

      <div className="overflow-x-auto" style={maxHeight ? { maxHeight, overflowY: 'auto' } : undefined}>
        <table className="w-full text-left border-collapse">
          <thead className="bg-lavender-soft border-y border-slate-200/80 sticky top-0 z-10">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`${compact ? 'px-4 py-2.5' : 'px-5 py-3'} text-[11px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap ${
                    col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                  }`}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-navy transition-colors cursor-pointer ${
                        col.align === 'right' ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <span>{col.label}</span>
                      <ArrowUpDown
                        className={`h-3 w-3 ${sortConfig.key === col.key ? 'text-purple' : 'text-slate-400'}`}
                      />
                    </button>
                  ) : (
                    col.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {processedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-10 text-center text-sm text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              processedData.map((row, idx) => (
                <tr
                  key={row[keyField] ?? idx}
                  className="hover:bg-lavender-soft/75 transition-colors duration-100"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`${compact ? 'px-4 py-2.5' : 'px-5 py-3.5'} text-navy/90 ${
                        col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : 'text-left'
                      } ${col.className || ''}`}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
