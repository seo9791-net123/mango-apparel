import React, { useEffect, useState } from 'react';
import {
  X,
  Minus,
  Plus,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ArrowLeft,
  CreditCard,
  Landmark,
  ShoppingBag,
} from 'lucide-react';
import {
  CartItem,
  EasyPayProvider,
  OrderRecord,
  PaymentMethod,
  PublicMemberSession,
} from '../types/store';
import { ProductVisual } from './ProductVisual';

const FREE_SHIPPING_THRESHOLD = 150000;
const OVERSEAS_SHIPPING_FEE = 9000;
const CUSTOMS_LIMIT_KRW = 200000;

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  initialStep?: 'cart' | 'checkout';
  items: CartItem[];
  currentMember: PublicMemberSession | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onOrderCompleted: (order: OrderRecord) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  isOpen,
  initialStep = 'cart',
  items,
  currentMember,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCompleted,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'complete'>(initialStep);

  // 주문서 폼 상태
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [customsCode, setCustomsCode] = useState('');
  const [memo, setMemo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [depositorName, setDepositorName] = useState('');
  const [easyPayProvider, setEasyPayProvider] = useState<EasyPayProvider>('카카오페이');
  const [formError, setFormError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(initialStep);
      setFormError(null);
      setCompletedOrder(null);
      if (currentMember) {
        setRecipientName((prev) => prev || currentMember.name);
        setPhone((prev) => prev || currentMember.phone);
        setCustomsCode((prev) => prev || currentMember.customsCode || '');
      }
    }
  }, [isOpen, initialStep, currentMember]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingFee =
    items.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : OVERSEAS_SHIPPING_FEE;
  const totalAmount = subtotal + shippingFee;
  const exceedsCustomsLimit = subtotal > CUSTOMS_LIMIT_KRW;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const isCustomsCodeValid = /^P\d{12}$/.test(customsCode.trim().toUpperCase());

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!recipientName.trim()) {
      setFormError('수령인 성함을 입력해 주세요.');
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 11) {
      setFormError('올바른 휴대폰 번호(10~11자리)를 입력해 주세요.');
      return;
    }

    if (!address.trim() || address.trim().length < 6) {
      setFormError('한국 도로명 주소와 상세 주소를 정확히 입력해 주세요.');
      return;
    }

    const normalizedCustomsCode = customsCode.trim().toUpperCase();
    if (!/^P\d{12}$/.test(normalizedCustomsCode)) {
      setFormError(
        '개인통관고유부호는 영문 대문자 P로 시작하는 총 13자리(P + 숫자 12자리)여야 합니다.'
      );
      return;
    }

    if (paymentMethod === 'bank_transfer' && !depositorName.trim()) {
      setFormError('무통장입금 확인을 위해 입금자명을 입력해 주세요.');
      return;
    }

    const now = new Date();
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const randomSuffix = String(Math.floor(1000 + Math.random() * 9000));
    const orderNumber = `MG-${datePart}-${randomSuffix}`;

    const order: OrderRecord = {
      orderNumber,
      createdAt: now.toLocaleString('ko-KR'),
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      customsCode: normalizedCustomsCode,
      memo: memo.trim(),
      paymentMethod,
      depositorName: paymentMethod === 'bank_transfer' ? depositorName.trim() : undefined,
      easyPayProvider: paymentMethod === 'easy_pay' ? easyPayProvider : undefined,
      items: [...items],
      subtotal,
      shippingFee,
      totalAmount,
      exceedsCustomsLimit,
      status: paymentMethod === 'easy_pay' ? '결제완료(출고준비)' : '입금대기',
      courier: 'CJ대한통운',
      trackingNumber: '',
      stockDeducted: false,
      paymentRecorded: false,
    };

    setCompletedOrder(order);
    onOrderCompleted(order);
    onClearCart();
    setStep('complete');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-xs overscroll-contain"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="장바구니 및 해외직구 주문서"
    >
      <div
        className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col border-l border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 드로어 상단 헤더 */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="장바구니로 돌아가기"
                className="p-1.5 -ml-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="text-base font-bold text-zinc-950">
              {step === 'cart' && `장바구니 (${items.reduce((s, i) => s + i.quantity, 0)})`}
              {step === 'checkout' && '해외직구 주문서 작성'}
              {step === 'complete' && '주문 접수 완료'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="창 닫기"
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-950 hover:bg-zinc-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 영역 */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
          {/* 관부가세 자동 알림 (20만원 초과 시 자동 노출) */}
          {step !== 'complete' && exceedsCustomsLimit && (
            <div className="mb-5 p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                <p className="font-bold">관부가세 발생 가능 안내</p>
                <p className="mt-0.5 text-amber-900">
                  해외직구 목록통관 한도($150) 초과로 한국 세관 통관 시 관부가세가 발생할 수 있습니다.
                </p>
              </div>
            </div>
          )}

          {/* STEP 1: 장바구니 */}
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-20 text-center">
                  <div className="w-12 h-12 rounded-full bg-zinc-100 mx-auto flex items-center justify-center text-zinc-400">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <p className="mt-4 text-sm font-medium text-zinc-700">
                    장바구니에 담긴 상품이 없습니다.
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    해외 직구 골프웨어와 데일리 의류를 담아보세요.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                  >
                    상품 둘러보기
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 무료배송 진행 안내 */}
                  <div className="p-3.5 rounded-lg bg-zinc-50 border border-zinc-200 text-xs text-zinc-700">
                    {remainingForFreeShipping === 0 ? (
                      <span className="font-semibold text-zinc-950">
                        15만 원 이상 무료 항공특송 배송 혜택이 적용되었습니다.
                      </span>
                    ) : (
                      <span className="tabular-nums">
                        <strong className="text-amber-700">
                          {remainingForFreeShipping.toLocaleString('ko-KR')}원
                        </strong>{' '}
                        더 담으시면 해외 항공특송 배송비(9,000원)가 무료입니다.
                      </span>
                    )}
                  </div>

                  {/* 상품 목록 */}
                  <ul className="divide-y divide-zinc-200">
                    {items.map((item) => (
                      <li key={item.key} className="py-4 flex gap-4">
                        <div className="w-20 h-20 rounded-lg overflow-hidden bg-zinc-100 shrink-0 border border-zinc-200">
                          <ProductVisual
                            imageUrl={item.imageUrl}
                            alt={item.name}
                            variant={item.illustrationVariant}
                            category={item.category}
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-semibold text-zinc-950 line-clamp-1">
                                {item.name}
                              </h3>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.key)}
                                aria-label={`${item.name} 삭제`}
                                className="text-zinc-400 hover:text-red-600 p-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <p className="mt-0.5 text-xs text-zinc-500">
                              사이즈 {item.size} · 색상 {item.color}
                            </p>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <div className="inline-flex items-center border border-zinc-200 rounded-md">
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, -1)}
                                aria-label="수량 감소"
                                className="px-2 py-1 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="px-2.5 text-xs font-semibold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUpdateQty(item.key, 1)}
                                aria-label="수량 증가"
                                className="px-2 py-1 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="text-sm font-bold text-zinc-950 tabular-nums">
                              {(item.price * item.quantity).toLocaleString('ko-KR')}원
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}

          {/* STEP 2: 해외직구 주문서 폼 */}
          {step === 'checkout' && (
            <form id="mango-checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-5">
              {formError && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
                  {formError}
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-zinc-950 mb-3">
                  수령인 및 한국 통관 정보
                </h3>
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      수령인 성함 *
                    </label>
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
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
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="010-1234-5678"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      한국 도로명 주소 (상세주소 포함) *
                    </label>
                    <input
                      type="text"
                      required
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="서울특별시 강남구 테헤란로 123, 101동 1004호"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-zinc-700">
                        개인통관고유부호 (P로 시작 13자리) *
                      </label>
                      {customsCode.length > 0 && (
                        <span
                          className={`text-[11px] font-medium ${
                            isCustomsCodeValid ? 'text-emerald-700' : 'text-red-600'
                          }`}
                        >
                          {isCustomsCodeValid
                            ? '올바른 형식입니다'
                            : 'P + 숫자 12자리를 입력해 주세요'}
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      required
                      maxLength={13}
                      value={customsCode}
                      onChange={(e) => setCustomsCode(e.target.value.toUpperCase())}
                      placeholder="P123456789012"
                      className={`w-full px-3.5 py-2.5 rounded-lg border text-sm font-mono uppercase focus:outline-none ${
                        customsCode.length > 0 && !isCustomsCodeValid
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-zinc-300 focus:border-amber-500'
                      }`}
                    />
                    <p className="mt-1 text-[11px] text-zinc-500">
                      수령인 성함 및 휴대폰 번호와 일치하는 관세청 개인통관고유부호를 입력해 주세요.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">
                      배송 요청사항
                    </label>
                    <input
                      type="text"
                      value={memo}
                      onChange={(e) => setMemo(e.target.value)}
                      placeholder="예: 부재 시 문 앞에 놓아주세요"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* 결제 수단 선택 */}
              <div className="pt-4 border-t border-zinc-200">
                <h3 className="text-sm font-bold text-zinc-950 mb-3">결제 수단</h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bank_transfer')}
                    className={`flex items-center justify-center gap-2 py-3 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      paymentMethod === 'bank_transfer'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <Landmark className="w-4 h-4" />
                    <span>한국 계좌이체</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('easy_pay')}
                    className={`flex items-center justify-center gap-2 py-3 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                      paymentMethod === 'easy_pay'
                        ? 'bg-zinc-950 text-white border-zinc-950'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    <CreditCard className="w-4 h-4" />
                    <span>간편결제</span>
                  </button>
                </div>

                {paymentMethod === 'bank_transfer' ? (
                  <div className="mt-3 p-4 rounded-xl bg-zinc-50 border border-zinc-200 space-y-3">
                    <div className="text-xs text-zinc-700 space-y-1">
                      <p className="font-semibold text-zinc-950">무통장입금 계좌 안내</p>
                      <p className="font-mono text-zinc-900">
                        국민은행 123401-04-567890
                      </p>
                      <p>예금주: 망고의류 (MANGO APPAREL)</p>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 mb-1">
                        입금자명 *
                      </label>
                      <input
                        type="text"
                        required
                        value={depositorName}
                        onChange={(e) => setDepositorName(e.target.value)}
                        placeholder="실제 입금하실 성함"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 p-4 rounded-xl bg-zinc-50 border border-zinc-200">
                    <p className="text-xs font-semibold text-zinc-900 mb-2.5">
                      간편결제 수단 선택
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {(['카카오페이', '네이버페이', '토스페이'] as EasyPayProvider[]).map(
                        (provider) => (
                          <button
                            key={provider}
                            type="button"
                            onClick={() => setEasyPayProvider(provider)}
                            className={`py-2.5 px-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                              easyPayProvider === provider
                                ? 'bg-amber-500 text-zinc-950 border-amber-500'
                                : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                            }`}
                          >
                            {provider}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            </form>
          )}

          {/* STEP 3: 주문 완료 화면 */}
          {step === 'complete' && completedOrder && (
            <div className="py-4 space-y-6">
              <div className="text-center py-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 mx-auto flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="mt-3 text-xl font-bold text-zinc-950">
                  주문이 정상적으로 접수되었습니다
                </h3>
                <p className="mt-1 text-xs text-zinc-500">
                  해외 직구 물류센터에서 검수 후 항공특송으로 3~5일 내 발송됩니다.
                </p>
                <div className="mt-4 inline-block px-4 py-2 rounded-lg bg-zinc-100 border border-zinc-200">
                  <span className="text-xs text-zinc-500 mr-2">주문번호</span>
                  <span className="text-sm font-mono font-bold text-zinc-950">
                    {completedOrder.orderNumber}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-zinc-500">수령인</span>
                  <span className="font-semibold text-zinc-900">
                    {completedOrder.recipientName} ({completedOrder.phone})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">개인통관고유부호</span>
                  <span className="font-mono font-semibold text-zinc-900">
                    {completedOrder.customsCode}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-zinc-500 shrink-0">배송지</span>
                  <span className="text-right font-medium text-zinc-900">
                    {completedOrder.address}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">결제 수단</span>
                  <span className="font-semibold text-zinc-900">
                    {completedOrder.paymentMethod === 'bank_transfer'
                      ? `한국 계좌이체 (입금자: ${completedOrder.depositorName})`
                      : `간편결제 (${completedOrder.easyPayProvider})`}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-zinc-200 flex justify-between text-sm font-bold text-zinc-950 tabular-nums">
                  <span>총 결제 금액</span>
                  <span>{completedOrder.totalAmount.toLocaleString('ko-KR')}원</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-zinc-700">주문 상품 내역</p>
                <ul className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl px-4">
                  {completedOrder.items.map((item) => (
                    <li key={item.key} className="py-3 flex justify-between text-xs gap-3">
                      <div>
                        <p className="font-semibold text-zinc-900">{item.name}</p>
                        <p className="text-zinc-500 mt-0.5">
                          {item.size} / {item.color} · {item.quantity}개
                        </p>
                      </div>
                      <span className="font-bold text-zinc-950 tabular-nums shrink-0">
                        {(item.price * item.quantity).toLocaleString('ko-KR')}원
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 rounded-lg bg-zinc-950 text-white text-sm font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                쇼핑 계속하기
              </button>
            </div>
          )}
        </div>

        {/* 하단 결제 금액 요약 & 버튼 */}
        {step !== 'complete' && items.length > 0 && (
          <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50/80 space-y-3">
            <div className="space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-zinc-600">
                <span>총 상품 금액</span>
                <span>{subtotal.toLocaleString('ko-KR')}원</span>
              </div>
              <div className="flex justify-between text-zinc-600">
                <span>해외 항공특송 배송비 (15만 원 이상 무료)</span>
                <span>
                  {shippingFee === 0
                    ? '무료배송'
                    : `${shippingFee.toLocaleString('ko-KR')}원`}
                </span>
              </div>
              <div className="pt-2 border-t border-zinc-200 flex justify-between text-base font-bold text-zinc-950">
                <span>총 결제 금액</span>
                <span className="text-amber-700">
                  {totalAmount.toLocaleString('ko-KR')}원
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 rounded-lg bg-amber-500 text-zinc-950 text-sm font-bold hover:bg-amber-400 transition-colors cursor-pointer"
              >
                해외직구 주문하기 ({totalAmount.toLocaleString('ko-KR')}원)
              </button>
            ) : (
              <button
                type="submit"
                form="mango-checkout-form"
                className="w-full py-3.5 rounded-lg bg-zinc-950 text-white text-sm font-bold hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                {totalAmount.toLocaleString('ko-KR')}원 결제 및 주문 완료
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
