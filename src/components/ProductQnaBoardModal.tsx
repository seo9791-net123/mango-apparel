import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  MessageSquarePlus,
  Lock,
  Pencil,
  Trash2,
  CornerDownRight,
  Search,
} from 'lucide-react';
import {
  InquiryCategory,
  Product,
  ProductInquiry,
  PublicMemberSession,
} from '../types/store';
import { getTodayDateKey } from '../utils/storeHelpers';

interface ProductQnaBoardModalProps {
  isOpen: boolean;
  products: Product[];
  inquiries: ProductInquiry[];
  currentMember: PublicMemberSession | null;
  isAdmin: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddInquiry: (inquiry: ProductInquiry) => void;
  onUpdateInquiry: (inquiryId: string, content: string, isSecret: boolean) => void;
  onDeleteInquiry: (inquiryId: string) => void;
}

const INQUIRY_CATEGORIES: InquiryCategory[] = [
  '사이즈/핏 문의',
  '재고/입고 문의',
  '배송/도매 문의',
  '기타',
];

function maskAuthorName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '익*';
  if (trimmed.length === 1) return `${trimmed}*`;
  if (trimmed.length === 2) return `${trimmed[0]}*`;
  return `${trimmed[0]}${'*'.repeat(trimmed.length - 2)}${trimmed[trimmed.length - 1]}`;
}

export const ProductQnaBoardModal: React.FC<ProductQnaBoardModalProps> = ({
  isOpen,
  products,
  inquiries,
  currentMember,
  isAdmin,
  onClose,
  onSelectProduct,
  onAddInquiry,
  onUpdateInquiry,
  onDeleteInquiry,
}) => {
  const [statusFilter, setStatusFilter] = useState<'전체' | '답변대기' | '답변완료'>('전체');
  const [searchQuery, setSearchQuery] = useState('');

  // 문의 작성 폼
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id || '');
  const [authorName, setAuthorName] = useState('');
  const [inquiryPassword, setInquiryPassword] = useState('');
  const [inquiryCategory, setInquiryCategory] =
    useState<InquiryCategory>('사이즈/핏 문의');
  const [inquiryContent, setInquiryContent] = useState('');
  const [isSecret, setIsSecret] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // 비밀글 잠금 해제 및 수정/삭제 비밀번호 확인
  const [unlockedIds, setUnlockedIds] = useState<string[]>([]);
  const [passwordPrompt, setPasswordPrompt] = useState<{
    inquiryId: string;
    action: 'unlock' | 'edit' | 'delete';
  } | null>(null);
  const [promptPin, setPromptPin] = useState('');
  const [promptError, setPromptError] = useState<string | null>(null);

  // 수정 중인 문의
  const [editingInquiryId, setEditingInquiryId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [editingIsSecret, setEditingIsSecret] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setIsFormOpen(false);
    setSelectedProductId((prev) =>
      products.some((p) => p.id === prev) ? prev : products[0]?.id || ''
    );
    setAuthorName(currentMember?.name || '');
    setInquiryPassword('');
    setInquiryCategory('사이즈/핏 문의');
    setInquiryContent('');
    setIsSecret(false);
    setFormError(null);
    setPasswordPrompt(null);
    setPromptPin('');
    setPromptError(null);
    setEditingInquiryId(null);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, products, currentMember, onClose]);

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
          !item.content.toLowerCase().includes(q) &&
          !item.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
  }, [inquiries, statusFilter, searchQuery]);

  if (!isOpen) return null;

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const targetProduct = products.find((p) => p.id === selectedProductId);
    if (!targetProduct) {
      setFormError('문의할 상품을 선택해 주세요.');
      return;
    }
    if (!authorName.trim()) {
      setFormError('작성자명을 입력해 주세요.');
      return;
    }
    if (!/^\d{4}$/.test(inquiryPassword.trim())) {
      setFormError('비밀번호는 숫자 4자리로 입력해 주세요.');
      return;
    }
    if (!inquiryContent.trim()) {
      setFormError('문의 내용을 입력해 주세요.');
      return;
    }

    const now = new Date();
    const timePart = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const newInquiry: ProductInquiry = {
      id: `inq-${Date.now()}`,
      productId: targetProduct.id,
      productName: targetProduct.name,
      category: inquiryCategory,
      authorName: authorName.trim(),
      password: inquiryPassword.trim(),
      content: inquiryContent.trim(),
      isSecret,
      createdAt: `${getTodayDateKey()} ${timePart}`,
    };

    onAddInquiry(newInquiry);
    setUnlockedIds((prev) => [...prev, newInquiry.id]);
    setInquiryPassword('');
    setInquiryContent('');
    setIsSecret(false);
    setIsFormOpen(false);
  };

  const openPasswordPrompt = (
    inquiryId: string,
    action: 'unlock' | 'edit' | 'delete'
  ) => {
    setPasswordPrompt({ inquiryId, action });
    setPromptPin('');
    setPromptError(null);
  };

  const handleVerifyPassword = (e: React.FormEvent, target: ProductInquiry) => {
    e.preventDefault();
    setPromptError(null);
    if (promptPin.trim() !== target.password) {
      setPromptError('비밀번호가 일치하지 않습니다.');
      return;
    }

    const action = passwordPrompt?.action;
    setPasswordPrompt(null);
    setPromptPin('');

    if (action === 'unlock') {
      setUnlockedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      return;
    }
    if (action === 'edit') {
      setUnlockedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      setEditingInquiryId(target.id);
      setEditingContent(target.content);
      setEditingIsSecret(target.isSecret);
      setEditError(null);
      return;
    }
    if (action === 'delete') {
      onDeleteInquiry(target.id);
    }
  };

  const handleSaveEdit = (e: React.FormEvent, inquiryId: string) => {
    e.preventDefault();
    setEditError(null);
    if (!editingContent.trim()) {
      setEditError('수정할 문의 내용을 입력해 주세요.');
      return;
    }
    onUpdateInquiry(inquiryId, editingContent.trim(), editingIsSecret);
    setEditingInquiryId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-6 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="망고의류 상품 문의(Q&A) 게시판"
    >
      <div
        className="w-full max-w-4xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold tracking-tight">
              상품 문의 (Q&amp;A) ({inquiries.length})
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              사이즈, 재입고, 국내 배송 및 도·소매 구매 문의를 자유롭게 남겨주세요.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsFormOpen((prev) => !prev);
                setFormError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{isFormOpen ? '작성 닫기' : '문의하기'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="상품 문의 모달 닫기"
              className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {/* 문의 작성 아코디언 */}
          {isFormOpen && (
            <form
              onSubmit={handleInquirySubmit}
              className="p-4 sm:p-5 rounded-xl border border-zinc-200 bg-[#FAF8F5] space-y-3.5"
            >
              <h3 className="text-sm font-bold text-zinc-950">새 상품 문의 작성</h3>

              {formError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    문의할 상품 선택 *
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        [{p.category}] {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    문의 유형
                  </label>
                  <select
                    value={inquiryCategory}
                    onChange={(e) =>
                      setInquiryCategory(e.target.value as InquiryCategory)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                  >
                    {INQUIRY_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    작성자명 *
                  </label>
                  <input
                    type="text"
                    required
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="성함 입력"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    비밀번호 (4자리) *
                  </label>
                  <input
                    type="password"
                    required
                    maxLength={4}
                    inputMode="numeric"
                    value={inquiryPassword}
                    onChange={(e) =>
                      setInquiryPassword(e.target.value.replace(/\D/g, '').slice(0, 4))
                    }
                    placeholder="숫자 4자리"
                    className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  문의 내용 *
                </label>
                <textarea
                  rows={3}
                  required
                  value={inquiryContent}
                  onChange={(e) => setInquiryContent(e.target.value)}
                  placeholder="키/몸무게, 희망 사이즈 또는 재입고 일정 등 문의 내용을 작성해 주세요."
                  className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isSecret}
                    onChange={(e) => setIsSecret(e.target.checked)}
                    className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
                  />
                  <span>비밀글로 작성</span>
                </label>

                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-zinc-950 text-white text-xs font-bold hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  문의 등록하기
                </button>
              </div>
            </form>
          )}

          {/* 필터 & 검색 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
              {(['전체', '답변대기', '답변완료'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    statusFilter === tab
                      ? 'bg-white text-zinc-950 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="상품명, 문의 내용 검색"
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* 문의 목록 */}
          {filteredInquiries.length === 0 ? (
            <div className="py-16 text-center border border-dashed border-zinc-200 rounded-xl text-sm text-zinc-500">
              조건에 일치하는 상품 문의가 없습니다.
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredInquiries.map((inq) => {
                const isAnswered = Boolean(inq.answer);
                const isUnlocked =
                  !inq.isSecret || isAdmin || unlockedIds.includes(inq.id);
                const isPromptOpen = passwordPrompt?.inquiryId === inq.id;
                const isEditing = editingInquiryId === inq.id;
                const linkedProduct = products.find((p) => p.id === inq.productId);

                return (
                  <li
                    key={inq.id}
                    className="p-4 rounded-xl border border-zinc-200 bg-white space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className={`px-2 py-0.5 rounded border font-bold ${
                            isAnswered
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-200'
                          }`}
                        >
                          {isAnswered ? '답변완료' : '답변대기'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-medium">
                          {inq.category}
                        </span>
                        {linkedProduct ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectProduct(linkedProduct);
                            }}
                            className="font-bold text-zinc-950 hover:text-amber-700 hover:underline cursor-pointer text-left"
                          >
                            {inq.productName}
                          </button>
                        ) : (
                          <span className="font-bold text-zinc-950">
                            {inq.productName}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
                        <span className="font-semibold text-zinc-700">
                          {maskAuthorName(inq.authorName)}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">{inq.createdAt}</span>
                        <button
                          type="button"
                          onClick={() => openPasswordPrompt(inq.id, 'edit')}
                          className="ml-1 inline-flex items-center gap-0.5 px-2 py-0.5 rounded border border-zinc-200 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                        >
                          <Pencil className="w-2.5 h-2.5" />
                          <span>수정</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isAdmin) {
                              onDeleteInquiry(inq.id);
                            } else {
                              openPasswordPrompt(inq.id, 'delete');
                            }
                          }}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          <span>삭제</span>
                        </button>
                      </div>
                    </div>

                    {isPromptOpen && (
                      <form
                        onSubmit={(e) => handleVerifyPassword(e, inq)}
                        className="p-2.5 rounded-lg bg-zinc-50 border border-zinc-200 space-y-2"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            maxLength={4}
                            inputMode="numeric"
                            value={promptPin}
                            onChange={(e) =>
                              setPromptPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                            }
                            placeholder="비밀번호 4자리 입력"
                            className="flex-1 px-2.5 py-1.5 rounded bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded bg-zinc-950 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {passwordPrompt?.action === 'delete' ? '삭제 확인' : '확인'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPasswordPrompt(null)}
                            className="px-2.5 py-1.5 rounded border border-zinc-200 bg-white text-[11px] text-zinc-600 cursor-pointer"
                          >
                            취소
                          </button>
                        </div>
                        {promptError && (
                          <p className="text-[11px] text-red-600 font-medium">
                            {promptError}
                          </p>
                        )}
                      </form>
                    )}

                    {isEditing ? (
                      <form
                        onSubmit={(e) => handleSaveEdit(e, inq.id)}
                        className="space-y-2"
                      >
                        {editError && (
                          <p className="text-[11px] text-red-600 font-medium">
                            {editError}
                          </p>
                        )}
                        <textarea
                          rows={2}
                          value={editingContent}
                          onChange={(e) => setEditingContent(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-amber-500 resize-none"
                        />
                        <div className="flex items-center justify-between">
                          <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={editingIsSecret}
                              onChange={(e) => setEditingIsSecret(e.target.checked)}
                              className="w-3.5 h-3.5 accent-zinc-950"
                            />
                            <span>비밀글 유지</span>
                          </label>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingInquiryId(null)}
                              className="px-2.5 py-1 rounded border border-zinc-200 text-[11px] text-zinc-600 cursor-pointer"
                            >
                              취소
                            </button>
                            <button
                              type="submit"
                              className="px-3 py-1 rounded bg-zinc-950 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              수정 저장
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : !isUnlocked ? (
                      <div className="flex items-center justify-between gap-2 py-1 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5 text-zinc-400" />
                          <span>🔒 비밀글입니다.</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => openPasswordPrompt(inq.id, 'unlock')}
                          className="px-2.5 py-1 rounded border border-zinc-200 bg-zinc-50 text-[11px] font-semibold text-zinc-700 hover:border-zinc-400 cursor-pointer"
                        >
                          비밀번호 확인
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="text-xs text-zinc-800 leading-relaxed whitespace-pre-line">
                          {inq.isSecret && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 mr-1.5">
                              <Lock className="w-3 h-3" />
                              <span>[비밀글]</span>
                            </span>
                          )}
                          {inq.content}
                        </p>

                        {inq.answer && (
                          <div className="p-3 rounded-lg bg-[#FAF8F5] border border-amber-200/80 space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="inline-flex items-center gap-1 font-bold text-zinc-950">
                                <CornerDownRight className="w-3.5 h-3.5 text-amber-600" />
                                <span>[망고의류 관리자 답변]</span>
                              </span>
                              {inq.answeredAt && (
                                <span className="text-zinc-400 tabular-nums">
                                  {inq.answeredAt}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-line pl-4">
                              {inq.answer}
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
