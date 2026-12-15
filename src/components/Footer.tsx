import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-zinc-950 text-zinc-300 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12">
          {/* 브랜드 정보 */}
          <div className="md:col-span-4">
            <h3 className="text-lg font-bold text-white tracking-tight">
              망고의류 (MANGO APPAREL)
            </h3>
            <p className="mt-2 text-xs text-zinc-400 leading-relaxed">
              해외 직구 프리미엄 골프웨어·데일리 의류 전문 스토어입니다. 해외
              직소싱 정품 검수 후 항공특송으로 한국까지 빠르게 전달합니다.
            </p>
            <p className="mt-4 text-xs text-zinc-500">
              고객센터: 평일 09:30 ~ 18:00 (KST) · 물류 거점: 해외 직구 물류센터
            </p>
          </div>

          {/* 해외 직구 직배송 안내 */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-bold text-amber-400 tracking-wide">
              해외 직구 직배송 안내
            </h4>
            <p className="mt-2.5 text-xs text-zinc-400 leading-relaxed">
              결제 확인 후 영업일 기준 1~2일 내 해외 직구 물류센터에서 출고되며,
              인천공항 통관 및 국내 택배 인계를 거쳐{' '}
              <strong className="text-zinc-200">영업일 기준 3~5일</strong> 내 수령하실
              수 있습니다. (15만 원 이상 무료배송)
            </p>
          </div>

          {/* 개인통관고유부호 안내 */}
          <div className="md:col-span-2">
            <h4 className="text-xs font-bold text-amber-400 tracking-wide">
              개인통관고유부호 안내
            </h4>
            <p className="mt-2.5 text-xs text-zinc-400 leading-relaxed">
              해외직구 세관 통관을 위해 수령인 명의의{' '}
              <strong className="text-zinc-200">P로 시작하는 13자리</strong>{' '}
              개인통관고유부호 입력이 필수입니다. 미화 $150(약 20만 원) 초과 주문 시
              관부가세가 부과될 수 있습니다.
            </p>
          </div>

          {/* 해외직구 교환/반품 규정 */}
          <div className="md:col-span-3">
            <h4 className="text-xs font-bold text-amber-400 tracking-wide">
              해외직구 교환/반품 규정
            </h4>
            <p className="mt-2.5 text-xs text-zinc-400 leading-relaxed">
              수령 후 7일 이내 미착용 및 택(TAG) 미제거 상태에 한해 접수가 가능합니다.
              제품 불량 및 오배송은 망고의류가 왕복 배송비를 전액 부담하며, 단순 변심 및
              사이즈 교환 시 왕복 국제 항공배송비(25,000원)가 부과됩니다.
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© 2026 망고의류 (MANGO APPAREL). All rights reserved.</p>
          <p>Overseas Direct Golf &amp; Daily Apparel Store</p>
        </div>
      </div>
    </footer>
  );
};
