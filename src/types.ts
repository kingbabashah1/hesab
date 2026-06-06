/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Core App Types

export enum AccountType {
  Asset = 'ASSET', // دارایی
  Liability = 'LIABILITY', // بدهی
  Equity = 'EQUITY', // حقوق صاحبان سهام
  Revenue = 'REVENUE', // درآمدها
  Expense = 'EXPENSE', // هزینه‌ها
}

export interface ChartOfAccount {
  code: string;
  name: string;
  type: AccountType;
  balance: number; // Current balance (Debited - Credited)
}

export type ContactRole = 'customer' | 'employee' | 'vendor' | 'shareholder';
export type ContactType = 'individual' | 'corporate';

export interface Contact {
  id: string;
  name: string;
  phone: string;
  address: string;
  nationalCode: string; // کد ملی یا شناسه ملی
  economicCode: string; // کد اقتصادی
  creditLimit: number; // حد اعتبار
  initialBalance: number; // تراز اول دوره (+ مثبت یعنی طلبکار/بستانکار، - منفی یعنی بدهکار)
  currentBalance: number; // تراز جاری
  contactType: ContactType; // حقیقی یا حقوقی
  role: ContactRole; // نقش شخص
  agentName?: string; // نام رابط / نماینده شرکت
  sharePercent?: number; // درصد سهام/شراکت (۰ تا ۱۰۰)
}

export enum ProductType {
  Product = 'PRODUCT', // کالا
  Service = 'SERVICE', // خدمات
}

export interface Product {
  id: string;
  code: string; // کد کالا
  name: string;
  group: string; // گروه کالا
  unit: string; // واحد اندازه گیری (عدد، بسته، متر، ساعت)
  purchasePrice: number; // بهای خرید
  salesPrice: number; // بهای فروش
  stock: number; // موجودی انبار کل
  minStock: number; // حد هشدار انبار
  type: ProductType;
  barcode?: string; // بارکد کالا برای چاپ بارکد
  shopBarcode?: string; // بارکد خودکار فروشگاهی
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  phone?: string;
  address?: string;
  manager?: string;
  location?: string;
}

export interface WarehouseTransaction {
  id: string;
  docNumber: string;
  date: string;
  type: 'INFLOW' | 'OUTFLOW' | 'TRANSFER'; // ورود (رسید)، خروج (حواله)، انتقال بین انبارها
  fromWarehouseId?: string;
  toWarehouseId?: string;
  productId: string;
  productName: string;
  qty: number;
  description: string;
}

export interface ProductWarehouseStock {
  productId: string;
  warehouseId: string;
  qty: number;
}

export enum InvoiceType {
  Sales = 'SALES', // فاکتور فروش
  Purchase = 'PURCHASE', // فاکتور خرید
  Proforma = 'PROFORMA', // پیش فاکتور
  SalesReturn = 'SALES_RETURN', // برگشت از فروش
  PurchaseReturn = 'PURCHASE_RETURN', // برگشت از خرید
}

export enum PaymentMethod {
  Cash = 'CASH', // نقدی - صندوق
  Bank = 'BANK', // بانکی - کارتخوان/حواله
  Credit = 'CREDIT', // نسیه / حساب شخص
  Installments = 'INSTALLMENTS', // اقساطی
}

export interface InvoiceItem {
  productId: string;
  productName: string;
  qty: number;
  unitPrice: number;
  discount: number; // تخفیف خطی
  tax: number; // مالیات بر ارزش افزوده سطر (۱۰ درصد معمولا)
  subtotal: number; // کل سطر (qty * price - discount) + tax
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: InvoiceType;
  date: string; // تاریخ میلادی/شمسی متنی
  contactId: string;
  contactName: string;
  items: InvoiceItem[];
  totalDiscount: number; // تخفیف کل فاکتور
  totalTax: number; // مالیات کل فاکتور
  subtotal: number; // مبلغ قبل تخفیف و مالیات
  totalAmount: number; // مبلغ نهایی قابل پرداخت
  paymentMethod: PaymentMethod;
  notes: string;
  isConfirmed: boolean; // تایید شده یا پیش‌نویس
  isPaid: boolean; // تسویه شده یا خیر
}

export interface BankAccount {
  id: string;
  name: string; // نام بانک یا صندوق
  accountNumber: string; // شماره حساب / کارت
  balance: number; // موجودی
}

export interface Transaction {
  id: string;
  date: string;
  type: 'RECEIPT' | 'PAYMENT'; // دریافت یا پرداخت
  amount: number;
  contactId?: string;
  contactName?: string;
  bankAccountId: string; // بانک یا صندوق مقصد/مبدا
  bankAccountName: string;
  paymentMethod: Omit<PaymentMethod, 'Credit' | 'Installments'> | string;
  referenceNumber: string; // شماره پیگیری/سند
  description: string;
}

export interface JournalEntryLine {
  accountCode: string;
  accountName: string;
  debit: number; // بدهکار
  credit: number; // بستانکار
  description: string;
}

export interface JournalEntry {
  id: string;
  docNumber: string; // شماره سند
  date: string;
  description: string;
  lines: JournalEntryLine[];
  isConfirmed: boolean;
}

export interface StocktakingRow {
  productId: string;
  productName: string;
  systemQty: number; // موجودی سیستم
  actualQty: number; // موجودی واقعی (شمارش شده)
  difference: number; // مغایرت (منفی کسری، مثبت اضافی)
}

export interface Stocktaking {
  id: string;
  date: string;
  docNumber: string;
  description: string;
  rows: StocktakingRow[];
  isConfirmed: boolean;
}

export interface InstallmentRow {
  installmentNumber: number;
  dueDate: string; // تاریخ سررسید قسط
  amount: number;
  isPaid: boolean;
  paymentDate?: string;
  refNumber?: string;
}

export interface InstallmentPlan {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  contactId: string;
  contactName: string;
  totalAmount: number;
  installmentCount: number;
  interestRate: number; // درصد سود سالانه یا دوره‌ای
  totalWithInterest: number;
  amountPerInstallment: number;
  items: InstallmentRow[];
  startDate: string;
  intervalDays: number; // ۳۰ برای ماهانه، وغیره
}

export interface AppSettings {
  companyName: string;
  phone: string;
  address: string;
  economicCode: string; // کد اقتصادی شرکت
  nationalId: string; // شناسه ملی
  taxRate: number; // درصد ارزش افزوده پیش‌فرض (۱۰٪ در حال حاضر)
  currencyName: string; // ریال یا تومان
  
  // Auto-generation configs
  productPrefix: string;
  productStartNumber: number;
  contactPrefix: string;
  contactStartNumber: number;
  invoicePrefix: string;
  invoiceStartNumber: number;
  
  // General Ledger accounts configuration
  salesAccountCode: string;
  purchaseAccountCode: string;
  salesReturnAccountCode: string;
  purchaseReturnAccountCode: string;
  receivablesAccountCode: string;
  payablesAccountCode: string;
  cashAccountCode: string;

  // Custom Invoice Design & Templates
  invoiceLogo?: string; // Base64 or icon name
  invoiceHeaderTheme: 'modern' | 'minimal' | 'freepik' | 'emerald' | 'gold_royal'; // الگو پیشرفته فاکتور
  invoicePrimaryColor: string; // HEX
  invoiceSecondaryColor: string; // HEX
  invoiceFooterText?: string;
  showSignatureArea: boolean;
  showTaxColumn: boolean;
  showDiscountColumn: boolean;
}

// Global Seed/Mock Data for Hesabfa Pro
export const SEED_ACCOUNTS: ChartOfAccount[] = [
  { code: '10101', name: 'صندوق شرکت (نقدی)', type: AccountType.Asset, balance: 12500000 },
  { code: '10102', name: 'بانک ملی مرکزی (جاری)', type: AccountType.Asset, balance: 450000000 },
  { code: '10103', name: 'بانک ملت - کارتخوان فروشگاه', type: AccountType.Asset, balance: 85200000 },
  { code: '10201', name: 'حساب‌های دریافتنی (اشخاص)', type: AccountType.Asset, balance: 35000000 },
  { code: '10301', name: 'انبار مرکزی کالا', type: AccountType.Asset, balance: 145000000 },
  { code: '20101', name: 'حساب‌های پرداختنی (همکاران/اشخاص)', type: AccountType.Liability, balance: 25000000 },
  { code: '30101', name: 'سرمایه اولیه شرکا', type: AccountType.Equity, balance: 500000000 },
  { code: '40101', name: 'درآمد حاصل از فروش کالا', type: AccountType.Revenue, balance: 184000000 },
  { code: '40102', name: 'درآمد حاصل از ارایه خدمات عمومی', type: AccountType.Revenue, balance: 45000000 },
  { code: '50101', name: 'بهای تمام شده کالای فروش رفته', type: AccountType.Expense, balance: 110000000 },
  { code: '50201', name: 'هزینه اجاره دفتر مالی', type: AccountType.Expense, balance: 15000000 },
  { code: '50202', name: 'هزینه برق و اینترنت و ملزومات', type: AccountType.Expense, balance: 2300000 },
];

export const SEED_CONTACTS: Contact[] = [
  {
    id: 'c1',
    name: 'فروشگاه الکترونیک جهان بخش',
    phone: '021-88992233',
    address: 'تهران، خیابان ولیعصر، تقاطع طالقانی، مجتمع تجاری نور، طبقه اول، واحد ۱۲',
    nationalCode: '2280735512',
    economicCode: '411488556633',
    creditLimit: 50000000,
    initialBalance: -15000000, // بدهکار
    currentBalance: -15000000,
    contactType: 'corporate',
    role: 'vendor',
    agentName: 'آقای جهان‌بخش'
  },
  {
    id: 'c2',
    name: 'خانم مهندس سمیرا علوی (مشتری حقیقی)',
    phone: '09123456789',
    address: 'اصفهان، خیابان چهارباغ بالا، ساختمان نگین، طبقه ۳',
    nationalCode: '1270889911',
    economicCode: '',
    creditLimit: 20000000,
    initialBalance: 0,
    currentBalance: 0,
    contactType: 'individual',
    role: 'customer'
  },
  {
    id: 'c3',
    name: 'توزیع و پخش پایتخت (شرکت با مسئولیت محدود)',
    phone: '021-33445566',
    address: 'تهران، جاده مخصوص کرج، کیلومتر ۱۰، شهرک پارس',
    nationalCode: '10104433221',
    economicCode: '411133333311',
    creditLimit: 150000000,
    initialBalance: 35000000, // بستانکار
    currentBalance: 35000000,
    contactType: 'corporate',
    role: 'vendor',
    agentName: 'حسینی'
  },
  {
    id: 'c4',
    name: 'آقای علی رضایی (همکار تجاری راننده)',
    phone: '09192233445',
    address: 'مشهد، بلوار سجاد، سجاد ۴، ساختمان پردیس',
    nationalCode: '0921122334',
    economicCode: '',
    creditLimit: 10000000,
    initialBalance: -4500000, // بدهکار
    currentBalance: -4500000,
    contactType: 'individual',
    role: 'employee'
  },
  {
    id: 'c5',
    name: 'آقای دکتر کامران کواکبیان (سهام‌دار ارشد)',
    phone: '09121112233',
    address: 'تهران، فرمانیه، کوچه یاس، پلاک ۱۱',
    nationalCode: '0077221199',
    economicCode: '',
    creditLimit: 0,
    initialBalance: 200000000, // بستانکار (سرمایه‌گذار)
    currentBalance: 200000000,
    contactType: 'individual',
    role: 'shareholder',
    sharePercent: 60
  }
];

export const SEED_PRODUCTS: Product[] = [
  {
    id: 'p1',
    code: 'PROD-1001',
    name: 'لپ‌تاپ گیمینگ ایسوس ROG Strix',
    group: 'سخت‌افزار و کامپیوتر',
    unit: 'دستگاه',
    purchasePrice: 65000000,
    salesPrice: 78500000,
    stock: 12,
    minStock: 3,
    type: ProductType.Product,
    barcode: '6901234567891'
  },
  {
    id: 'p2',
    code: 'PROD-1002',
    name: 'مانیتور ۲۷ اینچ شیائومی 4K',
    group: 'سخت‌افزار و کامپیوتر',
    unit: 'عدد',
    purchasePrice: 11200000,
    salesPrice: 14500000,
    stock: 25,
    minStock: 5,
    type: ProductType.Product,
    barcode: '6901234567892'
  },
  {
    id: 'p3',
    code: 'PROD-1003',
    name: 'کیبورد مکانیکال ریزر BlackWidow',
    group: 'لوازم جانبی',
    unit: 'عدد',
    purchasePrice: 4200000,
    salesPrice: 5800000,
    stock: 40,
    minStock: 8,
    type: ProductType.Product,
    barcode: '6901234567893'
  },
  {
    id: 'p4',
    code: 'SERV-2001',
    name: 'قرارداد پشتیبانی شبکه و سرور سالانه',
    group: 'خدمات فنی',
    unit: 'دوره',
    purchasePrice: 0,
    salesPrice: 35000000,
    stock: 0,
    minStock: 0,
    type: ProductType.Service,
    barcode: 'SERV-NET'
  },
  {
    id: 'p5',
    code: 'SERV-2002',
    name: 'نصب سیستم‌عامل و نرم‌افزارهای دفتری',
    group: 'خدمات فنی',
    unit: 'ساعت',
    purchasePrice: 0,
    salesPrice: 850000,
    stock: 0,
    minStock: 0,
    type: ProductType.Service,
    barcode: 'SERV-OS'
  }
];

export const SEED_WAREHOUSES: Warehouse[] = [
  { id: 'w1', name: 'انبار مرکزی شماره ۱ (تهران)', code: 'WAR-01' },
  { id: 'w2', name: 'انبار مغازه / ویترین', code: 'WAR-02' },
  { id: 'w3', name: 'انبار رزرو جاده کرج', code: 'WAR-03' }
];

export const SEED_WAREHOUSE_TXS: WarehouseTransaction[] = [
  {
    id: 'wt1',
    docNumber: 'TX-WAR-101',
    date: '۱۴۰۵/۰۳/۱۶',
    type: 'INFLOW',
    toWarehouseId: 'w1',
    productId: 'p1',
    productName: 'لپ‌تاپ گیمینگ ایسوس ROG Strix',
    qty: 12,
    description: 'ورود اولیه کالا زمان افتتاح حساب به انبار مرکزی'
  },
  {
    id: 'wt2',
    docNumber: 'TX-WAR-102',
    date: '۱۴۰۵/۰۳/۱۶',
    type: 'INFLOW',
    toWarehouseId: 'w1',
    productId: 'p2',
    productName: 'مانیتور ۲۷ اینچ شیائومی 4K',
    qty: 25,
    description: 'تنظیم تراز موجودی اولیه شیائومی'
  },
  {
    id: 'wt3',
    docNumber: 'TX-WAR-103',
    date: '۱۴۰۵/۰۳/۱۶',
    type: 'TRANSFER',
    fromWarehouseId: 'w1',
    toWarehouseId: 'w2',
    productId: 'p3',
    productName: 'کیبورد مکانیکال ریزر BlackWidow',
    qty: 5,
    description: 'انتقال کالا از انبار مرکزی به ویترین مغازه جهت نمایش'
  }
];

export const SEED_BANK_ACCOUNTS: BankAccount[] = [
  { id: 'b1', name: 'صندوق نقدی ریالی شرکت', accountNumber: 'صندوق اصلی', balance: 12500000 },
  { id: 'b2', name: 'بانک ملی ایران - شعبه اسکان', accountNumber: '۰۱-۲۲۴۴۶۶-۰۳', balance: 450000000 },
  { id: 'b3', name: 'بانک ملت - حساب متصل به کارتخوان فروشگاه', accountNumber: '۴۴۵۵-۶۶۷۷-۸۸۹۹-۲۲۱۱', balance: 85200000 },
];

export const SEED_INVOICES: Invoice[] = [
  {
    id: 'inv1',
    invoiceNumber: 'FAC-40201',
    type: InvoiceType.Sales,
    date: '۱۴۰۲/۱۲/۱۵',
    contactId: 'c1',
    contactName: 'فروشگاه الکترونیک جهان بخش',
    items: [
      {
        productId: 'p2',
        productName: 'مانیتور ۲۷ اینچ شیائومی 4K',
        qty: 2,
        unitPrice: 14500000,
        discount: 1000000,
        tax: 2800000,
        subtotal: 30800000,
      },
      {
        productId: 'p3',
        productName: 'کیبورد مکانیکال ریزر BlackWidow',
        qty: 1,
        unitPrice: 5800000,
        discount: 0,
        tax: 580000,
        subtotal: 6380000,
      }
    ],
    totalDiscount: 1000000,
    totalTax: 3380000,
    subtotal: 34800000,
    totalAmount: 37180000,
    paymentMethod: PaymentMethod.Cash,
    notes: 'تحویل بار درب مغازه کالاها سالم و تست گردید.',
    isConfirmed: true,
    isPaid: true,
  },
  {
    id: 'inv2',
    invoiceNumber: 'FAC-40202',
    type: InvoiceType.Sales,
    date: '۱۴۰۳/۰۱/۱۰',
    contactId: 'c2',
    contactName: 'خانم مهندس سمیرا علوی (مشتری حقیقی)',
    items: [
      {
        productId: 'p1',
        productName: 'لپ‌تاپ گیمینگ ایسوس ROG Strix',
        qty: 1,
        unitPrice: 78500000,
        discount: 3500000,
        tax: 7500000,
        subtotal: 82500000,
      }
    ],
    totalDiscount: 3500000,
    totalTax: 7500000,
    subtotal: 78500000,
    totalAmount: 82500000,
    paymentMethod: PaymentMethod.Installments,
    notes: 'فروش نقد به همراه اقساط ۵ ماهه تایید شده.',
    isConfirmed: true,
    isPaid: false,
  }
];

export const SEED_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx1',
    date: '۱۴۰۲/۱۲/۱۵',
    type: 'RECEIPT',
    amount: 37180000,
    contactId: 'c1',
    contactName: 'فروشگاه الکترونیک جهان بخش',
    bankAccountId: 'b1',
    bankAccountName: 'صندوق نقدی ریالی شرکت',
    paymentMethod: 'CASH',
    referenceNumber: 'REF-889922',
    description: 'تسویه نقدی فاکتور شماره FAC-40201',
  },
  {
    id: 'tx2',
    date: '۱۴۰۳/۰۱/۰۵',
    type: 'PAYMENT',
    amount: 15000000,
    bankAccountId: 'b2',
    bankAccountName: 'بانک ملی ایران - شعبه اسکان',
    paymentMethod: 'BANK',
    referenceNumber: 'TRF-11002233',
    description: 'پرداخت نقلیه و کرایه به راننده توزیع بار کالاها',
  }
];

export const SEED_JOURNAL_ENTRIES: JournalEntry[] = [
  {
    id: 'je1',
    docNumber: 'ACC-101',
    date: '۱۴۰۲/۱۲/۱۵',
    description: 'سند اتوماتیک ثبت فاکتور فروش شماره FAC-40201',
    isConfirmed: true,
    lines: [
      { accountCode: '10101', accountName: 'صندوق شرکت (نقدی)', debit: 37180000, credit: 0, description: 'تسویه بدهی فاکتور فروش' },
      { accountCode: '40101', accountName: 'درآمد حاصل از فروش کالا', debit: 0, credit: 37180000, description: 'فروش کالا فاکتور FAC-40201' }
    ]
  },
  {
    id: 'je2',
    docNumber: 'ACC-102',
    date: '۱۴۰۳/۰۲/۰۱',
    description: 'سند افتتاحیه دفتر مالی سال جدید شرکت',
    isConfirmed: true,
    lines: [
      { accountCode: '10102', accountName: 'بانک ملی ایران (جاری)', debit: 450000000, credit: 0, description: 'سرمایه‌گذاری اولیه در بانک ملی' },
      { accountCode: '10101', accountName: 'صندوق شرکت (نقدی)', debit: 50000000, credit: 0, description: 'موجودی تنخواه صندوق' },
      { accountCode: '30101', accountName: 'سرمایه اولیه شرکا', debit: 0, credit: 500000000, description: 'مشارکت سهامداران' }
    ]
  }
];

export const SEED_INSTALLMENTS: InstallmentPlan[] = [
  {
    id: 'inst_p1',
    invoiceId: 'inv2',
    invoiceNumber: 'FAC-40202',
    contactId: 'c2',
    contactName: 'خانم مهندس سمیرا علوی (مشتری حقیقی)',
    totalAmount: 82500000,
    installmentCount: 5,
    interestRate: 0,
    totalWithInterest: 82500000,
    amountPerInstallment: 16500000,
    startDate: '۱۴۰۳/۰۲/۱۰',
    intervalDays: 30,
    items: [
      { installmentNumber: 1, dueDate: '۱۴۰۳/۰۲/۱۰', amount: 16500000, isPaid: true, paymentDate: '۱۴۰۳/۰۲/۰۹', refNumber: 'CARD-9912' },
      { installmentNumber: 2, dueDate: '۱۴۰۳/۰۳/۱۰', amount: 16500000, isPaid: false },
      { installmentNumber: 3, dueDate: '۱۴۰۳/۰۴/۱۰', amount: 16500000, isPaid: false },
      { installmentNumber: 4, dueDate: '۱۴۰۳/۰۵/۱۰', amount: 16500000, isPaid: false },
      { installmentNumber: 5, dueDate: '۱۴۰۳/۰۶/۱۰', amount: 16500000, isPaid: false },
    ]
  }
];

export const DEFAULT_SETTINGS: AppSettings = {
  companyName: 'شرکت فناوری اطلاعات و بازرگانی کسری نوین',
  phone: '021-88884444',
  address: 'تهران، بلوار آفریقا (جردن)، بن‌بست آناهیتا، پلاک ۲۴، واحد ۶',
  economicCode: '411234567891',
  nationalId: '10101234567',
  taxRate: 10,
  currencyName: 'تومان',
  
  productPrefix: 'PROD-',
  productStartNumber: 1000,
  contactPrefix: 'CON-',
  contactStartNumber: 1000,
  invoicePrefix: 'FAC-',
  invoiceStartNumber: 40000,

  salesAccountCode: '40101',
  purchaseAccountCode: '50101',
  salesReturnAccountCode: '40101',
  purchaseReturnAccountCode: '50101',
  receivablesAccountCode: '10201',
  payablesAccountCode: '20101',
  cashAccountCode: '10101',

  invoiceHeaderTheme: 'freepik',
  invoicePrimaryColor: '#0f172a', // Slate 900
  invoiceSecondaryColor: '#e2e8f0', // Slate 200
  invoiceFooterText: 'مهر و امضای شرکت / از اعتماد و خرید شما سپاسگزاریم.',
  showSignatureArea: true,
  showTaxColumn: true,
  showDiscountColumn: true
};
