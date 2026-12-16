import React, { useMemo, useState } from 'react';
import { Plus, Trash2, CheckCircle2, Building2, Coins } from 'lucide-react';
import {
  ExcludeAllCategory,
  Product,
  SupplierInboundRecord,
  SupplierPaymentStatus,
} from '../../types/store';
import { toKrwEquivalent } from '../../data/initialErpData';
import { getTodayDateKey } from '../../utils/storeHelpers';

interface SupplierInboundTabProps {
  products: Product[];
  inbounds: SupplierInboundRecord[];
  hideCosts?: boolean;
  isReadOnly?: boolean;
  onAddInbound: (record: SupplierInboundRecord) => void;
  onMarkPaid: (inboundId: string) => void;
  onDeleteInbound: (inboundId: string) => void;
}

const CATEGORIES: ExcludeAllCategory[] = [
  '남성 골프웨어',
  '여성 골프웨어',
  '남성 일반의류',
  '여성 일반의류',
  '잡화 악세서리',
];

export const SupplierInboundTab: React.FC<SupplierInboundTabProps> = ({
  products,
  inbounds,
  hideCosts = false,
  isReadOnly = false,
  onAddInbound,
  onMarkPaid,
  onDeleteInbound,
}) => {
  const todayKey = getTodayDateKey();
  const currentMonth = todayKey.slice(0, 7);

  // 필터 상태
  const [supplierFilter, setSupplierFilter] = useState<string>('전체');
  const [monthFilter, setMonthFilter] = useState<string>(currentMonth);

  // 폼 상태
  const [inboundDate, setInboundDate] = useState(todayKey);
  const [supplierName, setSupplierName] = useState('아우룸 텍스타일 (국내 도매)');
  const [useCatalogProduct, setUseCatalogProduct] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState(
    products[0]?.id || ''
  );
  const [customProductName, setCustomProductName] = useState('');
  const [customCategory, setCustomCategory] =
    useState<ExcludeAllCategory>('남성 골프웨어');
  const [size, setSize] = useState(products[0]?.sizes[0] || '100');
  const [color, setColor] = useState(products[0]?.colors[0] || '아이보리/차콜');
  const [quantity, setQuantity] = useState('10');
  const [unitPrice, setUnitPrice] = useState('38000');
  const [paymentStatus, setPaymentStatus] =
    useState<SupplierPaymentStatus>('지급완료');
  const [memo, setMemo] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedCatalogProduct = products.find((p) => p.id === selectedProductId);

  const handleSelectProduct = (productId: string) => {
    setSelectedProductId(productId);
    const found = products.find((p) => p.id === productId);
    if (found) {
      setSize(found.sizes[0] || 'FREE');
      setColor(found.colors[0] || '기본 컬러');
    }
  };

  const uniqueSuppliers = useMemo(() => {
    const set = new Set(inbounds.map((i) => i.supplierName));
    return Array.from(set);
  }, [inbounds]);

  const filteredInbounds = useMemo(() => {
    return inbounds.filter((item) => {
      if (supplierFilter !== '전체' && item.supplierName !== supplierFilter) {
        return false;
      }
      if (monthFilter && !item.inboundDate.startsWith(monthFilter)) {
        return false;
      }
      return true;
    });
  }, [inbounds, supplierFilter, monthFilter]);

  const monthlyTotalKrw = useMemo(() => {
    return inbounds
      .filter((i) => !monthFilter || i.inboundDate.startsWith(monthFilter))
      .reduce((sum, i) => sum + i.krwEquivalent, 0);
  }, [inbounds, monthFilter]);

  const unpaidTotalKrw = useMemo(() => {
    return filteredInbounds
      .filter((i) => i.paymentStatus === '미지급')
      .reduce((sum, i) => sum + i.krwEquivalent, 0);
  }, [filteredInbounds]);

  const totalUnits = useMemo(() => {
    return filteredInbounds.reduce((sum, i) => sum + i.quantity, 0);
  }, [filteredInbounds]);

  const parsedQty = Math.max(0, Number(quantity) || 0);
  const parsedUnitPrice = Math.max(0, Number(unitPrice) || 0);
  const computedTotal = parsedQty * parsedUnitPrice;
  const computedKrw = toKrwEquivalent(computedTotal);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!supplierName.trim()) {
      setFormError('거래처(업체)명을 입력해 주세요.');
      return;
    }

    const finalProductName = useCatalogProduct
      ? selectedCatalogProduct?.name || ''
      : customProductName.trim();

    if (!finalProductName) {
      setFormError('입고 상품을 선택하거나 상품명을 직접 입력해 주세요.');
      return;
    }
    if (parsedQty <= 0) {
      setFormError('입고 수량은 1개 이상이어야 합니다.');
      return;
    }
    if (!hideCosts && parsedUnitPrice <= 0) {
      setFormError('올바른 매입 단가를 입력해 주세요.');
      return;
    }

    const effectiveUnitPrice = hideCosts ? 0 : parsedUnitPrice;
    const effectiveTotal = hideCosts ? 0 : computedTotal;
    const effectiveKrw = hideCosts ? 0 : computedKrw;
    const effectivePaymentStatus: SupplierPaymentStatus = hideCosts
      ? '미지급'
      : paymentStatus;

    const record: SupplierInboundRecord = {
      id: `inb-${Date.now()}`,
      inboundDate: inboundDate || todayKey,
      supplierName: supplierName.trim(),
      productId: useCatalogProduct
        ? selectedCatalogProduct?.id || 'custom'
        : `custom-${Date.now()}`,
      productName: finalProductName,
      category: useCatalogProduct
        ? selectedCatalogProduct?.category || customCategory
        : customCategory,
      size: size.trim() || 'FREE',
      color: color.trim() || '기본',
      quantity: parsedQty,
      unitPrice: effectiveUnitPrice,
      currency: 'KRW',
      totalAmount: effectiveTotal,
      krwEquivalent: effectiveKrw,
      paymentStatus: effectivePaymentStatus,
      memo: memo.trim(),
    };

    onAddInbound(record);
    setMemo('');
  };

  return (
    <div className="space-y-6">
      {isReadOnly && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
          세무·회계 권한(ACCOUNTING)으로 접속 중입니다. 업체별 매입 내역 및 원화 환산 금액을 열람할 수 있으며, 신규 등록·삭제는 최고관리자 또는 영업·물류 담당자가 처리합니다.
        </div>
      )}
      {hideCosts && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 font-medium">
          영업·물류 권한(SALES) 보안 정책에 따라 거래처 매입 단가 및 총 매입 금액은 <strong className="font-mono">***</strong> 마스킹 처리됩니다.
        </div>
      )}

      {/* 상단 요약 카드 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-zinc-200 bg-[#FAF8F5]">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>{monthFilter ? `${monthFilter} 총 매입액` : '전체 총 매입액'}</span>
            <Coins className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
            {hideCosts ? '*** 원' : `${monthlyTotalKrw.toLocaleString('ko-KR')}원`}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {hideCosts ? '보안 권한으로 원가 비공개' : '국내 도매 거래처 매입 합계 (KRW)'}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>조회 건수 · 입고 수량</span>
            <Building2 className="w-4 h-4 text-zinc-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-zinc-950 tabular-nums">
            {filteredInbounds.length}건 · {totalUnits.toLocaleString('ko-KR')}개
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            입고 등록 시 창고 재고 즉시 가산
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>미지급 매입 잔액</span>
            <span className="text-[11px] font-bold text-amber-700">정산 대기</span>
          </div>
          <p className="mt-2.5 text-2xl font-bold text-amber-700 tabular-nums">
            {hideCosts ? '*** 원' : `${unpaidTotalKrw.toLocaleString('ko-KR')}원`}
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            {hideCosts ? '보안 권한으로 금액 비공개' : '지급완료 처리 시 통장 출금 자동 기록'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 좌측: 입고 등록 폼 (읽기전용 계정은 숨김) */}
        {!isReadOnly && (
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 p-5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-4 self-start"
        >
          <div>
            <h3 className="text-sm font-bold text-zinc-950">새 거래처 입고 등록</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              등록 시 창고 재고(+수량)가 즉시 반영됩니다.
            </p>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                입고일자 *
              </label>
              <input
                type="date"
                required
                value={inboundDate}
                onChange={(e) => setInboundDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                거래처(업체)명 *
              </label>
              <input
                type="text"
                required
                list="mango-suppliers-list"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="예: 아우룸 텍스타일 (국내 도매)"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
              <datalist id="mango-suppliers-list">
                <option value="아우룸 텍스타일 (국내 도매)" />
                <option value="대한 스포츠 팩토리" />
                <option value="망고 도매 아틀리에" />
                <option value="성수 테일러 공방" />
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-zinc-700">
                  입고 상품 *
                </label>
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setUseCatalogProduct(true)}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      useCatalogProduct
                        ? 'bg-zinc-950 text-white font-semibold'
                        : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    등록 상품 연동
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseCatalogProduct(false)}
                    className={`px-2 py-0.5 rounded cursor-pointer ${
                      !useCatalogProduct
                        ? 'bg-zinc-950 text-white font-semibold'
                        : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    직접 입력
                  </button>
                </div>
              </div>

              {useCatalogProduct ? (
                <select
                  value={selectedProductId}
                  onChange={(e) => handleSelectProduct(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.category}] {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={customProductName}
                    onChange={(e) => setCustomProductName(e.target.value)}
                    placeholder="입고 상품명 직접 입력"
                    className="sm:col-span-2 px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                  />
                  <select
                    value={customCategory}
                    onChange={(e) =>
                      setCustomCategory(e.target.value as ExcludeAllCategory)
                    }
                    className="px-2.5 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                사이즈 옵션 *
              </label>
              <input
                type="text"
                required
                value={size}
                onChange={(e) => setSize(e.target.value)}
                placeholder="100 또는 M"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                색상 옵션 *
              </label>
              <input
                type="text"
                required
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="아이보리/차콜"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                입고 수량 *
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>

            {!hideCosts && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    매입 단가 (원) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="sm:col-span-2 p-3 rounded-lg bg-white border border-zinc-200 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-zinc-600 font-medium">총 매입금액 (자동 계산)</span>
                  <span className="font-bold text-zinc-950">
                    {computedTotal.toLocaleString('ko-KR')}원
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    결제 상태
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) =>
                      setPaymentStatus(e.target.value as SupplierPaymentStatus)
                    }
                    className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs font-semibold focus:outline-none focus:border-amber-500"
                  >
                    <option value="지급완료">지급완료 (통장 출금 자동기록)</option>
                    <option value="미지급">미지급 (외상 매입)</option>
                  </select>
                </div>
              </>
            )}

            <div className={hideCosts ? 'sm:col-span-2' : ''}>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                비고
              </label>
              <input
                type="text"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="검수 특이사항 등"
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>입고 내역 등록 및 재고 반영</span>
          </button>
        </form>
        )}

        {/* 우측: 거래처 필터 + 입고 내역 테이블 */}
        <div className={`${isReadOnly ? 'xl:col-span-12' : 'xl:col-span-7'} space-y-3`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs bg-white focus:outline-none focus:border-amber-500"
              >
                <option value="전체">전체 거래처</option>
                {uniqueSuppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </select>

              <input
                type="month"
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs bg-white tabular-nums focus:outline-none focus:border-amber-500"
              />
              {monthFilter && (
                <button
                  type="button"
                  onClick={() => setMonthFilter('')}
                  className="text-xs text-zinc-500 hover:text-zinc-900 underline cursor-pointer"
                >
                  전체 기간
                </button>
              )}
            </div>
          </div>

          <div className="border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">입고일</th>
                    <th className="py-2.5 px-3 font-semibold">거래처</th>
                    <th className="py-2.5 px-3 font-semibold">상품 / 옵션</th>
                    <th className="py-2.5 px-3 font-semibold text-right">수량</th>
                    <th className="py-2.5 px-3 font-semibold text-right">총 매입액</th>
                    <th className="py-2.5 px-3 font-semibold">결제상태</th>
                    <th className="py-2.5 px-3 font-semibold text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {filteredInbounds.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-zinc-500">
                        조건에 해당하는 입고 내역이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    filteredInbounds.map((item) => (
                      <tr key={item.id} className="hover:bg-zinc-50/70">
                        <td className="py-3 px-3 tabular-nums text-zinc-600">
                          {item.inboundDate}
                        </td>
                        <td className="py-3 px-3 font-medium text-zinc-900">
                          {item.supplierName}
                        </td>
                        <td className="py-3 px-3 max-w-[200px] truncate">
                          <span className="font-semibold text-zinc-950">
                            {item.productName}
                          </span>
                          <span className="block text-[11px] text-zinc-500">
                            {item.size} / {item.color}
                            {item.memo ? ` · ${item.memo}` : ''}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums font-semibold">
                          +{item.quantity}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          {hideCosts ? (
                            <span className="font-mono font-bold text-zinc-400">***</span>
                          ) : (
                            <span className="font-bold text-zinc-950">
                              {item.totalAmount.toLocaleString('ko-KR')}원
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          {item.paymentStatus === '지급완료' ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>지급완료</span>
                            </span>
                          ) : hideCosts || isReadOnly ? (
                            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold text-[11px]">
                              미지급
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onMarkPaid(item.id)}
                              className="px-2 py-1 rounded bg-amber-100 text-amber-900 font-semibold hover:bg-amber-200 cursor-pointer"
                            >
                              미지급 → 지급처리
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          {isReadOnly ? (
                            <span className="text-[11px] text-zinc-400">열람전용</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onDeleteInbound(item.id)}
                              aria-label="입고 내역 삭제"
                              className="p-1.5 rounded text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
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
