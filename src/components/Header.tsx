import React from 'react';
import {
  ShoppingBag,
  User,
  LogOut,
  Shield,
  LayoutDashboard,
} from 'lucide-react';
import {
  AdminSession,
  ProductCategory,
  PublicMemberSession,
} from '../types/store';
import { getRoleBadgeInfo } from './admin/StaffManagementTab';

export const CATEGORIES: ProductCategory[] = [
  '전체상품',
  '남성 골프웨어',
  '여성 골프웨어',
  '남성 일반의류',
  '여성 일반의류',
  '잡화 악세서리',
];

interface HeaderProps {
  selectedCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  isQnaOpen: boolean;
  onOpenQna: () => void;
  cartCount: number;
  onOpenCart: () => void;
  currentMember: PublicMemberSession | null;
  isAdmin: boolean;
  adminSession: AdminSession | null;
  onOpenMemberAuth: () => void;
  onOpenAdminAuth: () => void;
  onOpenAdminDashboard: () => void;
  onLogout: () => void;
}

function MangoMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="w-7 h-7 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M17.5 6.5C19.8 3.8 23.6 3.5 25.5 5.2C23.4 7.3 20.6 7.8 17.5 6.5Z"
        fill="#18181B"
      />
      <path
        d="M16.2 7.5C22.4 7.5 26 11.4 25.2 17.8C24.4 23.8 19.6 28 13.8 28C8.6 28 6 24.4 6.6 19.6C7.3 13.8 10.6 7.5 16.2 7.5Z"
        fill="url(#mangoGrad)"
      />
      <path
        d="M16.2 7.5C15.2 5.4 15.8 3.6 17.4 2.5"
        stroke="#18181B"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="mangoGrad" x1="8" y1="8" x2="24" y2="27" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FBBF24" />
          <stop offset="0.55" stopColor="#F59E0B" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export const Header: React.FC<HeaderProps> = ({
  selectedCategory,
  onSelectCategory,
  isQnaOpen,
  onOpenQna,
  cartCount,
  onOpenCart,
  currentMember,
  isAdmin,
  adminSession,
  onOpenMemberAuth,
  onOpenAdminAuth,
  onOpenAdminDashboard,
  onLogout,
}) => {
  const roleBadge = adminSession ? getRoleBadgeInfo(adminSession.role) : null;
  const fullRoleLabel = adminSession
    ? adminSession.role === 'ADMIN' && adminSession.username === 'admin'
      ? '[최고관리자]'
      : `[${adminSession.name}${
          adminSession.position ? ` ${adminSession.position}` : ''
        } (${roleBadge?.shortLabel || ''})]`
    : '[최고관리자]';
  const compactRoleLabel = adminSession
    ? adminSession.role === 'ADMIN' && adminSession.username === 'admin'
      ? '[최고관리자]'
      : `[${adminSession.name}·${roleBadge?.shortLabel || ''}]`
    : '[최고관리자]';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      {/* 상단 슬림 공지 배너 */}
      <div className="bg-zinc-950 text-white px-4 py-1.5 text-center text-xs tracking-wide">
        <p className="truncate">
          국내 의류 도·소매 전문 스토어 · 평일 오후 3시 이전 주문 당일 출고
        </p>
      </div>

      {/* 메인 네비게이션 */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-2 sm:gap-6 h-14 sm:h-16">
          {/* 좌측 브랜드 로고 */}
          <button
            type="button"
            onClick={() => onSelectCategory('전체상품')}
            className="flex items-center gap-2 text-left shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 rounded-md"
          >
            <div className="w-6 h-6 sm:w-7 sm:h-7 shrink-0">
              <MangoMark />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-base sm:text-lg font-bold tracking-tight text-zinc-950 whitespace-nowrap">
                망고의류
              </span>
              <span className="hidden sm:inline text-[10px] font-medium tracking-wider text-zinc-500 whitespace-nowrap mt-0.5">
                MANGO APPAREL · WHOLESALE &amp; RETAIL
              </span>
            </div>
          </button>

          {/* 중앙 카테고리 메뉴 (데스크탑) */}
          <nav
            aria-label="상품 카테고리"
            className="hidden xl:flex items-center gap-4"
          >
            {CATEGORIES.map((category) => {
              const isActive = !isQnaOpen && selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => onSelectCategory(category)}
                  className={`relative py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                    isActive
                      ? 'text-zinc-950 font-semibold'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {category}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-amber-500" />
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenQna}
              className={`relative py-2 text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-500 ${
                isQnaOpen
                  ? 'text-zinc-950 font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              상품 문의(Q&amp;A)
              {isQnaOpen && (
                <span className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-amber-500" />
              )}
            </button>
          </nav>

          {/* 우측 기능 버튼 (AI 추천 제거 완료) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label="장바구니 열기"
              className="relative inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold text-zinc-800 bg-zinc-100 hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">장바구니</span>
              <span className="inline-flex items-center justify-center min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 rounded-full bg-zinc-950 text-white text-[10px] font-bold tabular-nums">
                {cartCount}
              </span>
            </button>

            {isAdmin ? (
              <>
                <span
                  title={fullRoleLabel}
                  className={`inline-flex items-center px-1.5 py-1 sm:px-2.5 sm:py-1.5 rounded-lg border text-[10px] sm:text-xs font-bold whitespace-nowrap max-w-[96px] sm:max-w-none truncate ${
                    roleBadge?.className || 'bg-zinc-950 text-amber-300 border-zinc-800'
                  }`}
                >
                  <span className="hidden sm:inline">{fullRoleLabel}</span>
                  <span className="sm:hidden truncate">{compactRoleLabel}</span>
                </span>
                <button
                  type="button"
                  onClick={onOpenAdminDashboard}
                  className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold bg-zinc-950 text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">관리자 대시보드</span>
                  <span className="sm:hidden">관리</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium text-zinc-600 border border-zinc-200 hover:border-zinc-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>로그아웃</span>
                </button>
              </>
            ) : currentMember ? (
              <>
                <span className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold text-zinc-950 bg-zinc-50 border border-zinc-200 whitespace-nowrap shrink-0">
                  <User className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{currentMember.name}님</span>
                </span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-medium text-zinc-600 border border-zinc-200 hover:border-zinc-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 shrink-0" />
                  <span>로그아웃</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenMemberAuth}
                  className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold text-zinc-800 border border-zinc-200 hover:border-zinc-400 hover:text-zinc-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">로그인 / 회원가입</span>
                  <span className="sm:hidden">로그인</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAdminAuth}
                  className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-xs font-semibold text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>관리자</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* 모바일/태블릿 가로 스크롤 카테고리 */}
        <nav
          aria-label="하위 상품 카테고리"
          className="flex xl:hidden items-center gap-5 overflow-x-auto pb-2.5 pt-0.5 border-t border-zinc-100"
        >
          {CATEGORIES.map((category) => {
            const isActive = !isQnaOpen && selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className={`py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
                  isActive
                    ? 'border-amber-500 text-zinc-950 font-semibold'
                    : 'border-transparent text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {category}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenQna}
            className={`py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer border-b-2 transition-colors ${
              isQnaOpen
                ? 'border-amber-500 text-zinc-950 font-semibold'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            상품 문의(Q&amp;A)
          </button>
        </nav>
      </div>
    </header>
  );
};
