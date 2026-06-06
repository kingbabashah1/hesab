import React, { useState } from 'react';
import { 
  CalendarClock, 
  Plus, 
  Trash2, 
  Search, 
  Coins, 
  HelpCircle, 
  ListOrdered, 
  X, 
  Check, 
  User, 
  TrendingUp, 
  Printer,
  ChevronRight
} from 'lucide-react';
import { InstallmentPlan, Invoice, Contact, PaymentMethod } from '../types';
import { formatCurrency, toPersianNumbers, alertService, getTodayPersianStr } from '../utils';

interface InstallmentsProps {
  installmentPlans: InstallmentPlan[];
  invoices: Invoice[];
  contacts: Contact[];
  onAddInstallmentPlan: (plan: Omit<InstallmentPlan, 'id' | 'totalWithInterest' | 'amountPerInstallment' | 'items' | 'contactName' | 'invoiceNumber'>) => void;
  onPayInstallment: (planId: string, installmentNumber: number) => void;
  onDeletePlan: (id: string) => void;
}

export default function Installments({
  installmentPlans,
  invoices,
  contacts,
  onAddInstallmentPlan,
  onPayInstallment,
  onDeletePlan
}: InstallmentsProps) {
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  // Form states to create booklet
  const [formInvoiceId, setFormInvoiceId] = useState('');
  const [formInstallmentCount, setFormInstallmentCount] = useState(6);
  const [formInterestRate, setFormInterestRate] = useState(0); // %% Interest
  const [formStartDate, setFormStartDate] = useState('۱۴۰۵/۰۳/۲۰');
  const [formIntervalDays, setFormIntervalDays] = useState(30); // Monthly

  // Filter out credit/unpaid invoices to offer installment options
  const eligibleInvoices = invoices.filter(
    inv => !installmentPlans.some(plan => plan.invoiceId === inv.id)
  );

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formInvoiceId) {
      alertService.error('خطای تخصیص', 'پر کردن شماره فاکتور مبدا الزامی است.');
      return;
    }

    const targetInvoice = invoices.find(i => i.id === formInvoiceId);
    if (!targetInvoice) return;

    onAddInstallmentPlan({
      invoiceId: formInvoiceId,
      contactId: targetInvoice.contactId,
      totalAmount: targetInvoice.totalAmount,
      installmentCount: formInstallmentCount,
      interestRate: formInterestRate,
      startDate: formStartDate,
      intervalDays: formIntervalDays
    });

    alertService.success('دفترچه اقساط صادر شد', `دفترچه اقساط با موفقیت بر روی فاکتور ${targetInvoice.invoiceNumber} به تعداد ${formInstallmentCount} قسط طرح‌ریزی و ثبت کل گردید.`);
    setIsCreateOpen(false);
    setFormInvoiceId('');
  };

  const handlePay = (planId: string, itemNum: number, amount: number) => {
    alertService.confirm(
      'آیا از اخذ و ثبت پرداخت قسط مطمئن هستید؟',
      `قسط شماره ${toPersianNumbers(itemNum)} به ارزش ${formatCurrency(amount)} تسویه نقدی شده و فیش آن صادر می‌گردد.`,
      'بله، ثبت وصول قسط',
      'انصراف'
    ).then((res) => {
      if (res.isConfirmed) {
        onPayInstallment(planId, itemNum);
        alertService.success('وصول موفقیت‌آمیز القسط', `تراکنش دریافت نقلیه قسط شماره ${itemNum} با موفقیت در خزانه دفتری ثبت شد.`);
      }
    });
  };

  const handleDeletePlanConfirm = (id: string, clientName: string) => {
    alertService.confirm(
      'آیا مایلید این دفترچه محاسباتی اقساط را حذف کنید؟',
      `با حذف دفترچه اقساط شخص «${clientName}»، تمام تراکنش‌های متصل به آن لغو دفتری خواهند شد.`,
      'حذف کامل دفترچه',
      'انصراف'
    ).then((res) => {
      if (res.isConfirmed) {
        onDeletePlan(id);
        alertService.success('دفترچه قسط ابطال شد', `کلیه اسناد دفترچه قسط مخاطب حذف گردید.`);
      }
    });
  };

  // Searching
  const filteredPlans = installmentPlans.filter(p => {
    return p.contactName.toLowerCase().includes(searchQuery.toLowerCase()) || 
           p.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const activePlan = installmentPlans.find(p => p.id === selectedPlanId);

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">سیستم مدیریت اقساط (دفترچه اقساط)</h2>
          <p className="text-sm text-slate-500 mt-1">طرح‌ریزی اقساط فاکتورهای فروش نسیه، تعدیل کارمزد ماهیانه، پیگیری سررسیدها</p>
        </div>
        <button
          onClick={() => setIsCreateOpen(true)}
          id="new-installment-plan-gen-btn"
          className="bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-lg shadow-slate-900/10 cursor-pointer self-start"
        >
          <Plus className="h-4.5 w-4.5" />
          صدور دفترچه اقساط جدید
        </button>
      </div>

      {/* Main section splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Side: Plans List (span 5) */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between gap-4 min-h-[500px]">
          <div className="space-y-4">
            
            <div className="relative">
              <Search className="absolute right-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="جستجوی دفترچه بر اساس نام شخص یا فاکتور..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-800 transition text-right"
              />
            </div>

            <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
              {filteredPlans.length === 0 ? (
                <div className="text-center py-16 text-slate-450 text-xs font-semibold">
                  هیچ دفترچه قسطی ثبت یا فیلتر نشده است.
                </div>
              ) : (
                filteredPlans.map((plan) => {
                  const paidCount = plan.items.filter(item => item.isPaid).length;
                  const isFullyPaid = paidCount === plan.installmentCount;
                  
                  return (
                    <div 
                      key={plan.id}
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`p-3.5 rounded-xl border transition text-right relative overflow-hidden flex items-center justify-between cursor-pointer ${
                        selectedPlanId === plan.id 
                          ? 'bg-sky-50/50 border-sky-400/50 shadow-md shadow-sky-500/5' 
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{plan.contactName}</span>
                          {isFullyPaid && (
                            <span className="bg-emerald-50 text-emerald-600 text-[9px] px-1.5 py-0.2 rounded-full font-bold">تسویه کل اقساط</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-slate-450 font-bold">
                          <span>فاکتور: {toPersianNumbers(plan.invoiceNumber)}</span>
                          <span>•</span>
                          <span>اقساط: {toPersianNumbers(paidCount)} از {toPersianNumbers(plan.installmentCount)} قسط وصولی</span>
                        </div>
                      </div>

                      <div className="text-left space-y-1">
                        <span className="text-xs font-black font-mono text-slate-900 block truncate">
                          {formatCurrency(plan.totalWithInterest)}
                        </span>
                        <span className="text-[9px] text-slate-400 block font-bold">سررسید بعدی: {toPersianNumbers(plan.items.find(i => !i.isPaid)?.dueDate || 'خاتمه اقساط')}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>

        {/* Right Side: Installments booklet Grid (span 7) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm min-h-[500px] flex flex-col justify-between">
          {activePlan ? (
            <div className="space-y-5">
              
              <div className="pb-3 border-b border-slate-150 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-800">کارت چرخشی اقساط: {activePlan.contactName}</h3>
                  <span className="text-[10px] text-slate-450 font-bold font-mono mt-0.5 block">شماره دفترچه توافق‌نامه: {toPersianNumbers(activePlan.id)}</span>
                </div>
                
                <button
                  onClick={() => handleDeletePlanConfirm(activePlan.id, activePlan.contactName)}
                  className="text-xs text-red-500 hover:text-red-600 font-bold bg-red-50 hover:bg-red-100/65 border border-red-100 p-2 rounded-xl transition cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="h-4 w-4" />
                  ابطال دفترچه محاسباتی
                </button>
              </div>

              {/* Financial block parameters summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-150">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">مجموع بدهکاری اصل فاکتور:</span>
                  <span className="text-xs font-bold text-slate-800 font-mono">{formatCurrency(activePlan.totalAmount, '')} ریال</span>
                </div>
                
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">اضافات درصد کارمزد:</span>
                  <span className="text-xs font-black text-slate-800 font-mono">{toPersianNumbers(activePlan.interestRate)}٪</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">کل بدهی محاسباتی:</span>
                  <span className="text-xs font-bold text-slate-800 font-mono">{formatCurrency(activePlan.totalWithInterest, '')} ریال</span>
                </div>

                <div>
                  <span className="text-[10px] text-slate-400 font-bold block">مبلغ هر قسط:</span>
                  <span className="text-xs font-black text-sky-600 font-mono">{formatCurrency(activePlan.amountPerInstallment)}</span>
                </div>
              </div>

              {/* Installments table list */}
              <div className="border border-slate-250 rounded-xl overflow-hidden max-h-[290px] overflow-y-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-200">
                      <th className="p-3">شماره قسط</th>
                      <th className="p-3">تاریخ سررسید قسط</th>
                      <th className="p-3">مبلغ قسط (ریال)</th>
                      <th className="p-3 text-center">وضعیت قسط</th>
                      <th className="p-3 text-left">اقدامات وصول</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activePlan.items.map((item) => (
                      <tr key={item.installmentNumber} className="border-b border-slate-100 text-xs hover:bg-slate-50/40">
                        <td className="p-3 font-mono font-bold text-slate-500">قسط {toPersianNumbers(item.installmentNumber)}</td>
                        <td className="p-3 font-mono text-slate-700">{toPersianNumbers(item.dueDate)}</td>
                        <td className="p-3 font-mono font-bold text-slate-800">{formatCurrency(item.amount, '')}</td>
                        <td className="p-3 text-center">
                          <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                            item.isPaid 
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                              : 'bg-red-50 border-red-200 text-red-700 font-black'
                          }`}>
                            {item.isPaid ? 'وصول شده' : 'سررسید معوقه'}
                          </span>
                        </td>
                        <td className="p-3 text-left">
                          {!item.isPaid ? (
                            <button
                              onClick={() => handlePay(activePlan.id, item.installmentNumber, item.amount)}
                              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg transition cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Coins className="h-3 w-3" />
                              وصول قسط
                            </button>
                          ) : (
                            <div className="text-[10px] font-bold text-slate-400">
                              وصل شده در: {toPersianNumbers(item.paymentDate ?? '۱۴۰۵/۰۳/۱۶')}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Print Receipt booklet */}
              <div className="pt-2 border-t border-slate-100 flex items-center justify-end">
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold font-sans cursor-pointer flex items-center gap-2"
                >
                  🖨️ پرینت گزارش دفترچه اقساط خریدار
                </button>
              </div>

            </div>
          ) : (
            <div className="text-center py-24 text-slate-400 text-xs font-bold border-2 border-dashed border-slate-150 rounded-2xl flex flex-col items-center justify-center gap-3">
              <CalendarClock className="h-10 w-10 text-slate-300" />
              <span>جهت مرور کاتالوگ اقساط و ثبت وصول هر قسط، یکی از قسط‌بندی‌ها را در ابزار ستونی سمت راست لمس کنید.</span>
            </div>
          )}
        </div>

      </div>

      {/* Creation Modal Booklet Generator */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in zoom-in-95 duration-200">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5 text-sky-450" />
                <h3 className="font-bold text-sm">تولید هوشمند دفترچه اقساط مشتری</h3>
              </div>
              <button 
                onClick={() => setIsCreateOpen(false)}
                className="p-1 hover:bg-slate-850 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="p-5 space-y-4">
              
              {/* Select Eligible Invoice */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">انتخاب فاکتور فروش نسیه هدف: <span className="text-red-500">*</span></label>
                <select
                  value={formInvoiceId}
                  required
                  onChange={(e) => setFormInvoiceId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-950"
                >
                  <option value="">-- گزینش فاکتور متمم بدهکار --</option>
                  {eligibleInvoices.map((inv) => (
                    <option key={inv.id} value={inv.id}>[{inv.invoiceNumber}] • {inv.contactName} • کل فاکتور: {formatCurrency(inv.totalAmount)}</option>
                  ))}
                  {eligibleInvoices.length === 0 && (
                    <option disabled value="">⚠️ هیچ فاکتور تسویه نشده نسیه بدون قسط‌بندی فعلی در دسترس نیست.</option>
                  )}
                </select>
              </div>

              {/* Installments count and interest multiplier */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">تعداد ماه‌های قسط‌بندی (اقساط)</label>
                  <input
                    type="number"
                    min={2}
                    max={48}
                    required
                    value={formInstallmentCount}
                    onChange={(e) => setFormInstallmentCount(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-950 font-mono text-center"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">درصد کارمزد ماهیانه اضافه (سود)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={formInterestRate}
                    onChange={(e) => setFormInterestRate(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-950 font-mono text-center"
                  />
                </div>
              </div>

              {/* Starting date & Interval duration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">تاریخ سررسید قسط اول</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: ۱۴۰۵/۰۴/۲۰"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-950 font-mono text-center"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">بازه سررسیدها (روزانه)</label>
                  <select
                    value={formIntervalDays}
                    onChange={(e) => setFormIntervalDays(Number(e.target.value))}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none"
                  >
                    <option value={30}>سی روزه (ماهانه)</option>
                    <option value={15}>پانزده روزه (دو هفته یکبار)</option>
                    <option value={7}>هفت روزه (هفتگی)</option>
                  </select>
                </div>
              </div>

              {/* Form buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف دفتری
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer flex items-center gap-1.5"
                >
                  ✓ طرح‌ریزی و تولید اقساط
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
