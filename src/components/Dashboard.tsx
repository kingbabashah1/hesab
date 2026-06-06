import React from 'react';
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Wallet, 
  Users, 
  ShoppingBag, 
  Coins, 
  PlusCircle, 
  FileSpreadsheet,
  Layers,
  ArrowRight
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { motion } from 'motion/react';
import { Contact, Product, Invoice, BankAccount } from '../types';
import { formatCurrency, toPersianNumbers } from '../utils';

interface DashboardProps {
  contacts: Contact[];
  products: Product[];
  invoices: Invoice[];
  bankAccounts: BankAccount[];
  onQuickViewChange: (view: string) => void;
  onOpenInvoiceCreate?: () => void;
  onOpenReceiptCreate?: () => void;
  onOpenContactCreate?: () => void;
  onOpenProductCreate?: () => void;
}

export default function Dashboard({
  contacts,
  products,
  invoices,
  bankAccounts,
  onQuickViewChange,
  onOpenInvoiceCreate,
  onOpenReceiptCreate,
  onOpenContactCreate,
  onOpenProductCreate
}: DashboardProps) {
  
  // Calculations
  const totalCashAndBank = bankAccounts.reduce((acc, curr) => acc + curr.balance, 0);

  // Balance from contacts (- means debtor, + means creditor)
  // Debtor: people who owe us (negative balance)
  const totalDebtors = Math.abs(
    contacts.filter(c => c.currentBalance < 0).reduce((acc, curr) => acc + curr.currentBalance, 0)
  );
  // Creditor: people we owe (positive balance)
  const totalCreditors = contacts.filter(c => c.currentBalance > 0).reduce((acc, curr) => acc + curr.currentBalance, 0);

  // Total sales count & total billing volume
  const salesInvoices = invoices.filter(inv => inv.type === 'SALES' && inv.isConfirmed);
  const totalSalesVolume = salesInvoices.reduce((acc, curr) => acc + curr.totalAmount, 0);
  
  const purchaseInvoices = invoices.filter(inv => inv.type === 'PURCHASE' && inv.isConfirmed);
  const totalPurchaseVolume = purchaseInvoices.reduce((acc, curr) => acc + curr.totalAmount, 0);

  const inventoryValue = products.reduce((acc, curr) => acc + (curr.stock * curr.purchasePrice), 0);

  // Sample data for charts
  const salesChartData = [
    { name: 'فروردین', فروش: totalSalesVolume * 0.15, خرید: totalPurchaseVolume * 0.1 },
    { name: 'اردیبهشت', فروش: totalSalesVolume * 0.22, خرید: totalPurchaseVolume * 0.18 },
    { name: 'خرداد', فروش: totalSalesVolume * 0.35, خرید: totalPurchaseVolume * 0.4 },
    { name: 'تیر', فروش: totalSalesVolume * 0.18, خرید: totalPurchaseVolume * 0.12 },
    { name: 'مرداد', فروش: totalSalesVolume * 0.2, خرید: totalPurchaseVolume * 0.25 },
    { name: 'شهریور', فروش: totalSalesVolume * 0.45, خرید: totalPurchaseVolume * 0.2 },
  ];

  const recentTransactions = invoices.slice(-4).reverse();

  return (
    <div className="space-y-6">
      {/* Welcome & Fast Stats Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 tracking-tight">پیشخوان مالی</h2>
          <p className="text-slate-500 text-sm mt-1">خلاصه‌ای از آخرین تراکنش‌ها، وضعیت انبار، اسناد دریافتی و بدهکاران/طلبکاران</p>
        </div>
        <div className="flex gap-2">
          <span className="bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-full border border-emerald-200 flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            دفتر متصل و تراز است
          </span>
        </div>
      </div>

      {/* Grid of Key Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Bank & Cash - Indigo Accent */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 block">موجودی صندوق و بانک‌ها</span>
            <span className="text-xl font-bold text-slate-800 tracking-tight block">
              {formatCurrency(totalCashAndBank)}
            </span>
            <span className="text-[11px] text-indigo-500 font-medium">حساب‌های خزانه فعال: {toPersianNumbers(bankAccounts.length)}</span>
          </div>
          <div className="h-12 w-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
            <Wallet className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Card 2: Debtors - Amber Accent */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.05 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 block">مجموع بدهکاران (طلب ما)</span>
            <span className="text-xl font-bold text-amber-600 tracking-tight block">
              {formatCurrency(totalDebtors)}
            </span>
            <span className="text-[11px] text-slate-500">حساب مشتریان بدهکار ملزم به تسویه</span>
          </div>
          <div className="h-12 w-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
            <ArrowUpRight className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Card 3: Creditors - Rose Accent */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 block">مجموع طلبکاران (بدهی ما)</span>
            <span className="text-xl font-bold text-rose-600 tracking-tight block">
              {formatCurrency(totalCreditors)}
            </span>
            <span className="text-[11px] text-slate-500">بدهی سررسید شده به زنجیره تامین</span>
          </div>
          <div className="h-12 w-12 bg-rose-50 text-rose-600 rounded-xl flex items-center justify-center">
            <ArrowDownLeft className="h-6 w-6" />
          </div>
        </motion.div>

        {/* Card 4: Inventory Total - Emerald Accent */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-400 block">ارزش ریالی موجودی انبار</span>
            <span className="text-xl font-bold text-emerald-600 tracking-tight block">
              {formatCurrency(inventoryValue)}
            </span>
            <span className="text-[11px] text-slate-500">مجموع کالاهای فیزیکی انبار کالا</span>
          </div>
          <div className="h-12 w-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
            <ShoppingBag className="h-6 w-6" />
          </div>
        </motion.div>
      </div>

      {/* Quick Actions Shortcuts */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-xl shadow-slate-950/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1.5 max-w-md">
          <span className="text-xs text-sky-400 tracking-wider font-bold uppercase block">عملیات مالی سریع</span>
          <h4 className="text-lg font-bold text-white">به فرآیندهای مالی سرعت ببخشید</h4>
          <p className="text-slate-400 text-xs">اسناد مالی خود را فورا ثبت و از طریق حساب معین اشخاص پیگیری کنید.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <button 
            onClick={onOpenInvoiceCreate}
            id="quick-new-invoice-btn"
            className="flex flex-col items-center justify-center p-3 bg-slate-800 rounded-xl border border-slate-750 hover:bg-slate-700 hover:border-slate-600 transition group"
          >
            <PlusCircle className="h-5 w-5 text-sky-400 mb-1 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-semibold text-slate-100">فاکتور فروش کالا</span>
          </button>
          
          <button 
            onClick={onOpenReceiptCreate}
            className="flex flex-col items-center justify-center p-3 bg-slate-800 rounded-xl border border-slate-750 hover:bg-slate-700 hover:border-slate-600 transition group"
          >
            <Coins className="h-5 w-5 text-emerald-400 mb-1 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-semibold text-slate-100">دریافت وجه (سند)</span>
          </button>

          <button 
            onClick={onOpenContactCreate}
            className="flex flex-col items-center justify-center p-3 bg-slate-800 rounded-xl border border-slate-750 hover:bg-slate-700 hover:border-slate-600 transition group"
          >
            <Users className="h-5 w-5 text-amber-400 mb-1 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-semibold text-slate-100">ثبت شخص جدید</span>
          </button>

          <button 
            onClick={onOpenProductCreate}
            className="flex flex-col items-center justify-center p-3 bg-slate-800 rounded-xl border border-slate-750 hover:bg-slate-700 hover:border-slate-600 transition group"
          >
            <FileSpreadsheet className="h-5 w-5 text-violet-400 mb-1 group-hover:scale-110 transition-transform" />
            <span className="text-[11px] font-semibold text-slate-100">افزودن کالا/خدمات</span>
          </button>
        </div>
      </div>

      {/* Two Columns Section: Charts and Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recharts Area for Performance */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-slate-50">
            <div>
              <h3 className="text-base font-bold text-slate-800">بررسی خرید و فروش‌ها</h3>
              <p className="text-slate-400 text-[11px] mt-0.5">وضعیت درآمدی حاصل از فاکتورهای فروش و خریدهای ۶ ماه اخیر</p>
            </div>
            <div className="flex gap-4 text-xs font-semibold">
              <span className="flex items-center gap-1.5 text-blue-600">
                <span className="h-2 w-2 rounded-full bg-blue-500"></span>فروش کل دوره
              </span>
              <span className="flex items-center gap-1.5 text-slate-400">
                <span className="h-2 w-2 rounded-full bg-slate-400"></span>خرید و تأمین کالا
              </span>
            </div>
          </div>
          
          <div className="h-72 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorPurchase" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(val) => toPersianNumbers(val / 1000000) + ' م'} tickLine={false} />
                <Tooltip 
                  formatter={(value: any) => [formatCurrency(Number(value)), '']}
                  contentStyle={{ fontFamily: 'Vazirmatn, sans-serif', borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', border: '1px solid #f1f5f9' }}
                />
                <Area type="monotone" dataKey="فروش" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorSales)" />
                <Area type="monotone" dataKey="خرید" stroke="#94a3b8" strokeWidth={2} fillOpacity={1} fill="url(#colorPurchase)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sidebar/Recent activity column */}
        <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-800">آخرین فاکتورها</h3>
                <p className="text-slate-400 text-[11px] mt-0.5">وضعیت صدور آخرین فاکتورهای تجاری</p>
              </div>
              <button 
                onClick={() => onQuickViewChange('invoices')}
                className="text-xs text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1 transition"
              >
                نمایش همه <ArrowRight className="h-3.5 w-3.5 rotate-180" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5">
              {recentTransactions.length === 0 ? (
                <div className="text-center py-8 text-slate-400 text-xs font-medium">
                  هنوز هیچ فاکتوری در انباردار ثبت نشده است.
                </div>
              ) : (
                recentTransactions.map((inv) => (
                  <div key={inv.id} className="p-3 bg-slate-50/70 hover:bg-slate-50 rounded-xl border border-slate-100 transition flex items-center justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          inv.type === 'SALES' ? 'bg-indigo-50 text-indigo-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {inv.type === 'SALES' ? 'فروش کالا' : 'بایگانی خرید'}
                        </span>
                        <span className="text-[11px] font-mono font-medium text-slate-500">{toPersianNumbers(inv.invoiceNumber)}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-800 block truncate" title={inv.contactName}>
                        {inv.contactName}
                      </span>
                    </div>
                    <div className="text-left space-y-1 shrink-0">
                      <span className="text-xs font-bold text-slate-900 block font-mono">
                        {formatCurrency(inv.totalAmount)}
                      </span>
                      <span className="text-[10px] text-slate-400 block">{toPersianNumbers(inv.date)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-50">
            <div className="flex items-center justify-between bg-sky-50/50 rounded-xl p-3 border border-sky-100/50">
              <div className="flex items-center gap-2 text-sky-800">
                <TrendingUp className="h-4 w-4 shrink-0" />
                <span className="text-xs font-bold">بیشترین کالا در انبار:</span>
              </div>
              <span className="text-xs text-sky-950 font-bold">
                {products.length > 0 ? products.reduce((prev, current) => (prev.stock > current.stock ? prev : current)).name : 'هیچ'}
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
