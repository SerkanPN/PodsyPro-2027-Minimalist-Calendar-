import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import type { StudioState } from '../types/studio';
import {
  MOCKUP_DEFINITIONS,
  exportAllMockupsZip,
  renderMockupCanvas,
  type MockupCategory,
  type MockupDefinition,
} from '../utils/mockupRenderer';
import { downloadTextFile, generateCalendarSpecText } from '../utils/specTextGenerator';

interface MockupStudioProps {
  state: StudioState;
  onBackToEditor: () => void;
}

const CATEGORIES: ('All' | MockupCategory)[] = [
  'All',
  'Hero',
  'Rooms (Unframed)',
  'Rooms (Framed)',
  'Close-ups',
  'Multi-Month',
  'Infographics',
];

export const MockupStudio: React.FC<MockupStudioProps> = ({
  state,
  onBackToEditor,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<'All' | MockupCategory>('All');
  const [activePreviewDef, setActivePreviewDef] = useState<MockupDefinition | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [thumbUrls, setThumbUrls] = useState<Record<string, string>>({});

  const filteredDefs = useMemo(
    () =>
      MOCKUP_DEFINITIONS.filter(
        (d) => selectedCategory === 'All' || d.category === selectedCategory
      ),
    [selectedCategory]
  );

  // Pre-render small thumbnail data URLs for quick gallery browsing
  useEffect(() => {
    let isMounted = true;
    const generateThumbs = async () => {
      const generated: Record<string, string> = {};
      for (const def of MOCKUP_DEFINITIONS) {
        if (!isMounted) break;
        try {
          const fullCv = await renderMockupCanvas(state, def);
          // Scale down to 400x500 for fast lightweight gallery rendering
          const thumbCv = document.createElement('canvas');
          thumbCv.width = 400;
          thumbCv.height = 500;
          const tctx = thumbCv.getContext('2d');
          tctx?.drawImage(fullCv, 0, 0, 400, 500);
          generated[def.id] = thumbCv.toDataURL('image/jpeg', 0.85);
          if (isMounted) setThumbUrls((prev) => ({ ...prev, [def.id]: generated[def.id] }));
        } catch {
          // ignore error
        }
      }
    };
    generateThumbs();
    return () => {
      isMounted = false;
    };
  }, [state]);

  const handleOpenPreview = async (def: MockupDefinition) => {
    setActivePreviewDef(def);
    setLoadingPreview(true);
    try {
      const cv = await renderMockupCanvas(state, def);
      setPreviewDataUrl(cv.toDataURL('image/jpeg', 0.95));
    } catch {
      // ignore
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleDownloadSingle = async (def: MockupDefinition) => {
    const cv = await renderMockupCanvas(state, def);
    cv.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `podsypro-${state.year}-${def.id}-2000x2500px.jpg`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/jpeg', 0.95);
  };

  const handleDownloadAllZip = async () => {
    if (exportingZip) return;
    setExportingZip(true);
    setZipProgress(5);
    try {
      const zipBlob = await exportAllMockupsZip(state, (pct) => setZipProgress(pct));
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `podsypro-${state.year}-all-20-mockups-2000x2500px.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      console.error(err);
    } finally {
      setExportingZip(false);
    }
  };

  const handleDownloadSpec = () => {
    const txt = generateCalendarSpecText(state);
    downloadTextFile(txt, `podsypro-${state.year}-calendar-specification.txt`);
  };

  return (
    <div className="flex-1 h-full flex flex-col overflow-hidden bg-neutral-950 text-neutral-100">
      {/* Studio Header Bar */}
      <div className="px-4 lg:px-8 py-3.5 border-b border-neutral-800 bg-neutral-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-bold text-white tracking-tight">
              20 Ready High-Resolution Mockups (2000×2500 px)
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[11px] font-semibold">
              4:5 Ratio · 300 DPI Ready
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            Photorealistic architectural rooms, framed gallery walls, macro details, and editorial infographics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadSpec}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-700 bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span>Download Spec (.txt)</span>
          </button>

          <button
            type="button"
            disabled={exportingZip}
            onClick={handleDownloadAllZip}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-semibold text-white shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingZip ? `Exporting (${zipProgress}%)...` : 'Download All 20 Mockups (ZIP)'}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="px-4 lg:px-8 py-2.5 border-b border-neutral-800/80 bg-neutral-950/70 flex items-center gap-1.5 overflow-x-auto shrink-0">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
              selectedCategory === cat
                ? 'bg-blue-600 text-white font-semibold'
                : 'bg-neutral-900 border border-neutral-800 text-neutral-400 hover:text-neutral-200'
            }`}
          >
            {cat} {cat === 'All' ? `(${MOCKUP_DEFINITIONS.length})` : ''}
          </button>
        ))}
      </div>

      {/* Mockup Grid */}
      <div className="flex-1 overflow-y-auto p-4 lg:p-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {filteredDefs.map((def) => {
            const thumbUrl = thumbUrls[def.id];
            return (
              <div
                key={def.id}
                className="group rounded-2xl border border-neutral-800 bg-neutral-900 overflow-hidden hover:border-neutral-700 transition-all shadow-md flex flex-col"
              >
                <div
                  onClick={() => handleOpenPreview(def)}
                  className="relative aspect-4/5 bg-neutral-950 cursor-pointer overflow-hidden flex items-center justify-center"
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={def.title}
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-neutral-500 text-xs">
                      <ImageIcon className="w-6 h-6 animate-pulse" />
                      <span>Rendering 2000×2500...</span>
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPreview(def);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-neutral-900/90 text-white border border-neutral-600 text-xs font-medium flex items-center gap-1 shadow-lg hover:bg-neutral-800"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect</span>
                    </button>
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between gap-2 border-t border-neutral-800/80">
                  <div>
                    <span className="text-[10px] font-mono text-blue-400 uppercase tracking-wider block mb-0.5">
                      {def.category}
                    </span>
                    <h3 className="text-xs font-semibold text-neutral-100 leading-tight">
                      {def.title}
                    </h3>
                    <p className="text-[11px] text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                      {def.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-800/60">
                    <span className="text-[10px] font-mono tabular-nums text-neutral-500">
                      2000 × 2500 px
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadSingle(def)}
                      title="Download this mockup (JPG)"
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-800 hover:bg-neutral-700 text-[11px] font-medium text-neutral-200 border border-neutral-700"
                    >
                      <Download className="w-3 h-3 text-blue-400" />
                      <span>JPG</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inspect Modal */}
      {activePreviewDef && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 lg:p-8"
          onClick={() => setActivePreviewDef(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[92vh] rounded-2xl border border-neutral-800 bg-neutral-900 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-neutral-800 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-100">
                  {activePreviewDef.title}
                </h2>
                <p className="text-xs text-neutral-400">{activePreviewDef.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSingle(activePreviewDef)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Full Resolution (2000×2500 px)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActivePreviewDef(null)}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-100 hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 bg-neutral-950 overflow-auto flex items-center justify-center p-6">
              {loadingPreview ? (
                <div className="text-xs text-neutral-400 animate-pulse">
                  Rendering 2000×2500 px preview...
                </div>
              ) : previewDataUrl ? (
                <img
                  src={previewDataUrl}
                  alt={activePreviewDef.title}
                  className="max-h-[72vh] max-w-full object-contain rounded-lg shadow-2xl border border-neutral-800"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
