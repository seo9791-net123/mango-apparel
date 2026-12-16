import React, { useEffect } from 'react';
import { X, FileText, ShieldCheck } from 'lucide-react';

interface LegalPolicyModalProps {
  isOpen: boolean;
  type: 'terms' | 'privacy';
  customTermsText?: string;
  customPrivacyText?: string;
  onClose: () => void;
}

export const LegalPolicyModal: React.FC<LegalPolicyModalProps> = ({
  isOpen,
  type,
  customTermsText,
  customPrivacyText,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isTerms = type === 'terms';
  const title = isTerms ? '망고의류 쇼핑몰 이용약관' : '망고의류 개인정보처리방침';

  const defaultTerms = `[망고의류 쇼핑몰 이용약관]

제1조 (목적)
본 약관은 망고의류(MANGO APPAREL)(이하 "회사")가 운영하는 국내 의류 도·소매 전문 쇼핑몰(이하 "몰")에서 제공하는 인터넷 관련 서비스(이하 "서비스")를 이용함에 있어 회사와 이용자의 권리·의무 및 책임사항을 규정함을 목적으로 합니다.

제2조 (정의)
1. "몰"이란 회사가 재화나 용역을 이용자에게 제공하기 위하여 컴퓨터 등 정보통신설비를 이용하여 재화 등을 거래할 수 있도록 설정한 가상의 영업장을 말하며, 아울러 사이버몰을 운영하는 사업자의 의미로도 사용합니다.
2. "이용자"란 "몰"에 접속하여 이 약관에 따라 "몰"이 제공하는 서비스를 받는 회원 및 비회원을 말합니다.
3. "회원"이라 함은 "몰"에 회원등록을 한 자로서, 지속적으로 "몰"이 제공하는 서비스를 이용할 수 있는 자를 말합니다.

제3조 (상품 공급 및 국내 배송 조건)
1. 본 쇼핑몰의 모든 상품은 국내 물류센터에서 꼼꼼한 검수 과정을 거친 후 국내 택배사(CJ대한통운 등)를 통해 발송됩니다.
2. 평일 오후 3시 이전 결제 확인된 주문 건은 당일 출고를 원칙으로 하며, 영업일 기준 1~3일 이내에 수령하실 수 있습니다. (도서·산간 지역 및 택배사 물량 증가 시 일부 지연될 수 있습니다.)
3. 기본 배송비는 3,000원이며, 최종 결제 금액 100,000원 이상 주문 시 무료배송이 적용됩니다.
4. 도·소매 대량 주문 및 사업자·단체 주문 건은 별도 협의를 통해 출고 일정 및 납품 단가가 적용될 수 있습니다.

제4조 (결제 및 주문 취소)
1. 이용자는 몰에서 제공하는 계좌이체, 카드결제 등 지정된 결제 수단을 통해 상품 대금을 결제할 수 있습니다.
2. 주문 상태가 '상품 준비 중' 이전 단계일 경우 즉시 주문 취소가 가능하며, 이미 택배사로 출고된 이후에는 반품 절차에 따라 처리됩니다.

제5조 (청약철회 및 교환·반품 규정)
1. 상품 수령 후 7일 이내에 미착용 및 택(TAG) 미제거, 원포장 보존 상태인 경우에 한해 교환 및 반품 접수가 가능합니다.
2. 단순 변심 또는 사이즈 교환 시 국내 왕복 택배비(6,000원)가 부과됩니다. (초도 무료배송 건 반품 시 동일하게 6,000원 적용)
3. 상품 불량 및 오배송의 경우 회사가 왕복 배송비를 전액 부담합니다.

제6조 (관할법원)
회사와 이용자간 발생한 분쟁에 관한 소송은 민사소송법상의 관할법원에 제소합니다.`;

  const defaultPrivacy = `[망고의류 개인정보처리방침]

제1조 (개인정보 수집 항목)
회사는 회원가입, 원활한 고객상담, 도·소매 주문 처리 및 국내 배송을 위해 아래와 같은 개인정보를 수집합니다.
1. 필수 수집 항목: 이름(또는 상호명), 아이디, 비밀번호, 휴대폰 번호, 대한민국 배송지 주소
2. 선택 수집 항목: 도·소매 거래 및 세금계산서 발행을 위한 사업자 정보(고객 요청 시)
3. 자동 수집 항목: 접속 IP 주소, 쿠키, 서비스 이용 기록, 방문 일시

제2조 (개인정보의 수집 및 이용 목적)
1. 회원 관리: 회원제 서비스 이용에 따른 본인 확인, 개인식별, 부정이용 방지, 고지사항 전달
2. 주문 처리 및 국내 배송: 주문 확인, 물류센터 출고, 국내 택배사 배송 및 배송 추적 안내
3. 도·소매 정산 및 세무 증빙: 현금영수증·세금계산서 발행 및 대금 정산 처리
4. 고객 상담 및 분쟁 처리: 상품 문의(Q&A) 답변, 교환·반품 처리, 환불 진행

제3조 (개인정보의 보유 및 이용 기간)
원칙적으로 개인정보 수집 및 이용 목적이 달성된 후에는 해당 정보를 지체 없이 파기합니다. 단, 관계 법령의 규정에 의하여 보존할 필요가 있는 경우 회사는 아래와 같이 관계 법령에서 정한 일정 기간 동안 회원 정보를 보관합니다.
1. 계약 또는 청약철회 등에 관한 기록: 5년 (전자상거래 등에서의 소비자보호에 관한 법률)
2. 대금 결제 및 재화 등의 공급에 관한 기록: 5년 (전자상거래법)
3. 소비자의 불만 또는 분쟁 처리에 관한 기록: 3년 (전자상거래법)

제4조 (개인정보의 제3자 제공)
회사는 이용자의 개인정보를 원칙적으로 외부에 공개하지 않습니다. 다만, 원활한 상품 배송을 위해 아래와 같이 최소한의 정보가 제공됩니다.
1. 제공받는 자: 국내 택배사(CJ대한통운, 한진택배, 롯데택배, 우체국택배, 로젠택배 등) 및 물류 대행 파트너
2. 제공 목적: 주문 상품의 국내 택배 발송, 배송 추적 및 수령인 안내
3. 제공하는 항목: 수령인 성명, 휴대폰 번호, 배송지 주소`;

  const contentText = isTerms
    ? (customTermsText?.trim() || defaultTerms)
    : (customPrivacyText?.trim() || defaultPrivacy);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full max-w-3xl bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 헤더 */}
        <div className="px-6 py-4 bg-zinc-950 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {isTerms ? (
              <FileText className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <h3 className="text-sm font-bold truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="약관 팝업 닫기"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 (스크롤 영역) */}
        <div className="p-6 overflow-y-auto overscroll-contain flex-1 bg-zinc-50/50">
          <div className="bg-white p-6 rounded-xl border border-zinc-200 shadow-xs">
            <pre className="whitespace-pre-wrap font-sans text-xs text-zinc-800 leading-relaxed">
              {contentText}
            </pre>
          </div>
        </div>

        {/* 하단 확인 버튼 */}
        <div className="px-6 py-4 bg-white border-t border-zinc-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-bold hover:bg-zinc-800 cursor-pointer transition-colors"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};
