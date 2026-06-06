import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Contacts from './components/Contacts';
import Products from './components/Products';
import Invoices from './components/Invoices';
import Accounting from './components/Accounting';
import Installments from './components/Installments';
import Settings from './components/Settings';
import Auth from './components/Auth';
import PrintInvoice from './components/PrintInvoice';
import Inventory from './components/Inventory';

import { 
  Contact, 
  Product, 
  Invoice, 
  InvoiceType,
  PaymentMethod,
  BankAccount, 
  JournalEntry, 
  ChartOfAccount, 
  InstallmentPlan, 
  AppSettings,
  ProductType,
  Warehouse,
  WarehouseTransaction,
  Stocktaking
} from './types';

import { 
  SEED_CONTACTS as initialContacts, 
  SEED_PRODUCTS as initialProducts, 
  SEED_INVOICES as initialInvoices, 
  SEED_BANK_ACCOUNTS as initialBankAccounts, 
  SEED_JOURNAL_ENTRIES as initialJournalEntries, 
  SEED_ACCOUNTS as initialChartOfAccounts, 
  SEED_INSTALLMENTS as initialInstallmentPlans, 
  DEFAULT_SETTINGS as initialSettings,
  SEED_WAREHOUSES as initialWarehouses,
  SEED_WAREHOUSE_TXS as initialWarehouseTxs
} from './types';

import { getTodayPersianStr } from './utils';

export default function App() {
  
  // Authentication states
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currUserName, setCurrUserName] = useState('');
  const [currCompanyName, setCurrCompanyName] = useState('');

  // Core accounting States
  const [contacts, setContacts] = useState<Contact[]>(initialContacts);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [invoices, setInvoices] = useState<Invoice[]>(initialInvoices);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>(initialBankAccounts);
  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(initialJournalEntries);
  const [chartOfAccounts, setChartOfAccounts] = useState<ChartOfAccount[]>(initialChartOfAccounts);
  const [installmentPlans, setInstallmentPlans] = useState<InstallmentPlan[]>(initialInstallmentPlans);
  const [settings, setSettings] = useState<AppSettings>(initialSettings);
  const [warehouses, setWarehouses] = useState<Warehouse[]>(initialWarehouses || []);
  const [warehouseTransactions, setWarehouseTransactions] = useState<WarehouseTransaction[]>(initialWarehouseTxs || []);

  // Router views states
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [selectedPrintInvoice, setSelectedPrintInvoice] = useState<Invoice | null>(null);

  // Authentication callbacks
  const handleLoginSuccess = (userName: string, companyName: string) => {
    setCurrUserName(userName);
    setCurrCompanyName(companyName);
    setSettings(prev => ({
      ...prev,
      name: companyName
    }));
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrUserName('');
    setCurrCompanyName('');
  };

  // Contacts handlers
  const handleAddContact = (nc: Omit<Contact, 'id' | 'currentBalance'> & { sharePercent?: number }) => {
    const prefix = settings?.contactPrefix || 'C-';
    const startNum = settings?.contactStartNumber || 1000;
    const newContact: Contact = {
      ...nc,
      id: `${prefix}${startNum + contacts.length}`,
      currentBalance: nc.initialBalance || 0
    };
    setContacts([...contacts, newContact]);
  };

  const handleEditContact = (updated: Contact) => {
    setContacts(contacts.map(c => c.id === updated.id ? updated : c));
  };

  const handleDeleteContact = (id: string) => {
    setContacts(contacts.filter(c => c.id !== id));
  };

  // Products handlers
  const handleAddProduct = (np: Omit<Product, 'id'>) => {
    const newProd: Product = {
      ...np,
      id: `P${products.length + 101}`
    };
    setProducts([...products, newProd]);
  };

  const handleEditProduct = (updated: Product) => {
    setProducts(products.map(p => p.id === updated.id ? updated : p));
  };

  const handleDeleteProduct = (id: string) => {
    setProducts(products.filter(p => p.id !== id));
  };

  // Bulk pricing updates
  const handleBulkUpdatePrices = (criteria: {
    target: 'salesPrice' | 'purchasePrice';
    method: 'percentage' | 'fixed';
    value: number;
    groupFilter?: string;
  }) => {
    setProducts(products.map(p => {
      if (criteria.groupFilter && p.group !== criteria.groupFilter) {
        return p;
      }
      let currentVal = p[criteria.target];
      if (criteria.method === 'percentage') {
        currentVal = Math.round(currentVal * (1 + criteria.value / 100));
      } else {
        currentVal = currentVal + criteria.value;
      }
      return {
        ...p,
        [criteria.target]: Math.max(0, currentVal)
      };
    }));
  };

  // INVOICE ENGINE: Issuing sales/purchases with real accounting ledgers integrations
  const handleAddInvoice = (newInv: Omit<Invoice, 'id' | 'invoiceNumber'>) => {
    const prefix = settings?.invoicePrefix || 'INV-1405-';
    const startNum = settings?.invoiceStartNumber || 1000;
    const nextInvoiceNum = `${prefix}${startNum + invoices.length}`;
    const invoiceId = `I${invoices.length + 101}`;
    
    const invoice: Invoice = {
      ...newInv,
      id: invoiceId,
      invoiceNumber: nextInvoiceNum
    };

    // 1. Decrypt values to modify customer balancing accounts:
    setContacts(prevContacts => prevContacts.map(c => {
      if (c.id === invoice.contactId) {
        if (invoice.type === InvoiceType.Sales || invoice.type === InvoiceType.PurchaseReturn) {
          return {
            ...c,
            currentBalance: c.currentBalance - invoice.totalAmount
          };
        } else {
          return {
            ...c,
            currentBalance: c.currentBalance + invoice.totalAmount
          };
        }
      }
      return c;
    }));

    // 2. Adjust physical inventory quantities
    const isStandardDecrement = invoice.type === InvoiceType.Sales || invoice.type === InvoiceType.PurchaseReturn;
    setProducts(prevProducts => prevProducts.map(p => {
      const itemLine = invoice.items.find(line => line.productId === p.id);
      if (itemLine && p.type === ProductType.Product) {
        return {
          ...p,
          stock: isStandardDecrement 
            ? Math.max(0, p.stock - itemLine.qty) 
            : p.stock + itemLine.qty
        };
      }
      return p;
    }));

    // 3. Register cash entries if paid (Till and Banks)
    if (invoice.isPaid) {
      const activeAccountIdx = invoice.paymentMethod === PaymentMethod.Bank ? 1 : 0; // Bank central or Central cash drawer
      setBankAccounts(prevBanks => prevBanks.map((b, idx) => {
        if (idx === activeAccountIdx) {
          if (invoice.type === InvoiceType.Sales || invoice.type === InvoiceType.PurchaseReturn) {
            return { ...b, balance: b.balance + invoice.totalAmount };
          } else {
            return { ...b, balance: b.balance - invoice.totalAmount };
          }
        }
        return b;
      }));

      // In contacts ledger, pay/settle immediately too
      setContacts(prevContacts => prevContacts.map(c => {
        if (c.id === invoice.contactId) {
          if (invoice.type === InvoiceType.Sales || invoice.type === InvoiceType.PurchaseReturn) {
            return { ...c, currentBalance: c.currentBalance + invoice.totalAmount };
          } else {
            return { ...c, currentBalance: c.currentBalance - invoice.totalAmount };
          }
        }
        return c;
      }));
    }

    // 4. Register automatic detailed log inside Warehouse movements
    invoice.items.forEach((item, lineIdx) => {
      const prod = products.find(p => p.id === item.productId);
      if (prod && prod.type === ProductType.Product) {
        const newTx: WarehouseTransaction = {
          id: `WTX-AUTO-${Date.now()}-${lineIdx}`,
          docNumber: nextInvoiceNum,
          date: invoice.date,
          type: isStandardDecrement ? 'OUTFLOW' : 'INFLOW',
          fromWarehouseId: isStandardDecrement ? 'w1' : undefined,
          toWarehouseId: !isStandardDecrement ? 'w1' : undefined,
          productId: item.productId,
          productName: item.productName,
          qty: item.qty,
          description: invoice.type === InvoiceType.Sales 
            ? `خروج خودکار کالا طبق فاکتور فروش شماره ${nextInvoiceNum}`
            : invoice.type === InvoiceType.Purchase
            ? `ورود خودکار کالا طبق فاکتور خرید شماره ${nextInvoiceNum}`
            : invoice.type === InvoiceType.SalesReturn
            ? `ورود کالا بابت برگشت از فروش فاکتور ${nextInvoiceNum}`
            : `خروج مرجوعی کالا بابت برگشت از خرید فاکتور ${nextInvoiceNum}`
        };
        setWarehouseTransactions(prevTxs => [newTx, ...prevTxs]);
      }
    });

    setInvoices([invoice, ...invoices]);
  };

  const handleConfirmInvoice = (id: string) => {
    setInvoices(invoices.map(inv => inv.id === id ? { ...inv, isConfirmed: true } : inv));
  };

  const handleDeleteInvoice = (id: string) => {
    const inv = invoices.find(i => i.id === id);
    if (!inv) return;

    // Reverse ledger modifications upon deletion
    setContacts(prevContacts => prevContacts.map(c => {
      if (c.id === inv.contactId) {
        if (inv.type === InvoiceType.Sales) {
          return {
            ...c,
            currentBalance: c.currentBalance + inv.totalAmount
          };
        } else {
          return {
            ...c,
            currentBalance: c.currentBalance - inv.totalAmount
          };
        }
      }
      return c;
    }));

    // Reverse product stock levels
    setProducts(prevProducts => prevProducts.map(p => {
      const itemLine = inv.items.find(line => line.productId === p.id);
      if (itemLine && p.type === ProductType.Product) {
        if (inv.type === InvoiceType.Sales) {
          return { ...p, stock: p.stock + itemLine.qty };
        } else {
          return { ...p, stock: Math.max(0, p.stock - itemLine.qty) };
        }
      }
      return p;
    }));

    setInvoices(invoices.filter(i => i.id !== id));
  };

  // Stocktaking counting adjuster
  const handleConfirmStocktaking = (rows: { productId: string; actualQty: number }[]) => {
    setProducts(prevProducts => prevProducts.map(p => {
      const countingLine = rows.find(r => r.productId === p.id);
      if (countingLine && p.type === ProductType.Product) {
        return {
          ...p,
          stock: countingLine.actualQty
        };
      }
      return p;
    }));

    // Generate balanced correction Journal voucher
    const nextJvNum = `JV-STOC-${journalEntries.length + 101}`;
    const newJv: JournalEntry = {
      id: `JV${journalEntries.length + 101}`,
      docNumber: nextJvNum,
      date: getTodayPersianStr(),
      description: 'ثبت مغایرت آماری و تعدیلات فیزیکی انبار کالاها',
      isConfirmed: true,
      lines: [
        {
          accountCode: '1004', // موجودی کالا
          accountName: 'موجودی کالا انبار',
          debit: 12000000,
          credit: 0,
          description: 'تنظیم مازاد واقعی ردیابی انبار کالاها'
        },
        {
          accountCode: '5003', // سود و خدمات متفرقه
          accountName: 'سایر درآمدها',
          debit: 0,
          credit: 12000000,
          description: 'تراز ارزش مازاد انبارگردانی موازنه شده'
        }
      ]
    };

    setJournalEntries([newJv, ...journalEntries]);
  };

  const handleAddWarehouse = (newWh: Omit<Warehouse, "id">) => {
    const nextId = `w${warehouses.length + 1}`;
    const warehouse: Warehouse = {
      ...newWh,
      id: nextId
    };
    setWarehouses([...warehouses, warehouse]);
  };

  const handleAddWarehouseTx = (newTx: Omit<WarehouseTransaction, "id" | "docNumber">) => {
    const nextDocNum = `TX-${Date.now().toString().slice(-6)}`;
    const tx: WarehouseTransaction = {
      ...newTx,
      id: `wtx-${Date.now()}-${warehouseTransactions.length}`,
      docNumber: nextDocNum
    };

    setWarehouseTransactions([tx, ...warehouseTransactions]);

    setProducts(prevProducts => prevProducts.map(p => {
      if (p.id === tx.productId && p.type === ProductType.Product) {
        if (tx.type === "INFLOW") {
          return { ...p, stock: p.stock + tx.qty };
        } else if (tx.type === "OUTFLOW") {
          return { ...p, stock: Math.max(0, p.stock - tx.qty) };
        }
      }
      return p;
    }));
  };

  const handleAddStocktake = (stocktake: Stocktaking) => {
    const rows = stocktake.rows.map(r => ({
      productId: r.productId,
      actualQty: r.actualQty
    }));
    handleConfirmStocktaking(rows);
  };

  // Bank actions
  const handleAddBankAccount = (bank: Omit<BankAccount, 'id' | 'balance'>, initialBalance: number) => {
    const nextId = `B${bankAccounts.length + 101}`;
    const newBank: BankAccount = {
      ...bank,
      id: nextId,
      balance: initialBalance
    };

    // Post to ledger accounts initial entries
    if (initialBalance > 0) {
      const newJv: JournalEntry = {
        id: `JV${journalEntries.length + 101}`,
        docNumber: `JV-${journalEntries.length + 1101}`,
        date: getTodayPersianStr(),
        description: `افتتاح و واریزی سرمایه اولیه بانک ${bank.name}`,
        isConfirmed: true,
        lines: [
          {
            accountCode: '1001', // بانک جاری
            accountName: bank.name,
            debit: initialBalance,
            credit: 0,
            description: 'واریز افتتاحیه'
          },
          {
            accountCode: '3001', // سرمایه شرکا
            accountName: 'سرمایه‌گذاران',
            debit: 0,
            credit: initialBalance,
            description: 'آرتیکل موازنه واریز بانکی'
          }
        ]
      };
      setJournalEntries([newJv, ...journalEntries]);
    }

    setBankAccounts([...bankAccounts, newBank]);
  };

  // Manual accounting journal entry
  const handleAddJournalEntry = (jv: Omit<JournalEntry, 'id' | 'docNumber'>) => {
    const nextId = `JV${journalEntries.length + 101}`;
    const nextJvNum = `JV-1405-${journalEntries.length + 101}`;
    
    const entry: JournalEntry = {
      ...jv,
      id: nextId,
      docNumber: nextJvNum
    };

    setJournalEntries([entry, ...journalEntries]);
  };

  const handleDeleteJournalEntry = (id: string) => {
    setJournalEntries(journalEntries.filter(je => je.id !== id));
  };

  // Installments Schedule Generator
  const handleAddInstallmentPlan = (criteria: Omit<InstallmentPlan, 'id' | 'totalWithInterest' | 'amountPerInstallment' | 'items' | 'contactName' | 'invoiceNumber'>) => {
    const nextId = `PLAN-${installmentPlans.length + 1001}`;
    const cli = contacts.find(c => c.id === criteria.contactId)!;
    const inv = invoices.find(i => i.id === criteria.invoiceId)!;

    const totalInterestAddition = Math.round(criteria.totalAmount * (criteria.interestRate / 100));
    const totalWithInterest = criteria.totalAmount + totalInterestAddition;
    const amountPerInstallment = Math.round(totalWithInterest / criteria.installmentCount);

    const items: InstallmentPlan['items'] = [];
    for (let i = 1; i <= criteria.installmentCount; i++) {
      // Create due date mock monthly progressions
      items.push({
        installmentNumber: i,
        dueDate: `۱۴۰۵/۰${3 + i}/۲۰`,
        amount: amountPerInstallment,
        isPaid: false
      });
    }

    const plan: InstallmentPlan = {
      ...criteria,
      id: nextId,
      contactName: cli.name,
      invoiceNumber: inv.invoiceNumber,
      totalWithInterest,
      amountPerInstallment,
      items
    };

    setInstallmentPlans([...installmentPlans, plan]);
  };

  const handlePayInstallment = (planId: string, itemNum: number) => {
    setInstallmentPlans(prevPlans => prevPlans.map(plan => {
      if (plan.id === planId) {
        const updatedItems = plan.items.map(item => {
          if (item.installmentNumber === itemNum) {
            return {
              ...item,
              isPaid: true,
              paymentDate: getTodayPersianStr()
            };
          }
          return item;
        });

        // Register cash deposit inside Central Till cashier balance (Till)
        const currentItem = plan.items.find(i => i.installmentNumber === itemNum)!;
        setBankAccounts(prevBanks => prevBanks.map((b, idx) => {
          if (idx === 0) { // Main cashier till
            return { ...b, balance: b.balance + currentItem.amount };
          }
          return b;
        }));

        // Reduce remaining debt in client account
        setContacts(prevContacts => prevContacts.map(c => {
          if (c.id === plan.contactId) {
            return {
              ...c,
              currentBalance: c.currentBalance + currentItem.amount
            };
          }
          return c;
        }));

        return {
          ...plan,
          items: updatedItems
        };
      }
      return plan;
    }));
  };

  const handleDeletePlan = (id: string) => {
    setInstallmentPlans(prevPlans => prevPlans.filter(p => p.id !== id));
  };

  // Systems Reset settings
  const handleResetToDemoData = () => {
    setInvoices(initialInvoices);
    setProducts(initialProducts);
    setContacts(initialContacts);
    setBankAccounts(initialBankAccounts);
    setJournalEntries(initialJournalEntries);
    setChartOfAccounts(initialChartOfAccounts);
    setInstallmentPlans(initialInstallmentPlans);
    setSettings(initialSettings);
  };

  const handleUpdateSettings = (updated: AppSettings) => {
    setSettings(updated);
  };

  // If Printable invoice is selected, immediately switch layout to print format A4
  if (selectedPrintInvoice) {
    return (
      <PrintInvoice
        invoice={selectedPrintInvoice}
        settings={settings}
        contacts={contacts}
        onClose={() => setSelectedPrintInvoice(null)}
      />
    );
  }

  // Pre-authentication landing Splash view
  if (!isAuthenticated) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex bg-slate-100 min-h-screen text-right font-sans dir-rtl select-none">
      
      {/* Primary Sidebar Layout controller */}
      <Sidebar 
        userName={currUserName}
        companyName={settings.name}
        currentView={activeView}
        onViewChange={(v) => setActiveView(v)}
        onLogout={handleLogout}
      />

      {/* Main Container Panels viewports */}
      <main className="flex-1 p-4 lg:p-8 space-y-6 overflow-x-hidden">
        
        {(activeView === 'dashboard' || activeView === 'DASHBOARD') && (
          <Dashboard 
            contacts={contacts}
            products={products}
            invoices={invoices}
            bankAccounts={bankAccounts}
            onQuickViewChange={(v) => {
              if (v === 'treasury') setActiveView('treasury');
              else if (v === 'contacts') setActiveView('contacts-list');
              else if (v === 'products') setActiveView('products-list');
              else if (v === 'invoices') setActiveView('invoices-list');
              else setActiveView(v);
            }}
            onOpenInvoiceCreate={() => setActiveView('invoices-invoice')}
            onOpenContactCreate={() => setActiveView('contacts-new')}
            onOpenProductCreate={() => setActiveView('products-new')}
          />
        )}

        {(activeView.startsWith('contacts') || activeView === 'CONTACTS') && (
          <Contacts 
            contacts={contacts}
            invoices={invoices}
            transactions={[]}
            onAddContact={handleAddContact}
            onEditContact={handleEditContact}
            onDeleteContact={handleDeleteContact}
            roleFilter={
              activeView === 'contacts-employees' ? 'employee' :
              activeView === 'contacts-vendors' ? 'vendor' :
              activeView === 'contacts-shareholders' ? 'shareholder' : 'all'
            }
            forceOpenCreate={activeView === 'contacts-new'}
            settings={settings}
          />
        )}

        {(activeView.startsWith('products') || activeView === 'PRODUCTS') && (
          <Products 
            products={products}
            onAddProduct={handleAddProduct}
            onEditProduct={handleEditProduct}
            onDeleteProduct={handleDeleteProduct}
            onBulkUpdatePrices={handleBulkUpdatePrices}
            onConfirmStocktaking={handleConfirmStocktaking}
            initialTab={
              activeView === 'products-new' ? 'create' :
              activeView === 'products-update-prices' ? 'updates' :
              activeView === 'products-barcode' || activeView === 'products-group-barcode' ? 'barcodes' : 'list'
            }
            settings={settings}
          />
        )}

        {(activeView.startsWith('invoices') || activeView === 'INVOICES') && (
          <Invoices 
            invoices={invoices}
            contacts={contacts}
            products={products}
            onAddInvoice={handleAddInvoice}
            onConfirmInvoice={handleConfirmInvoice}
            onDeleteInvoice={handleDeleteInvoice}
            onOpenPrintView={(inv) => setSelectedPrintInvoice(inv)}
            initialTab={
              activeView === 'invoices-quicksale' ? 'POS' :
              activeView === 'invoices-invoice' || activeView === 'invoices-sales-return' || activeView === 'invoices-purchase-return' ? 'CREATE' : 'LIST'
            }
            initialType={
              activeView === 'invoices-sales-return' ? InvoiceType.SalesReturn :
              activeView === 'invoices-purchase-return' ? InvoiceType.PurchaseReturn :
              InvoiceType.Sales
            }
            settings={settings}
          />
        )}

        {(activeView === 'treasury' || activeView === 'ACCOUNTING') && (
          <Accounting 
            bankAccounts={bankAccounts}
            journalEntries={journalEntries}
            chartOfAccounts={chartOfAccounts}
            onAddBankAccount={handleAddBankAccount}
            onAddJournalEntry={handleAddJournalEntry}
            onDeleteJournalEntry={handleDeleteJournalEntry}
          />
        )}

        {(activeView === 'installments' || activeView === 'INSTALLMENTS') && (
          <Installments 
            installmentPlans={installmentPlans}
            invoices={invoices}
            contacts={contacts}
            onAddInstallmentPlan={handleAddInstallmentPlan}
            onPayInstallment={handlePayInstallment}
            onDeletePlan={handleDeletePlan}
          />
        )}

        {(activeView.startsWith('inventory') || activeView === 'INVENTORY') && (
          <Inventory 
            warehouses={warehouses}
            warehouseTransactions={warehouseTransactions}
            products={products}
            onAddWarehouse={handleAddWarehouse}
            onAddWarehouseTx={handleAddWarehouseTx}
            onAddStocktake={handleAddStocktake}
            initialTab={
              activeView === 'inventory-list' ? 'list' :
              activeView === 'inventory-transactions' ? 'transactions' :
              activeView === 'inventory-products' ? 'products' : 'stocktake'
            }
          />
        )}

        {(activeView.startsWith('settings') || activeView === 'SETTINGS') && (
          <Settings 
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onResetToDemoData={handleResetToDemoData}
          />
        )}

      </main>

    </div>
  );
}
