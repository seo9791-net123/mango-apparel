import React, { useState } from 'react';
import { Megaphone, ChevronDown, ChevronUp, ArrowUpRight } from 'lucide-react';
import { NoticeItem } from '../types/store';

interface NoticeSectionProps {
  notices: NoticeItem[];
  onSelectNotice: (notice: NoticeItem) => void;
}

export const NoticeSection: React.FC<NoticeSectionProps> = ({
  notices,
  onSelectNotice,
}) => {
  const [expanded, setExpanded] = useState(true);

  const sortedNotices = [...notices].sort((a, b) => {
    if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
    return b.date.localeCompare(a.date);
  });

  const visibleNotices = expanded ? sortedNotices.slice(0, 5) : sortedNotices.slice(0, 1);

  return (
    <section
      aria-label="망고의류 공지사항"
      className="border-b border-zinc-200 bg-[#FAF8F5]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-5">
        <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
          {/* 상단 공지사항 헤더 바 */}
          <div className="px-3 py-2.5 sm:px-5 sm:py-3.5 border-b border-zinc-200 flex items-center justify-between gap-4 bg-white">
            <div className="flex items-center gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-950 text-white text-[11px] font-bold tracking-wide shrink-0">
                <Megaphone className="w-3 h-3 text-amber-400" />
                <span>공지사항</span>
              </span>
              <span className="text-xs font-medium text-zinc-500 hidden sm:inline shrink-0">
                MANGO APPAREL NOTICE
              </span>
              {!expanded && sortedNotices[0] && (
                <button
                  type="button"
                  onClick={() => onSelectNotice(sortedNotices[0])}
                  className="text-xs sm:text-sm font-semibold text-zinc-900 hover:text-amber-700 truncate text-left cursor-pointer"
                >
                  {sortedNotices[0].title}
                </button>
              )}
            </div>

            {sortedNotices.length > 1 && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-600 hover:text-zinc-950 shrink-0 cursor-pointer"
              >
                <span>{expanded ? '간략히 보기' : `공지 전체 (${sortedNotices.length})`}</span>
                {expanded ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}
          </div>

          {/* 공지사항 리스트 */}
          {sortedNotices.length === 0 ? (
            <div className="px-5 py-6 text-center text-xs text-zinc-500">
              등록된 공지사항이 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {visibleNotices.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onSelectNotice(item)}
                    className="w-full px-5 py-3 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.isPinned ? (
                        <span className="text-[11px] font-bold text-amber-700 shrink-0">
                          [중요]
                        </span>
                      ) : (
                        <span className="text-[11px] font-medium text-zinc-400 shrink-0">
                          안내
                        </span>
                      )}
                      <span className="text-sm font-medium text-zinc-900 group-hover:text-amber-700 truncate">
                        {item.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs text-zinc-400 tabular-nums">
                        {item.date}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-amber-600 transition-colors" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};
