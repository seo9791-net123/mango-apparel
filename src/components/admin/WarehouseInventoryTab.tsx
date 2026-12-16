import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  PackageX,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { InventoryRecord } from '../../types/store';
import { ProductVisual } from '../ProductVisual';

interface WarehouseInventoryTabProps {
  inventory: InventoryRecord[];
  onAdjustStock: (
    skuKey: string,
    mode: 'set' | 'defect',
    amount: number,
    reason: string
  ) => void;
}

type StockStatusFilter = '전체' | '정상' | '품절임박' | '품절';

function getStockStatus(stock: number): '정상' | '품절임박' | '품절' {
  if (stock <= 0) return '품절';
  if (stock <= 3) return '품절임박';
  return '정상';
}

export const WarehouseInventoryTab: React.FC<WarehouseInventoryTabProps> = ({
  inventory,
  onAdjustStock,
}) => {
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>('전체');
  const [searchTerm, setSearchTerm] = useState('');

  // 재고 실사 조정 / 불량 차감 모달 상태
  const [adjustTarget, setAdjustTarget] = useState<InventoryRecord | null>(null);
  const [adjustMode, setAdjustMode] = useState<'set' | 'defect'>('set');
  const [adjustValue, setAdjustValue] = useState('0');
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustError, setAdjustError] = useState<string | null>(null);

  const summary = useMemo(() => {
    let normal = 0;
    let low = 0;
    let out = 0;
    let totalUnits = 0;
    for (const item of inventory) {
      totalUnits += item.currentStock;
      const status = getStockStatus(item.currentStock);
      if (status === '정상') normal++;
      else if (status === '품절임박') low++;
      else out++;
    }
    return { normal, low, out, totalUnits };
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return inventory.filter((item) => {
      const status = getStockStatus(item.currentStock);
      if (statusFilter !== '전체' && status !== statusFilter) return false;
      if (
        q &&
        !item.productName.toLowerCase().includes(q) &&
        !item.size.toLowerCase().includes(q) &&
        !item.color.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, statusFilter, searchTerm]);

  const openAdjustModal = (item: InventoryRecord, mode: 'set' | 'defect') => {
    setAdjustTarget(item);
    setAdjustMode(mode);
    setAdjustValue(mode === 'set' ? String(item.currentStock) : '1');
    setAdjustReason('');
    setAdjustError(null);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setAdjustError(null);

    const parsed = Number(adjustValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setAdjustError('0 이상의 올바른 수량을 입력해 주세요.');
      return;
    }
    if (adjustMode === 'defect' && parsed <= 0) {
      setAdjustError('차감할 불량/분실 수량을 1개 이상 입력해 주세요.');
      return;
    }
    if (!adjustReason.trim()) {
      setAdjustError('재고 변경 사유를 반드시 입력해 주세요.');
      return;
    }

    onAdjustStock(adjustTarget.skuKey, adjustMode, Math.floor(parsed), adjustReason.trim());
    setAdjustTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* 상단 재고 요약 스트립 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50">
          <p className="text-xs font-semibold text-zinc-500">총 창고 보유 수량</p>
          <p className="mt-2 text-2xl font-bold text-zinc-950 tabular-nums">
            {summary.totalUnits.toLocaleString('ko-KR')}개
          </p>
        </div>

        <div className="p-4 rounded-xl border border-zinc-200 bg-white">
          <p className="text-xs font-semibold text-emerald-700">정상 재고 (4개 이상)</p>
          <p className="mt-2 text-2xl font-bold text-zinc-950 tabular-nums">
            {summary.normal} SKU
          </p>
        </div>

        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60">
          <p className="text-xs font-semibold text-amber-800">품절임박 (3개 이하)</p>
          <p className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
            {summary.low} SKU
          </p>
        </div>

        <div className="p-4 rounded-xl border border-red-200 bg-red-50/50">
          <p className="text-xs font-semibold text-red-700">품절 (0개)</p>
          <p className="mt-2 text-2xl font-bold text-red-700 tabular-nums">
            {summary.out} SKU
          </p>
        </div>
      </div>

      {/* 필터 바 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          {(['전체', '정상', '품절임박', '품절'] as StockStatusFilter[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white text-zinc-950 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>

        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="상품명, 사이즈, 색상 검색..."
          className="px-3.5 py-2 rounded-lg border border-zinc-300 text-xs w-full sm:w-64 focus:outline-none focus:border-amber-500"
        />
      </div>

      {/* 재고 현황 테이블 */}
      <div className="border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
            <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
              <tr>
                <th className="py-3 px-4 font-semibold">상품</th>
                <th className="py-3 px-4 font-semibold">카테고리</th>
                <th className="py-3 px-4 font-semibold">옵션 (사이즈/색상)</th>
                <th className="py-3 px-4 font-semibold text-right">누적 입고</th>
                <th className="py-3 px-4 font-semibold text-right">누적 출고</th>
                <th className="py-3 px-4 font-semibold text-right">현재 재고</th>
                <th className="py-3 px-4 font-semibold">상태</th>
                <th className="py-3 px-4 font-semibold text-right">실사 조정 / 차감</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200">
              {filteredInventory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-zinc-500">
                    조건에 맞는 창고 재고 내역이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredInventory.map((item) => {
                  const status = getStockStatus(item.currentStock);
                  return (
                    <tr key={item.skuKey} className="hover:bg-zinc-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-9 rounded overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0">
                            <ProductVisual
                              imageUrl={item.imageUrl}
                              alt={item.productName}
                              variant={item.illustrationVariant}
                              category={item.category}
                            />
                          </div>
                          <div className="min-w-0 max-w-[220px]">
                            <p className="font-semibold text-zinc-950 truncate">
                              {item.productName}
                            </p>
                            {item.lastAdjustmentNote && (
                              <p className="text-[11px] text-zinc-500 truncate">
                                사유: {item.lastAdjustmentNote}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-zinc-600">{item.category}</td>
                      <td className="py-3 px-4 font-medium text-zinc-800">
                        {item.size} / {item.color}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-zinc-600">
                        {item.totalInbound.toLocaleString('ko-KR')}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-zinc-600">
                        {item.totalOutbound.toLocaleString('ko-KR')}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-sm font-bold text-zinc-950">
                        {item.currentStock.toLocaleString('ko-KR')}개
                      </td>
                      <td className="py-3 px-4">
                        {status === '정상' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>정상</span>
                          </span>
                        )}
                        {status === '품절임박' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-800 font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>품절임박(3개 이하)</span>
                          </span>
                        )}
                        {status === '품절' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 border border-red-200 text-red-700 font-semibold">
                            <PackageX className="w-3 h-3" />
                            <span>품절</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openAdjustModal(item, 'set')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 font-semibold hover:border-zinc-400 cursor-pointer"
                          >
                            <SlidersHorizontal className="w-3 h-3" />
                            <span>실사 조정</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjustModal(item, 'defect')}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-700 font-semibold hover:bg-red-100 cursor-pointer"
                          >
                            불량/분실 차감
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

      {/* 재고 실사 조정 / 불량 차감 모달 */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 overscroll-contain"
          onClick={() => setAdjustTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="창고 재고 수량 조정"
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-zinc-950 text-white flex items-center justify-between">
              <h4 className="text-sm font-bold">
                {adjustMode === 'set' ? '창고 실사 재고 수정' : '불량 · 분실 재고 차감'}
              </h4>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdjustSubmit} className="p-5 space-y-4">
              <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 text-xs">
                <p className="font-bold text-zinc-950">{adjustTarget.productName}</p>
                <p className="text-zinc-600 mt-0.5">
                  옵션: {adjustTarget.size} / {adjustTarget.color} · 현재 재고:{' '}
                  <strong className="tabular-nums">{adjustTarget.currentStock}개</strong>
                </p>
              </div>

              {adjustError && (
                <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {adjustError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  {adjustMode === 'set'
                    ? '실사 확인된 최종 재고 수량 *'
                    : '차감할 불량/분실 수량 *'}
                </label>
                <input
                  type="number"
                  min={adjustMode === 'set' ? 0 : 1}
                  required
                  value={adjustValue}
                  onChange={(e) => setAdjustValue(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm tabular-nums focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  조정 / 차감 사유 *
                </label>
                <input
                  type="text"
                  required
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder={
                    adjustMode === 'set'
                      ? '예: 국내 물류 창고 12월 정기 실사 반영'
                      : '예: 봉제 불량 1개 폐기 처리'
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-semibold text-zinc-700 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 cursor-pointer"
                >
                  재고 반영하기
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
