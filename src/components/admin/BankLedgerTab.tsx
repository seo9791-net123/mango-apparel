import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Landmark,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  BankAccountType,
  BankLedgerEntry,
  LedgerCategory,
  LedgerEntryType,
} from '../../types/store';
import { toKrwEquivalent } from '../../data/initialErpData';
import { getTodayDateKey } from '../../utils/storeHelpers';

interface BankLedgerTabProps {
  ledger: BankLedgerEntry[];
  onAddLedgerEntry: (entry: BankLedgerEntry) => void;
  onDeleteLedgerEntry: (entryId: string) => void;
}

const LEDGER_CATEGORIES: LedgerCategory[] = [
  '상품판매매출',
  '업체매입대금',
  '항공특송배송비',
  '환불출금',
  '운영경비',
  '기타',
];

export const BankLedgerTab: React.FC<BankLedgerTabProps> = ({
  ledger,
  onAddLedgerEntry,
  onDeleteLedgerEntry,
}) => {
  const todayKey = getTodayDateKey();
  const currentMonth = todayKey.slice(0, 7);

  // 필터
  const [accountFilter, setAccountFilter] = useState<'전체' | BankAccountType>('전체');
  const [typeFilter, setTypeFilter] = useState<'전체' | LedgerEntryType>('전체');

  // 입출금 등록 폼 상태
  const [transactionDate, setTransactionDate] = useState(todayKey);
  const [type, setType] = useState<LedgerEntryType>('출금');
  const [accountType, setAccountType] =
    useState<BankAccountType>('한국 원화(KRW) 통장');
  const [category, setCategory] = useState<LedgerCategory>('운영경비');
  const [counterparty, setCounterparty] = useState('');
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const summary = useMemo(() => {
    let totalKrwBalance = 0;
    let krwBankBalance = 0;
    let usdBankBalance = 0;
    let monthIncomeKrw = 0;
    let monthExpenseKrw = 0;

    for (const item of ledger) {
      const sign = item.type === '입금' ? 1 : -1;
      totalKrwBalance += sign * item.krwAmount;

      if (item.accountType === '한국 원화(KRW) 통장') {
        krwBankBalance += sign * item.amount;
      } else {
        usdBankBalance += sign * item.amount;
      }

      if (item.transactionDate.startsWith(currentMonth)) {
        if (item.type === '입금') {
          monthIncomeKrw += item.krwAmount;
        } else {
          monthExpenseKrw += item.krwAmount;
        }
      }
    }

    return {
      totalKrwBalance,
      krwBankBalance,
      usdBankBalance,
      monthIncomeKrw,
      monthExpenseKrw,
      netProfitKrw: monthIncomeKrw - monthExpenseKrw,
    };
  }, [ledger, currentMonth]);

  const filteredLedger = useMemo(() => {
    return ledger
      .filter((item) => {
        if (accountFilter !== '전체' && item.accountType !== accountFilter) {
          return false;
        }
        if (typeFilter !== '전체' && item.type !== typeFilter) return false;
        return true;
      })
      .slice()
      .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate));
  }, [ledger, accountFilter, typeFilter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const parsedAmount = Number(amount);
    if (!counterparty.trim()) {
      setFormError('거래처 또는 고객명을 입력해 주세요.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('0원 초과의 정확한 금액을 입력해 주세요.');
      return;
    }

    const currency = accountType === '한국 원화(KRW) 통장' ? 'KRW' : 'USD';
    const entry: BankLedgerEntry = {
      id: `ldg-${Date.now()}`,
      transactionDate: transactionDate || todayKey,
      type,
      accountType,
      category,
      counterparty: counterparty.trim(),
      amount: parsedAmount,
      currency,
      krwAmount: toKrwEquivalent(parsedAmount, currency),
      memo: memo.trim(),
    };

    onAddLedgerEntry(entry);
    setCounterparty('');
    setAmount('');
    setMemo('');
  };

  return (
    <div className="space-y-6">
      {/* 상단 자금 요약 카드 4개 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-zinc-200 bg-zinc-950 text-white">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>총 통장 잔액 (KRW 환산)</span>
            <Landmark className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2.5 text-2xl font-bold tabular-nums">
            {summary.totalKrwBalance.toLocaleString('ko-KR')}원
          </p>
          <p className="mt-1.5 text-[11px] text-zinc-400 tabular-nums">
            KRW {summary.krwBankBalance.toLocaleString('ko-KR')}원 · USD $
            {summary.usdBankBalance.toLocaleString('ko-KR')}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>이번 달 총 입금액 (매출)</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-emerald-700 tabular-nums">
            +{summary.monthIncomeKrw.toLocaleString('ko-KR')}원
          </p>
          <p className="mt-1 text-[11px] text-zinc-500 tabular-nums">
            기준월: {currentMonth}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-white">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-500">
            <span>이번 달 총 출금액 (매입/경비)</span>
            <ArrowUpRight className="w-4 h-4 text-red-600" />
          </div>
          <p className="mt-2.5 text-2xl font-bold text-red-700 tabular-nums">
            -{summary.monthExpenseKrw.toLocaleString('ko-KR')}원
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            매입대금·항공특송·환불 포함
          </p>
        </div>

        <div className="p-5 rounded-xl border border-zinc-200 bg-[#FAF8F5]">
          <div className="flex items-center justify-between text-xs font-semibold text-zinc-600">
            <span>이번 달 예상 순수익</span>
            <TrendingUp className="w-4 h-4 text-amber-600" />
          </div>
          <p
            className={`mt-2.5 text-2xl font-bold tabular-nums ${
              summary.netProfitKrw >= 0 ? 'text-zinc-950' : 'text-red-700'
            }`}
          >
            {summary.netProfitKrw >= 0 ? '+' : ''}
            {summary.netProfitKrw.toLocaleString('ko-KR')}원
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">
            이번 달 입금 − 출금 차액 기준
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* 좌측: 입출금 내역 등록 폼 */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 p-5 rounded-xl border border-zinc-200 bg-zinc-50/70 space-y-3.5 self-start"
        >
          <div>
            <h3 className="text-sm font-bold text-zinc-950">입출금 내역 직접 등록</h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              주문 결제·업체 매입 지급·환불은 자동으로 기록됩니다.
            </p>
          </div>

          {formError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                거래일자 *
              </label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                구분 *
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['입금', '출금'] as LedgerEntryType[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setType(t)}
                    className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                      type === t
                        ? t === '입금'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-red-600 text-white border-red-600'
                        : 'bg-white text-zinc-700 border-zinc-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              계좌 구분 *
            </label>
            <select
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as BankAccountType)}
              className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
            >
              <option value="한국 원화(KRW) 통장">한국 원화(KRW) 통장</option>
              <option value="해외 외화(USD) 통장">해외 외화(USD) 통장</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              분류 *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as LedgerCategory)}
              className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
            >
              {LEDGER_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              거래처 / 고객명 *
            </label>
            <input
              type="text"
              required
              value={counterparty}
              onChange={(e) => setCounterparty(e.target.value)}
              placeholder="예: 글로벌 항공특송 물류"
              className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              금액 ({accountType === '한국 원화(KRW) 통장' ? 'KRW 원' : 'USD 달러'}) *
            </label>
            <input
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={accountType === '한국 원화(KRW) 통장' ? '150000' : '100'}
              className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs tabular-nums focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              메모
            </label>
            <input
              type="text"
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="세부 지출 또는 입금 사유"
              className="w-full px-3 py-2 rounded-lg bg-white border border-zinc-300 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-zinc-950 text-white text-xs font-semibold hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            <span>장부에 기록하기</span>
          </button>
        </form>

        {/* 우측: 통장 입출금 장부 테이블 */}
        <div className="xl:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={accountFilter}
                onChange={(e) =>
                  setAccountFilter(e.target.value as '전체' | BankAccountType)
                }
                className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs bg-white"
              >
                <option value="전체">전체 계좌</option>
                <option value="한국 원화(KRW) 통장">한국 원화(KRW) 통장</option>
                <option value="해외 외화(USD) 통장">해외 외화(USD) 통장</option>
              </select>

              <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg">
                {(['전체', '입금', '출금'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      typeFilter === t
                        ? 'bg-white text-zinc-950 shadow-xs'
                        : 'text-zinc-600'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-xs text-zinc-500 tabular-nums">
              총 {filteredLedger.length}건
            </span>
          </div>

          <div className="border border-zinc-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-600">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">거래일</th>
                    <th className="py-2.5 px-3 font-semibold">구분</th>
                    <th className="py-2.5 px-3 font-semibold">통장 / 분류</th>
                    <th className="py-2.5 px-3 font-semibold">거래처 / 고객</th>
                    <th className="py-2.5 px-3 font-semibold text-right">금액</th>
                    <th className="py-2.5 px-3 font-semibold">메모</th>
                    <th className="py-2.5 px-3 font-semibold text-right">삭제</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {filteredLedger.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-zinc-500">
                        표시할 입출금 내역이 없습니다.
                      </td>
                    </tr>
                  ) : (
                    filteredLedger.map((entry) => (
                      <tr key={entry.id} className="hover:bg-zinc-50/70">
                        <td className="py-3 px-3 tabular-nums text-zinc-600">
                          {entry.transactionDate}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`font-bold ${
                              entry.type === '입금'
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }`}
                          >
                            {entry.type}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold text-zinc-900">
                            {entry.category}
                          </span>
                          <span className="block text-[11px] text-zinc-500">
                            {entry.accountType}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-medium text-zinc-900">
                          {entry.counterparty}
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums">
                          <span
                            className={`font-bold ${
                              entry.type === '입금'
                                ? 'text-emerald-700'
                                : 'text-red-700'
                            }`}
                          >
                            {entry.type === '입금' ? '+' : '-'}
                            {entry.amount.toLocaleString('ko-KR')}
                            {entry.currency === 'KRW' ? '원' : ' USD'}
                          </span>
                          {entry.currency === 'USD' && (
                            <span className="block text-[10px] text-zinc-500">
                              (약 {entry.krwAmount.toLocaleString('ko-KR')}원)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 max-w-[180px] truncate text-zinc-600">
                          {entry.memo || '-'}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteLedgerEntry(entry.id)}
                            aria-label="입출금 내역 삭제"
                            className="p-1.5 rounded text-zinc-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
