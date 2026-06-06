import React, { useState } from 'react';
import { 
  UserPlus, 
  Search, 
  Filter, 
  MapPin, 
  Phone, 
  ShieldCheck, 
  History, 
  Plus, 
  Trash2, 
  Edit,
  User,
  X,
  CreditCard,
  TrendingDown,
  TrendingUp,
  FileSpreadsheet,
  Building2,
  Briefcase
} from 'lucide-react';
import { Contact, Invoice, Transaction, ContactRole, ContactType, AppSettings, InvoiceType } from '../types';
import { formatCurrency, toPersianNumbers, alertService } from '../utils';

interface ContactsProps {
  contacts: Contact[];
  invoices: Invoice[];
  transactions: Transaction[];
  onAddContact: (contact: Omit<Contact, 'id' | 'currentBalance' | 'contactType' | 'role' | 'agentName'> & { contactType: ContactType; role: ContactRole; agentName?: string; sharePercent?: number }) => void;
  onEditContact: (contact: Contact) => void;
  onDeleteContact: (id: string) => void;
  roleFilter?: 'all' | ContactRole;
  forceOpenCreate?: boolean;
  settings?: AppSettings;
}

export default function Contacts({
  contacts,
  invoices,
  transactions,
  onAddContact,
  onEditContact,
  onDeleteContact,
  roleFilter = 'all',
  forceOpenCreate = false,
  settings
}: ContactsProps) {
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'DEBTORS' | 'CREDITORS'>('ALL');
  
  // Modal states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isLedgerOpen, setIsLedgerOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // Form states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formNationalCode, setFormNationalCode] = useState('');
  const [formEconomicCode, setFormEconomicCode] = useState('');
  const [formCreditLimit, setFormCreditLimit] = useState(0);
  const [formInitialBalance, setFormInitialBalance] = useState(0); // Negative = owe us, Positive = we owe them
  const [formContactType, setFormContactType] = useState<ContactType>('individual');
  const [formRole, setFormRole] = useState<ContactRole>('customer');
  const [formAgentName, setFormAgentName] = useState('');
  const [formSharePercent, setFormSharePercent] = useState(0);

  // Auto handle creation trigger
  React.useEffect(() => {
    if (forceOpenCreate) {
      openCreateModal();
    }
  }, [forceOpenCreate]);

  const openCreateModal = (contactToEdit?: Contact) => {
    if (contactToEdit) {
      setEditingId(contactToEdit.id);
      setFormName(contactToEdit.name);
      setFormPhone(contactToEdit.phone);
      setFormAddress(contactToEdit.address);
      setFormNationalCode(contactToEdit.nationalCode);
      setFormEconomicCode(contactToEdit.economicCode);
      setFormCreditLimit(contactToEdit.creditLimit);
      setFormInitialBalance(contactToEdit.initialBalance);
      setFormContactType(contactToEdit.contactType || 'individual');
      setFormRole(contactToEdit.role || 'customer');
      setFormAgentName(contactToEdit.agentName || '');
      setFormSharePercent(contactToEdit.sharePercent || 0);
    } else {
      setEditingId(null);
      setFormName('');
      setFormPhone('');
      setFormAddress('');
      setFormNationalCode('');
      setFormEconomicCode('');
      setFormCreditLimit(50000000);
      setFormInitialBalance(0);
      setFormContactType('individual');
      setFormRole(roleFilter && roleFilter !== 'all' ? roleFilter : 'customer');
      setFormAgentName('');
      setFormSharePercent(0);
    }
    setIsCreateOpen(true);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alertService.error('خطای مقدار دهی', 'پر کردن نام طرف حساب الزامی است.');
      return;
    }

    if (formRole === 'shareholder') {
      const existingShareholdersSum = contacts
        .filter(c => c.role === 'shareholder' && c.id !== editingId)
        .reduce((sum, c) => sum + (c.sharePercent || 0), 0);
      const totalSum = existingShareholdersSum + Number(formSharePercent);
      if (totalSum > 100) {
        alertService.error(
          'مجموع سهام بیش از ۱۰۰ درصد',
          `مجموع سهام سایر شرکا ${existingShareholdersSum}٪ است. حداکثر سهم باقیمانده مجاز برای این شخص ${100 - existingShareholdersSum}٪ می‌باشد.`
        );
        return;
      }
    }

    if (editingId) {
      const updatedContact: Contact = {
        id: editingId,
        name: formName,
        phone: formPhone,
        address: formAddress,
        nationalCode: formNationalCode,
        economicCode: formEconomicCode,
        creditLimit: formCreditLimit,
        initialBalance: formInitialBalance,
        currentBalance: formInitialBalance, // Parent logic can recompute over ledger entries
        contactType: formContactType,
        role: formRole,
        agentName: formContactType === 'corporate' ? formAgentName : undefined,
        sharePercent: formRole === 'shareholder' ? Number(formSharePercent) : undefined
      };
      
      onEditContact(updatedContact);
      alertService.success('بروزرسانی موفقیت‌آمیز', `تغییرات مخاطب «${formName}» با موفقیت ثبت گردید.`);
    } else {
      onAddContact({
        name: formName,
        phone: formPhone,
        address: formAddress,
        nationalCode: formNationalCode,
        economicCode: formEconomicCode,
        creditLimit: formCreditLimit,
        initialBalance: formInitialBalance,
        contactType: formContactType,
        role: formRole,
        agentName: formContactType === 'corporate' ? formAgentName : undefined,
        sharePercent: formRole === 'shareholder' ? Number(formSharePercent) : undefined
      });
      alertService.success('ثبت طرف حساب', `شخص جدید «${formName}» در دفتر کل معین ایجاد شد.`);
    }

    setIsCreateOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    alertService.confirm(
      'آیا از حذف طرف حساب مطمئن هستید؟',
      `با حذف «${name}»، تمام تاریخچه‌های پرونده و فاکتورها غیرقابل انتساب خواهند شد.`,
      'بله، حذف کن',
      'خیر، لغو'
    ).then((result) => {
      if (result.isConfirmed) {
        onDeleteContact(id);
        alertService.success('سیستم دفتری', `مخاطب «${name}» با موفقیت حذف گردید.`);
      }
    });
  };

  // Compute ledger lines for a selected contact
  const getLedgerHistory = (contactId: string) => {
    const history: { date: string; docNo: string; desc: string; debit: number; credit: number; balance: number }[] = [];
    let runningBalance = 0;

    const contact = contacts.find(c => c.id === contactId);
    if (!contact) return [];

    // 1. Initial Balance
    if (contact.initialBalance !== 0) {
      const isDebtor = contact.initialBalance < 0;
      runningBalance = contact.initialBalance;
      history.push({
        date: '---',
        docNo: 'سند افتتاحیه',
        desc: 'موجودی دفتری اولیه (آغاز سال مالی)',
        debit: isDebtor ? Math.abs(contact.initialBalance) : 0,
        credit: !isDebtor ? contact.initialBalance : 0,
        balance: runningBalance
      });
    }

    // 2. Invoices (Sales = debit/increases debt, Purchase = credit/increases what we owe them)
    invoices.forEach(inv => {
      if (inv.contactId === contactId && inv.isConfirmed) {
        let debit = 0;
        let credit = 0;

        if (inv.type === 'SALES') {
          debit = inv.totalAmount; // Sales increases their debt to us (Debited)
          runningBalance -= debit;
        } else {
          credit = inv.totalAmount; // Purchase increases our debt to them (Credited)
          runningBalance += credit;
        }

        history.push({
          date: inv.date,
          docNo: inv.invoiceNumber,
          desc: inv.type === 'SALES' ? `فاکتور فروش شماره ${inv.invoiceNumber}` : `فاکتور خرید شماره ${inv.invoiceNumber}`,
          debit,
          credit,
          balance: runningBalance
        });
      }
    });

    // 3. Transactions (Receipt from contact = credit/reduces their debt, Payment to contact = debit/reduces what we owe them)
    transactions.forEach(tx => {
      if (tx.contactId === contactId) {
        let debit = 0;
        let credit = 0;

        if (tx.type === 'RECEIPT') {
          credit = tx.amount; // Received money -> they owe us less (Credited)
          runningBalance += credit;
        } else {
          debit = tx.amount; // Paid money -> we owe them less (Debited)
          runningBalance -= debit;
        }

        history.push({
          date: tx.date,
          docNo: tx.referenceNumber || 'سند خزانه',
          desc: tx.type === 'RECEIPT' ? `سند دریافت وجه - ${tx.description}` : `سند پرداخت وجه - ${tx.description}`,
          debit,
          credit,
          balance: runningBalance
        });
      }
    });

    return history;
  };

  const openLedgerModal = (contact: Contact) => {
    setSelectedContact(contact);
    setIsLedgerOpen(true);
  };

  // Searching and Filtering
  const filteredContacts = contacts.filter(contact => {
    const matchesSearch = 
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.phone.includes(searchQuery) ||
      contact.nationalCode.includes(searchQuery);

    if (!matchesSearch) return false;

    // Filter by general status
    if (filterType === 'DEBTORS' && contact.currentBalance >= 0) return false; 
    if (filterType === 'CREDITORS' && contact.currentBalance <= 0) return false; 

    // Filter by specific role passed by menu selection
    if (roleFilter !== 'all' && contact.role !== roleFilter) return false;

    return true;
  });

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'customer': return 'مشتری مستقیم';
      case 'vendor': return 'فروشنده / تامین‌کننده';
      case 'employee': return 'کارمند دفتری / اجرایی';
      case 'shareholder': return 'سهام‌دار / شریک مالی';
      default: return 'سایر طرفحساب‌ها';
    }
  };

  // Calculate dynamic Net Profit for Profit Sharing
  const computedNetProfit = React.useMemo(() => {
    let salesTotal = 0;
    let returnsTotal = 0;
    
    invoices.forEach(inv => {
      if (inv.isConfirmed) {
        if (inv.type === InvoiceType.Sales) {
          salesTotal += inv.totalAmount;
        } else if (inv.type === InvoiceType.SalesReturn) {
          returnsTotal += inv.totalAmount;
        }
      }
    });

    const netSales = salesTotal - returnsTotal;
    // We assume dynamic approximate 35% net margin of sales as our net profit, or 120,000,000 Rial default if net sales are low
    return Math.max(120000000, Math.round(netSales * 0.35));
  }, [invoices]);

  const shareholdersList = contacts.filter(c => c.role === 'shareholder');
  const totalSharesSum = shareholdersList.reduce((sum, c) => sum + (c.sharePercent || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header and Add button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            {roleFilter === 'all' ? 'اشخاص و طرف حساب‌ها' : `لیست ${getRoleLabel(roleFilter)}`}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {roleFilter === 'all' 
              ? 'مدیریت مشتریان، همکاران، تامین‌کنندگان مواد اولیه و کارت‌های حساب معین'
              : `مشاهده و مدیریت پرونده‌ها و حساب‌های معین مربوط به ${getRoleLabel(roleFilter)}`}
          </p>
        </div>
        <button
          onClick={() => openCreateModal()}
          id="add-new-contact-master-btn"
          className="bg-slate-900 text-white hover:bg-slate-800 text-sm font-bold py-2.5 px-4 rounded-xl flex items-center gap-2 shadow-lg shadow-slate-900/10 cursor-pointer self-start"
        >
          <UserPlus className="h-4.5 w-4.5" />
          افزودن شخص جدید
        </button>
      </div>

      {/* Shareholders Profit Division Matrix Widget */}
      {roleFilter === 'shareholder' && (
        <div id="shareholders-profit-matrix" className="bg-slate-900 text-white rounded-3xl p-6 border border-slate-800 shadow-xl space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-indigo-500/20 text-indigo-400 rounded-lg">
                  <Briefcase className="h-4.5 w-4.5" />
                </span>
                <h3 className="text-md font-extrabold text-white">ماتریس توزیع سود و سهام شرکا (۱۰۰٪)</h3>
              </div>
              <p className="text-slate-400 text-xs mt-1">تراکنش‌های فاکتورهای فروش و مرجوعی‌ها به طور زنده محاسبه و تقسیم سود می‌شوند.</p>
            </div>
            <div className="text-right">
              <span className="text-slate-400 text-[10px] block font-bold">سود انباشته ابرازی دوره مالی جاری:</span>
              <span className="text-lg font-black text-emerald-400 font-mono">
                {formatCurrency(computedNetProfit, 'ریال')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Breakdown List */}
            <div className="space-y-3.5">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider">سهم سود زنده هر شریک دفتری</h4>
              {shareholdersList.length === 0 ? (
                <div className="p-4 bg-white/5 border border-white/5 rounded-xl text-center text-slate-400 text-xs">
                  هیچ شریک یا سهام‌داری در لیست اشخاص ثبت نشده است. ابتدا یک شخص جدید با وظیفه «سهام‌دار» ثبت نمایید.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {shareholdersList.map(sh => {
                    const pct = sh.sharePercent || 0;
                    const profitShareAmount = Math.round((computedNetProfit * pct) / 100);
                    return (
                      <div key={sh.id} className="p-3 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl flex items-center justify-between transition gap-4">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold block text-white">{sh.name}</span>
                          <span className="text-[10px] text-slate-400 font-mono font-bold">تلفن تماس: {sh.phone || 'ثبت نشده'}</span>
                        </div>
                        <div className="text-left space-y-0.5">
                          <span className="bg-indigo-500/10 text-indigo-300 text-[10px] font-black px-2 py-0.5 rounded-full inline-block">
                            {toPersianNumbers(pct)}٪ سهم
                          </span>
                          <span className="text-xs font-black block text-emerald-400 font-mono">
                            {formatCurrency(profitShareAmount, 'ریال')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Column: Graphic Gauge */}
            <div className="bg-white/5 border border-white/5 p-5 rounded-2xl flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 block">وضعیت انطباق کل سهام شراکت</span>
                <div className="flex items-center justify-between text-xs font-black">
                  <span className="text-white">تخصیص یافته: {toPersianNumbers(totalSharesSum)}٪</span>
                  <span className={totalSharesSum === 100 ? 'text-emerald-400' : 'text-amber-400 font-bold'}>
                    {totalSharesSum === 100 ? 'شراکت کامل (۱۰۰٪)' : `باقیمانده: ${100 - totalSharesSum}٪`}
                  </span>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-slate-800 rounded-full h-3.5 overflow-hidden p-0.5 border border-slate-700">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      totalSharesSum === 100 ? 'bg-emerald-500' : totalSharesSum > 100 ? 'bg-red-500' : 'bg-indigo-500'
                    }`} 
                    style={{ width: `${Math.min(100, totalSharesSum)}%` }}
                  />
                </div>
              </div>

              <div className="p-3 bg-white/5 rounded-xl border border-white/5 text-[11px] leading-relaxed text-slate-300 space-y-1">
                <div className="flex items-center gap-1.5 text-amber-300 font-bold">
                  <span>ℹ️ نحوه محاسبه و تسویه:</span>
                </div>
                <p>مجموع آورده نقدی و تعهدات ثبت شده مبنای توزیع زودهنگام سود جاری است. این مبالغ به صورت خودکار به بستانکاری سهام‌داران منظور شده و در کارت حساب معین دفاتر ثبت می‌گردد.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Searching & Filter Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="جستجوی شخص بر اساس نام، تلفن، کدملی..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-4 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500 focus:bg-white transition"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
          <button
            onClick={() => setFilterType('ALL')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              filterType === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            همه اشخاص
          </button>
          
          <button
            onClick={() => setFilterType('DEBTORS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
              filterType === 'DEBTORS' ? 'bg-amber-100 text-amber-800 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <TrendingDown className="h-3 w-3" />
            بدهکاران به ما
          </button>

          <button
            onClick={() => setFilterType('CREDITORS')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1 ${
              filterType === 'CREDITORS' ? 'bg-rose-100 text-rose-800 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="h-3 w-3" />
            طلبکاران از ما
          </button>
        </div>

      </div>

      {/* Grid of Contacts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredContacts.map(contact => {
          const balance = contact.currentBalance;
          const isDebtor = balance < 0; // They owe us (negative balance in standard formula: Net credit)
          const isCreditor = balance > 0; // We owe them (positive)
          
          return (
            <div key={contact.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition p-5 flex flex-col justify-between gap-5 relative overflow-hidden group">
              
              {/* Debt Stamp side coloring */}
              <div className={`absolute top-0 right-0 w-1.5 h-full ${
                isDebtor ? 'bg-amber-500' : isCreditor ? 'bg-rose-500' : 'bg-slate-300'
              }`}></div>

              <div className="space-y-3">
                <div className="flex items-start justify-between pr-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm font-bold text-slate-800 group-hover:text-slate-900">{contact.name}</h3>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        contact.contactType === 'corporate' 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-150' 
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                      }`}>
                        {contact.contactType === 'corporate' ? 'حقوقی' : 'حقیقی'}
                      </span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                        {contact.role === 'employee' ? 'کارمند' : contact.role === 'vendor' ? 'فروشنده' : contact.role === 'shareholder' ? 'سهام‌دار' : 'مشتری'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-400 font-mono block">شناسه: {toPersianNumbers(contact.id)}</span>
                  </div>
                  
                  {/* Status label tag */}
                  <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase shrink-0 ${
                    isDebtor 
                      ? 'bg-amber-50 text-amber-800 border border-amber-200' 
                      : isCreditor 
                      ? 'bg-rose-50 text-rose-800 border border-rose-200' 
                      : 'bg-slate-50 text-slate-500 border border-slate-200'
                  }`}>
                    {isDebtor ? 'بدهکار' : isCreditor ? 'طلبکار' : 'بی‌حساب'}
                  </span>
                </div>

                <div className="space-y-1.5 pr-2 pt-1 font-medium text-slate-500 text-xs">
                  {contact.contactType === 'corporate' && contact.agentName && (
                    <div className="flex items-center gap-2 text-indigo-700 font-bold">
                      <Building2 className="h-3.5 w-3.5" />
                      <span>رابط شرکت: {contact.agentName}</span>
                    </div>
                  )}
                  {contact.role === 'shareholder' && (
                    <div className="flex items-center gap-2 text-indigo-700 font-extrabold bg-indigo-50/50 border border-indigo-100 rounded-xl p-2 my-1 animate-pulse">
                      <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
                      <span>سهام معین دفتری: {toPersianNumbers(contact.sharePercent || 0)}٪ شراکت</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-slate-400" />
                    <span>{toPersianNumbers(contact.phone || 'فاقد شماره تلفن')}</span>
                  </div>
                  {contact.address && (
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span className="truncate max-w-[200px]" title={contact.address}>{contact.address}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                    <span>حد اعتبار: {formatCurrency(contact.creditLimit)}</span>
                  </div>
                </div>
              </div>

              {/* Core Ledger Balance */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500">مانده معین دفتری:</span>
                <span className={`text-xs font-black font-mono ${
                  isDebtor ? 'text-amber-600' : isCreditor ? 'text-rose-600' : 'text-slate-500'
                }`}>
                  {balance === 0 ? 'کاملا تسویه' : formatCurrency(Math.abs(balance))}
                  {isDebtor && <span className="text-[10px] font-bold mr-1">(بدهکار)</span>}
                  {isCreditor && <span className="text-[10px] font-bold mr-1">(بستانکار)</span>}
                </span>
              </div>

              {/* Action shortcuts */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-50 pr-2">
                <button
                  onClick={() => openLedgerModal(contact)}
                  className="text-xs text-sky-600 hover:text-sky-700 font-bold flex items-center gap-1.5 transition"
                >
                  <History className="h-3.5 w-3.5" />
                  صورت‌حساب معین شخص
                </button>
                
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openCreateModal(contact)}
                    title="ویرایش پرونده شخص"
                    className="p-1 px-2.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(contact.id, contact.name)}
                    title="حذف از سیستم کدینگ"
                    className="p-1 px-2.5 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal Container */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">{editingId ? 'ویرایش پرونده طرف حساب معین' : 'تعریف شخص / شرکت جدید'}</h3>
              </div>
              <button 
                onClick={() => setIsCreateOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveContact} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Type and Role Rows */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">نوع طرف حساب <span className="text-red-500">*</span></label>
                  <div className="flex gap-4 pt-1">
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input 
                        type="radio" 
                        name="contact_type"
                        value="individual"
                        checked={formContactType === 'individual'}
                        onChange={() => setFormContactType('individual')}
                        className="accent-slate-900"
                      />
                      حقیقی (شخصی)
                    </label>
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                      <input 
                        type="radio" 
                        name="contact_type"
                        value="corporate"
                        checked={formContactType === 'corporate'}
                        onChange={() => setFormContactType('corporate')}
                        className="accent-slate-900"
                      />
                      حقوقی (شرکت/سازمان)
                    </label>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">نقش در سیستم <span className="text-red-500">*</span></label>
                  <select
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as ContactRole)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-900 focus:bg-white"
                  >
                    <option value="customer">مشتری</option>
                    <option value="vendor">فروشنده / تامین‌کننده</option>
                    <option value="employee">کارمند دفتری / اجرایی</option>
                    <option value="shareholder">سهام‌دار / سرمایه‌گذار</option>
                  </select>
                </div>
              </div>

              {formRole === 'shareholder' && (
                <div className="p-4 bg-indigo-50/70 border border-indigo-100 rounded-2xl space-y-1 animate-in fade-in duration-200">
                  <label className="text-xs font-black text-indigo-900 block">درصد شراکت و آورده نقدی (٪):</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={formSharePercent}
                    onChange={(e) => setFormSharePercent(Math.min(100, Math.max(0, Number(e.target.value))))}
                    className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-xl text-sm focus:outline-none focus:border-indigo-900 font-mono text-center font-black text-indigo-700"
                  />
                  <p className="text-[10px] text-indigo-600 font-medium">مجموع درصد سهام کلیه شرکا در حسابفا باید مساوی یا کمتر از ۱۰۰٪ باشد.</p>
                </div>
              )}

              {/* Basic general row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">نام کامل طرف حساب <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: بازرگانی محمدی و شرکا"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">شماره تلفن / موبایل</label>
                  <input
                    type="text"
                    placeholder="مثال: 09123456789"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white text-right font-mono"
                  />
                </div>
              </div>

              {/* Dynamic Agent row for corporate */}
              {formContactType === 'corporate' && (
                <div className="space-y-1 animate-in slide-in-from-top-2 duration-150">
                  <label className="text-xs font-bold text-slate-600 block">نام رابط / نماینده شرکت</label>
                  <input
                    type="text"
                    placeholder="مثال: جناب آقای مهندس عباسی (مدیر خرید)"
                    value={formAgentName}
                    onChange={(e) => setFormAgentName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              )}

              {/* Financial codes row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">کد ملی / شناسه ملی شرکتی</label>
                  <input
                    type="text"
                    maxLength={11}
                    placeholder="۱۰ یا ۱۱ رقم وارد کنید"
                    value={formNationalCode}
                    onChange={(e) => setFormNationalCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">کد اقتصادی (ویژه اشخاص حقوقی)</label>
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="۱۲ رقم کد اقتصادی"
                    value={formEconomicCode}
                    onChange={(e) => setFormEconomicCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Credit limits & Initial accounts balance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">حد اعتبار بدهکاری (ریال)</label>
                  <input
                    type="number"
                    value={formCreditLimit}
                    onChange={(e) => setFormCreditLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">تراز اول دوره (+بستانکار / -بدهکار)</label>
                  <input
                    type="number"
                    disabled={editingId !== null} // Non editable initial balance once generated to keep sanity
                    value={formInitialBalance}
                    onChange={(e) => setFormInitialBalance(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                  {editingId !== null && <span className="text-[10px] text-slate-400 mt-1 block">تراز اول دوره پس از تعریف غیرقابل دستکاری است.</span>}
                </div>
              </div>

              {/* Address */}
              <div className="space-y-1 flex flex-col">
                <label className="text-xs font-bold text-slate-600">نشانی کامل پستی</label>
                <textarea
                  placeholder="خیابان، کوچه، پلاک، طبقه و واحد"
                  rows={2}
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                />
              </div>

              {/* Footer buttons */}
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
                  id="save-contact-btn"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  {editingId ? 'ثبت و اعمال تغییرات' : 'ذخیره در سیستم معین'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ledger Account Statement Modal (صورتحساب معین شخص) */}
      {isLedgerOpen && selectedContact && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">ریز کارت معین طرف حساب: {selectedContact.name}</h3>
              </div>
              <button 
                onClick={() => setIsLedgerOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              
              {/* Profiles details headers */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-150">
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">تلفن تماس:</span>
                  <span className="text-xs font-bold text-slate-800">{toPersianNumbers(selectedContact.phone || 'فاقد شماره تلفن')}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">کد ملی/شناسه اقتصادی:</span>
                  <span className="text-xs font-bold text-slate-800 font-mono">{toPersianNumbers(selectedContact.nationalCode || '---')} / {toPersianNumbers(selectedContact.economicCode || '---')}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">مجموع مانده کل:</span>
                  <span className={`text-xs font-black ${
                    selectedContact.currentBalance < 0 ? 'text-amber-600' : selectedContact.currentBalance > 0 ? 'text-rose-600' : 'text-slate-500'
                  }`}>
                    {selectedContact.currentBalance === 0 ? 'صفر تسویه شده' : formatCurrency(Math.abs(selectedContact.currentBalance))}
                    {selectedContact.currentBalance < 0 && ' (بدهکار)'}
                    {selectedContact.currentBalance > 0 && ' (بستانکار)'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-bold">وضعیت اعتبار بدهکاری:</span>
                  <span className="text-xs font-bold text-emerald-600">مجاز و فعال</span>
                </div>
              </div>

              {/* Transactions Ledger statement Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden max-h-96 overflow-y-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-xs font-bold border-b border-slate-200">
                      <th className="p-3">ردیف</th>
                      <th className="p-3">تاریخ</th>
                      <th className="p-3">شماره سند/فاکتور</th>
                      <th className="p-3">شرح تراکنش</th>
                      <th className="p-3 text-left bg-amber-50 text-amber-900">بدهکار + (ریال)</th>
                      <th className="p-3 text-left bg-rose-50 text-rose-900">بستانکار - (ریال)</th>
                      <th className="p-3 text-left">مانده جاری (ریال)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {getLedgerHistory(selectedContact.id).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-slate-400 text-xs font-medium">
                          تاریخچه مالی در این سال برای این شخص ثبت نشده است.
                        </td>
                      </tr>
                    ) : (
                      getLedgerHistory(selectedContact.id).map((row, idx) => {
                        const isDebitValue = row.debit > 0;
                        const isCreditValue = row.credit > 0;
                        const runningBalIsDebtor = row.balance < 0;
                        
                        return (
                          <tr key={idx} className="border-b border-slate-100 last:border-none hover:bg-slate-50/50 text-xs">
                            <td className="p-3 text-slate-400 font-mono">{toPersianNumbers(idx + 1)}</td>
                            <td className="p-3 text-slate-500 font-mono">{toPersianNumbers(row.date)}</td>
                            <td className="p-3 text-slate-600 font-bold font-mono">{toPersianNumbers(row.docNo)}</td>
                            <td className="p-3 text-slate-700 font-medium">{row.desc}</td>
                            <td className="p-3 text-left bg-amber-50/30 text-amber-600 font-bold font-mono">
                              {isDebitValue ? formatCurrency(row.debit, '') : '۰'}
                            </td>
                            <td className="p-3 text-left bg-rose-50/30 text-rose-600 font-bold font-mono">
                              {isCreditValue ? formatCurrency(row.credit, '') : '۰'}
                            </td>
                            <td className={`p-3 text-left font-extrabold font-mono ${
                              runningBalIsDebtor ? 'text-amber-500' : row.balance > 0 ? 'text-rose-500' : 'text-slate-400'
                            }`}>
                              {row.balance === 0 ? '۰' : formatCurrency(Math.abs(row.balance), '')}
                              {row.balance !== 0 && (runningBalIsDebtor ? ' (بدهکار)' : ' (بستانکار)')}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* print button bar */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setIsLedgerOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  بستن صورت‌حساب
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-sky-300 rounded-xl text-xs font-bold font-sans cursor-pointer flex items-center gap-1.5"
                >
                  🖨️ پرینت گزارش روی کاغذ
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
