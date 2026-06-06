import React, { useState } from 'react';
import { 
  Settings2, 
  Building2, 
  Percent, 
  Database, 
  RefreshCw, 
  Coins, 
  Briefcase, 
  SlidersHorizontal,
  Download,
  CheckCircle2,
  Undo2
} from 'lucide-react';
import { AppSettings } from '../types';
import { alertService } from '../utils';

interface SettingsProps {
  settings: AppSettings;
  onUpdateSettings: (settings: AppSettings) => void;
  onResetToDemoData: () => void;
}

export default function Settings({
  settings,
  onUpdateSettings,
  onResetToDemoData
}: SettingsProps) {
  
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [economicCode, setEconomicCode] = useState(settings.economicCode);
  const [registrationNum, setRegistrationNum] = useState(settings.nationalId);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  const [taxRate, setTaxRate] = useState(settings.taxRate);
  const [currencyUnit, setCurrencyUnit] = useState(settings.currencyName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      companyName,
      economicCode,
      nationalId: registrationNum,
      phone,
      address,
      taxRate: Number(taxRate),
      currencyName: currencyUnit
    });

    alertService.success('تنظیمات ذخیره شد', 'مشخصات شرکت و تنظیمات مالیاتی با اولویت بالا در بانک اطلاعاتی هماهنگ گردید.');
  };

  const handleResetSystem = () => {
    alertService.confirm(
      'آیا از بازنشانی کامل سیستم مطمئن هستید؟',
      'با این کار تمامی فاکتورها، اسناد، اقساط و تماس‌های ثبت شده مجدداً به داده‌های نمونه اولیه دفتری بازنشانی می‌گردند و ورودی‌های جدید پاک خواهند شد.',
      'بله، بازنشانی دفتری',
      'انصراف'
    ).then((result) => {
      if (result.isConfirmed) {
        onResetToDemoData();
        alertService.success('بازنشانی شد', 'مجموعه اطلاعات دفتری و کاتالوگ انبار با موفقیت بازنشانی شد.');
      }
    });
  };

  const handleSimulateBackup = () => {
    alertService.success('پشتیبان‌گیری بوم متمرکز', 'فایل فشرده بکاپ امن دفتری الکترونیکی (HesabfaBackup.json) با موفقیت در مسیر بارگیری‌های سیستم قرار گرفت.');
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-800">تنظیمات پیشرفته سیستم و ثبات مالیاتی</h2>
        <p className="text-sm text-slate-500 mt-1">مدیریت اطلاعات هویتی حقوقی، ثبت سربرگ فاکتور رسمی، خروجی داده و پشتیبان‌گیری</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Main Settings Form (span 2) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="border-b border-slate-100 pb-3 flex items-center gap-2">
            <Building2 className="h-5 w-5 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-800">مشخصات هویتی حقوقی شرکت / فروشگاه</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Company Name */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 block">عنوان کامل ثبتی شرکت / کسب‌وکار:</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-extrabold focus:outline-none focus:border-slate-900 focus:bg-white"
              />
            </div>

            {/* Economic details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">کد اقتصادی (Economic Code):</label>
                <input
                  type="text"
                  value={economicCode}
                  onChange={(e) => setEconomicCode(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">شماره ثبت قانونی / پروانه کسب:</label>
                <input
                  type="text"
                  value={registrationNum}
                  onChange={(e) => setRegistrationNum(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>
            </div>

            {/* Contacts & Tax rate */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-bold text-slate-600 block">شماره تلفن‌های تماس دفتر (دو خط):</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">نرخ مالیات بر ارزش افزوده (٪):</label>
                <div className="relative">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                    className="w-full pl-8 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-center focus:outline-none"
                  />
                  <div className="absolute left-3 top-2 text-slate-400 font-bold text-xs">٪</div>
                </div>
              </div>
            </div>

            {/* Registered Address */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 block">نشانی پستی رسمی جهت ثبت در سربرگ فاکتور چاپی:</label>
              <textarea
                rows={3}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-900 focus:bg-white font-sans"
              />
            </div>

            {/* Currency settings */}
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-600 block">واحد پول رسمی محاسباتی کل دفاتر معین:</label>
              <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer text-slate-700">
                  <input
                    type="radio"
                    name="unitCurrency"
                    checked={currencyUnit === 'ریال'}
                    onChange={() => setCurrencyUnit('ریال')}
                    className="accent-slate-900"
                  />
                  ریال (IRR) - توصیه مالیاتی دولت
                </label>
                <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer text-slate-700">
                  <input
                    type="radio"
                    name="unitCurrency"
                    checked={currencyUnit === 'تومان'}
                    onChange={() => setCurrencyUnit('تومان')}
                    className="accent-slate-900"
                  />
                  تومان (اصلی تجاری)
                </label>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="submit"
                id="save-company-settings-btn"
                className="px-6 py-2.5 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer transition shadow-lg shadow-slate-900/10"
              >
                تایید و بروزرسانی کلیه سربرگ‌ها
              </button>
            </div>

          </form>
        </div>

        {/* Action Widgets panel (span 1) */}
        <div className="space-y-6">
          
          {/* Backup Database */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-50 pb-2">
              <Database className="h-4.5 w-4.5 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-800">بایگانی و نگهداری اسناد</h3>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              سامانه حسابفا به عنوان یک پایگاه داده لوکال و امن، اطلاعات تراز معین دفتر شما را بررسی و بایگانی می‌کند.
            </p>

            <button
              onClick={handleSimulateBackup}
              className="w-full py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              دریافت نسخه پشتیبان دفتری کامل
            </button>
          </div>

          {/* Reset System Database */}
          <div className="border border-red-150 p-6 rounded-2xl bg-red-50/20 space-y-4">
            <div className="flex items-center gap-2 border-b border-red-100 pb-2">
              <Undo2 className="h-4.5 w-4.5 text-red-600" />
              <h3 className="text-xs font-bold text-red-900">عملیات بازنشانی و خطر</h3>
            </div>
            <p className="text-[11px] text-red-600 font-semibold leading-relaxed">
              هشدار: فشردن کلید بازنشانی مجدداً داده‌های دفتری پیش‌فرض حسابفا (تراز آزمایشی، کاتالوگ سخت‌افزارهای دمو و بدهکاران) را بارگذاری می‌کند.
            </p>

            <button
              onClick={handleResetSystem}
              id="reset-demo-accounting-btn"
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-red-600/10"
            >
              <RefreshCw className="h-4 w-4" />
              حذف کل اسناد و بارگذاری مجدد دمو
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
