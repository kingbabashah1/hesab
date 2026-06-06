import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  FileText, 
  ShoppingCart, 
  Trash2, 
  User, 
  Calendar, 
  Edit3, 
  CheckCircle2, 
  X, 
  Coins, 
  CreditCard, 
  History, 
  Printer, 
  Calculator,
  ChevronLeft,
  ChevronDown,
  Layers,
  ArrowRightLeft
} from 'lucide-react';
import { Invoice, InvoiceType, PaymentMethod, Contact, Product, InvoiceItem, ProductType, AppSettings } from '../types';
import { formatCurrency, toPersianNumbers, alertService, getTodayPersianStr } from '../utils';

interface InvoicesProps {
  invoices: Invoice[];
  contacts: Contact[];
  products: Product[];
  onAddInvoice: (invoice: Omit<Invoice, 'id' | 'invoiceNumber'>) => void;
  onConfirmInvoice: (id: string) => void;
  onDeleteInvoice: (id: string) => void;
  onOpenPrintView: (invoice: Invoice) => void;
  initialTab?: 'LIST' | 'CREATE' | 'POS';
  initialType?: InvoiceType;
  settings?: AppSettings;
}

export default function Invoices({
  invoices,
  contacts,
  products,
  onAddInvoice,
  onConfirmInvoice,
  onDeleteInvoice,
  onOpenPrintView,
  initialTab = 'LIST',
  initialType = InvoiceType.Sales,
  settings
}: InvoicesProps) {
  
  const [activeTab, setActiveTab] = useState<'LIST' | 'CREATE' | 'POS'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | InvoiceType>('ALL');

  // Interactive Invoice Form states
  const [formType, setFormType] = useState<InvoiceType>(initialType);

  // Auto handle creation trigger
  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  React.useEffect(() => {
    if (initialType) {
      setFormType(initialType);
    }
  }, [initialType]);

  const [formContactId, setFormContactId] = useState('');
  const [formPaymentMethod, setFormPaymentMethod] = useState<PaymentMethod>(PaymentMethod.Cash);
  const [formNotes, setFormNotes] = useState('');
  const [formItems, setFormItems] = useState<Omit<InvoiceItem, 'productName' | 'subtotal'>[]>([
    { productId: '', qty: 1, unitPrice: 0, discount: 0, tax: 0 }
  ]);
  const [formTotalDiscount, setFormTotalDiscount] = useState(0);

  // Custom interactive search / contacts filtering
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [isContactDropdownOpen, setIsContactDropdownOpen] = useState(false);

  // Searchable product catalog selector
  const [isProductSearchOpen, setIsProductSearchOpen] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [currentRowIndexToSet, setCurrentRowIndexToSet] = useState<number | null>(null);

  // Barcode scanner inputs
  const [invoiceBarcodeInput, setInvoiceBarcodeInput] = useState('');
  const [posBarcodeInput, setPosBarcodeInput] = useState('');

  // Selected original invoice reference for returns
  const [selectedOriginalInvoiceId, setSelectedOriginalInvoiceId] = useState('');

  // POS (صندوق فروشگاهی سریع) terminal states — default to "مشتری نقدی" if exists
  const cashContact = contacts.find(c => c.name.includes('نقدی') || c.name.includes('عمومی')) || contacts[0];
  const [posContactId, setPosContactId] = useState('');

  React.useEffect(() => {
    if (cashContact) {
      setPosContactId(cashContact.id);
    }
  }, [contacts]);

  // POS state queues
  const [posItems, setPosItems] = useState<{ product: Product; qty: number }[]>([]);
  const [posDiscount, setPosDiscount] = useState(0);

  // General Invoice calculations
  const calculateTotals = (itemsTemp?: typeof formItems) => {
    const itemsToCalc = itemsTemp || formItems;
    let subtotal = 0;
    let totalTax = 0;
    let totalDiscount = 0;

    itemsToCalc.forEach(item => {
      const prod = products.find(p => p.id === item.productId);
      if (!prod) return;
      
      const price = item.unitPrice || prod.salesPrice;
      const lineSub = item.qty * price;
      subtotal += lineSub;
      totalDiscount += Number(item.discount || 0);
      
      // Calculate 10% tax over subtotal minus discount
      const calculatedLineTax = Math.round((lineSub - Number(item.discount || 0)) * 0.1);
      totalTax += calculatedLineTax;
    });

    const totalAmount = (subtotal - totalDiscount) + totalTax - formTotalDiscount;
    return {
      subtotal,
      totalTax,
      totalDiscount: totalDiscount + formTotalDiscount,
      totalAmount: Math.max(0, totalAmount)
    };
  };

  const handleAddItemRow = () => {
    setFormItems([...formItems, { productId: '', qty: 1, unitPrice: 0, discount: 0, tax: 0 }]);
  };

  const handleRemoveRow = (idx: number) => {
    if (formItems.length === 1) return;
    setFormItems(formItems.filter((_, i) => i !== idx));
  };

  const handleRowChange = (idx: number, field: string, val: any) => {
    const updated = [...formItems];
    if (field === 'productId') {
      const prod = products.find(p => p.id === val);
      updated[idx] = {
        ...updated[idx],
        productId: val,
        unitPrice: prod ? ((formType === InvoiceType.Purchase || formType === InvoiceType.PurchaseReturn) ? prod.purchasePrice : prod.salesPrice) : 0,
        qty: 1,
        discount: 0
      };
    } else {
      updated[idx] = {
        ...updated[idx],
        [field]: val
      };
    }
    setFormItems(updated);
  };

  // Look up a product by standard barcode or shop barcode, and add it to standard invoice items list
  const handleLookupStandardInvoiceBarcode = (barcodeVal: string) => {
    if (!barcodeVal.trim()) return;
    const clean = barcodeVal.trim();
    const prod = products.find(p => p.barcode === clean || p.shopBarcode === clean || p.code === clean);
    if (!prod) {
      alertService.error('کالا یافت نشد', `هیچ کالا یا خدماتی با بارکد یا کد «${clean}» در سیستم یافت نشد.`);
      setInvoiceBarcodeInput('');
      return;
    }

    // Check if we already have an empty row or need to append
    const existingIdx = formItems.findIndex(item => item.productId === prod.id);
    if (existingIdx !== -1) {
      const updated = [...formItems];
      updated[existingIdx].qty += 1;
      setFormItems(updated);
      alertService.success('افزایش تعداد', `یک عدد به تعداد «${prod.name}» اضافه شد.`);
    } else {
      // If there's a single empty item row, replace it
      if (formItems.length === 1 && formItems[0].productId === '') {
        const updated = [{
          productId: prod.id,
          qty: 1,
          unitPrice: (formType === InvoiceType.Purchase || formType === InvoiceType.PurchaseReturn) ? prod.purchasePrice : prod.salesPrice,
          discount: 0,
          tax: 0
        }];
        setFormItems(updated);
      } else {
        setFormItems([...formItems, {
          productId: prod.id,
          qty: 1,
          unitPrice: (formType === InvoiceType.Purchase || formType === InvoiceType.PurchaseReturn) ? prod.purchasePrice : prod.salesPrice,
          discount: 0,
          tax: 0
        }]);
      }
      alertService.success('کالا اضافه شد', `مورد «${prod.name}» به ردیف‌های فاکتور افزوده شد.`);
    }
    setInvoiceBarcodeInput('');
  };

  // Look up product by barcode and add to POS basket
  const handleLookupPOSBarcode = (barcodeVal: string) => {
    if (!barcodeVal.trim()) return;
    const clean = barcodeVal.trim();
    const prod = products.find(p => p.barcode === clean || p.shopBarcode === clean || p.code === clean);
    if (!prod) {
      alertService.error('کالا یافت نشد', `هیچ کالا یا خدماتی با بارکد یا کد «${clean}» در سیستم یافت نشد.`);
      setPosBarcodeInput('');
      return;
    }

    // Check stock
    if (prod.type === ProductType.Product && prod.stock <= 0) {
      alertService.warn('اتمام موجودی', `موجودی کالا «${prod.name}» در انبار صفر است.`);
      setPosBarcodeInput('');
      return;
    }

    const existingIdx = posItems.findIndex(item => item.product.id === prod.id);
    if (existingIdx !== -1) {
      // check stock limits
      if (prod.type === ProductType.Product && posItems[existingIdx].qty >= prod.stock) {
        alertService.warn('محدودیت انبار', `بیشتر از موجودی کالا «${prod.name}» (${prod.stock} عدد) مقدور نیست.`);
        setPosBarcodeInput('');
        return;
      }
      const updated = [...posItems];
      updated[existingIdx].qty += 1;
      setPosItems(updated);
    } else {
      setPosItems([...posItems, { product: prod, qty: 1 }]);
    }
    alertService.success('افزوده شد', `یک عدد «${prod.name}» به سبد خرید سریع اضافه شد.`);
    setPosBarcodeInput('');
  };

  const handleSaveInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formContactId) {
      alertService.error('خطای تخصیص', 'پر کردن نام خریدار/فروشنده در فاکتور الزامی است.');
      return;
    }

    const valItems = formItems.filter(item => item.productId !== '');
    if (valItems.length === 0) {
      alertService.error('سبد خالی', 'حداقل باید یک کالا یا خدمات معتبر به ردیف‌های فاکتور اضافه کنید.');
      return;
    }

    // Prepare complete elements
    const selectedContact = contacts.find(c => c.id === formContactId);
    if (!selectedContact) return;

    // Check Credit Limit barrier for SALES invoices
    const totals = calculateTotals(valItems);
    if (formType === InvoiceType.Sales && formPaymentMethod === PaymentMethod.Credit) {
      const projectDebt = Math.abs(selectedContact.currentBalance) + totals.totalAmount;
      if (projectDebt > selectedContact.creditLimit) {
        alertService.error(
          'تجاوز از حد بدهکاری اشخاص',
          `مانده معین دفتری جاری مشتری به علاوه این فاکتور (${formatCurrency(projectDebt)}) از حد اعتبار تعیین شده (${formatCurrency(selectedContact.creditLimit)}) فراتر می‌رود.`
        );
        return;
      }
    }

    const itemsWithFullSpecs = valItems.map(item => {
      const prod = products.find(p => p.id === item.productId)!;
      const price = item.unitPrice || ((formType === InvoiceType.Purchase || formType === InvoiceType.PurchaseReturn) ? prod.purchasePrice : prod.salesPrice);
      const rowSub = (item.qty * price - item.discount);
      const rowTax = Math.round(rowSub * 0.1);
      return {
        productId: item.productId,
        productName: prod.name,
        qty: item.qty,
        unitPrice: price,
        discount: item.discount,
        tax: rowTax,
        subtotal: rowSub + rowTax
      };
    });

    onAddInvoice({
      type: formType,
      date: getTodayPersianStr(),
      contactId: formContactId,
      contactName: selectedContact.name,
      items: itemsWithFullSpecs,
      subtotal: totals.subtotal,
      totalDiscount: totals.totalDiscount,
      totalTax: totals.totalTax,
      totalAmount: totals.totalAmount,
      paymentMethod: formPaymentMethod,
      notes: formNotes,
      isConfirmed: true, // Auto confirmed upon release
      isPaid: formPaymentMethod !== PaymentMethod.Credit
    });

    alertService.success('صدور فاکتور موفقیت آمیز', `سند فاکتور جدید برای «${selectedContact.name}» با موفقیت صادر و تراز گردید.`);
    
    // Clear & Exit
    setFormContactId('');
    setFormNotes('');
    setFormItems([{ productId: '', qty: 1, unitPrice: 0, discount: 0, tax: 0 }]);
    setActiveTab('LIST');
  };

  // Fast POS functions
  const handleAddToPOS = (prod: Product) => {
    // Services doesn't need stock control, check for standard products
    if (prod.type === ProductType.Product && prod.stock <= 0) {
      alertService.error('کسری انبار', `کالا «${prod.name}» در انبار فاقد موجودی است.`);
      return;
    }

    const existingIdx = posItems.findIndex(i => i.product.id === prod.id);
    if (existingIdx > -1) {
      const updated = [...posItems];
      if (prod.type === ProductType.Product && updated[existingIdx].qty >= prod.stock) {
        alertService.error('تجاوز از موجودی کالا', 'مقدار بیشتری از این کالا در انبار فیزیکی یافت نشد.');
        return;
      }
      updated[existingIdx].qty += 1;
      setPosItems(updated);
    } else {
      setPosItems([...posItems, { product: prod, qty: 1 }]);
    }
  };

  const handleRemoveFromPOS = (id: string) => {
    setPosItems(posItems.filter(item => item.product.id !== id));
  };

  const calculatePOSTotals = () => {
    let subtotal = 0;
    let totalTax = 0;

    posItems.forEach(item => {
      const lineSub = item.qty * item.product.salesPrice;
      subtotal += lineSub;
      totalTax += Math.round(lineSub * 0.1); // 10% standard VAT
    });

    const totalAmount = (subtotal - posDiscount) + totalTax;
    return {
      subtotal,
      totalTax,
      totalAmount: Math.max(0, totalAmount)
    };
  };

  const handlePOSCheckout = () => {
    if (posItems.length === 0) {
      alertService.error('سبد خالی', 'ابتدا روی کالاها تلویند بزنید تا به فاکتور فروش سریع اضافه شوند.');
      return;
    }

    const client = contacts.find(c => c.id === posContactId);
    if (!client) {
      alertService.error('انتخاب مشتری', 'یک مشتری معتبر برای فاکتور فروش سریع برگزینید.');
      return;
    }

    const posTotals = calculatePOSTotals();

    const fullItems = posItems.map(item => {
      const lineSub = item.qty * item.product.salesPrice;
      const rowTax = Math.round(lineSub * 0.1);
      return {
        productId: item.product.id,
        productName: item.product.name,
        qty: item.qty,
        unitPrice: item.product.salesPrice,
        discount: 0,
        tax: rowTax,
        subtotal: lineSub + rowTax
      };
    });

    onAddInvoice({
      type: InvoiceType.Sales,
      date: getTodayPersianStr(),
      contactId: posContactId,
      contactName: client.name,
      items: fullItems,
      subtotal: posTotals.subtotal,
      totalDiscount: posDiscount,
      totalTax: posTotals.totalTax,
      totalAmount: posTotals.totalAmount,
      paymentMethod: PaymentMethod.Cash, // Quick pos always cash/POS card
      notes: 'صندوق فروشگاهی سریع - فاکتور نهایی تسویه شده نقدی',
      isConfirmed: true,
      isPaid: true
    });

    setPosItems([]);
    setPosDiscount(0);
    alertService.success('پرداخت تایید شد ✔️', `فاکتور صندوق سریع برای مشتری دفتری «${client.name}» تسویه شد.`);
  };

  // Searching & Filters
  const filteredInvoices = invoices.filter(inv => {
    const matchesSearch = 
      inv.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.contactName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.notes.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = filterType === 'ALL' || inv.type === filterType;

    return matchesSearch && matchesType;
  });

  const totals = calculateTotals();

  return (
    <div className="space-y-6">
      
      {/* Tab controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-2">
        <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-xl self-start shrink-0">
          <button
            onClick={() => setActiveTab('LIST')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'LIST' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileText className="h-4 w-4" />
            کل فاکتورهای صادره
          </button>
          
          <button
            onClick={() => { setActiveTab('CREATE'); setFormType(InvoiceType.Sales); }}
            id="create-new-sales-invoice-tab-btn"
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'CREATE' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <Plus className="h-4 w-4" />
            صدور فاکتور (خرید/فروش)
          </button>

          <button
            onClick={() => setActiveTab('POS')}
            id="open-pos-terminal-btn"
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
              activeTab === 'POS' ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            صندوق فروشگاهی سریع (POS)
          </button>
        </div>

        <div className="text-sm font-semibold text-slate-500">
          دوره مالی سال: {toPersianNumbers('1405')}
        </div>
      </div>

      {/* VIEW SECTION 1: INVOICES DIRECTORY */}
      {activeTab === 'LIST' && (
        <div className="space-y-4">
          
          {/* List Toolbar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute right-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
              <input
                type="text"
                placeholder="جستجوی فاکتور بر اساس شماره یا طرف حساب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-4 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white transition"
              />
            </div>

            {/* Invoices classification filters */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
              <button
                onClick={() => setFilterType('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  filterType === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                کل اسناد
              </button>
              <button
                onClick={() => setFilterType(InvoiceType.Sales)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition bg-indigo-50/50 ${
                  filterType === InvoiceType.Sales ? 'bg-indigo-100 text-indigo-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                فاکتورهای فروش
              </button>
              <button
                onClick={() => setFilterType(InvoiceType.Purchase)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition bg-amber-50/50 ${
                  filterType === InvoiceType.Purchase ? 'bg-amber-100 text-amber-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                فاکتورهای خرید
              </button>
            </div>
          </div>

          {/* Table list of issued Invoices */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 text-xs font-bold border-b border-slate-150">
                    <th className="p-4">شماره فاکتور</th>
                    <th className="p-4">نوع سند</th>
                    <th className="p-4">تاریخ صدور</th>
                    <th className="p-4">طرف حساب دفتری</th>
                    <th className="p-4">تعداد کالاها</th>
                    <th className="p-4 text-left">مبلغ نهایی فاکتور</th>
                    <th className="p-4">روش تسویه</th>
                    <th className="p-4 text-center">اقدامات فاکتور</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-10 text-center text-slate-400 text-sm font-medium">
                        هنوز هیچ فاکتوری در دفتر مالی جاری ثبت یا فیلتر نشده است.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const isSales = inv.type === InvoiceType.Sales;
                      return (
                        <tr key={inv.id} className="border-b border-slate-50 hover:bg-slate-50/50 hover:border-slate-200 transition text-xs">
                          <td className="p-4 font-mono font-bold text-slate-700">{toPersianNumbers(inv.invoiceNumber)}</td>
                          <td className="p-4">
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                              isSales 
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-700' 
                                : 'bg-amber-50 border-amber-200 text-amber-700'
                            }`}>
                              {isSales ? 'فروش کالا' : 'خرید مواد/کالا'}
                            </span>
                          </td>
                          <td className="p-4 text-slate-500 font-mono">{toPersianNumbers(inv.date)}</td>
                          <td className="p-4 font-bold text-slate-800">{inv.contactName}</td>
                          <td className="p-4 text-slate-400 font-mono font-bold text-center">{toPersianNumbers(inv.items.length)} ردیف</td>
                          <td className="p-4 text-left font-mono font-black text-slate-900">{formatCurrency(inv.totalAmount)}</td>
                          <td className="p-4 font-semibold">
                            <span className={`text-[10px] ${
                              inv.paymentMethod === PaymentMethod.Credit ? 'text-amber-600 font-bold' : 'text-emerald-600'
                            }`}>
                              {inv.paymentMethod === PaymentMethod.Cash && '💵 تسویه صندوق'}
                              {inv.paymentMethod === PaymentMethod.Bank && '💳 دستگاه کارتخوان'}
                              {inv.paymentMethod === PaymentMethod.Credit && '⏳ نسیه دفتری'}
                              {inv.paymentMethod === PaymentMethod.Installments && '📅 فروش اقساطی'}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => onOpenPrintView(inv)}
                                title="چاپ فاکتور رسمی A4"
                                className="p-1 px-2 border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-950 rounded-lg transition"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>
                              
                              <button
                                onClick={() => onDeleteInvoice(inv.id)}
                                title="حذف و بستانکاری مجدد"
                                className="p-1 px-2 border border-red-200 text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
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

        </div>
      )}

      {/* VIEW SECTION 2: COMPREHENSIVE INVOICE BUILDER */}
      {activeTab === 'CREATE' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800">فرم صدور فاکتور تجاری تفسیری</h3>
            
            {/* 4-way Standard/Return Invoice toggler */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setFormType(InvoiceType.Sales)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition whitespace-nowrap shrink-0 ${
                  formType === InvoiceType.Sales ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-900'
                }`}
              >
                فاکتور فروش (صادرات)
              </button>
              <button
                type="button"
                onClick={() => setFormType(InvoiceType.Purchase)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition whitespace-nowrap shrink-0 ${
                  formType === InvoiceType.Purchase ? 'bg-slate-900 text-white' : 'text-slate-400 hover:text-slate-900'
                }`}
              >
                فاکتور خرید (تامین)
              </button>
              <button
                type="button"
                onClick={() => setFormType(InvoiceType.SalesReturn)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition whitespace-nowrap shrink-0 ${
                  formType === InvoiceType.SalesReturn ? 'bg-rose-600 text-white shadow-sm' : 'text-rose-600 hover:text-rose-900 hover:bg-rose-50'
                }`}
              >
                برگشت از فروش (اصلاحی)
              </button>
              <button
                type="button"
                onClick={() => setFormType(InvoiceType.PurchaseReturn)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition whitespace-nowrap shrink-0 ${
                  formType === InvoiceType.PurchaseReturn ? 'bg-amber-600 text-white shadow-sm' : 'text-amber-600 hover:text-amber-900 hover:bg-amber-50'
                }`}
              >
                برگشت از خرید (مرجوعی)
              </button>
            </div>
          </div>

          <form onSubmit={handleSaveInvoice} className="space-y-6">
            
            {/* Partner & Payment Methods */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Partner */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">انتخاب خریدار / فروشنده معین <span className="text-red-500">*</span></label>
                <select
                  value={formContactId}
                  required
                  onChange={(e) => setFormContactId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-950"
                >
                  <option value="">-- انتخاب طرف حساب از کدینگ --</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} {c.currentBalance < 0 ? `(بدهکار: ${formatCurrency(Math.abs(c.currentBalance))})` : c.currentBalance > 0 ? `(طلبکار: ${formatCurrency(c.currentBalance)})` : ''}</option>
                  ))}
                </select>
              </div>

              {/* Payment selection */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">نحوه تسویه مالی فاکتور <span className="text-red-500">*</span></label>
                <select
                  value={formPaymentMethod}
                  onChange={(e) => setFormPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-950"
                >
                  <option value={PaymentMethod.Cash}>💵 نقدی - واریز مستقیم به مابه‌التفاوت صندوق</option>
                  <option value={PaymentMethod.Bank}>💳 کارتخوان بانکی متصل به پوز سپهر</option>
                  <option value={PaymentMethod.Credit}>⏳ نسیه دفتری - انتقال مانده به تراز معین شخص</option>
                  <option value={PaymentMethod.Installments}>📅 خرید/فروش اقساطی (تنظیم دفترچه اقساط)</option>
                </select>
              </div>

              {/* Date Block mock */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">تاریخ ثبت فاکتور</label>
                <input
                  type="text"
                  readOnly
                  value={getTodayPersianStr()}
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-xs font-mono font-extrabold focus:outline-none text-slate-500 text-center"
                />
              </div>

            </div>

            {/* Grid Items Row */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-700 block">ردیف‌های کالا و خدمات فاکتور:</span>
              
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 text-xs font-bold border-b border-slate-200">
                      <th className="p-3 w-12">ردیف</th>
                      <th className="p-3">نام کالا / خدمات</th>
                      <th className="p-3 w-28">تعداد / مقدار</th>
                      <th className="p-3">قیمت واحد (ریال)</th>
                      <th className="p-3">تخفیف واحد (ریال)</th>
                      <th className="p-3 text-center w-28">ارزش افزوده (۱۰٪)</th>
                      <th className="p-3 text-left">مجموع کل ردیف</th>
                      <th className="p-3 w-12">حذف</th>
                    </tr>
                  </thead>
                  <tbody>
                    {formItems.map((item, idx) => {
                      const selProd = products.find(p => p.id === item.productId);
                      const actualPrice = item.unitPrice || (selProd ? (formType === InvoiceType.Purchase ? selProd.purchasePrice : selProd.salesPrice) : 0);
                      const lineTotalBase = item.qty * actualPrice;
                      const lineTax = Math.round((lineTotalBase - item.discount) * 0.1);
                      const finalTotal = (lineTotalBase - item.discount) + lineTax;

                      return (
                        <tr key={idx} className="border-b border-slate-100 last:border-none hover:bg-slate-50/20 text-xs">
                          <td className="p-3 text-slate-400 font-mono">{toPersianNumbers(idx + 1)}</td>
                          <td className="p-3">
                            <select
                              value={item.productId}
                              required
                              onChange={(e) => handleRowChange(idx, 'productId', e.target.value)}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1.5 focus:outline-none text-xs"
                            >
                              <option value="">-- ردیابی کالا از انبارداری --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>{p.name} {p.type === ProductType.Product ? `(موجودی: ${toPersianNumbers(p.stock)})` : '(خدمت)'}</option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              min={1}
                              required
                              value={item.qty}
                              onChange={(e) => handleRowChange(idx, 'qty', Number(e.target.value))}
                              className="w-20 bg-slate-50 border border-slate-200 rounded-lg p-1 text-center font-mono focus:outline-none"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              required
                              value={actualPrice}
                              onChange={(e) => handleRowChange(idx, 'unitPrice', Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1 font-mono text-left focus:outline-none"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              value={item.discount}
                              onChange={(e) => handleRowChange(idx, 'discount', Number(e.target.value))}
                              className="w-full bg-slate-50 border border-slate-200 rounded-lg p-1 font-mono text-left focus:outline-none"
                            />
                          </td>
                          <td className="p-3 text-center text-slate-500 font-mono">
                            {formatCurrency(lineTax, '')}
                          </td>
                          <td className="p-3 text-left font-bold font-mono text-slate-900">
                            {formatCurrency(finalTotal, '')}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveRow(idx)}
                              className="text-red-500 hover:text-red-700 transition cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleAddItemRow}
                className="mt-2 text-xs text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="h-4.5 w-4.5" />
                افزودن سطر کالا یا خدمات جدید
              </button>
            </div>

            {/* Bottom Form block and Summary totals */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-slate-100">
              
              {/* Note details */}
              <div className="lg:col-span-2 space-y-3">
                <label className="text-xs font-bold text-slate-600 block">شرح فاکتور / یادداشت دفتری خصوصی:</label>
                <textarea
                  rows={4}
                  placeholder="این فاکتور جهت تراز مالی نهایی ثبت گردید. با ضمانت تعویض و خدمات ویژه مشتری نمونه..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-950 font-sans"
                />
              </div>

              {/* Totals panel box */}
              <div className="p-5 bg-slate-50 rounded-2xl border border-slate-150 space-y-3.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>مجموع فروش ناخالص:</span>
                  <span className="font-mono font-bold">{formatCurrency(totals.subtotal, '')} ریال</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>مجموع تخفیف‌های ردیفی:</span>
                  <span className="font-mono text-red-500 font-bold">({formatCurrency(totals.totalDiscount, '')}) ریال</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>مالیات ارزش افزوده (۱۰٪):</span>
                  <span className="font-mono text-slate-700 font-bold">{formatCurrency(totals.totalTax, '')} ریال</span>
                </div>
                
                {/* Additional Discount */}
                <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-250 pt-2 pb-1">
                  <span>تخفیف کلی سرجمع فاکتور:</span>
                  <input
                    type="number"
                    value={formTotalDiscount}
                    onChange={(e) => setFormTotalDiscount(Number(e.target.value))}
                    className="w-28 bg-white border border-slate-200 rounded-lg p-1 font-mono text-center text-xs focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between text-sm font-black text-slate-900 border-t border-slate-250 pt-3">
                  <span>مبلغ نهایی قابل پرداخت:</span>
                  <span className="font-mono text-emerald-600 font-black">{formatCurrency(calculateTotals().totalAmount)}</span>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  id="confirm-invoice-add-btn"
                  className="w-full py-3 mt-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-slate-900/10 cursor-pointer text-center"
                >
                  ✓ تایید و صدور نهایی سند فاکتور
                </button>
              </div>

            </div>

          </form>
        </div>
      )}

      {/* VIEW SECTION 3: QUICK RETAIL CASHIER POS TERMINAL (صندوق فروشگاهی سریع) */}
      {activeTab === 'POS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-100 p-4 rounded-3xl">
          
          {/* POS Bill queue (left column - span 5) */}
          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between min-h-[580px]">
            <div className="space-y-4">
              
              <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-indigo-600" />
                  <h4 className="font-bold text-sm text-slate-800">صندوق صدور سریع</h4>
                </div>
                <button
                  onClick={() => setPosItems([])}
                  className="text-[10px] text-red-500 hover:text-red-600 font-bold uppercase hover:bg-red-50 px-2 py-1 rounded-lg transition"
                >
                  پاکسازی کل سبد
                </button>
              </div>

              {/* Select POS Customer */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 block">انتخاب مشتری صندوق سریع:</label>
                <select
                  value={posContactId}
                  onChange={(e) => setPosContactId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {/* Small items queue lists */}
              <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                {posItems.length === 0 ? (
                  <div className="text-center py-16 text-slate-400 text-xs font-medium border border-dashed border-slate-200 rounded-xl">
                    سبد فروش نقدی سریع خالیست. روی آیتم‌های سمت راست کلیک کنید!
                  </div>
                ) : (
                  posItems.map((item, idx) => (
                    <div key={idx} className="p-2 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-100 transition flex items-center justify-between">
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-slate-800 block truncate max-w-[180px]">{item.product.name}</span>
                        <div className="flex items-center gap-2 text-[10px] text-slate-450 font-bold">
                          <span>{formatCurrency(item.product.salesPrice, '')} × {toPersianNumbers(item.qty)}</span>
                          <span className="bg-slate-200 rounded-full px-1.5 py-0.2">{item.product.unit}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-black font-mono text-slate-900">
                          {formatCurrency(item.qty * item.product.salesPrice, '')}
                        </span>
                        
                        <button
                          onClick={() => handleRemoveFromPOS(item.product.id)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>

            {/* Total checkout receipt specs */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                <span>کل مبلغ صندوق (ناخالص):</span>
                <span className="font-mono">{formatCurrency(calculatePOSTotals().subtotal, '')} ریال</span>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                <span>سرجمع تخفیف نقدی:</span>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    value={posDiscount}
                    onChange={(e) => setPosDiscount(Number(e.target.value))}
                    className="w-20 px-2 py-0.5 border border-slate-200 rounded-lg text-xs font-mono text-center focus:outline-none"
                  />
                  <span>ریال</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
                <span>سرجمع مالیات ارزش افزوده (۱۰٪):</span>
                <span className="font-mono">{formatCurrency(calculatePOSTotals().totalTax, '')} ریال</span>
              </div>

              <div className="flex items-center justify-between text-sm font-black text-slate-900 border-t border-slate-100 pt-3">
                <span>مبلغ نهایی قابل تراز نقدی:</span>
                <span className="font-mono text-indigo-700 text-lg font-black">{formatCurrency(calculatePOSTotals().totalAmount)}</span>
              </div>

              <button
                onClick={handlePOSCheckout}
                id="pos-submit-checkout-btn"
                className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-xs font-black transition shadow-lg shadow-indigo-600/20 cursor-pointer text-center flex items-center justify-center gap-2"
              >
                📝 ثبت و تسویه نقدی فاکتور صندوق
              </button>
            </div>

          </div>

          {/* POS Catalog Grid (right column - span 7) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between bg-white p-3.5 rounded-2xl border border-slate-200">
              <span className="text-xs font-bold text-slate-700">کاتالوگ فروش لمسی سریع:</span>
              <span className="text-[10px] text-slate-400 font-extrabold pb-0.5 font-mono">تعداد آیتم کاتالوگ: {toPersianNumbers(products.length)}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-h-[500px] overflow-y-auto pr-1">
              {products.map((prod) => {
                const isOutOfStock = prod.type === ProductType.Product && prod.stock <= 0;
                
                return (
                  <button
                    key={prod.id}
                    onClick={() => handleAddToPOS(prod)}
                    className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-500 hover:shadow-md transition text-right flex flex-col justify-between gap-3 relative overflow-hidden group cursor-pointer"
                  >
                    {isOutOfStock && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-3xs flex items-center justify-center z-10">
                        <span className="bg-red-50 text-red-600 border border-red-200 text-[10px] font-black px-2.5 py-1 rounded-full uppercase">
                          اتمام موجودی
                        </span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold block">{prod.group}</span>
                      <h5 className="text-xs font-black text-slate-800 line-clamp-2 leading-snug group-hover:text-slate-900">{prod.name}</h5>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-50 pt-2 mt-1 w-full">
                      <span className="text-[10px] text-slate-400 font-semibold">{prod.type === ProductType.Product ? `تا: ${toPersianNumbers(prod.stock)} ${prod.unit}` : '(خدمت)'}</span>
                      <span className="text-xs font-extrabold text-slate-900 font-mono">{formatCurrency(prod.salesPrice)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
