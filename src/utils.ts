import Swal from 'sweetalert2';

// 1. Convert English numbers to Persian numbers
export function toPersianNumbers(num: string | number | undefined | null): string {
  if (num === undefined || num === null) return '';
  const str = String(num);
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return str.replace(/[0-9]/g, (w) => persianDigits[parseInt(w, 10)]);
}

// 2. Format a number into localized Currency
export function formatCurrency(amount: number, suffix: string = 'تومان'): string {
  if (isNaN(amount)) amount = 0;
  const rawFormatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.abs(amount));

  const signedFormatted = amount < 0 ? `(${rawFormatted})` : rawFormatted;
  const persianFormatted = toPersianNumbers(signedFormatted);
  
  return suffix ? `${persianFormatted} ${suffix}` : persianFormatted;
}

// 3. Helper to get clean Persian/Solar date representation for dummy dates
export function getTodayPersianStr(): string {
  // Let us return a formatted realistic Persian date based on the Gregorian year
  const date = new Date('2026-06-06T09:14:22Z'); 
  // 2026-06-06 is exactly 16 Khordad 1405
  return '۱۴۰۵/۰۳/۱۶';
}

// 4. Advanced SweetAlert2 wrappers configured for our gorgeous typography and color palette
export const alertService = {
  success: (title: string, htmlText?: string) => {
    return Swal.fire({
      title: `<span style="font-family: 'Vazirmatn', sans-serif; font-weight: 600; color: #1e293b;">${title}</span>`,
      html: htmlText ? `<p style="font-family: 'Vazirmatn', sans-serif; color: #64748b; font-size: 0.95rem;">${htmlText}</p>` : '',
      icon: 'success',
      confirmButtonText: 'تایید',
      confirmButtonColor: '#0f172a', // Slate-900 matching the premium layout
      customClass: {
        popup: 'rounded-2xl border border-slate-100 shadow-xl',
        confirmButton: 'px-5 py-2.5 rounded-lg font-medium text-sm transition',
      }
    });
  },

  error: (title: string, htmlText?: string) => {
    return Swal.fire({
      title: `<span style="font-family: 'Vazirmatn', sans-serif; font-weight: 600; color: #dc2626;">${title}</span>`,
      html: htmlText ? `<p style="font-family: 'Vazirmatn', sans-serif; color: #64748b; font-size: 0.95rem;">${htmlText}</p>` : '',
      icon: 'error',
      confirmButtonText: 'متوجه شدم',
      confirmButtonColor: '#dc2626',
      customClass: {
        popup: 'rounded-2xl border border-red-500/20 shadow-xl',
        confirmButton: 'px-5 py-2.5 rounded-lg font-medium text-sm transition',
      }
    });
  },

  info: (title: string, htmlText?: string) => {
    return Swal.fire({
      title: `<span style="font-family: 'Vazirmatn', sans-serif; font-weight: 600; color: #0284c7;">${title}</span>`,
      html: htmlText ? `<p style="font-family: 'Vazirmatn', sans-serif; color: #64748b; font-size: 0.95rem;">${htmlText}</p>` : '',
      icon: 'info',
      confirmButtonText: 'تایید',
      confirmButtonColor: '#0284c7',
      customClass: {
        popup: 'rounded-2xl shadow-xl',
        confirmButton: 'px-5 py-2.5 rounded-lg font-medium text-sm transition',
      }
    });
  },

  confirm: (title: string, text: string, confirmButtonText: string = 'بله، حذف شود', cancelButtonText: string = 'انصراف') => {
    return Swal.fire({
      title: `<span style="font-family: 'Vazirmatn', sans-serif; font-weight: 600; color: #1e293b;">${title}</span>`,
      text: text,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: confirmButtonText,
      cancelButtonText: cancelButtonText,
      reverseButtons: true, // Keep Persian OK button on the right
      customClass: {
        popup: 'rounded-2xl shadow-xl',
        confirmButton: 'px-5 py-2.5 rounded-lg font-medium text-sm transition',
        cancelButton: 'px-5 py-2.5 rounded-lg font-medium text-sm transition',
      }
    });
  }
};
