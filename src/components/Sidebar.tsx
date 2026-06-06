import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Boxes, 
  FileText, 
  CalendarClock, 
  Coins, 
  Settings, 
  LogOut, 
  Briefcase,
  ChevronDown,
  ChevronUp,
  Warehouse,
  Printer,
  BarChart4,
  BriefcaseBusiness
} from 'lucide-react';
import { toPersianNumbers } from '../utils';

interface SidebarProps {
  currentView: string;
  onViewChange: (view: string) => void;
  companyName: string;
  userName: string;
  onLogout: () => void;
}

export default function Sidebar({ 
  currentView, 
  onViewChange, 
  companyName, 
  userName, 
  onLogout 
}: SidebarProps) {
  
  // State to track expanded accordion sections
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    contacts: true,
    products: false,
    sales: false,
    inventory: false,
    settings: false,
  });

  const toggleGroup = (group: string) => {
    setOpenGroups(prev => ({
      ...prev,
      [group]: !prev[group]
    }));
  };

  // Check if current view is a child of a group to auto-highlight group headers
  const isContactsActive = currentView.startsWith('contacts');
  const isProductsActive = currentView.startsWith('products');
  const isSalesActive = currentView.startsWith('invoices') || currentView.startsWith('sales');
  const isInventoryActive = currentView.startsWith('inventory');
  const isSettingsActive = currentView.startsWith('settings');

  return (
    <div className="w-72 bg-slate-900 text-slate-100 flex flex-col justify-between h-full border-l border-slate-800 shadow-2xl z-10 no-print">
      <div>
        {/* Enterprise Branding */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-gradient-to-tr from-sky-400 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Briefcase className="h-5.5 w-5.5 text-white" />
            </div>
            <div>
              <h1 className="text-[13px] font-black text-white tracking-tight leading-none">حسابفا دسکتاپ</h1>
              <span className="text-[10px] text-sky-400 mt-1.5 font-bold block">سامانه مدیریت یکپارچه مالی</span>
            </div>
          </div>
          
          <div className="mt-4 p-2.5 bg-slate-800/45 rounded-xl border border-slate-800 flex flex-col gap-1 shadow-inner">
            <div className="text-[10.5px] text-slate-300 font-bold truncate" title={companyName}>
              🏢 {companyName}
            </div>
            <div className="text-[10px] text-sky-300 font-medium">
              👤 کاربر فعال: {userName}
            </div>
          </div>
        </div>

        {/* Navigation Accordion List */}
        <div className="p-3 space-y-1.5 overflow-y-auto max-h-[calc(100vh-210px)] select-none">
          {/* Flat: Dashboard */}
          <button
            onClick={() => onViewChange('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-right transition-all leading-none ${
              currentView === 'dashboard'
                ? 'bg-gradient-to-l from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/10 font-bold' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <LayoutDashboard className="h-4.5 w-4.5 text-sky-400" />
            <span>میز کار (پیشخوان مالی)</span>
          </button>

          {/* Group 1: Contacts (اشخاص) */}
          <div className="space-y-0.5">
            <button
              onClick={() => toggleGroup('contacts')}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-black text-right transition-all ${
                isContactsActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className={`h-4.5 w-4.5 ${isContactsActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>همکاران و اشخاص</span>
              </div>
              {openGroups.contacts ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {openGroups.contacts && (
              <div className="mr-5 pr-2.5 border-r border-slate-800 space-y-0.5 animate-in slide-in-from-top-1 duration-150">
                <button
                  onClick={() => onViewChange('contacts-new')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'contacts-new' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • شخص جدید (امضاء قرارداد)
                </button>
                <button
                  onClick={() => onViewChange('contacts-list')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'contacts-list' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • لیست کل اشخاص
                </button>
                <button
                  onClick={() => onViewChange('contacts-employees')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'contacts-employees' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • کارمندان و کادر فنی
                </button>
                <button
                  onClick={() => onViewChange('contacts-vendors')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'contacts-vendors' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • فروشندگان و تامین‌کنندگان
                </button>
                <button
                  onClick={() => onViewChange('contacts-shareholders')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'contacts-shareholders' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • شرکاء و سهامداران
                </button>
              </div>
            )}
          </div>

          {/* Group 2: Products & Services (محصولات و خدمات) */}
          <div className="space-y-0.5">
            <button
              onClick={() => toggleGroup('products')}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-black text-right transition-all ${
                isProductsActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Boxes className={`h-4.5 w-4.5 ${isProductsActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>محصولات و خدمات کالا</span>
              </div>
              {openGroups.products ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {openGroups.products && (
              <div className="mr-5 pr-2.5 border-r border-slate-800 space-y-0.5">
                <button
                  onClick={() => onViewChange('products-new')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'products-new' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • افزودن محصول یا خدمت جدید
                </button>
                <button
                  onClick={() => onViewChange('products-list')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'products-list' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • لیست کل محصولات و خدمات
                </button>
                <button
                  onClick={() => onViewChange('products-update-prices')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'products-update-prices' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • بروزرسانی قیمت گروهی کالاها
                </button>
                <button
                  onClick={() => onViewChange('products-barcode')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'products-barcode' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • چاپ بارکد کالا
                </button>
              </div>
            )}
          </div>

          {/* Group 3: Sales (فروش و فاکتورها) */}
          <div className="space-y-0.5">
            <button
              onClick={() => toggleGroup('sales')}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-black text-right transition-all ${
                isSalesActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <FileText className={`h-4.5 w-4.5 ${isSalesActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>عملیات خرید و فروش</span>
              </div>
              {openGroups.sales ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {openGroups.sales && (
              <div className="mr-5 pr-2.5 border-r border-slate-800 space-y-0.5">
                <button
                  onClick={() => onViewChange('invoices-quicksale')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'invoices-quicksale' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • صندوق فروش سریع (POS)
                </button>
                <button
                  onClick={() => onViewChange('invoices-invoice')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'invoices-invoice' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • ثبت فاکتور استاندارد
                </button>
                <button
                  onClick={() => onViewChange('invoices-list')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'invoices-list' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • آرشیو فاکتورهای صادره
                </button>
                <button
                  onClick={() => onViewChange('invoices-sales-return')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'invoices-sales-return' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • برگشت از فروش کالا
                </button>
                <button
                  onClick={() => onViewChange('invoices-purchase-return')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'invoices-purchase-return' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • برگشت از خرید کالا
                </button>
              </div>
            )}
          </div>

          {/* Group 4: Inventory (انبارداری) */}
          <div className="space-y-0.5">
            <button
              onClick={() => toggleGroup('inventory')}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-black text-right transition-all ${
                isInventoryActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Warehouse className={`h-4.5 w-4.5 ${isInventoryActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>حسابداری انباداری</span>
              </div>
              {openGroups.inventory ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {openGroups.inventory && (
              <div className="mr-5 pr-2.5 border-r border-slate-800 space-y-0.5">
                <button
                  onClick={() => onViewChange('inventory-list')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'inventory-list' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • لیست شعب و انبارها
                </button>
                <button
                  onClick={() => onViewChange('inventory-transactions')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'inventory-transactions' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • ریز حواله‌های ورود و خروج
                </button>
                <button
                  onClick={() => onViewChange('inventory-products')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'inventory-products' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • کاردکس کالا در انبار
                </button>
                <button
                  onClick={() => onViewChange('inventory-stocktake')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'inventory-stocktake' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • تطبیق و انبارگردانی دوره‌ای
                </button>
              </div>
            )}
          </div>

          {/* Flat: Installments */}
          <button
            onClick={() => onViewChange('installments')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-right transition-all leading-none ${
              currentView === 'installments'
                ? 'bg-gradient-to-l from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/10 font-bold' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <CalendarClock className="h-4.5 w-4.5 text-sky-400" />
            <span>خرید و فروش اقساطی</span>
          </button>

          {/* Flat: Treasury */}
          <button
            onClick={() => onViewChange('treasury')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold text-right transition-all leading-none ${
              currentView === 'treasury'
                ? 'bg-gradient-to-l from-sky-500 to-indigo-600 text-white shadow-lg shadow-sky-500/10 font-bold' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <Coins className="h-4.5 w-4.5 text-sky-400" />
            <span>خزانه، بانک و معین</span>
          </button>

          {/* Group 5: Settings (تنظیمات) */}
          <div className="space-y-0.5">
            <button
              onClick={() => toggleGroup('settings')}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-black text-right transition-all ${
                isSettingsActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <Settings className={`h-4.5 w-4.5 ${isSettingsActive ? 'text-sky-400' : 'text-slate-400'}`} />
                <span>تنظیمات عمومی مالی</span>
              </div>
              {openGroups.settings ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>

            {openGroups.settings && (
              <div className="mr-5 pr-2.5 border-r border-slate-800 space-y-0.5">
                <button
                  onClick={() => onViewChange('settings-app')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'settings-app' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • تنظیمات پایه سیستم
                </button>
                <button
                  onClick={() => onViewChange('settings-print')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'settings-print' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • الگوهای چاپ فاکتور
                </button>
                <button
                  onClick={() => onViewChange('settings-shop-info')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'settings-shop-info' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • اطلاعات کارگاهی و فروشگاهی
                </button>
                <button
                  onClick={() => onViewChange('settings-users')}
                  className={`w-full text-right px-3 py-1.5 text-[11px] rounded-lg transition font-medium ${
                    currentView === 'settings-users' ? 'bg-sky-500/10 text-sky-400 font-bold' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  • سطوح دسترسی کاربران
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Settings & Terminal Logout */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/20">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs text-slate-400 hover:bg-red-950/35 hover:text-red-300 transition-colors text-right font-bold lg:font-black"
        >
          <LogOut className="h-4.5 w-4.5 shrink-0 text-red-400" />
          <span>بستن دفتر حسابداری</span>
        </button>
        <div className="text-[9.5px] text-slate-500 text-center mt-3 font-mono">
          حسابفا دسکتاپ v3.1.0 • {toPersianNumbers('۱۴۰۵/۰۳/۱۶')}
        </div>
      </div>
    </div>
  );
}
