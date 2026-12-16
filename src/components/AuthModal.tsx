import React, { useEffect, useState } from 'react';
import { X, UserCheck, UserPlus } from 'lucide-react';
import { MemberAccount, PublicMemberSession } from '../types/store';
import {
  generateRandomSalt,
  getTodayDateKey,
  hashPasswordClient,
} from '../utils/storeHelpers';

interface AuthModalProps {
  isOpen: boolean;
  members: MemberAccount[];
  onClose: () => void;
  onLoginSuccess: (member: PublicMemberSession) => void;
  onRegisterMember: (newMember: MemberAccount) => void;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  members,
  onClose,
  onLoginSuccess,
  onRegisterMember,
  onOpenTerms,
  onOpenPrivacy,
}) => {
  const [tab, setTab] = useState<'login' | 'signup'>('login');

  // 로그인 상태
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // 회원가입 상태
  const [signupId, setSignupId] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupName, setSignupName] = useState('');
  const [signupPhone, setSignupPhone] = useState('');
  const [signupTermsAgreed, setSignupTermsAgreed] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedId = loginId.trim();
    if (!trimmedId || !loginPassword) {
      setError('아이디와 비밀번호를 모두 입력해 주세요.');
      return;
    }

    if (trimmedId.toLowerCase() === 'admin') {
      setError("관리자 계정은 상단 우측 '관리자' 버튼을 통해 로그인해 주세요.");
      return;
    }

    setSubmitting(true);
    try {
      const account = members.find((m) => m.id === trimmedId);
      if (!account) {
        setError('등록되지 않은 아이디이거나 비밀번호가 일치하지 않습니다.');
        return;
      }

      const candidateHash = await hashPasswordClient(
        loginPassword,
        account.passwordSalt
      );
      if (candidateHash !== account.passwordHash) {
        setError('등록되지 않은 아이디이거나 비밀번호가 일치하지 않습니다.');
        return;
      }

      if ((account.grade || '일반') === '이용정지') {
        setError('이용이 정지된 계정입니다. 고객센터로 문의해 주세요.');
        return;
      }

      onLoginSuccess({
        id: account.id,
        name: account.name,
        phone: account.phone,
      });
      setLoginId('');
      setLoginPassword('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanId = signupId.trim();
    const cleanName = signupName.trim();
    const cleanPhone = signupPhone.trim();

    if (cleanId.length < 3) {
      setError('아이디는 3자 이상 입력해 주세요.');
      return;
    }
    if (cleanId.toLowerCase() === 'admin') {
      setError("'admin' 아이디는 시스템 예약 계정으로 사용할 수 없습니다.");
      return;
    }
    if (members.some((m) => m.id.toLowerCase() === cleanId.toLowerCase())) {
      setError('이미 사용 중인 아이디입니다. 다른 아이디를 입력해 주세요.');
      return;
    }
    if (signupPassword.length < 4) {
      setError('비밀번호는 4자 이상 입력해 주세요.');
      return;
    }
    if (!cleanName) {
      setError('이름을 입력해 주세요.');
      return;
    }
    const phoneDigits = cleanPhone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      setError('올바른 휴대폰 번호(10~11자리)를 입력해 주세요.');
      return;
    }
    if (!signupTermsAgreed) {
      setError('이용약관 및 개인정보처리방침에 동의해 주세요.');
      return;
    }

    setSubmitting(true);
    try {
      const salt = generateRandomSalt();
      const passwordHash = await hashPasswordClient(signupPassword, salt);
      const newMember: MemberAccount = {
        id: cleanId,
        passwordSalt: salt,
        passwordHash,
        name: cleanName,
        phone: cleanPhone,
        createdAt: new Date().toLocaleString('ko-KR'),
        createdDateKey: getTodayDateKey(),
        grade: '일반',
        adminMemo: '',
      };

      onRegisterMember(newMember);
      onLoginSuccess({
        id: newMember.id,
        name: newMember.name,
        phone: newMember.phone,
      });

      setSignupId('');
      setSignupPassword('');
      setSignupName('');
      setSignupPhone('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="일반 회원 로그인 및 회원가입"
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-950">
              망고의류 회원 서비스
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              로그인 시 주문서 수령인 정보와 연락처가 자동 입력됩니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="회원 모달 닫기"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 탭 */}
        <div className="px-6 pt-3 border-b border-zinc-200 flex gap-6 bg-zinc-50/60">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'login'
                ? 'border-amber-500 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            로그인
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setError(null);
            }}
            className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
              tab === 'signup'
                ? 'border-amber-500 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            회원가입
          </button>
        </div>

        <div className="p-6 overflow-y-auto overscroll-contain">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  아이디
                </label>
                <input
                  type="text"
                  required
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  placeholder="회원 아이디 입력"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  비밀번호
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="비밀번호 입력"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-amber-400" />
                <span>로그인하기</span>
              </button>
              <p className="text-center text-xs text-zinc-500">
                아직 회원이 아니신가요?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setTab('signup');
                    setError(null);
                  }}
                  className="font-semibold text-amber-700 hover:underline cursor-pointer"
                >
                  간편 회원가입
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  아이디 *
                </label>
                <input
                  type="text"
                  required
                  value={signupId}
                  onChange={(e) => setSignupId(e.target.value)}
                  placeholder="영문/숫자 3자 이상"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  비밀번호 *
                </label>
                <input
                  type="password"
                  required
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  placeholder="4자 이상 입력"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  이름 *
                </label>
                <input
                  type="text"
                  required
                  value={signupName}
                  onChange={(e) => setSignupName(e.target.value)}
                  placeholder="홍길동"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  휴대폰 번호 *
                </label>
                <input
                  type="tel"
                  required
                  value={signupPhone}
                  onChange={(e) => setSignupPhone(e.target.value)}
                  placeholder="010-1234-5678"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2">
                <label className="flex items-start gap-2.5 text-xs text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={signupTermsAgreed}
                    onChange={(e) => setSignupTermsAgreed(e.target.checked)}
                    className="mt-0.5 accent-zinc-950 cursor-pointer"
                  />
                  <span className="leading-relaxed">
                    <strong className="text-zinc-950">[필수]</strong> 이용약관 및 개인정보 수집·이용에 동의합니다.
                  </span>
                </label>
                <div className="flex items-center gap-3 pl-5 text-[11px]">
                  <button
                    type="button"
                    onClick={onOpenTerms}
                    className="text-amber-700 hover:underline font-semibold cursor-pointer"
                  >
                    [이용약관 보기]
                  </button>
                  <span className="text-zinc-300">|</span>
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="text-amber-700 hover:underline font-semibold cursor-pointer"
                  >
                    [개인정보처리방침 보기]
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-amber-500 text-zinc-950 text-sm font-bold hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer mt-2"
              >
                <UserPlus className="w-4 h-4" />
                <span>회원가입 및 즉시 로그인</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
