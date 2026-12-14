import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { DocumentTheme, KeyMetricsBlockData } from '../../types/rfp';
import { createId } from '../../utils/documentOps';

interface KeyMetricsBlockViewProps {
  data: KeyMetricsBlockData;
  theme: DocumentTheme;
  selected: boolean;
  printPreview: boolean;
  onUpdateData: (patch: Partial<KeyMetricsBlockData>) => void;
}

export const KeyMetricsBlockView: React.FC<KeyMetricsBlockViewProps> = ({
  data,
  theme,
  selected,
  printPreview,
  onUpdateData,
}) => {
  const updateItem = (id: string, field: 'value' | 'label', val: string) => {
    onUpdateData({
      items: data.items.map((item) =>
        item.id === id ? { ...item, [field]: val } : item
      ),
    });
  };

  const addItem = () => {
    onUpdateData({
      items: [
        ...data.items,
        { id: createId('m'), value: '100%', label: 'New Metric Description' },
      ],
    });
  };

  const removeItem = (id: string) => {
    if (data.items.length <= 1) return;
    onUpdateData({
      items: data.items.filter((item) => item.id !== id),
    });
  };

  return (
    <div className="space-y-2.5">
      {printPreview ? (
        <div
          style={{ color: theme.primaryColor }}
          className="text-[9pt] font-bold uppercase tracking-wider border-b border-slate-200 pb-1.5"
        >
          {data.heading}
        </div>
      ) : (
        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
          <input
            type="text"
            value={data.heading}
            onChange={(e) => onUpdateData({ heading: e.target.value })}
            style={{ color: theme.primaryColor }}
            className="w-full bg-transparent text-[9pt] font-bold uppercase tracking-wider focus:outline-none"
          />
          {selected && data.items.length < 4 && (
            <button
              type="button"
              onClick={addItem}
              className="no-print ml-2 shrink-0 inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Plus className="w-3 h-3" />
              Metric
            </button>
          )}
        </div>
      )}

      <div className="space-y-2.5">
        {data.items.map((item) => (
          <div key={item.id} className="group/metric relative">
            {printPreview ? (
              <div>
                <div
                  style={{ color: theme.primaryColor }}
                  className="text-[15pt] font-bold font-mono-tabular leading-tight"
                >
                  {item.value}
                </div>
                <div className="text-[8.5pt] text-slate-600 leading-snug">
                  {item.label}
                </div>
              </div>
            ) : (
              <div className="pr-5">
                <input
                  type="text"
                  value={item.value}
                  onChange={(e) => updateItem(item.id, 'value', e.target.value)}
                  style={{ color: theme.primaryColor }}
                  className="w-full bg-transparent text-[15pt] font-bold font-mono-tabular leading-tight focus:outline-none focus:bg-white rounded px-0.5"
                />
                <input
                  type="text"
                  value={item.label}
                  onChange={(e) => updateItem(item.id, 'label', e.target.value)}
                  className="w-full bg-transparent text-[8.5pt] text-slate-600 leading-snug focus:outline-none focus:bg-white rounded px-0.5"
                />
                {selected && data.items.length > 1 && (
                  <button
                    type="button"
                    aria-label="Remove metric"
                    onClick={() => removeItem(item.id)}
                    className="no-print absolute right-0 top-1 p-0.5 text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
