import React, { useEffect, useState } from 'react';
import { X, Shield, Loader2 } from 'lucide-react';
import { AdminSession, StaffAccount } from '../types/store';
import { hashPasswordClient } from '../utils/storeHelpers';

interface AdminAuthModalProps {
  isOpen: boolean;
  staffAccounts: StaffAccount[];
  onClose: () => void;
  onAdminLoginSuccess: (session: AdminSession) => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  staffAccounts,
  onClose,
  onAdminLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const cleanId = username.trim();

    try {
      if (cleanId === 'admin') {
        const response = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username: cleanId,
            password,
          }),
        });

        const data = await response.json();
        if (!response.ok || !data.authenticated) {
          setError(data.error || '관리자 아이디 또는 비밀번호가 올바르지 않습니다.');
          return;
        }

        setUsername('');
        setPassword('');
        onAdminLoginSuccess({
          username: 'admin',
          name: '최고관리자',
          position: '',
          role: 'ADMIN',
        });
        onClose();
        return;
      }

      const staff = staffAccounts.find(
        (s) => s.id.toLowerCase() === cleanId.toLowerCase()
      );
      if (!staff) {
        setError('관리자/직원 아이디 또는 비밀번호가 올바르지 않습니다.');
        return;
      }

      if (!staff.isActive) {
        setError('사용 중지된 직원 계정입니다. 최고관리자에게 문의해 주세요.');
        return;
      }

      const inputHash = await hashPasswordClient(password, staff.passwordSalt);
      if (inputHash !== staff.passwordHash) {
        setError('관리자/직원 아이디 또는 비밀번호가 올바르지 않습니다.');
        return;
      }

      setUsername('');
      setPassword('');
      onAdminLoginSuccess({
        username: staff.id,
        name: staff.name,
        position: staff.position,
        role: staff.role,
      });
      onClose();
    } catch {
      setError('인증 처리 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="관리자 및 직원 로그인"
    >
      <div
        className="w-full max-w-sm bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-950 text-white">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold">관리자 · 직원 통합 로그인</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="관리자 로그인 닫기"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-zinc-500 leading-relaxed">
            최고관리자 또는 부서별 직원 계정으로 로그인하면 권한에 맞는 ERP 메뉴가 활성화됩니다.
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              관리자 / 직원 아이디
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="예: admin, sales1, tax1"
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호 입력"
              className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-[11px] text-zinc-600 space-y-1">
            <p className="font-semibold text-zinc-800">샘플 직원 테스트 계정 안내</p>
            <p>· 영업/물류(홍길동 과장): <code className="font-mono bg-white px-1 rounded border border-zinc-200">sales1 / 1234</code></p>
            <p>· 세무/회계(김회계 대리): <code className="font-mono bg-white px-1 rounded border border-zinc-200">tax1 / 1234</code></p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-lg bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>인증 확인 중...</span>
              </>
            ) : (
              <span>ERP 대시보드 접속</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
