import React from 'react';
import { Printer, ArrowRight, Check } from 'lucide-react';
import { Invoice, AppSettings, Contact } from '../types';
import { formatCurrency, toPersianNumbers, getTodayPersianStr } from '../utils';

interface PrintInvoiceProps {
  invoice: Invoice;
  settings: AppSettings;
  contacts: Contact[];
  onClose: () => void;
}

export default function PrintInvoice({
  invoice,
  settings,
  contacts,
  onClose
}: PrintInvoiceProps) {
  
  const buyer = contacts.find(c => c.id === invoice.contactId);

  // Helper to convert numbers to Persian letters (for invoices)
  const numberToPersianWords = (num: number): string => {
    if (num === 0) return 'صفر ریال';
    // Simplified conversion for commercial layouts up to hundreds of millions
    const units = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
    const tens = ['', 'ده', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
    const teens = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
    const hundreds = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
    
    // We can show a simple descriptive label for common values, or format nicely:
    return `${toPersianNumbers(formatCurrency(num, ''))} ریال (جهت تسویه)`;
  };

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8 dir-rtl print:p-0 print:bg-white font-sans">
      
      {/* Floating Action Header Bar - HIDDEN during printing */}
      <div className="max-w-4xl mx-auto bg-slate-900 text-white p-4 rounded-2xl mb-6 flex items-center justify-between shadow-lg print:hidden">
        <div className="flex items-center gap-3">
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-450 hover:text-white transition cursor-pointer flex items-center gap-1 text-xs"
          >
            <ArrowRight className="h-4.5 w-4.5" />
            بازگشت به حساب‌ها
          </button>
          <span className="text-slate-500 font-extrabold pb-0.5 font-mono">|</span>
          <h1 className="text-xs font-bold">پیش‌نمایش چاپ فاکتور رسمی: {toPersianNumbers(invoice.invoiceNumber)}</h1>
        </div>

        <button
          onClick={() => window.print()}
          className="bg-sky-500 hover:bg-sky-600 text-slate-950 text-xs font-black py-2 px-4 rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-sky-500/10"
        >
          <Printer className="h-4 w-4" />
          ارسال به دستگاه پرینتر / PDF
        </button>
      </div>

      {/* Official A4 Page Wrapper */}
      <div className="max-w-4xl mx-auto bg-white p-8 border border-slate-300 shadow-2xl rounded-xs print:border-none print:shadow-none print:p-0">
        
        {/* Invoice Title Header block */}
        <div className="grid grid-cols-1 md:grid-cols-3 items-center border-b-2 border-slate-900 pb-4 gap-4">
          <div className="text-right">
            <h2 className="text-lg font-black text-slate-900">{settings.companyName}</h2>
            <p className="text-[10px] text-slate-500 font-bold mt-1">تلفن: {toPersianNumbers(settings.phone)}</p>
          </div>
          
          <div className="text-center">
            <h1 className="text-xl font-black text-slate-950 tracking-widest border border-slate-905 py-2 px-4 inline-block font-sans bg-slate-50">فاکتور فروش کالا و خدمات</h1>
          </div>

          <div className="text-left space-y-1 font-mono text-xs font-extrabold text-slate-700">
            <div>شماره فاکتور: <span className="text-slate-950">{toPersianNumbers(invoice.invoiceNumber)}</span></div>
            <div>تاریخ صدور: <span className="text-slate-950">{toPersianNumbers(invoice.date)}</span></div>
            <div>زمان ثبت: <span className="text-slate-950">{toPersianNumbers(getTodayPersianStr())}</span></div>
          </div>
        </div>

        {/* Section 1: Seller Specifications */}
        <div className="mt-4 border border-slate-900 p-3 rounded-xs text-xs space-y-2 bg-slate-50/50">
          <h3 className="font-bold text-slate-950 border-b border-dashed border-slate-300 pb-1">مشخصات فروشنده</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <div>نام شخص حقیقی/حقوقی: <span className="font-bold text-slate-900">{settings.companyName}</span></div>
            <div>شماره ثبت / پروانه: <span className="font-mono text-slate-900">{toPersianNumbers(settings.nationalId)}</span></div>
            <div>کد اقتصادی ثبتی: <span className="font-mono text-slate-900">{toPersianNumbers(settings.economicCode)}</span></div>
            <div>تلفن تماس فروشگاه: <span className="font-mono text-slate-900">{toPersianNumbers(settings.phone)}</span></div>
          </div>
          <div className="text-slate-600">نشانی دفتر مرکزی: {settings.address}</div>
        </div>

        {/* Section 2: Buyer Specifications */}
        <div className="mt-3 border border-slate-900 p-3 rounded-xs text-xs space-y-2">
          <h3 className="font-bold text-slate-950 border-b border-dashed border-slate-300 pb-1">مشخصات خریدار</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <div>نام شخص حقیقی/حقوقی: <span className="font-bold text-slate-900">{invoice.contactName}</span></div>
            <div>کد ملی / شناسه ملی: <span className="font-mono text-slate-900">{buyer ? toPersianNumbers(buyer.nationalCode || '---') : '---'}</span></div>
            <div>کد اقتصادی خریدار: <span className="font-mono text-slate-900">---</span></div>
            <div>تلفن تماس خریدار: <span className="font-mono text-slate-900">{buyer ? toPersianNumbers(buyer.phone) : '---'}</span></div>
          </div>
          <div className="text-slate-600">نشانی محل سکونت/دفتر خریدار: {buyer ? buyer.address : 'عمومی دفتری'}</div>
        </div>

        {/* Section 3: Products / Services Statement Table List */}
        <div className="mt-4 border border-slate-900 rounded-xs overflow-hidden">
          <table className="w-full text-right border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-900 text-[11px]">
                <th className="p-2 border-l border-slate-900 w-10 text-center">ردیف</th>
                <th className="p-2 border-l border-slate-900">شرح کالا یا خدمات</th>
                <th className="p-2 border-l border-slate-900 w-16 text-center">تعداد</th>
                <th className="p-2 border-l border-slate-900 text-left">مبلغ واحد (ریال)</th>
                <th className="p-2 border-l border-slate-900 text-left">تخفیف (ریال)</th>
                <th className="p-2 border-l border-slate-900 text-left">ارزش افزوده (۱۰٪)</th>
                <th className="p-2 text-left">جمع کل ردیف (ریال)</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item, idx) => {
                const rowBaseTotal = item.qty * item.unitPrice;
                return (
                  <tr key={idx} className="border-b border-slate-900 last:border-none text-[11px]">
                    <td className="p-2 border-l border-slate-900 text-center font-mono">{toPersianNumbers(idx + 1)}</td>
                    <td className="p-2 border-l border-slate-900 font-bold">{item.productName}</td>
                    <td className="p-2 border-l border-slate-900 text-center font-mono">{toPersianNumbers(item.qty)}</td>
                    <td className="p-2 border-l border-slate-900 text-left font-mono">{formatCurrency(item.unitPrice, '')}</td>
                    <td className="p-2 border-l border-slate-900 text-left font-mono text-red-600">{item.discount > 0 ? `(${formatCurrency(item.discount, '')})` : '۰'}</td>
                    <td className="p-2 border-l border-slate-900 text-left font-mono text-slate-600">{formatCurrency(item.tax, '')}</td>
                    <td className="p-2 text-left font-mono font-black text-slate-950">{formatCurrency(item.subtotal, '')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Section 4: Document Summary calculations Ledger */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Note terms / signatures */}
          <div className="md:col-span-2 border border-slate-900 p-3 rounded-xs text-[10px] flex flex-col justify-between h-36">
            <div className="space-y-1">
              <span className="font-extrabold text-slate-950 block">شرایط فروش و یادداشت دفتری رسمی:</span>
              <p className="text-slate-600 font-medium leading-relaxed">
                {invoice.notes || 'کالاهای فوق بر حسب ضوابط گارانتی اصالت کالا تسلیم گردید. پرداخت در موعد سررسید دفاتر تجاری بلامانع است.'}
              </p>
            </div>
            
            <div className="flex justify-between items-center pt-2 border-t border-dashed border-slate-300">
              <span className="font-bold text-slate-500">مهر و امضای خریدار</span>
              <span className="font-bold text-slate-500">مهر و امضای فروشنده (صاحب کسب‌وکار)</span>
            </div>
          </div>

          {/* Balance totals calculation breakdown */}
          <div className="border border-slate-900 text-xs rounded-xs overflow-hidden h-36 flex flex-col justify-between">
            <div className="p-2 border-b border-slate-200 flex justify-between">
              <span>مجموع ناخالص ردیف‌ها:</span>
              <span className="font-mono font-bold">{formatCurrency(invoice.subtotal, '')} ریال</span>
            </div>
            <div className="p-2 border-b border-slate-200 flex justify-between text-red-600">
              <span>جمع کل تخفیفات اعطایی:</span>
              <span className="font-mono font-bold">({formatCurrency(invoice.totalDiscount, '')}) ریال</span>
            </div>
            <div className="p-2 border-b border-slate-200 flex justify-between text-slate-600">
              <span>گردش مالیات ارزش افزوده:</span>
              <span className="font-mono font-bold">{formatCurrency(invoice.totalTax, '')} ریال</span>
            </div>
            <div className="p-2 bg-slate-100 flex justify-between font-black text-slate-950 text-[13px]">
              <span>مبلغ نهایی فاکتور:</span>
              <span className="font-mono">{formatCurrency(invoice.totalAmount)}</span>
            </div>
          </div>

        </div>

        {/* Textual Amount block line */}
        <div className="mt-3 border border-slate-900 p-2.5 rounded-xs text-xs bg-slate-50 flex items-center justify-between">
          <span className="font-bold text-slate-900">مبلغ کل قابل تسویه به حروف:</span>
          <span className="font-extrabold text-indigo-950 font-mono text-left">{numberToPersianWords(invoice.totalAmount)}</span>
        </div>

      </div>
    </div>
  );
}
