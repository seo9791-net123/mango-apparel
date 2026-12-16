import React, { useEffect, useState } from 'react';
import {
  Crosshair,
  Maximize2,
  Minimize2,
  RotateCcw,
  SlidersHorizontal,
  X,
  ZoomIn,
} from 'lucide-react';
import { ImageDisplaySettings } from '../types/store';
import {
  DEFAULT_IMAGE_DISPLAY_SETTINGS,
  getImageDisplayStyle,
  normalizeImageDisplaySettings,
} from '../utils/imageDisplay';

interface ImageAdjustModalProps {
  isOpen: boolean;
  imageUrl: string;
  title?: string;
  aspectRatioClass?: string;
  initialSettings?: ImageDisplaySettings;
  onClose: () => void;
  onApply: (nextSettings: ImageDisplaySettings) => void;
}

const FOCUS_PRESETS: { label: string; posX: number; posY: number }[] = [
  { label: '상단 맞춤', posX: 50, posY: 15 },
  { label: '정중앙', posX: 50, posY: 50 },
  { label: '하단 맞춤', posX: 50, posY: 85 },
  { label: '좌측', posX: 20, posY: 50 },
  { label: '우측', posX: 80, posY: 50 },
];

export const ImageAdjustModal: React.FC<ImageAdjustModalProps> = ({
  isOpen,
  imageUrl,
  title = '이미지 사이즈 및 초점 조정',
  aspectRatioClass = 'aspect-[4/3]',
  initialSettings,
  onClose,
  onApply,
}) => {
  const [draft, setDraft] = useState<ImageDisplaySettings>(() =>
    normalizeImageDisplaySettings(initialSettings)
  );

  useEffect(() => {
    if (isOpen) {
      setDraft(normalizeImageDisplaySettings(initialSettings));
    }
  }, [isOpen, initialSettings, imageUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isOpen, onClose]);

  if (!isOpen || !imageUrl) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-sm font-bold truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="이미지 편집 창 닫기"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 */}
        <div className="p-6 space-y-5 overflow-y-auto overscroll-contain">
          {/* 실시간 미리보기 프레임 */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-zinc-700">
                실시간 노출 미리보기
              </span>
              <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                {draft.objectFit === 'contain' ? 'Contain' : 'Cover'} · {draft.scale}% · ({draft.posX}%, {draft.posY}%)
              </span>
            </div>

            <div
              className={`relative w-full max-h-[300px] ${aspectRatioClass} mx-auto rounded-xl overflow-hidden bg-zinc-100 border border-zinc-300`}
            >
              <img
                src={imageUrl}
                alt="조정 중인 이미지 미리보기"
                referrerPolicy="no-referrer"
                style={getImageDisplayStyle(draft)}
                className="w-full h-full transition-transform duration-100"
              />

              {/* 삼분할 가이드 선 & 초점 포인트 */}
              <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>
              <div
                className="pointer-events-none absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-amber-400 bg-zinc-950/50 shadow-sm"
                style={{ left: `${draft.posX}%`, top: `${draft.posY}%` }}
              />
            </div>
          </div>

          {/* 1. 화면 채움 방식 선택 */}
          <div>
            <p className="text-xs font-semibold text-zinc-700 mb-2">
              화면 채움 방식 선택
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, objectFit: 'cover' })}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  draft.objectFit === 'cover'
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>꽉 채우기 (Cover)</span>
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, objectFit: 'contain' })}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  draft.objectFit === 'contain'
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-white text-zinc-700 border-zinc-300 hover:border-zinc-500'
                }`}
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>원본 비율 전체 보기 (Contain · 여백 유지)</span>
              </button>
            </div>
          </div>

          {/* 2. 확대 / 축소 (Zoom) 슬라이더 */}
          <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="img-zoom-range"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800"
              >
                <ZoomIn className="w-3.5 h-3.5 text-amber-600" />
                <span>확대 / 축소 (Zoom)</span>
              </label>
              <span className="text-xs font-bold text-zinc-950 tabular-nums">
                {draft.scale}%
              </span>
            </div>
            <input
              id="img-zoom-range"
              type="range"
              min={50}
              max={200}
              step={1}
              value={draft.scale}
              onChange={(e) =>
                setDraft({ ...draft, scale: Number(e.target.value) })
              }
              className="w-full accent-zinc-950 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-zinc-400 tabular-nums">
              <span>50% (최대 축소)</span>
              <span>100% (기본)</span>
              <span>200% (최대 확대)</span>
            </div>
          </div>

          {/* 3. 위치 (초점) 이동 X / Y 슬라이더 */}
          <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
                <Crosshair className="w-3.5 h-3.5 text-amber-600" />
                <span>위치(초점) 이동</span>
              </span>
              <div className="flex flex-wrap gap-1">
                {FOCUS_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        posX: preset.posX,
                        posY: preset.posY,
                      })
                    }
                    className={`px-2 py-0.5 rounded border text-[11px] font-medium cursor-pointer ${
                      draft.posX === preset.posX && draft.posY === preset.posY
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="img-pos-x" className="font-medium text-zinc-700">
                    좌우 이동 (X축)
                  </label>
                  <span className="font-semibold text-zinc-950 tabular-nums">
                    {draft.posX}%
                  </span>
                </div>
                <input
                  id="img-pos-x"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.posX}
                  onChange={(e) =>
                    setDraft({ ...draft, posX: Number(e.target.value) })
                  }
                  className="w-full accent-zinc-950 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-zinc-400 mt-0.5">
                  <span>좌측 0%</span>
                  <span>중앙 50%</span>
                  <span>우측 100%</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="img-pos-y" className="font-medium text-zinc-700">
                    상하 이동 (Y축)
                  </label>
                  <span className="font-semibold text-zinc-950 tabular-nums">
                    {draft.posY}%
                  </span>
                </div>
                <input
                  id="img-pos-y"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={draft.posY}
                  onChange={(e) =>
                    setDraft({ ...draft, posY: Number(e.target.value) })
                  }
                  className="w-full accent-zinc-950 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-zinc-400 mt-0.5">
                  <span>상단 0%</span>
                  <span>중앙 50%</span>
                  <span>하단 100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 하단 액션 바 */}
        <div className="px-6 py-4 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_IMAGE_DISPLAY_SETTINGS })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>초기화</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-100 cursor-pointer whitespace-nowrap"
            >
              취소
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(normalizeImageDisplaySettings(draft));
                onClose();
              }}
              className="px-5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-bold hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
            >
              적용하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
