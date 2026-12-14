import React, { useRef, useState } from 'react';
import { ImagePlus, Upload } from 'lucide-react';
import type { ImageBlockData } from '../../types/rfp';

interface ImageBlockViewProps {
  data: ImageBlockData;
  selected: boolean;
  printPreview: boolean;
  onUpdateData: (patch: Partial<ImageBlockData>) => void;
}

export const ImageBlockView: React.FC<ImageBlockViewProps> = ({
  data,
  selected,
  printPreview,
  onUpdateData,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [dragHover, setDragHover] = useState(false);

  const readImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateData({ src: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  if (!data.src && printPreview) {
    return null;
  }

  const alignClass =
    data.alignment === 'left'
      ? 'mr-auto'
      : data.alignment === 'right'
        ? 'ml-auto'
        : 'mx-auto';

  const heightClass =
    data.heightMode === 'compact'
      ? 'h-[190px] object-cover'
      : data.heightMode === 'medium'
        ? 'h-[265px] object-cover'
        : 'h-auto object-cover';

  return (
    <figure className="w-full">
      {data.src ? (
        <div
          style={{ width: `${data.widthPct}%` }}
          className={`${alignClass} relative group`}
          onDragOver={(e) => {
            if (e.dataTransfer.types.includes('Files')) {
              e.preventDefault();
              e.stopPropagation();
              setDragHover(true);
            }
          }}
          onDragLeave={() => setDragHover(false)}
          onDrop={(e) => {
            const file = e.dataTransfer.files?.[0];
            if (file && file.type.startsWith('image/')) {
              e.preventDefault();
              e.stopPropagation();
              setDragHover(false);
              readImageFile(file);
            }
          }}
        >
          <img
            src={data.src}
            alt={data.caption || 'Proposal engineering figure'}
            className={`w-full rounded-sm block ${heightClass} ${
              dragHover ? 'ring-2 ring-[#1D6FA5]' : ''
            }`}
          />

          {!printPreview && selected && (
            <div className="no-print mt-1.5 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-medium"
              >
                <Upload className="w-3 h-3" />
                Replace Image
              </button>
              <span className="text-slate-400 font-mono-tabular">
                {data.widthPct}% · {data.alignment}
              </span>
            </div>
          )}
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragHover(true);
          }}
          onDragLeave={() => setDragHover(false)}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragHover(false);
            const file = e.dataTransfer.files?.[0];
            if (file) readImageFile(file);
          }}
          onClick={() => fileRef.current?.click()}
          className={`no-print border-2 border-dashed rounded p-6 text-center cursor-pointer transition-colors ${
            dragHover
              ? 'border-[#1D6FA5] bg-[#1D6FA5]/5'
              : 'border-slate-300 bg-slate-50 hover:border-slate-400'
          }`}
        >
          <ImagePlus className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
          <div className="text-xs font-semibold text-slate-700">
            Drop site photo or figure here, or click to browse
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Supports JPG, PNG, WebP
          </div>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            readImageFile(file);
            e.target.value = '';
          }
        }}
      />

      {/* Caption */}
      {printPreview ? (
        data.caption ? (
          <figcaption className="mt-1.5 text-[8.5pt] italic text-slate-500 text-center leading-snug">
            {data.caption}
          </figcaption>
        ) : null
      ) : (
        <textarea
          rows={2}
          value={data.caption}
          placeholder="Add figure caption..."
          onChange={(e) => onUpdateData({ caption: e.target.value })}
          className="mt-1.5 w-full bg-transparent text-[8.5pt] italic text-slate-600 text-center leading-snug resize-none focus:outline-none focus:bg-slate-50 rounded px-1 py-0.5"
        />
      )}
    </figure>
  );
};
