import React, { useState } from 'react';
import { Palette, Sliders, Sparkles } from 'lucide-react';
import type {
  BlockAlign,
  BlockBorder,
  BlockPadding,
  BlockStyle,
  BlockTint,
  ContentBlock,
  DocumentTheme,
  FontPairingId,
} from '../types/rfp';

interface RightPropertiesPanelProps {
  selectedBlock: ContentBlock | null;
  theme: DocumentTheme;
  onUpdateBlockStyle: (blockId: string, patch: Partial<BlockStyle>) => void;
  onUpdateBlockData: (blockId: string, dataPatch: Record<string, unknown>) => void;
  onUpdateTheme: (patch: Partial<DocumentTheme>) => void;
  onOpenAiBrainDump: (blockId: string) => void;
}

const PRIMARY_SWATCHES = ['#0F2744', '#1E293B', '#14362B', '#3B1D36', '#172554'];
const ACCENT_SWATCHES = ['#1D6FA5', '#0284C7', '#0D9488', '#B45309', '#4338CA'];

export const RightPropertiesPanel: React.FC<RightPropertiesPanelProps> = ({
  selectedBlock,
  theme,
  onUpdateBlockStyle,
  onUpdateBlockData,
  onUpdateTheme,
  onOpenAiBrainDump,
}) => {
  const [activeTab, setActiveTab] = useState<'block' | 'theme'>('block');
  const effectiveTab = selectedBlock ? activeTab : 'theme';

  return (
    <aside
      className="no-print w-76 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-y-auto"
      aria-label="Properties and Document Theme"
    >
      {/* Clean Tab Bar */}
      <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
        <button
          type="button"
          onClick={() => setActiveTab('block')}
          disabled={!selectedBlock}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            effectiveTab === 'block'
              ? 'border-[#0F2744] text-[#0F2744] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800 disabled:opacity-45'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          Block Style
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('theme')}
          className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-colors ${
            effectiveTab === 'theme'
              ? 'border-[#0F2744] text-[#0F2744] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          Theme
        </button>
      </div>

      {/* Block Styling Panel */}
      {effectiveTab === 'block' && selectedBlock && (
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Selected Block
              </div>
              <div className="text-xs font-bold text-slate-800 capitalize mt-0.5">
                {selectedBlock.type.replace('-', ' ')}
              </div>
            </div>

            {(selectedBlock.type === 'rich-text' || selectedBlock.type === 'team-member') && (
              <button
                type="button"
                data-testid="open-ai-brain-dump"
                onClick={() => onOpenAiBrainDump(selectedBlock.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-[#1D6FA5] hover:bg-[#165985] text-white text-xs font-semibold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                AI Brain Dump
              </button>
            )}
          </div>

          {/* Padding */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Inner Padding
            </label>
            <div className="grid grid-cols-4 gap-1">
              {(['none', 'compact', 'normal', 'spacious'] as BlockPadding[]).map((pad) => (
                <button
                  key={pad}
                  type="button"
                  onClick={() => onUpdateBlockStyle(selectedBlock.id, { padding: pad })}
                  className={`py-1.5 text-[11px] font-medium rounded border capitalize transition-colors ${
                    selectedBlock.style.padding === pad
                      ? 'bg-[#0F2744] text-white border-[#0F2744]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {pad}
                </button>
              ))}
            </div>
          </div>

          {/* Background Tint */}
          <div>
            <label
              htmlFor="prop-bg-tint"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Background Tint
            </label>
            <select
              id="prop-bg-tint"
              value={selectedBlock.style.backgroundTint}
              onChange={(e) =>
                onUpdateBlockStyle(selectedBlock.id, {
                  backgroundTint: e.target.value as BlockTint,
                })
              }
              className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:border-[#1D6FA5]"
            >
              <option value="none">Transparent (White Paper)</option>
              <option value="slate">Engineering Slate (#F8FAFC)</option>
              <option value="navy-tint">Soft Navy Tint</option>
              <option value="accent-tint">Soft Steel-Blue Tint</option>
              <option value="warm-paper">Warm Editorial Paper</option>
            </select>
          </div>

          {/* Border */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Frame &amp; Border
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'none', label: 'None' },
                  { id: 'subtle', label: 'Outline' },
                  { id: 'accent-top', label: 'Top Rule' },
                ] as Array<{ id: BlockBorder; label: string }>
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onUpdateBlockStyle(selectedBlock.id, { border: b.id })}
                  className={`py-1.5 text-[11px] font-medium rounded border transition-colors ${
                    selectedBlock.style.border === b.id
                      ? 'bg-[#0F2744] text-white border-[#0F2744]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Alignment */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Text Alignment
            </label>
            <div className="grid grid-cols-3 gap-1">
              {(['left', 'center', 'right'] as BlockAlign[]).map((align) => (
                <button
                  key={align}
                  type="button"
                  onClick={() => onUpdateBlockStyle(selectedBlock.id, { textAlign: align })}
                  className={`py-1.5 text-[11px] font-medium rounded border capitalize transition-colors ${
                    selectedBlock.style.textAlign === align
                      ? 'bg-[#0F2744] text-white border-[#0F2744]'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>

          {/* Block-Specific Controls */}
          {selectedBlock.type === 'image' && (
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Image Width
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {([50, 75, 100] as const).map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() =>
                        onUpdateBlockData(selectedBlock.id, { widthPct: pct })
                      }
                      className={`py-1.5 text-[11px] font-mono-tabular font-medium rounded border transition-colors ${
                        selectedBlock.data.widthPct === pct
                          ? 'bg-[#0F2744] text-white border-[#0F2744]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Image Crop Height
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'auto', label: 'Natural' },
                      { id: 'medium', label: 'Banner' },
                      { id: 'compact', label: 'Compact' },
                    ] as const
                  ).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() =>
                        onUpdateBlockData(selectedBlock.id, { heightMode: h.id })
                      }
                      className={`py-1.5 text-[11px] font-medium rounded border transition-colors ${
                        (selectedBlock.data.heightMode || 'auto') === h.id
                          ? 'bg-[#0F2744] text-white border-[#0F2744]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Image Placement
                </label>
                <div className="grid grid-cols-3 gap-1">
                  {(['left', 'center', 'right'] as const).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() =>
                        onUpdateBlockData(selectedBlock.id, { alignment: pos })
                      }
                      className={`py-1.5 text-[11px] font-medium rounded border capitalize transition-colors ${
                        selectedBlock.data.alignment === pos
                          ? 'bg-[#0F2744] text-white border-[#0F2744]'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedBlock.type === 'section-header' && (
            <div className="pt-3 border-t border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Header Style Variant
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'cover-hero', label: 'Cover' },
                    { id: 'banner', label: 'Banner' },
                    { id: 'minimal', label: 'Minimal' },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() =>
                      onUpdateBlockData(selectedBlock.id, { variant: v.id })
                    }
                    className={`py-1.5 text-[11px] font-medium rounded border transition-colors ${
                      selectedBlock.data.variant === v.id
                        ? 'bg-[#0F2744] text-white border-[#0F2744]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Document Theme Settings */}
      {effectiveTab === 'theme' && (
        <div className="p-4 space-y-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              Brand Colors
            </h3>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="theme-primary-hex"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Primary Brand Color
                  </label>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {theme.primaryColor}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {PRIMARY_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set primary color ${hex}`}
                      onClick={() => onUpdateTheme({ primaryColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded border transition-transform ${
                        theme.primaryColor.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-offset-1 ring-[#1D6FA5] scale-105 border-white'
                          : 'border-slate-300'
                      }`}
                    />
                  ))}
                  <span className="w-px h-5 bg-slate-200 mx-0.5" />
                  <input
                    id="theme-primary-hex"
                    type="color"
                    title="Custom Primary Color"
                    value={theme.primaryColor}
                    onChange={(e) => onUpdateTheme({ primaryColor: e.target.value })}
                    className="w-6 h-6 p-0 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="theme-accent-hex"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Accent Color
                  </label>
                  <span className="text-[11px] font-mono-tabular text-slate-500">
                    {theme.accentColor}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`Set accent color ${hex}`}
                      onClick={() => onUpdateTheme({ accentColor: hex })}
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded border transition-transform ${
                        theme.accentColor.toLowerCase() === hex.toLowerCase()
                          ? 'ring-2 ring-offset-1 ring-[#0F2744] scale-105 border-white'
                          : 'border-slate-300'
                      }`}
                    />
                  ))}
                  <span className="w-px h-5 bg-slate-200 mx-0.5" />
                  <input
                    id="theme-accent-hex"
                    type="color"
                    title="Custom Accent Color"
                    value={theme.accentColor}
                    onChange={(e) => onUpdateTheme({ accentColor: e.target.value })}
                    className="w-6 h-6 p-0 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* Font Pairing */}
          <div>
            <label
              htmlFor="theme-font-pairing"
              className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2"
            >
              Typography Pairing
            </label>
            <select
              id="theme-font-pairing"
              value={theme.fontPairing}
              onChange={(e) =>
                onUpdateTheme({ fontPairing: e.target.value as FontPairingId })
              }
              className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:border-[#1D6FA5]"
            >
              <option value="editorial-sans">
                Editorial Sans (Plus Jakarta + DM Sans)
              </option>
              <option value="executive-serif">
                Executive Serif (Source Serif 4 + Jakarta)
              </option>
              <option value="technical-modern">
                Technical Modern (DM Sans + Mono)
              </option>
            </select>
          </div>

          <hr className="border-slate-200" />

          {/* Running Header & Footer */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Page Headers &amp; Footers
            </h3>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={theme.showRunningHeader}
                onChange={(e) =>
                  onUpdateTheme({ showRunningHeader: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Show Running Header
            </label>

            {theme.showRunningHeader && (
              <input
                type="text"
                placeholder="Custom header (defaults to Project Title)"
                value={theme.headerText}
                onChange={(e) => onUpdateTheme({ headerText: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            )}

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={theme.showRunningFooter}
                onChange={(e) =>
                  onUpdateTheme({ showRunningFooter: e.target.checked })
                }
                className="rounded border-slate-300"
              />
              Show Running Footer &amp; Page Numbers
            </label>

            {theme.showRunningFooter && (
              <input
                type="text"
                placeholder="Custom footer (defaults to Firm Name)"
                value={theme.footerText}
                onChange={(e) => onUpdateTheme({ footerText: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
