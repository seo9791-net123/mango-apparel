import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  Clock,
  CheckCircle2,
  Lock,
  Search,
  Send,
  Pencil,
  Trash2,
  CornerDownRight,
} from 'lucide-react';
import { ProductInquiry } from '../../types/store';

interface ProductInquiryTabProps {
  inquiries: ProductInquiry[];
  onSaveAnswer: (inquiryId: string, answer: string) => void;
  onDeleteInquiry: (inquiryId: string) => void;
}

type InquiryStatusFilter = '전체' | '답변대기' | '답변완료';

export const ProductInquiryTab: React.FC<ProductInquiryTabProps> = ({
  inquiries,
  onSaveAnswer,
  onDeleteInquiry,
}) => {
  const [statusFilter, setStatusFilter] = useState<InquiryStatusFilter>('전체');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductInquiry | null>(null);

  const summary = useMemo(() => {
    const total = inquiries.length;
    const answered = inquiries.filter((i) => Boolean(i.answer)).length;
    const pending = total - answered;
    return { total, pending, answered };
  }, [inquiries]);

  const filteredInquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...inquiries]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((item) => {
        const isAnswered = Boolean(item.answer);
        if (statusFilter === '답변대기' && isAnswered) return false;
        if (statusFilter === '답변완료' && !isAnswered) return false;
        if (
          q &&
          !item.productName.toLowerCase().includes(q) &&
          !item.authorName.toLowerCase().includes(q) &&
          !item.content.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [inquiries, statusFilter, searchQuery]);

  const openReplyEditor = (item: ProductInquiry) => {
    setActiveReplyId(item.id);
    setReplyDraft(item.answer || '');
    setReplyError(null);
  };

  const handleReplySubmit = (e: React.FormEvent, inquiryId: string) => {
    e.preventDefault();
    setReplyError(null);
    if (!replyDraft.trim()) {
      setReplyError('답변 내용을 입력해 주세요.');
      return;
    }
    onSaveAnswer(inquiryId, replyDraft.trim());
    setActiveReplyId(null);
    setReplyDraft('');
  };

  return (
    <div className="space-y-6">
      {/* 상단 요약 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-zinc-200 bg-[#FAF8F5]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              전체 상품 문의
            </span>
            <MessageSquare className="w-4 h-4 text-zinc-700" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
            {summary.total.toLocaleString('ko-KR')}건
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            전 품목 고객 Q&amp;A 누적 문의
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              미답변 (답변대기)
            </span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
            {summary.pending.toLocaleString('ko-KR')}건
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            빠른 확인 및 답변이 필요한 문의
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              답변 완료
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-emerald-800 tabular-nums">
            {summary.answered.toLocaleString('ko-KR')}건
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 tabular-nums">
            응답률{' '}
            {summary.total > 0
              ? Math.round((summary.answered / summary.total) * 100)
              : 0}
            %
          </p>
        </div>
      </div>

      {/* 필터 및 검색 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          {(['전체', '답변대기', '답변완료'] as InquiryStatusFilter[]).map(
            (filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === filter
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {filter}
                {filter === '답변대기' && ` (${summary.pending})`}
                {filter === '답변완료' && ` (${summary.answered})`}
              </button>
            )
          )}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="상품명, 작성자, 문의 내용 검색"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* 문의 내역 리스트 */}
      {filteredInquiries.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-zinc-200 rounded-xl text-sm text-zinc-500">
          조건에 일치하는 상품 문의가 없습니다.
        </div>
      ) : (
        <ul className="space-y-3.5">
          {filteredInquiries.map((item) => {
            const isAnswered = Boolean(item.answer);
            const isEditingReply = activeReplyId === item.id;

            return (
              <li
                key={item.id}
                className="p-5 rounded-xl border border-zinc-200 bg-white space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`px-2 py-0.5 rounded border text-[11px] font-bold ${
                        isAnswered
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      {isAnswered ? '답변완료' : '답변대기'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-medium">
                      {item.category}
                    </span>
                    {item.isSecret && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-900 text-white text-[11px] font-medium">
                        <Lock className="w-3 h-3 text-amber-400" />
                        <span>비밀글</span>
                      </span>
                    )}
                    <span className="font-bold text-zinc-950">
                      {item.productName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-zinc-500 shrink-0">
                    <span className="font-semibold text-zinc-800">
                      작성자: {item.authorName}
                    </span>
                    <span>·</span>
                    <span className="tabular-nums">{item.createdAt}</span>
                  </div>
                </div>

                <p className="text-sm text-zinc-800 leading-relaxed whitespace-pre-line bg-zinc-50/70 p-3.5 rounded-lg border border-zinc-100">
                  {item.content}
                </p>

                {/* 기존 관리자 답변 표시 */}
                {item.answer && !isEditingReply && (
                  <div className="p-3.5 rounded-lg bg-[#FAF8F5] border border-amber-200/80 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-zinc-950">
                        <CornerDownRight className="w-3.5 h-3.5 text-amber-600" />
                        <span>[망고의류 관리자 답변]</span>
                      </span>
                      {item.answeredAt && (
                        <span className="text-[11px] text-zinc-400 tabular-nums">
                          {item.answeredAt}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line pl-5">
                      {item.answer}
                    </p>
                  </div>
                )}

                {/* 답변 작성/수정 폼 */}
                {isEditingReply ? (
                  <form
                    onSubmit={(e) => handleReplySubmit(e, item.id)}
                    className="p-4 rounded-xl border border-amber-300 bg-amber-50/40 space-y-3"
                  >
                    {replyError && (
                      <p className="text-xs text-red-700 font-medium">{replyError}</p>
                    )}
                    <textarea
                      rows={3}
                      required
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="고객에게 안내할 답변 내용을 입력해 주세요."
                      className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500 resize-none"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReplyId(null);
                          setReplyDraft('');
                        }}
                        className="px-3.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5 text-amber-400" />
                        <span>{item.answer ? '답변 수정 저장' : '답변 등록'}</span>
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => openReplyEditor(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isAnswered
                          ? 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-400'
                          : 'bg-zinc-950 text-white hover:bg-zinc-800'
                      }`}
                    >
                      {isAnswered ? (
                        <>
                          <Pencil className="w-3.5 h-3.5" />
                          <span>답변 수정</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5 text-amber-400" />
                          <span>답변 작성</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>문의 삭제</span>
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* 문의 삭제 확인 모달 */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="상품 문의 삭제 확인"
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-zinc-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h4 className="text-sm font-bold text-zinc-950">
                상품 문의 삭제
              </h4>
              <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">
                <strong>{deleteTarget.authorName}</strong>님이 작성한{' '}
                <strong>{deleteTarget.productName}</strong> 문의를 영구 삭제하시겠습니까?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteInquiry(deleteTarget.id);
                  setDeleteTarget(null);
                }}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
              >
                영구 삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
