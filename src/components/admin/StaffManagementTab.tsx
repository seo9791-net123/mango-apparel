import React, { useState } from 'react';
import {
  UserPlus,
  Pencil,
  Trash2,
  ShieldCheck,
  Briefcase,
  Calculator,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { StaffAccount, StaffRole } from '../../types/store';
import {
  generateRandomSalt,
  getTodayDateKey,
  hashPasswordClient,
} from '../../utils/storeHelpers';

interface StaffManagementTabProps {
  staffAccounts: StaffAccount[];
  onAddStaff: (staff: StaffAccount) => void;
  onUpdateStaff: (staff: StaffAccount) => void;
  onDeleteStaff: (staffId: string) => void;
}

const ROLE_OPTIONS: {
  value: StaffRole;
  label: string;
  desc: string;
}[] = [
  {
    value: 'SALES',
    label: '영업·물류 직원 (SALES)',
    desc: '상품, 입고(원가 *** 마스킹), 재고, 배송/반품, 회원, Q&A',
  },
  {
    value: 'ACCOUNTING',
    label: '세무·회계 직원 (ACCOUNTING)',
    desc: '입고 매입열람, 주문 매출/환불열람, 통장 장부, 엑셀 출력',
  },
  {
    value: 'ADMIN',
    label: '최고관리자 (ADMIN)',
    desc: '전체 1~10번 메뉴 열람·수정 및 메인 배너/약관/사업자 설정',
  },
];

export function getRoleBadgeInfo(role: StaffRole): {
  label: string;
  shortLabel: string;
  className: string;
} {
  if (role === 'ADMIN') {
    return {
      label: '최고관리자 (ADMIN)',
      shortLabel: '최고관리자',
      className: 'bg-zinc-950 text-amber-300 border-zinc-800',
    };
  }
  if (role === 'SALES') {
    return {
      label: '영업·물류 (SALES)',
      shortLabel: '영업/물류',
      className: 'bg-blue-50 text-blue-800 border-blue-200',
    };
  }
  return {
    label: '세무·회계 (ACCOUNTING)',
    shortLabel: '세무/회계',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  };
}

export const StaffManagementTab: React.FC<StaffManagementTabProps> = ({
  staffAccounts,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('영업/물류팀');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('SALES');
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPosition('');
    setDepartment('영업/물류팀');
    setLoginId('');
    setPassword('');
    setRole('SALES');
    setIsActive(true);
    setFormError(null);
  };

  const handleStartEdit = (staff: StaffAccount) => {
    setEditingId(staff.id);
    setName(staff.name);
    setPosition(staff.position);
    setDepartment(staff.department);
    setLoginId(staff.id);
    setPassword('');
    setRole(staff.role);
    setIsActive(staff.isActive);
    setFormError(null);
  };

  const handleRoleChange = (nextRole: StaffRole) => {
    setRole(nextRole);
    if (!editingId) {
      if (nextRole === 'SALES') setDepartment('영업/물류팀');
      else if (nextRole === 'ACCOUNTING') setDepartment('세무/회계팀');
      else setDepartment('경영총괄');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanName = name.trim();
    const cleanId = loginId.trim();
    const cleanPosition = position.trim();
    const cleanDepartment = department.trim();

    if (!cleanName) {
      setFormError('직원 이름을 입력해 주세요.');
      return;
    }

    if (!editingId) {
      if (cleanId.length < 3) {
        setFormError('직원 아이디는 영문/숫자 3자 이상 입력해 주세요.');
        return;
      }
      if (cleanId.toLowerCase() === 'admin') {
        setFormError("'admin'은 시스템 최고관리자 예약 아이디입니다.");
        return;
      }
      if (staffAccounts.some((s) => s.id.toLowerCase() === cleanId.toLowerCase())) {
        setFormError('이미 등록된 직원 아이디입니다.');
        return;
      }
      if (password.length < 4) {
        setFormError('비밀번호는 4자 이상 입력해 주세요.');
        return;
      }
    } else if (password && password.length < 4) {
      setFormError('변경할 비밀번호는 4자 이상 입력해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const existing = staffAccounts.find((s) => s.id === editingId);
        if (!existing) return;

        let passwordSalt = existing.passwordSalt;
        let passwordHash = existing.passwordHash;
        if (password) {
          passwordSalt = generateRandomSalt();
          passwordHash = await hashPasswordClient(password, passwordSalt);
        }

        onUpdateStaff({
          ...existing,
          name: cleanName,
          position: cleanPosition,
          department: cleanDepartment,
          role,
          isActive,
          passwordSalt,
          passwordHash,
        });
      } else {
        const salt = generateRandomSalt();
        const hash = await hashPasswordClient(password, salt);
        onAddStaff({
          id: cleanId,
          passwordSalt: salt,
          passwordHash: hash,
          name: cleanName,
          position: cleanPosition,
          department: cleanDepartment,
          role,
          createdAt: getTodayDateKey(),
          isActive,
        });
      }
      resetForm();
    } finally {
      setSubmitting(false);
    }
  };

  const salesCount = staffAccounts.filter((s) => s.role === 'SALES' && s.isActive).length;
  const accountingCount = staffAccounts.filter(
    (s) => s.role === 'ACCOUNTING' && s.isActive
  ).length;
  const adminCount = staffAccounts.filter((s) => s.role === 'ADMIN' && s.isActive).length;

  return (
    <div className="space-y-6">
      {/* 직무별 권한 요약 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-zinc-200 bg-[#FAF8F5]">
          <div className="flex items-center justify-between text-xs font-bold text-zinc-950">
            <span>최고관리자 (ADMIN)</span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-zinc-950 tabular-nums">
            기본 admin + {adminCount}명
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
            ERP 1~10번 전체 메뉴 및 메인 배너·약관·사업자 정보 편집 가능
          </p>
        </div>

        <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40">
          <div className="flex items-center justify-between text-xs font-bold text-blue-950">
            <span>영업·물류 직원 (SALES)</span>
            <Briefcase className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-blue-950 tabular-nums">
            {salesCount}명 활성
          </p>
          <p className="mt-1 text-[11px] text-blue-800/80 leading-relaxed">
            상품·입고(매입원가 *** 마스킹)·재고·배송·회원·Q&amp;A 접근 (자금/통계/설정 차단)
          </p>
        </div>

        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
            <span>세무·회계 직원 (ACCOUNTING)</span>
            <Calculator className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-emerald-950 tabular-nums">
            {accountingCount}명 활성
          </p>
          <p className="mt-1 text-[11px] text-emerald-800/80 leading-relaxed">
            매입·매출/환불 열람, 통장 입출금 장부, 통합 엑셀(CSV) 출력 전용
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 좌측: 직원 계정 등록/수정 폼 */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 p-5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-4 self-start"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-950">
                {editingId ? '직원 계정 정보 수정' : '새 직원 계정 생성'}
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                우측 상단 [관리자] 로그인 창에서 직원 아이디로 바로 접속할 수 있습니다.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-zinc-600 hover:text-zinc-950 underline cursor-pointer shrink-0"
              >
                수정 취소
              </button>
            )}
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                직원 이름 *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="예: 홍길동"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                직책
              </label>
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="예: 과장, 대리, 주임"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                소속 부서
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="예: 영업/물류팀, 세무/회계팀"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                로그인 아이디 *
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingId)}
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="영문/숫자 3자 이상"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs font-mono disabled:bg-zinc-100 disabled:text-zinc-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                {editingId ? '새 비밀번호 (변경 시만)' : '비밀번호 *'}
              </label>
              <input
                type="password"
                required={!editingId}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editingId ? '미입력 시 기존 유지' : '4자 이상 입력'}
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                직무 권한 등급 *
              </label>
              <div className="space-y-2">
                {ROLE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-colors ${
                      role === opt.value
                        ? 'bg-amber-50/70 border-amber-400'
                        : 'bg-white border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="staff-role"
                      value={opt.value}
                      checked={role === opt.value}
                      onChange={() => handleRoleChange(opt.value)}
                      className="mt-0.5 accent-zinc-950 cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-950">{opt.label}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{opt.desc}</p>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
                />
                <span>계정 활성화 (해제 시 로그인 즉시 차단)</span>
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-amber-400" />
            <span>{editingId ? '직원 계정 수정 저장' : '새 직원 계정 생성하기'}</span>
          </button>
        </form>

        {/* 우측: 등록된 직원 계정 목록 */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-zinc-950">
              등록된 직원 계정 ({staffAccounts.length}명)
            </h3>
            <span className="text-[11px] text-zinc-500">
              테스트 샘플: <code className="font-mono bg-zinc-100 px-1.5 py-0.5 rounded">sales1 / 1234</code> ·{' '}
              <code className="font-mono bg-zinc-100 px-1.5 py-0.5 rounded">tax1 / 1234</code>
            </span>
          </div>

          <div className="border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">이름 / 직책</th>
                    <th className="py-2.5 px-3 font-semibold">아이디</th>
                    <th className="py-2.5 px-3 font-semibold">권한 등급</th>
                    <th className="py-2.5 px-3 font-semibold">상태</th>
                    <th className="py-2.5 px-3 font-semibold text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {staffAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-zinc-500">
                        등록된 직원 계정이 없습니다. 좌측 폼에서 새 직원을 추가해 주세요.
                      </td>
                    </tr>
                  ) : (
                    staffAccounts.map((staff) => {
                      const badge = getRoleBadgeInfo(staff.role);
                      return (
                        <tr
                          key={staff.id}
                          className={`hover:bg-zinc-50/70 ${
                            editingId === staff.id ? 'bg-amber-50/60' : ''
                          }`}
                        >
                          <td className="py-3 px-3">
                            <p className="font-bold text-zinc-950">
                              {staff.name} {staff.position}
                            </p>
                            <p className="text-[11px] text-zinc-500">
                              {staff.department || '-'} · 등록 {staff.createdAt}
                            </p>
                          </td>
                          <td className="py-3 px-3 font-mono font-semibold text-zinc-800">
                            {staff.id}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateStaff({ ...staff, isActive: !staff.isActive })
                              }
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                                staff.isActive
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-zinc-100 text-zinc-500 hover:bg-zinc-200'
                              }`}
                            >
                              {staff.isActive ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>활성</span>
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3 h-3" />
                                  <span>중지</span>
                                </>
                              )}
                            </button>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(staff)}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-zinc-200 bg-white text-zinc-700 text-[11px] font-semibold hover:border-zinc-400 cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>수정</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (editingId === staff.id) resetForm();
                                  onDeleteStaff(staff.id);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-red-200 bg-red-50 text-red-700 text-[11px] font-semibold hover:bg-red-100 cursor-pointer"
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
        </div>
      </div>
    </div>
  );
};
