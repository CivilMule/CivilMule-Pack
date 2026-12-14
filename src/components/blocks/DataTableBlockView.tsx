import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { DataTableBlockData, DocumentTheme } from '../../types/rfp';

interface DataTableBlockViewProps {
  data: DataTableBlockData;
  theme: DocumentTheme;
  selected: boolean;
  printPreview: boolean;
  onUpdateData: (patch: Partial<DataTableBlockData>) => void;
}

export const DataTableBlockView: React.FC<DataTableBlockViewProps> = ({
  data,
  theme,
  selected,
  printPreview,
  onUpdateData,
}) => {
  const updateHeader = (colIdx: number, val: string) => {
    const nextHeaders = [...data.headers];
    nextHeaders[colIdx] = val;
    onUpdateData({ headers: nextHeaders });
  };

  const updateCell = (rowIdx: number, colIdx: number, val: string) => {
    const nextRows = data.rows.map((r, idx) =>
      idx === rowIdx ? r.map((c, cIdx) => (cIdx === colIdx ? val : c)) : r
    );
    onUpdateData({ rows: nextRows });
  };

  const addRow = () => {
    onUpdateData({
      rows: [...data.rows, data.headers.map(() => 'New entry')],
    });
  };

  const removeRow = (rowIdx: number) => {
    if (data.rows.length <= 1) return;
    onUpdateData({ rows: data.rows.filter((_, idx) => idx !== rowIdx) });
  };

  const addColumn = () => {
    if (data.headers.length >= 6) return;
    onUpdateData({
      headers: [...data.headers, `Column ${data.headers.length + 1}`],
      rows: data.rows.map((r) => [...r, '—']),
    });
  };

  const removeLastColumn = () => {
    if (data.headers.length <= 2) return;
    onUpdateData({
      headers: data.headers.slice(0, -1),
      rows: data.rows.map((r) => r.slice(0, -1)),
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        {printPreview ? (
          data.title ? (
            <div
              style={{ color: theme.primaryColor }}
              className="text-[10pt] font-bold"
            >
              {data.title}
            </div>
          ) : null
        ) : (
          <input
            type="text"
            value={data.title}
            placeholder="Table title..."
            onChange={(e) => onUpdateData({ title: e.target.value })}
            style={{ color: theme.primaryColor }}
            className="w-full bg-transparent text-[10pt] font-bold focus:outline-none focus:bg-slate-50 rounded px-1"
          />
        )}

        {!printPreview && selected && (
          <div className="no-print flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={addRow}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-3 h-3" />
              Row
            </button>
            <button
              type="button"
              onClick={addColumn}
              disabled={data.headers.length >= 6}
              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              <Plus className="w-3 h-3" />
              Col
            </button>
            {data.headers.length > 2 && (
              <button
                type="button"
                onClick={removeLastColumn}
                className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-slate-300 bg-white text-slate-600 hover:text-red-600"
              >
                -Col
              </button>
            )}
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[9pt]">
          <thead>
            <tr style={{ backgroundColor: theme.primaryColor }} className="text-white">
              {data.headers.map((header, colIdx) => (
                <th
                  key={colIdx}
                  className="px-2.5 py-2 font-semibold border border-slate-300/30"
                >
                  {printPreview ? (
                    header
                  ) : (
                    <input
                      type="text"
                      value={header}
                      onChange={(e) => updateHeader(colIdx, e.target.value)}
                      className="w-full bg-transparent text-white font-semibold focus:outline-none focus:bg-white/15 rounded px-0.5"
                    />
                  )}
                </th>
              ))}
              {!printPreview && selected && (
                <th className="no-print w-7 px-1 py-2 border border-slate-300/30" />
              )}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rowIdx) => (
              <tr
                key={rowIdx}
                className={rowIdx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
              >
                {row.map((cell, colIdx) => (
                  <td
                    key={colIdx}
                    className="px-2.5 py-1.5 border border-slate-200 text-slate-700 align-top"
                  >
                    {printPreview ? (
                      cell
                    ) : (
                      <input
                        type="text"
                        value={cell}
                        onChange={(e) => updateCell(rowIdx, colIdx, e.target.value)}
                        className="w-full bg-transparent text-slate-700 focus:outline-none focus:bg-slate-100 rounded px-0.5"
                      />
                    )}
                  </td>
                ))}
                {!printPreview && selected && (
                  <td className="no-print border border-slate-200 text-center align-middle">
                    <button
                      type="button"
                      aria-label={`Delete row ${rowIdx + 1}`}
                      onClick={() => removeRow(rowIdx)}
                      disabled={data.rows.length <= 1}
                      className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
