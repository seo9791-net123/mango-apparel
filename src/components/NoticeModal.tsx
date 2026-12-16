import React, { useEffect, useState } from 'react';
import { X, Megaphone, Plane } from 'lucide-react';
import { NoticeItem } from '../types/store';

interface NoticeModalProps {
  isOpen: boolean;
  notice: NoticeItem | null;
  mode: 'entry' | 'detail';
  onClose: (hideToday: boolean) => void;
}

export const NoticeModal: React.FC<NoticeModalProps> = ({
  isOpen,
  notice,
  mode,
  onClose,
}) => {
  const [hideToday, setHideToday] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setHideToday(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose(hideToday);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, hideToday, onClose]);

  if (!isOpen || !notice) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overscroll-contain"
      onClick={() => onClose(mode === 'entry' ? hideToday : false)}
      role="dialog"
      aria-modal="true"
      aria-label="망고의류 공지사항 상세"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-amber-400" />
            <span className="text-sm font-bold tracking-tight">망고의류 공지사항</span>
          </div>
          <button
            type="button"
            onClick={() => onClose(mode === 'entry' ? hideToday : false)}
            aria-label="공지사항 닫기"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 */}
        <div className="p-6 overflow-y-auto overscroll-contain space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 font-semibold text-amber-700">
              <Plane className="w-3.5 h-3.5" />
              <span>
                {notice.isPinned ? '중요 공지사항' : 'MANGO APPAREL NOTICE'}
              </span>
            </div>
            <span className="text-zinc-400 tabular-nums">{notice.date}</span>
          </div>

          <h3 className="text-lg font-bold text-zinc-950 leading-snug">
            {notice.title}
          </h3>

          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-zinc-200 text-sm text-zinc-700 leading-relaxed whitespace-pre-line">
            {notice.content}
          </div>
        </div>

        {/* 하단 버튼 */}
        <div className="px-6 py-3.5 bg-zinc-50 border-t border-zinc-200 flex items-center justify-between gap-4">
          {mode === 'entry' ? (
            <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={hideToday}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setHideToday(checked);
                  if (checked) {
                    onClose(true);
                  }
                }}
                className="w-4 h-4 rounded border-zinc-300 accent-zinc-950 cursor-pointer"
              />
              <span>오늘 하루 보지 않기</span>
            </label>
          ) : (
            <span className="text-xs text-zinc-400">망고의류 고객 안내</span>
          )}

          <button
            type="button"
            onClick={() => onClose(mode === 'entry' ? hideToday : false)}
            className="px-5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
