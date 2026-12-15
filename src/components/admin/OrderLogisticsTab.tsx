import React, { useMemo, useState } from 'react';
import {
  Plus,
  RotateCcw,
  Save,
  Truck,
  X,
  Check,
} from 'lucide-react';
import {
  OrderRecord,
  OrderReturnInfo,
  OrderStatus,
  Product,
  ReturnReason,
} from '../../types/store';

interface OrderLogisticsTabProps {
  products: Product[];
  orders: OrderRecord[];
  onUpdateOrderStatus: (orderNumber: string, newStatus: OrderStatus) => void;
  onSaveTracking: (
    orderNumber: string,
    courier: string,
    trackingNumber: string
  ) => void;
  onProcessReturn: (orderNumber: string, returnInfo: OrderReturnInfo) => void;
  onAddManualOrder: (order: OrderRecord) => void;
}

const ALL_STATUSES: OrderStatus[] = [
  '입금대기',
  '결제완료(출고준비)',
  '해외직구 출고(항공특송)',
  '배송완료',
  '반품요청',
  '반품/환불완료',
];

const COURIER_OPTIONS = [
  'CJ대한통운',
  '한진택배',
  '우체국EMS',
  '롯데택배',
  'DHL항공특송',
];

const ROUND_TRIP_SHIPPING_FEE = 25000;

export const OrderLogisticsTab: React.FC<OrderLogisticsTabProps> = ({
  products,
  orders,
  onUpdateOrderStatus,
  onSaveTracking,
  onProcessReturn,
  onAddManualOrder,
}) => {
  const [statusFilter, setStatusFilter] = useState<'전체' | OrderStatus>('전체');
  const [searchQuery, setSearchQuery] = useState('');

  // 행별 운송장 편집 임시 상태
  const [trackingDrafts, setTrackingDrafts] = useState<
    Record<string, { courier: string; trackingNumber: string; saved?: boolean }>
  >({});

  // 반품/교환 처리 모달
  const [returnTarget, setReturnTarget] = useState<OrderRecord | null>(null);
  const [returnReason, setReturnReason] = useState<ReturnReason>('단순변심');
  const [deductRoundTripFee, setDeductRoundTripFee] = useState(true);
  const [restoreStock, setRestoreStock] = useState(true);
  const [returnNote, setReturnNote] = useState('');

  // 수기 주문 등록 모달
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualPhone, setManualPhone] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [manualCustoms, setManualCustoms] = useState('');
  const [manualProductId, setManualProductId] = useState(products[0]?.id || '');
  const [manualSize, setManualSize] = useState(products[0]?.sizes[0] || '100');
  const [manualColor, setManualColor] = useState(
    products[0]?.colors[0] || '기본'
  );
  const [manualQty, setManualQty] = useState('1');
  const [manualStatus, setManualStatus] =
    useState<OrderStatus>('결제완료(출고준비)');
  const [manualError, setManualError] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== '전체' && o.status !== statusFilter) return false;
      if (
        q &&
        !o.orderNumber.toLowerCase().includes(q) &&
        !o.recipientName.toLowerCase().includes(q) &&
        !o.customsCode.toLowerCase().includes(q) &&
        !o.trackingNumber.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, statusFilter, searchQuery]);

  const getDraft = (order: OrderRecord) => {
    return (
      trackingDrafts[order.orderNumber] || {
        courier: order.courier || 'CJ대한통운',
        trackingNumber: order.trackingNumber || '',
      }
    );
  };

  const updateDraft = (
    orderNumber: string,
    patch: Partial<{ courier: string; trackingNumber: string; saved?: boolean }>,
    fallback: OrderRecord
  ) => {
    setTrackingDrafts((prev) => ({
      ...prev,
      [orderNumber]: {
        courier: prev[orderNumber]?.courier ?? (fallback.courier || 'CJ대한통운'),
        trackingNumber:
          prev[orderNumber]?.trackingNumber ?? (fallback.trackingNumber || ''),
        ...patch,
      },
    }));
  };

  const handleSaveRowTracking = (order: OrderRecord) => {
    const draft = getDraft(order);
    onSaveTracking(order.orderNumber, draft.courier, draft.trackingNumber.trim());
    updateDraft(order.orderNumber, { saved: true }, order);
    window.setTimeout(() => {
      setTrackingDrafts((prev) => {
        const cur = prev[order.orderNumber];
        if (!cur) return prev;
        return { ...prev, [order.orderNumber]: { ...cur, saved: false } };
      });
    }, 1500);
  };

  const openReturnModal = (order: OrderRecord) => {
    setReturnTarget(order);
    setReturnReason('단순변심');
    setDeductRoundTripFee(true);
    setRestoreStock(true);
    setReturnNote('');
  };

  const handleReasonChange = (reason: ReturnReason) => {
    setReturnReason(reason);
    if (reason === '불량') {
      setDeductRoundTripFee(false);
      setRestoreStock(false);
    } else {
      setDeductRoundTripFee(true);
      setRestoreStock(true);
    }
  };

  const handleReturnSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;

    const fee = deductRoundTripFee ? ROUND_TRIP_SHIPPING_FEE : 0;
    const refundAmount = Math.max(0, returnTarget.totalAmount - fee);

    onProcessReturn(returnTarget.orderNumber, {
      reason: returnReason,
      deductRoundTripFee,
      roundTripFeeAmount: fee,
      restoreStock,
      refundAmount,
      processedAt: new Date().toLocaleString('ko-KR'),
      note: returnNote.trim(),
    });
    setReturnTarget(null);
  };

  const handleManualProductChange = (productId: string) => {
    setManualProductId(productId);
    const p = products.find((item) => item.id === productId);
    if (p) {
      setManualSize(p.sizes[0] || 'FREE');
      setManualColor(p.colors[0] || '기본');
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);

    const product = products.find((p) => p.id === manualProductId);
    if (!product) {
      setManualError('주문 상품을 선택해 주세요.');
      return;
    }
    if (!manualName.trim() || !manualPhone.trim() || !manualAddress.trim()) {
      setManualError('고객명, 연락처, 배송지 주소를 모두 입력해 주세요.');
      return;
    }

    const cleanP = manualCustoms.trim().toUpperCase();
    if (!/^P\d{12}$/.test(cleanP)) {
      setManualError('개인통관고유부호는 P로 시작하는 13자리(P + 숫자 12자리)여야 합니다.');
      return;
    }

    const qty = Math.max(1, Number(manualQty) || 1);
    const subtotal = product.price * qty;
    const shippingFee = subtotal >= 150000 ? 0 : 9000;
    const totalAmount = subtotal + shippingFee;

    const now = new Date();
    const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const orderNumber = `MG-${datePart}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;

    const newOrder: OrderRecord = {
      orderNumber,
      createdAt: now.toLocaleString('ko-KR'),
      recipientName: manualName.trim(),
      phone: manualPhone.trim(),
      address: manualAddress.trim(),
      customsCode: cleanP,
      memo: '관리자 수기 주문 등록',
      paymentMethod: 'bank_transfer',
      depositorName: manualName.trim(),
      items: [
        {
          key: `${product.id}__${manualSize}__${manualColor}`,
          productId: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          imageUrl: product.imageUrl,
          illustrationVariant: product.illustrationVariant,
          size: manualSize,
          color: manualColor,
          quantity: qty,
        },
      ],
      subtotal,
      shippingFee,
      totalAmount,
      exceedsCustomsLimit: subtotal > 200000,
      status: manualStatus,
      courier: 'CJ대한통운',
      trackingNumber: '',
      stockDeducted: false,
      paymentRecorded: false,
      isManualOrder: true,
    };

    onAddManualOrder(newOrder);
    setManualName('');
    setManualPhone('');
    setManualAddress('');
    setManualCustoms('');
    setManualQty('1');
    setIsManualModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* 상단 필터 & 수기 주문 버튼 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg">
          {(['전체', ...ALL_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white text-zinc-950 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="주문번호, 고객명, P번호, 송장 검색"
            className="px-3 py-2 rounded-lg border border-zinc-300 text-xs w-56 focus:outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={() => {
              setManualError(null);
              setIsManualModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-amber-400" />
            <span>수기 주문 등록</span>
          </button>
        </div>
      </div>

      {/* 주문 / 배송 통합 테이블 */}
      <div className="border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
              <tr>
                <th className="py-3 px-3 font-semibold">주문번호 / 일시</th>
                <th className="py-3 px-3 font-semibold">고객 / P번호 / 배송지</th>
                <th className="py-3 px-3 font-semibold">주문 상품 · 옵션</th>
                <th className="py-3 px-3 font-semibold text-right">결제금액</th>
                <th className="py-3 px-3 font-semibold">진행 상태</th>
                <th className="py-3 px-3 font-semibold">택배사 / 운송장 번호</th>
                <th className="py-3 px-3 font-semibold text-right">반품/교환</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-zinc-500">
                    해당 조건의 주문 내역이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const draft = getDraft(order);
                  return (
                    <tr key={order.orderNumber} className="hover:bg-zinc-50/60 align-top">
                      <td className="py-3 px-3">
                        <p className="font-mono font-bold text-zinc-950">
                          {order.orderNumber}
                        </p>
                        <p className="text-[11px] text-zinc-500 tabular-nums mt-0.5">
                          {order.createdAt}
                        </p>
                        {order.isManualOrder && (
                          <span className="inline-block mt-1 text-[10px] font-semibold text-amber-700">
                            수기등록
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 max-w-[230px]">
                        <p className="font-semibold text-zinc-950">
                          {order.recipientName}{' '}
                          <span className="font-normal text-zinc-500 tabular-nums">
                            ({order.phone})
                          </span>
                        </p>
                        <p className="font-mono text-[11px] text-amber-800 mt-0.5">
                          {order.customsCode}
                        </p>
                        <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                          {order.address}
                        </p>
                      </td>

                      <td className="py-3 px-3 max-w-[220px]">
                        <ul className="space-y-1">
                          {order.items.map((item) => (
                            <li key={item.key} className="truncate">
                              <span className="font-medium text-zinc-900">
                                {item.name}
                              </span>
                              <span className="block text-[11px] text-zinc-500">
                                {item.size}/{item.color} · {item.quantity}개
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>

                      <td className="py-3 px-3 text-right tabular-nums">
                        <p className="font-bold text-zinc-950">
                          {order.totalAmount.toLocaleString('ko-KR')}원
                        </p>
                        {order.stockDeducted && (
                          <span className="text-[10px] text-emerald-700 font-medium">
                            재고차감완료
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            onUpdateOrderStatus(
                              order.orderNumber,
                              e.target.value as OrderStatus
                            )
                          }
                          disabled={order.status === '반품/환불완료'}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none focus:border-amber-500 cursor-pointer disabled:opacity-70 ${
                            order.status === '입금대기'
                              ? 'bg-zinc-50 border-zinc-300 text-zinc-700'
                              : order.status === '결제완료(출고준비)'
                                ? 'bg-amber-50 border-amber-300 text-amber-900'
                                : order.status === '해외직구 출고(항공특송)'
                                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                                  : order.status === '배송완료'
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : 'bg-red-50 border-red-200 text-red-700'
                          }`}
                        >
                          {ALL_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={draft.courier}
                            onChange={(e) =>
                              updateDraft(
                                order.orderNumber,
                                { courier: e.target.value },
                                order
                              )
                            }
                            className="px-2 py-1.5 rounded border border-zinc-300 bg-white text-[11px]"
                          >
                            {COURIER_OPTIONS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            value={draft.trackingNumber}
                            onChange={(e) =>
                              updateDraft(
                                order.orderNumber,
                                { trackingNumber: e.target.value },
                                order
                              )
                            }
                            placeholder="운송장 번호"
                            className="w-28 px-2 py-1.5 rounded border border-zinc-300 font-mono text-[11px] focus:outline-none focus:border-amber-500"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveRowTracking(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-zinc-950 text-white text-[11px] font-semibold hover:bg-zinc-800 cursor-pointer"
                          >
                            {draft.saved ? (
                              <>
                                <Check className="w-3 h-3 text-amber-400" />
                                <span>저장</span>
                              </>
                            ) : (
                              <>
                                <Save className="w-3 h-3" />
                                <span>저장</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right">
                        {order.status === '반품/환불완료' && order.returnInfo ? (
                          <div className="text-[11px] text-zinc-600 text-right">
                            <p className="font-semibold text-red-700">
                              환불 {order.returnInfo.refundAmount.toLocaleString('ko-KR')}원
                            </p>
                            <p>
                              {order.returnInfo.reason} ·{' '}
                              {order.returnInfo.restoreStock ? '재고복구' : '폐기'}
                            </p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openReturnModal(order)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 text-[11px] font-semibold hover:border-red-300 hover:text-red-700 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>반품/교환 처리</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 반품 / 교환 처리 모달 */}
      {returnTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setReturnTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="반품 및 교환 처리"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-zinc-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400" />
                <h4 className="text-sm font-bold">해외직구 반품 · 교환 처리</h4>
              </div>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleReturnSubmit} className="p-5 space-y-4">
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs space-y-1">
                <p className="font-mono font-bold text-zinc-950">
                  {returnTarget.orderNumber} · {returnTarget.recipientName}
                </p>
                <p className="text-zinc-600 tabular-nums">
                  결제 금액: {returnTarget.totalAmount.toLocaleString('ko-KR')}원
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  반품 / 교환 사유
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['단순변심', '사이즈교환', '불량'] as ReturnReason[]).map(
                    (reason) => (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => handleReasonChange(reason)}
                        className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          returnReason === reason
                            ? 'bg-zinc-950 text-white border-zinc-950'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        {reason}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-2.5 pt-1">
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deductRoundTripFee}
                    onChange={(e) => setDeductRoundTripFee(e.target.checked)}
                    className="w-4 h-4 accent-zinc-950 rounded cursor-pointer"
                  />
                  <span>
                    해외 왕복 항공배송비 차감 ({ROUND_TRIP_SHIPPING_FEE.toLocaleString('ko-KR')}원)
                  </span>
                </label>

                <label className="flex items-center gap-2 text-xs font-medium text-zinc-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={restoreStock}
                    onChange={(e) => setRestoreStock(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                  />
                  <span>
                    창고 재고 복구 (정상 상품 재입고 / 불량 폐기 시 해제)
                  </span>
                </label>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  처리 메모
                </label>
                <input
                  type="text"
                  value={returnNote}
                  onChange={(e) => setReturnNote(e.target.value)}
                  placeholder="예: 택 미제거 양품 확인 후 재입고"
                  className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between text-xs tabular-nums">
                <span className="font-semibold text-amber-950">
                  최종 환불 예정액 (통장 출금 자동기록)
                </span>
                <span className="text-sm font-bold text-amber-800">
                  {Math.max(
                    0,
                    returnTarget.totalAmount -
                      (deductRoundTripFee ? ROUND_TRIP_SHIPPING_FEE : 0)
                  ).toLocaleString('ko-KR')}
                  원
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReturnTarget(null)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                >
                  반품/환불 완료 처리
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 수기 주문 등록 모달 */}
      {isManualModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setIsManualModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="수기 주문 등록"
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-zinc-950 text-white flex items-center justify-between">
              <h4 className="text-sm font-bold">관리자 수기 주문 등록</h4>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleManualSubmit}
              className="p-5 space-y-3.5 overflow-y-auto overscroll-contain"
            >
              {manualError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {manualError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    고객명 *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder="홍길동"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    연락처 *
                  </label>
                  <input
                    type="tel"
                    required
                    value={manualPhone}
                    onChange={(e) => setManualPhone(e.target.value)}
                    placeholder="010-1234-5678"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs tabular-nums"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    한국 배송지 주소 *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualAddress}
                    onChange={(e) => setManualAddress(e.target.value)}
                    placeholder="도로명 주소 및 상세주소"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    개인통관고유부호 (P번호) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={13}
                    value={manualCustoms}
                    onChange={(e) => setManualCustoms(e.target.value.toUpperCase())}
                    placeholder="P123456789012"
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs font-mono uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    초기 진행 상태
                  </label>
                  <select
                    value={manualStatus}
                    onChange={(e) =>
                      setManualStatus(e.target.value as OrderStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs bg-white"
                  >
                    <option value="입금대기">입금대기</option>
                    <option value="결제완료(출고준비)">결제완료(출고준비)</option>
                    <option value="해외직구 출고(항공특송)">해외직구 출고(항공특송)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    주문 상품 선택 *
                  </label>
                  <select
                    value={manualProductId}
                    onChange={(e) => handleManualProductChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs bg-white"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.price.toLocaleString('ko-KR')}원)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    사이즈 / 색상
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={manualSize}
                      onChange={(e) => setManualSize(e.target.value)}
                      placeholder="사이즈"
                      className="px-2.5 py-2 rounded-lg border border-zinc-300 text-xs"
                    />
                    <input
                      type="text"
                      value={manualColor}
                      onChange={(e) => setManualColor(e.target.value)}
                      placeholder="색상"
                      className="px-2.5 py-2 rounded-lg border border-zinc-300 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    수량
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={manualQty}
                    onChange={(e) => setManualQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-zinc-300 text-xs tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                >
                  주문 등록하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
