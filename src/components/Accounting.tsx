import React, { useState } from 'react';
import { 
  Building2, 
  Coins, 
  NotebookTabs, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  Check, 
  Search, 
  X,
  FileSpreadsheet,
  ArrowRightLeft,
  DollarSign
} from 'lucide-react';
import { BankAccount, JournalEntry, ChartOfAccount } from '../types';
import { formatCurrency, toPersianNumbers, alertService, getTodayPersianStr } from '../utils';

interface AccountingProps {
  bankAccounts: BankAccount[];
  journalEntries: JournalEntry[];
  chartOfAccounts: ChartOfAccount[];
  onAddBankAccount: (bank: Omit<BankAccount, 'id' | 'balance'>, initialBalance: number) => void;
  onAddJournalEntry: (entry: Omit<JournalEntry, 'id' | 'docNumber'>) => void;
  onDeleteJournalEntry: (id: string) => void;
}

export default function Accounting({
  bankAccounts,
  journalEntries,
  chartOfAccounts,
  onAddBankAccount,
  onAddJournalEntry,
  onDeleteJournalEntry
}: AccountingProps) {
  
  const [activeSubTab, setActiveSubTab] = useState<'BANK' | 'JOURNAL_VOUCHER' | 'TRIAL_BALANCE'>('BANK');

  // Bank Form State
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [bankName, setBankName] = useState('');
  const [bankAccountNum, setBankAccountNum] = useState('');
  const [bankInitBal, setBankInitBal] = useState(0);

  // Journal Voucher Form State
  const [isJvModalOpen, setIsJvModalOpen] = useState(false);
  const [jvDate, setJvDate] = useState(getTodayPersianStr());
  const [jvDesc, setJvDesc] = useState('');
  const [jvLines, setJvLines] = useState<Array<{ accountCode: string; debit: number; credit: number; description: string }>>([
    { accountCode: '', debit: 0, credit: 0, description: '' },
    { accountCode: '', debit: 0, credit: 0, description: '' }
  ]);

  // Handle Bank Adding
  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim()) {
      alertService.error('خطای تخصیص', 'پر کردن نام بانک یا صندوق الزامی است.');
      return;
    }

    onAddBankAccount({
      name: bankName,
      accountNumber: bankAccountNum || 'حساب نقدی'
    }, bankInitBal);

    alertService.success('ثبت حساب مالی', `حساب خزانه «${bankName}» با تراز اولیه با موفقیت راه‌اندازی گردید.`);
    setIsBankModalOpen(false);
    setBankName('');
    setBankAccountNum('');
    setBankInitBal(0);
  };

  // Journal manual entry handlers
  const handleAddJvRow = () => {
    setJvLines([...jvLines, { accountCode: '', debit: 0, credit: 0, description: '' }]);
  };

  const handleRemoveJvRow = (idx: number) => {
    if (jvLines.length <= 2) return;
    setJvLines(jvLines.filter((_, i) => i !== idx));
  };

  const handleJvLineChange = (idx: number, field: string, val: any) => {
    const updated = [...jvLines];
    updated[idx] = {
      ...updated[idx],
      [field]: val
    };
    
    // Auto clear conflicting debit/credit values
    if (field === 'debit' && Number(val) > 0) {
      updated[idx].credit = 0;
    } else if (field === 'credit' && Number(val) > 0) {
      updated[idx].debit = 0;
    }

    setJvLines(updated);
  };

  // Balance computation check
  const calculateJvTotals = () => {
    const sumDebit = jvLines.reduce((acc, curr) => acc + Number(curr.debit || 0), 0);
    const sumCredit = jvLines.reduce((acc, curr) => acc + Number(curr.credit || 0), 0);
    const difference = Math.abs(sumDebit - sumCredit);
    return { sumDebit, sumCredit, difference, isBalanced: difference === 0 };
  };

  const handleSaveJv = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Filter lines
    const validLines = jvLines.filter(line => line.accountCode !== '');
    if (validLines.length < 2) {
      alertService.error('خطای ساختار سند', 'سند حسابداری حداقل باید شامل ۲ سطر معتبر بدهکار/بستانکار باشد.');
      return;
    }

    const { sumDebit, sumCredit, isBalanced } = calculateJvTotals();
    if (!isBalanced) {
      alertService.error(
        'عدم تراز سند حسابداری ⚠️',
        `تراز سند نامتعادل است. تفاوت مبلغ بدهکار و بستانکار باید صفر باشد. (مجموع بدهکار: ${formatCurrency(sumDebit)} | مجموع بستانکار: ${formatCurrency(sumCredit)})`
      );
      return;
    }

    const compiledLines = validLines.map(line => {
      const coa = chartOfAccounts.find(c => c.code === line.accountCode)!;
      return {
        accountCode: line.accountCode,
        accountName: coa.name,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
        description: line.description || jvDesc || 'ثبت دستی سند حسابداری'
      };
    });

    onAddJournalEntry({
      date: jvDate,
      description: jvDesc || 'ثبت سند حسابداری دستی معین کل',
      isConfirmed: true,
      lines: compiledLines
    });

    alertService.success('ثبت سند موفق', 'سند حسابداری شماره جدید با موفقیت موازنه، ثبت و در تراز کل تایید شد.');
    setIsJvModalOpen(false);
    setJvDesc('');
    setJvLines([
      { accountCode: '', debit: 0, credit: 0, description: '' },
      { accountCode: '', debit: 0, credit: 0, description: '' }
    ]);
  };

  const handleDeleteJv = (id: string, docNum: string) => {
    alertService.confirm(
      'حذف سند حسابداری دستی؟',
      `با حذف سند شماره «${docNum}»، تراز موازنه مربوطه ممکن است به هم بخورد.`,
      'بله، حذف از دفاتر',
      'انصراف دفتری'
    ).then((res) => {
      if (res.isConfirmed) {
        onDeleteJournalEntry(id);
        alertService.success('سیستم حسابداری بورس', `سند دستی «${docNum}» حذف و از حساب معین خارج شد.`);
      }
    });
  };

  const jvTotals = calculateJvTotals();

  return (
    <div className="space-y-6">
      
      {/* Tab controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-xl self-start shrink-0">
          <button
            onClick={() => setActiveSubTab('BANK')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'BANK' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Building2 className="h-4 w-4" />
            حساب‌های خزانه (بانک‌ها و صندوق)
          </button>
          
          <button
            onClick={() => setActiveSubTab('JOURNAL_VOUCHER')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'JOURNAL_VOUCHER' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <NotebookTabs className="h-4 w-4" />
            اسناد حسابداری (دفتر روزنامه)
          </button>

          <button
            onClick={() => setActiveSubTab('TRIAL_BALANCE')}
            id="open-trial-balance-sheet-tab-btn"
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeSubTab === 'TRIAL_BALANCE' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="h-4 w-4" />
            تراز آزمایشی کل
          </button>
        </div>

        <div className="flex gap-2">
          {activeSubTab === 'BANK' && (
            <button
              onClick={() => setIsBankModalOpen(true)}
              className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              افتتاح حساب بانکی / صندوق
            </button>
          )}

          {activeSubTab === 'JOURNAL_VOUCHER' && (
            <button
              onClick={() => setIsJvModalOpen(true)}
              id="new-manual-journal-voucher-btn"
              className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold py-2 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              ثبت سند حسابداری جدید
            </button>
          )}
        </div>
      </div>

      {/* SUB-VIEW 1: TREASURY DRAWER (BANK AND CASH TILLS) */}
      {activeSubTab === 'BANK' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {bankAccounts.map((account) => (
            <div key={account.id} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-800">{account.name}</h4>
                  <span className="text-[11px] text-slate-400 font-mono">شماره حساب: {toPersianNumbers(account.accountNumber)}</span>
                </div>
                <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                  account.accountNumber === 'صندوق اصلی' || account.accountNumber === 'صندوق اصلی شرکت'
                    ? 'bg-amber-50 text-amber-600' 
                    : 'bg-sky-50 text-sky-600'
                }`}>
                  {account.accountNumber === 'صندوق اصلی' || account.accountNumber === 'صندوق اصلی شرکت' ? <Coins className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500 font-bold">موجودی صندوق/بانک:</span>
                <span className="text-sm font-black font-mono text-slate-950">
                  {formatCurrency(account.balance)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SUB-VIEW 2: JOURNAL DISPOSITION (اسناد دستی دفتر روزنامه) */}
      {activeSubTab === 'JOURNAL_VOUCHER' && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-700 text-xs font-bold border-b border-slate-150">
                  <th className="p-4 w-12">ردیف</th>
                  <th className="p-4">شماره سند</th>
                  <th className="p-4">تاریخ ثبت</th>
                  <th className="p-4">شرح سند</th>
                  <th className="p-4 text-center">تعداد آرتیکل‌ها</th>
                  <th className="p-4 text-left">مجموع تراز موازنه (ریال)</th>
                  <th className="p-4 text-center">اقدامات</th>
                </tr>
              </thead>
              <tbody>
                {journalEntries.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-slate-400 text-sm font-medium">
                      هیچ سند حسابداری دستی یافت نشد. برای ثبات موازنه دکمه بالا را لمس کنید!
                    </td>
                  </tr>
                ) : (
                  journalEntries.map((je, idx) => {
                    const sumBalanced = je.lines.reduce((acc, curr) => acc + curr.debit, 0);
                    return (
                      <tr key={je.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition text-xs">
                        <td className="p-4 font-mono text-slate-400">{toPersianNumbers(idx + 1)}</td>
                        <td className="p-4 font-mono font-bold text-slate-700">{toPersianNumbers(je.docNumber)}</td>
                        <td className="p-4 font-mono text-slate-500">{toPersianNumbers(je.date)}</td>
                        <td className="p-4 font-bold text-slate-800">{je.description}</td>
                        <td className="p-4 text-center font-mono text-slate-400">{toPersianNumbers(je.lines.length)} آرتیکل</td>
                        <td className="p-4 text-left font-mono font-black text-emerald-600">{formatCurrency(sumBalanced)}</td>
                        <td className="p-4 text-center">
                          <button
                            onClick={() => handleDeleteJv(je.id, je.docNumber)}
                            className="p-1 px-2.5 border border-red-200 text-red-500 hover:bg-red-50 rounded-lg transition text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3 w-3" />
                            حذف سند
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-VIEW 3: TRIAL BALANCE SHEET (تراز آزمایشی کل حساب‌های دفتر مالی) */}
      {activeSubTab === 'TRIAL_BALANCE' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">تراز آزمایشی آزمون کدهای معین</h3>
            <p className="text-xs text-slate-500 mt-1">تراز برابری بوم کل دفتر کل و کدهای معین حسابداری به روزرسانی شده</p>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-right border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-250">
                  <th className="p-3">کد حساب</th>
                  <th className="p-3">عنوان معین حساب</th>
                  <th className="p-3">گروه حسابداری</th>
                  <th className="p-3 text-left bg-amber-50 text-amber-900 border-l border-slate-200">گردش بدهکار (ریال)</th>
                  <th className="p-3 text-left bg-rose-50 text-rose-900 border-l border-slate-200">گردش بستانکار (ریال)</th>
                  <th className="p-3 text-left">مانده نهایی حساب (ریال)</th>
                </tr>
              </thead>
              <tbody>
                {chartOfAccounts.map((coa) => {
                  let debitSum = 0;
                  let creditSum = 0;

                  // Evaluate transaction flows from Journal entries
                  journalEntries.forEach(entry => {
                    entry.lines.forEach(line => {
                      if (line.accountCode === coa.code) {
                        debitSum += line.debit;
                        creditSum += line.credit;
                      }
                    });
                  });

                  // Add Seed/Initial values to make reports beautiful
                  const dummyInitial = coa.balance;
                  if (dummyInitial > 0) {
                    debitSum += dummyInitial;
                  } else {
                    creditSum += Math.abs(dummyInitial);
                  }

                  const balFinal = debitSum - creditSum;

                  return (
                    <tr key={coa.code} className="border-b border-slate-100 last:border-none hover:bg-slate-50/50 text-xs">
                      <td className="p-3 font-mono font-bold text-slate-500">{toPersianNumbers(coa.code)}</td>
                      <td className="p-3 font-bold text-slate-800">{coa.name}</td>
                      <td className="p-3 text-slate-400 font-medium">
                        {coa.type === 'ASSET' && 'دارایی‌ها'}
                        {coa.type === 'LIABILITY' && 'بدهی‌ها'}
                        {coa.type === 'EQUITY' && 'سهم سرمایه'}
                        {coa.type === 'REVENUE' && 'درآمد مستقیم'}
                        {coa.type === 'EXPENSE' && 'هزینه‌ها'}
                      </td>
                      <td className="p-3 text-left bg-amber-50/20 text-amber-600 font-mono font-bold border-l border-slate-200">
                        {debitSum > 0 ? formatCurrency(debitSum, '') : '۰'}
                      </td>
                      <td className="p-3 text-left bg-rose-50/20 text-rose-600 font-mono font-bold border-l border-slate-200">
                        {creditSum > 0 ? formatCurrency(creditSum, '') : '۰'}
                      </td>
                      <td className="p-3 text-left font-mono font-black text-slate-900">
                        {balFinal === 0 ? '۰' : formatCurrency(Math.abs(balFinal), '')}
                        {balFinal > 0 && <span className="text-[10px] text-amber-600 mr-1">(بدهکار)</span>}
                        {balFinal < 0 && <span className="text-[10px] text-rose-600 mr-1">(بستانکار)</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Opening Bank Account Modal Container */}
      {isBankModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-sky-450" />
                <h3 className="font-bold text-sm">افتتاح حساب مالی / صندوق جدید</h3>
              </div>
              <button 
                onClick={() => setIsBankModalOpen(false)}
                className="p-1 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddBank} className="p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">نام بانک و عنوان صندوق <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="مثال: بانک تجارت - شعبه دانشگاه"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">شماره کارت یا شماره حساب دفتری</label>
                <input
                  type="text"
                  placeholder="مثال: ۵۸۵۹-۸۳۷۰-۰۰۰۰-۱۱۱۱"
                  value={bankAccountNum}
                  onChange={(e) => setBankAccountNum(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">موجودی واریزی افتتاحیه (ریال)</label>
                <input
                  type="number"
                  value={bankInitBal}
                  onChange={(e) => setBankInitBal(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono text-left"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBankModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف دفتری
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  تایید افتتاح حساب
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Journal Entry (JV) Builder Modal */}
      {isJvModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <NotebookTabs className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">ثبت دستی سند حسابداری دوطرفه</h3>
              </div>
              <button 
                onClick={() => setIsJvModalOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveJv} className="p-5 space-y-4">
              
              {/* Header date / General desc */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">تاریخ سند مالی</label>
                  <input
                    type="text"
                    required
                    value={jvDate}
                    onChange={(e) => setJvDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none font-mono text-center"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">شرح کلی سند حسابداری دستی</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: ثبت سرمایه‌گذاری نقدی غیرمستقیم شریک جدید سال مالی"
                    value={jvDesc}
                    onChange={(e) => setJvDesc(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none"
                  />
                </div>
              </div>

              {/* Transaction Articles Matrix (آرتیکل‌های سند) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-200">
                      <th className="p-3 w-12 col-span-1">ردیف</th>
                      <th className="p-3 w-64">حساب تفصیلی / معین</th>
                      <th className="p-3 text-left w-48 bg-amber-50">بدهکار (ریال)</th>
                      <th className="p-3 text-left w-48 bg-rose-50">بستانکار (ریال)</th>
                      <th className="p-3">شرح آرتیکل خطی</th>
                      <th className="p-3 w-12 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jvLines.map((line, idx) => (
                      <tr key={idx} className="border-b border-slate-100 text-xs">
                        <td className="p-3 text-slate-400 font-mono">{toPersianNumbers(idx + 1)}</td>
                        <td className="p-3">
                          <select
                            value={line.accountCode}
                            required
                            onChange={(e) => handleJvLineChange(idx, 'accountCode', e.target.value)}
                            className="bg-transparent border border-slate-200 rounded-lg p-1.5 w-full text-xs"
                          >
                            <option value="">-- گزینش حساب از کدینگ --</option>
                            {chartOfAccounts.map(coa => (
                              <option key={coa.code} value={coa.code}>[{toPersianNumbers(coa.code)}] {coa.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-left bg-amber-50/20">
                          <input
                            type="number"
                            value={line.debit || ''}
                            onChange={(e) => handleJvLineChange(idx, 'debit', Number(e.target.value))}
                            className="bg-transparent text-left font-mono focus:outline-none w-full text-amber-900 border-b border-slate-200"
                          />
                        </td>
                        <td className="p-3 text-left bg-rose-50/20">
                          <input
                            type="number"
                            value={line.credit || ''}
                            onChange={(e) => handleJvLineChange(idx, 'credit', Number(e.target.value))}
                            className="bg-transparent text-left font-mono focus:outline-none w-full text-rose-900 border-b border-slate-200"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            placeholder="شرح این ردیف"
                            value={line.description}
                            onChange={(e) => handleJvLineChange(idx, 'description', e.target.value)}
                            className="bg-transparent focus:outline-none w-full"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveJvRow(idx)}
                            className="text-red-500 hover:text-red-700 transition"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Add row */}
              <button
                type="button"
                onClick={handleAddJvRow}
                className="text-xs text-sky-600 hover:text-sky-750 font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="h-4.5 w-4.5" />
                افزودن آرتیکل ردیف جدید
              </button>

              {/* Difference balances confirmation */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-slate-50 border border-slate-150 rounded-2xl gap-4">
                <div className="text-xs flex flex-wrap gap-4 text-slate-500 font-bold">
                  <span>بدهکار کل: <span className="text-amber-600 font-mono font-black">{formatCurrency(jvTotals.sumDebit)}</span></span>
                  <span>بستانکار کل: <span className="text-rose-600 font-mono font-black">{formatCurrency(jvTotals.sumCredit)}</span></span>
                  <span>اختلاف موازنه: <span className={`font-mono font-black ${jvTotals.isBalanced ? 'text-emerald-600' : 'text-red-600'}`}>{formatCurrency(jvTotals.difference)}</span></span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsJvModalOpen(false)}
                    className="px-4 py-2 bg-slate-200 hover:bg-slate-350 rounded-xl text-xs font-bold transition font-sans cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    id="manual-journal-submit-btn"
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="h-4 w-4 text-emerald-400" />
                    تایید و موازنه نهایی سند منقول
                  </button>
                </div>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
