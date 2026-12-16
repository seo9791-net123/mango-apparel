import React, { useState } from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { BusinessInfo } from '../types/store';

interface FooterProps {
  businessInfo: BusinessInfo;
  onOpenTerms: () => void;
  onOpenPrivacy: () => void;
  onNotifyCopy?: (message: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  businessInfo,
  onOpenTerms,
  onOpenPrivacy,
  onNotifyCopy,
}) => {
  const [copiedKakao, setCopiedKakao] = useState(false);

  const companyName = businessInfo.companyName.trim() || '망고의류 (MANGO APPAREL)';
  const ceoName = businessInfo.ceoName.trim() || '추후 기재 예정';
  const businessNumber = businessInfo.businessNumber.trim() || '추후 기재 예정';
  const mailOrderNumber = businessInfo.mailOrderNumber.trim() || '추후 기재 예정';
  const csHours = businessInfo.csHours.trim() || '평일 10:00 ~ 17:00 (주말/공휴일 휴무)';
  const csEmail = businessInfo.csEmail.trim();
  const kakaoId = businessInfo.kakaoChannelId.trim();
  const kakaoUrl = businessInfo.kakaoChannelUrl.trim();
  const hasSafeKakaoUrl =
    kakaoUrl.startsWith('https://') || kakaoUrl.startsWith('http://');

  const handleCopyKakao = async () => {
    if (!kakaoId) return;
    try {
      await navigator.clipboard.writeText(kakaoId);
      setCopiedKakao(true);
      onNotifyCopy?.(`카카오톡 채널 아이디(${kakaoId})가 복사되었습니다.`);
      window.setTimeout(() => setCopiedKakao(false), 2000);
    } catch {
      onNotifyCopy?.(`카카오톡 검색창에 "${kakaoId}"를 입력해 주세요.`);
    }
  };

  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* 좌측: 브랜드 정보 */}
          <div className="lg:col-span-4">
            <h3 className="text-lg font-bold text-white tracking-tight">
              {companyName}
            </h3>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              골프웨어부터 데일리 캐주얼까지, 합리적인 가격의 국내 도·소매 전문
              의류 스토어입니다. 꼼꼼한 검수와 빠른 국내 배송으로 보답합니다.
            </p>
            <p className="mt-3 text-xs text-zinc-500">
              도·소매 전문 의류 스토어 · 국내 물류센터 당일~익일 출고
            </p>
          </div>

          {/* 우측(상단으로 이동): 약관 링크 & 사업자·고객센터 정보 */}
          <div className="lg:col-span-8 space-y-3.5">
            <div className="flex items-center gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={onOpenTerms}
                className="text-zinc-200 hover:text-amber-400 transition-colors cursor-pointer"
              >
                이용약관
              </button>
              <span className="text-zinc-600">|</span>
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
              >
                개인정보처리방침
              </button>
            </div>

            <div className="p-4 rounded-xl bg-zinc-900/70 border border-zinc-800/80 text-[11px] sm:text-xs text-zinc-400 space-y-2 leading-relaxed">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  <strong className="text-zinc-300 font-semibold">상호명:</strong>{' '}
                  {companyName}
                </span>
                <span className="hidden sm:inline text-zinc-700">|</span>
                <span>
                  <strong className="text-zinc-300 font-semibold">대표자명:</strong>{' '}
                  {ceoName}
                </span>
                <span className="hidden sm:inline text-zinc-700">|</span>
                <span>
                  <strong className="text-zinc-300 font-semibold">사업자등록번호:</strong>{' '}
                  {businessNumber}
                </span>
                <span className="hidden sm:inline text-zinc-700">|</span>
                <span>
                  <strong className="text-zinc-300 font-semibold">통신판매업신고번호:</strong>{' '}
                  {mailOrderNumber}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1.5 border-t border-zinc-800/70">
                <span>
                  <strong className="text-amber-400 font-semibold">고객센터:</strong>{' '}
                  {csHours}
                </span>
                {csEmail && (
                  <span>
                    <strong className="text-zinc-300 font-semibold">이메일 문의:</strong>{' '}
                    <a
                      href={`mailto:${csEmail}`}
                      className="text-zinc-200 hover:text-amber-400 underline underline-offset-2"
                    >
                      {csEmail}
                    </a>
                  </span>
                )}
                {(kakaoId || hasSafeKakaoUrl) && (
                  <span className="inline-flex flex-wrap items-center gap-2">
                    <strong className="text-zinc-300 font-semibold">카카오톡 상담:</strong>
                    {hasSafeKakaoUrl && (
                      <a
                        href={kakaoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-zinc-950 font-semibold hover:bg-amber-300 transition-colors"
                      >
                        <span>채널 바로가기</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {kakaoId && (
                      <button
                        type="button"
                        onClick={handleCopyKakao}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-zinc-800 text-zinc-200 border border-zinc-700 hover:border-amber-400 transition-colors cursor-pointer"
                        title="카카오톡 채널 아이디 복사"
                      >
                        <span>{kakaoId}</span>
                        {copiedKakao ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-zinc-400" />
                        )}
                      </button>
                    )}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-7 pt-5 border-t border-zinc-800/80 flex justify-end text-xs">
          <p className="text-zinc-500">© 2026 {companyName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
