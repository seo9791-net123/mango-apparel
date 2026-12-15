import React, { useMemo, useState } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  Search,
  Pencil,
  KeyRound,
  Trash2,
  X,
} from 'lucide-react';
import { MemberAccount, MemberGrade, OrderRecord } from '../../types/store';
import { getTodayDateKey } from '../../utils/storeHelpers';

interface MemberManagementTabProps {
  members: MemberAccount[];
  orders: OrderRecord[];
  onUpdateMember: (
    memberId: string,
    updates: {
      grade: MemberGrade;
      customsCode?: string;
      adminMemo: string;
    }
  ) => void;
  onResetMemberPassword: (memberId: string) => Promise<void>;
  onDeleteMember: (memberId: string) => void;
}

type GradeFilter = '전체' | '일반회원' | 'VIP회원' | '이용정지';

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function countOrdersForMember(
  member: MemberAccount,
  orders: OrderRecord[]
): number {
  const memberPhone = normalizePhone(member.phone);
  return orders.filter((order) => {
    const sameNameAndPhone =
      order.recipientName.trim() === member.name.trim() &&
      memberPhone.length >= 8 &&
      normalizePhone(order.phone) === memberPhone;
    const sameCustoms =
      Boolean(member.customsCode) &&
      order.customsCode.trim().toUpperCase() ===
        member.customsCode?.trim().toUpperCase();
    return sameNameAndPhone || sameCustoms;
  }).length;
}

function isCreatedInMonth(member: MemberAccount, monthPrefix: string): boolean {
  if (member.createdDateKey) {
    return member.createdDateKey.startsWith(monthPrefix);
  }
  const [y, m] = monthPrefix.split('-');
  const mNum = Number(m);
  return (
    member.createdAt.includes(`${y}. ${mNum}.`) ||
    member.createdAt.includes(`${y}-${m}`)
  );
}

function getGradeBadge(grade: MemberGrade): {
  label: string;
  className: string;
} {
  if (grade === 'VIP') {
    return {
      label: 'VIP',
      className: 'bg-amber-100 text-amber-900 border-amber-300',
    };
  }
  if (grade === '이용정지') {
    return {
      label: '정지',
      className: 'bg-red-50 text-red-700 border-red-200',
    };
  }
  return {
    label: '일반',
    className: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  };
}

export const MemberManagementTab: React.FC<MemberManagementTabProps> = ({
  members,
  orders,
  onUpdateMember,
  onResetMemberPassword,
  onDeleteMember,
}) => {
  const currentMonth = getTodayDateKey().slice(0, 7);

  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('전체');

  // 정보 수정 모달 상태
  const [editingMember, setEditingMember] = useState<MemberAccount | null>(null);
  const [editGrade, setEditGrade] = useState<MemberGrade>('일반');
  const [editCustomsCode, setEditCustomsCode] = useState('');
  const [editMemo, setEditMemo] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  // 비밀번호 초기화 / 회원 삭제 확인 모달 상태
  const [resetTarget, setResetTarget] = useState<MemberAccount | null>(null);
  const [resetting, setResetting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MemberAccount | null>(null);

  const summary = useMemo(() => {
    let monthlyNew = 0;
    let customsRegistered = 0;
    for (const m of members) {
      if (isCreatedInMonth(m, currentMonth)) {
        monthlyNew++;
      }
      if (m.customsCode && /^P\d{12}$/.test(m.customsCode.trim().toUpperCase())) {
        customsRegistered++;
      }
    }
    return {
      total: members.length,
      monthlyNew,
      customsRegistered,
    };
  }, [members, currentMonth]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = searchQuery.replace(/\D/g, '');

    return members.filter((m) => {
      const grade: MemberGrade = m.grade || '일반';
      if (gradeFilter === '일반회원' && grade !== '일반') return false;
      if (gradeFilter === 'VIP회원' && grade !== 'VIP') return false;
      if (gradeFilter === '이용정지' && grade !== '이용정지') return false;

      if (q) {
        const matchId = m.id.toLowerCase().includes(q);
        const matchName = m.name.toLowerCase().includes(q);
        const matchPhone =
          m.phone.toLowerCase().includes(q) ||
          (qDigits.length > 0 && normalizePhone(m.phone).includes(qDigits));
        if (!matchId && !matchName && !matchPhone) return false;
      }
      return true;
    });
  }, [members, searchQuery, gradeFilter]);

  const openEditModal = (member: MemberAccount) => {
    setEditingMember(member);
    setEditGrade(member.grade || '일반');
    setEditCustomsCode(member.customsCode || '');
    setEditMemo(member.adminMemo || '');
    setEditError(null);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setEditError(null);

    const normalizedCustoms = editCustomsCode.trim().toUpperCase();
    if (normalizedCustoms && !/^P\d{12}$/.test(normalizedCustoms)) {
      setEditError(
        '개인통관고유부호를 입력하시는 경우 P로 시작하는 13자리(P + 숫자 12자리)여야 합니다.'
      );
      return;
    }

    onUpdateMember(editingMember.id, {
      grade: editGrade,
      customsCode: normalizedCustoms || undefined,
      adminMemo: editMemo.trim(),
    });
    setEditingMember(null);
  };

  const handleConfirmResetPassword = async () => {
    if (!resetTarget) return;
    setResetting(true);
    try {
      await onResetMemberPassword(resetTarget.id);
      setResetTarget(null);
    } finally {
      setResetting(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    onDeleteMember(deleteTarget.id);
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* 상단 요약 카드 3종 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-zinc-200 bg-[#FAF8F5]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              전체 가입 회원 수
            </span>
            <Users className="w-4 h-4 text-zinc-700" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
            {summary.total.toLocaleString('ko-KR')}명
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            망고의류 온라인 스토어 누적 회원
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              이번 달 신규 가입자
            </span>
            <UserPlus className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
            {summary.monthlyNew.toLocaleString('ko-KR')}명
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 tabular-nums">
            집계 기준월: {currentMonth}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-500">
              개인통관고유부호 등록 완료 회원
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
            {summary.customsRegistered.toLocaleString('ko-KR')}명
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 tabular-nums">
            등록률{' '}
            {summary.total > 0
              ? Math.round((summary.customsRegistered / summary.total) * 100)
              : 0}
            % (해외직구 즉시 주문 가능)
          </p>
        </div>
      </div>

      {/* 검색창 & 등급 필터 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          {(['전체', '일반회원', 'VIP회원', '이용정지'] as GradeFilter[]).map(
            (filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setGradeFilter(filter)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  gradeFilter === filter
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {filter}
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
            placeholder="이름, 아이디, 휴대폰 번호 검색"
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* 회원 목록 테이블 */}
      <div className="border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
            <thead>
              <tr className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                <th className="py-3 px-3.5 font-semibold">가입일시</th>
                <th className="py-3 px-3.5 font-semibold">아이디</th>
                <th className="py-3 px-3.5 font-semibold">이름</th>
                <th className="py-3 px-3.5 font-semibold">휴대폰 번호</th>
                <th className="py-3 px-3.5 font-semibold">개인통관고유부호</th>
                <th className="py-3 px-3.5 font-semibold text-right">누적 주문</th>
                <th className="py-3 px-3.5 font-semibold">회원 등급</th>
                <th className="py-3 px-3.5 font-semibold">관리 메모</th>
                <th className="py-3 px-3.5 font-semibold text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-zinc-500">
                    조건에 일치하는 회원이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const grade: MemberGrade = member.grade || '일반';
                  const badge = getGradeBadge(grade);
                  const orderCount = countOrdersForMember(member, orders);
                  const hasCustoms = Boolean(member.customsCode);

                  return (
                    <tr key={member.id} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-3.5 text-zinc-500 tabular-nums">
                        {member.createdAt}
                      </td>
                      <td className="py-3 px-3.5 font-mono font-semibold text-zinc-900">
                        {member.id}
                      </td>
                      <td className="py-3 px-3.5 font-semibold text-zinc-950">
                        {member.name}
                      </td>
                      <td className="py-3 px-3.5 text-zinc-700 tabular-nums">
                        {member.phone}
                      </td>
                      <td className="py-3 px-3.5">
                        {hasCustoms ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-zinc-900">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-sans font-semibold">
                              등록
                            </span>
                            <span>{member.customsCode}</span>
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 rounded bg-zinc-100 border border-zinc-200 text-zinc-500 text-[11px]">
                            미등록
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3.5 text-right font-semibold tabular-nums text-zinc-900">
                        {orderCount}건
                      </td>
                      <td className="py-3 px-3.5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded border text-[11px] font-bold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 max-w-[180px] truncate text-zinc-600">
                        {member.adminMemo || '-'}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-[11px] font-semibold hover:border-zinc-400 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>정보 수정</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setResetTarget(member)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-900 text-[11px] font-semibold hover:bg-amber-100 cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>비번 초기화</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(member)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>삭제</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 정보 수정 모달 */}
      {editingMember && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setEditingMember(null)}
          role="dialog"
          aria-modal="true"
          aria-label="회원 정보 수정"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-zinc-950">
                  회원 정보 및 등급 수정
                </h4>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {editingMember.name} ({editingMember.id}) · {editingMember.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                aria-label="닫기"
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              {editError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {editError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  회원 등급 설정
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['일반', 'VIP', '이용정지'] as MemberGrade[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setEditGrade(g)}
                      className={`py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        editGrade === g
                          ? g === '이용정지'
                            ? 'bg-red-600 text-white border-red-600'
                            : g === 'VIP'
                              ? 'bg-amber-500 text-zinc-950 border-amber-500'
                              : 'bg-zinc-950 text-white border-zinc-950'
                          : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  개인통관고유부호 (선택)
                </label>
                <input
                  type="text"
                  maxLength={13}
                  value={editCustomsCode}
                  onChange={(e) => setEditCustomsCode(e.target.value.toUpperCase())}
                  placeholder="P123456789012 (미등록 시 공란)"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm font-mono uppercase focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  관리자 전용 고객 메모
                </label>
                <textarea
                  rows={3}
                  value={editMemo}
                  onChange={(e) => setEditMemo(e.target.value)}
                  placeholder="예: 사이즈 교환 잦음, 단골 VIP 고객 등"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                >
                  변경 사항 저장
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 비밀번호 초기화 확인 모달 */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setResetTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="비밀번호 초기화 확인"
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-zinc-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h4 className="text-sm font-bold text-zinc-950">
                비밀번호 임시 초기화
              </h4>
              <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">
                <strong>{resetTarget.name}</strong> ({resetTarget.id}) 회원의 비밀번호를 임시 비밀번호{' '}
                <strong className="font-mono text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                  123456
                </strong>
                (으)로 즉시 초기화하시겠습니까?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-lg border border-zinc-200 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleConfirmResetPassword}
                className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
              >
                {resetting ? '처리 중...' : '123456으로 초기화'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 회원 삭제 확인 모달 */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="회원 삭제 확인"
        >
          <div
            className="w-full max-w-sm bg-white rounded-2xl border border-zinc-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <h4 className="text-sm font-bold text-zinc-950">회원 계정 삭제</h4>
              <p className="mt-1.5 text-xs text-zinc-600 leading-relaxed">
                <strong>{deleteTarget.name}</strong> ({deleteTarget.id}) 회원을 영구 삭제하시겠습니까? 삭제된 계정 정보는 LocalStorage에서 즉시 제거되며 복구할 수 없습니다.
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
                onClick={handleConfirmDelete}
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
