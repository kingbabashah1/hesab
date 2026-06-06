import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Warehouse as WarehouseIcon, 
  ArrowLeftRight, 
  ClipboardCheck, 
  Boxes, 
  History, 
  AlertTriangle, 
  CheckCircle, 
  TrendingDown, 
  TrendingUp, 
  Archive, 
  ChevronRight, 
  Trash2,
  Bookmark,
  X
} from 'lucide-react';
import { Warehouse, WarehouseTransaction, Product, Stocktaking, ProductType } from '../types';
import { formatCurrency, toPersianNumbers, alertService } from '../utils';

interface InventoryProps {
  warehouses: Warehouse[];
  warehouseTransactions: WarehouseTransaction[];
  products: Product[];
  onAddWarehouse: (warehouse: Omit<Warehouse, 'id'>) => void;
  onAddWarehouseTx: (tx: Omit<WarehouseTransaction, 'id' | 'docNumber'>) => void;
  onAddStocktake: (stocktake: Stocktaking) => void;
  initialTab?: 'list' | 'transactions' | 'products' | 'stocktake';
}

export default function Inventory({
  warehouses,
  warehouseTransactions,
  products,
  onAddWarehouse,
  onAddWarehouseTx,
  onAddStocktake,
  initialTab = 'list'
}: InventoryProps) {
  
  const [activeTab, setActiveTab] = useState<'list' | 'transactions' | 'products' | 'stocktake'>(initialTab);
  
  // Sync tab with props when changed by sidebar trigger
  React.useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [isWarehouseModalOpen, setIsWarehouseModalOpen] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isStocktakeModalOpen, setIsStocktakeModalOpen] = useState(false);

  // Warehouse Form States
  const [whName, setWhName] = useState('');
  const [whCode, setWhCode] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [whManager, setWhManager] = useState('');

  // Transaction Form States
  const [txType, setTxType] = useState<'INFLOW' | 'OUTFLOW' | 'TRANSFER'>('INFLOW');
  const [txFromWhId, setTxFromWhId] = useState('');
  const [txToWhId, setTxToWhId] = useState('');
  const [txProductId, setTxProductId] = useState('');
  const [txQty, setTxQty] = useState(1);
  const [txDescription, setTxDescription] = useState('');

  // Stocktake Form States
  const [stWarehouseId, setStWarehouseId] = useState('');
  const [stItems, setStItems] = useState<{ productId: string; name: string; systemQty: number; countedQty: number }[]>([]);
  const [stNotes, setStNotes] = useState('');

  // Filter products for counting sheet
  React.useEffect(() => {
    if (stWarehouseId) {
      // For each product of type 'Product', populate initial items
      const targetItems = products
        .filter(p => p.type === ProductType.Product)
        .map(p => {
          // Calculate existing stock in this warehouse
          const systemQty = getProductStockInWarehouse(p.id, stWarehouseId);
          return {
            productId: p.id,
            name: p.name,
            systemQty,
            countedQty: systemQty
          };
        });
      setStItems(targetItems);
    } else {
      setStItems([]);
    }
  }, [stWarehouseId, products]);

  // Stock Matrix Calculation Helper
  const getProductStockInWarehouse = (productId: string, whId: string): number => {
    // Basic algorithm: initial stock from product is distributed or we assume central warehouse has all initially
    let stock = 0;
    
    // Default central allocation
    const isCentral = whId === 'w1';
    const prod = products.find(p => p.id === productId);
    if (prod && isCentral) {
      stock = prod.stock; 
    }

    // Apply cumulative ledger movements
    warehouseTransactions.forEach(tx => {
      if (tx.productId === productId) {
        if (tx.type === 'INFLOW' && tx.toWarehouseId === whId) {
          stock += tx.qty;
        } else if (tx.type === 'OUTFLOW' && tx.fromWarehouseId === whId) {
          stock -= tx.qty;
        } else if (tx.type === 'TRANSFER') {
          if (tx.fromWarehouseId === whId) {
            stock -= tx.qty;
          }
          if (tx.toWarehouseId === whId) {
            stock += tx.qty;
          }
        }
      }
    });

    return stock;
  };

  const handleCreateWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whName.trim() || !whCode.trim()) {
      alertService.error('خطای ورودی', 'لطفاً نام و کد انبار را تکمیل کنید.');
      return;
    }
    
    onAddWarehouse({
      code: whCode,
      name: whName,
      location: whLocation,
      manager: whManager
    });
    
    alertService.success('ثبت انبار موفق', `انبار جدید «${whName}» با موفقیت در دفتری ثبت شد.`);
    setIsWarehouseModalOpen(false);
    // Reset wh forms
    setWhName('');
    setWhCode('');
    setWhLocation('');
    setWhManager('');
  };

  const handleCreateTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txProductId) {
      alertService.error('کالای نامشخص', 'انتخاب محصول الزامی است.');
      return;
    }

    if (txType === 'INFLOW' && !txToWhId) {
      alertService.error('انبار مقصد خالی است', 'برای ورود کالا باید انبار مقصد مشخص باشد.');
      return;
    }
    if (txType === 'OUTFLOW' && !txFromWhId) {
      alertService.error('انبار مبدا خالی است', 'برای خروح کالا تعیین انبار مبدا لازم است.');
      return;
    }
    if (txType === 'TRANSFER' && (!txFromWhId || !txToWhId || txFromWhId === txToWhId)) {
      alertService.error('انبار مبدا/مقصد نادرست', 'انبارهای مبدا و مقصد انتقال باید متفاوت باشند.');
      return;
    }

    if (txQty <= 0) {
      alertService.error('مقدار نامعتبر', 'تعداد کالا باید بزرگتر از صفر باشد.');
      return;
    }

    const prod = products.find(p => p.id === txProductId);
    if (!prod) return;

    onAddWarehouseTx({
      date: new Date().toLocaleDateString('fa-IR'),
      type: txType,
      fromWarehouseId: txType !== 'INFLOW' ? txFromWhId : undefined,
      toWarehouseId: txType !== 'OUTFLOW' ? txToWhId : undefined,
      productId: txProductId,
      productName: prod.name,
      qty: txQty,
      description: txDescription || `جابجایی ثبت شده دستی کالا ${prod.name}`
    });

    alertService.success('ثبت حواله انبار', 'حواله ورود / خروج با موفقیت صادر و تایید گردید.');
    setIsTxModalOpen(false);
    // Reset tx forms
    setTxProductId('');
    setTxQty(1);
    setTxDescription('');
  };

  const handleCountChange = (productId: string, val: number) => {
    setStItems(stItems.map(item => {
      if (item.productId === productId) {
        return { ...item, countedQty: Math.max(0, val) };
      }
      return item;
    }));
  };

  const handleCreateStocktake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stWarehouseId) {
      alertService.error('برگ شمارش ناقص', 'انتخاب انبار هدف جهت تطبیق فیزیکی دوره الزامی است.');
      return;
    }

    const targetWh = warehouses.find(w => w.id === stWarehouseId);
    if (!targetWh) return;

    // Build the finalized lines with calculated discrepancy/deviation
    const finalizedLines = stItems.map(item => ({
      productId: item.productId,
      productName: item.name,
      systemQty: item.systemQty,
      actualQty: item.countedQty,
      difference: item.countedQty - item.systemQty
    }));

    onAddStocktake({
      id: `STK-${Date.now()}`,
      date: new Date().toLocaleDateString('fa-IR'),
      docNumber: `STK-${Date.now().toString().slice(-6)}`,
      description: stNotes || `سند تطیبق نهایی انبارگردانی انبار ${targetWh.name}`,
      rows: finalizedLines,
      isConfirmed: true
    });

    alertService.success('انبارگردانی تایید شد', 'سند نهایی مغایرت کسر و اضافات انبار صادر و در دفاتر مالی تعدیل شد.');
    setIsStocktakeModalOpen(false);
    setStWarehouseId('');
    setStNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Tab bar header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 border-b border-slate-100 pb-2">
        <div>
          <h2 className="text-xl font-bold text-slate-800">سامانه پیشرفته انبارداری و زنجیره تامین</h2>
          <p className="text-sm text-slate-500 mt-1">تطبیق فیزیکی کالا، ثبت حواله‌های ورود و خروج، انتقال بین انباری و مغایرت‌گیری</p>
        </div>

        {/* Tab triggers */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1.5 rounded-xl self-start">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'list' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <WarehouseIcon className="h-4 w-4" />
            انبارها و شعب
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'transactions' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight className="h-4 w-4" />
            حواله‌های ورود و خروج
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'products' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Boxes className="h-4 w-4" />
            کالاهای انبارها
          </button>
          <button
            onClick={() => setActiveTab('stocktake')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 ${
              activeTab === 'stocktake' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            انبارگردانی دوره‌ای
          </button>
        </div>
      </div>

      {/* Module Content Renderers */}
      
      {/* Tab 1: WAREHOUSES LISTING */}
      {activeTab === 'list' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-800">لیست انبارها و مراکز لجستیکی</h3>
            <button
              onClick={() => setIsWarehouseModalOpen(true)}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              تعریف انبار جدید
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {warehouses.map(wh => {
              // Count products that have stock in this warehouse
              const warehouseProductStockCount = products
                .filter(p => p.type === ProductType.Product)
                .reduce((total, p) => total + (getProductStockInWarehouse(p.id, wh.id) > 0 ? 1 : 0), 0);

              return (
                <div key={wh.id} className="bg-white border border-slate-100 rounded-2xl p-5 shadow-xs relative overflow-hidden group hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-slate-100 text-slate-700 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition">
                        <WarehouseIcon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-800 text-sm">{wh.name}</h4>
                        <span className="text-[10px] text-slate-400 font-mono">کد سیستم: {wh.code}</span>
                      </div>
                    </div>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-bold">فعال</span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-500 font-medium">
                    <div className="flex items-center justify-between">
                      <span>مسؤول فنی / امین انبار:</span>
                      <span className="text-slate-800 font-bold">{wh.manager || 'تعیین نشده'}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>آدرس فیزیکی:</span>
                      <span className="text-slate-800 truncate max-w-[150px]" title={wh.location}>{wh.location || 'فاقد لوکیشن'}</span>
                    </div>
                    <hr className="border-slate-50 my-2" />
                    <div className="flex items-center justify-between">
                      <span>کالاهای موجود در شعب:</span>
                      <span className="text-indigo-600 font-black">{toPersianNumbers(warehouseProductStockCount)} قلم کالا</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: WAREHOUSE TRANSACTIONS (IN/OUT FLOW) */}
      {activeTab === 'transactions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-base font-bold text-slate-800">دفتر ثبت حواله‌ها و رسیدهای کالا</h3>
            <button
              onClick={() => setIsTxModalOpen(true)}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              صدور حواله انبار جدید
            </button>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500">
                    <th className="p-4">شماره حواله</th>
                    <th className="p-4">تاریخ ثبت</th>
                    <th className="p-4">نوع حواله</th>
                    <th className="p-4">عنوان کالا</th>
                    <th className="p-4">انبار مبدا</th>
                    <th className="p-4">انبار مقصد</th>
                    <th className="p-4">تعداد مکتوب</th>
                    <th className="p-4">توضیحات حواله</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-100 font-medium text-slate-700">
                  {warehouseTransactions.map(tx => {
                    const fromWh = warehouses.find(w => w.id === tx.fromWarehouseId);
                    const toWh = warehouses.find(w => w.id === tx.toWarehouseId);

                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/50 transition">
                        <td className="p-4 font-mono font-bold text-slate-800">{tx.docNumber}</td>
                        <td className="p-4">{toPersianNumbers(tx.date)}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                            tx.type === 'INFLOW' 
                              ? 'bg-emerald-50 text-emerald-700' 
                              : tx.type === 'OUTFLOW' 
                              ? 'bg-rose-50 text-rose-700' 
                              : 'bg-indigo-50 text-indigo-700'
                          }`}>
                            {tx.type === 'INFLOW' ? 'رسید ورود کالا' : tx.type === 'OUTFLOW' ? 'حواله خروجی' : 'حواله انتقالی'}
                          </span>
                        </td>
                        <td className="p-4 font-bold text-slate-900">{tx.productName}</td>
                        <td className="p-4 text-slate-500">{fromWh ? fromWh.name : '--'}</td>
                        <td className="p-4 text-slate-500">{toWh ? toWh.name : '--'}</td>
                        <td className="p-4 font-mono font-bold">{toPersianNumbers(tx.qty)}</td>
                        <td className="p-4 text-slate-500 truncate max-w-[200px]" title={tx.description}>{tx.description || 'فاقد توضیح'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: WAREHOUSE STOCKS MATRIX */}
      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h3 className="text-base font-bold text-slate-800">ماتریس انباشت و موجودی تفصیلی انبارهای فعال</h3>
            <div className="relative max-w-xs w-full">
              <Search className="h-4 w-4 text-slate-400 absolute right-3.5 top-2.5" />
              <input
                type="text"
                placeholder="جستجوی کالا در انبار..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-3 py-2 bg-white border border-slate-250 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-900"
              />
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[11px] font-bold text-slate-500">
                    <th className="p-4">کد کالا</th>
                    <th className="p-4">نام محصول دفتری</th>
                    <th className="p-4">دسته‌بندی</th>
                    <th className="p-4">واحد شمارش</th>
                    {warehouses.map(w => (
                      <th key={w.id} className="p-4 text-center">{w.name}</th>
                    ))}
                    <th className="p-4 text-center bg-slate-50/80 font-black">مجموع دفتری</th>
                  </tr>
                </thead>
                <tbody className="text-xs divide-y divide-slate-100 font-medium text-slate-700">
                  {products
                    .filter(p => p.type === ProductType.Product)
                    .filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map(p => {
                      let totalStockInSystem = 0;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/50 transition">
                          <td className="p-4 font-mono font-bold text-slate-400">{p.code}</td>
                          <td className="p-4 font-bold text-slate-900">{p.name}</td>
                          <td className="p-4 text-slate-500 text-[11px]">{p.group}</td>
                          <td className="p-4 text-slate-500">{p.unit}</td>
                          {warehouses.map(w => {
                            const stockInWh = getProductStockInWarehouse(p.id, w.id);
                            totalStockInSystem += stockInWh;

                            return (
                              <td key={w.id} className="p-4 text-center font-mono font-bold">
                                <span className={stockInWh === 0 ? 'text-slate-300' : 'text-slate-800'}>
                                  {toPersianNumbers(stockInWh)}
                                </span>
                              </td>
                            );
                          })}
                          <td className="p-4 text-center font-mono font-black bg-slate-50/50 text-indigo-700">
                            {toPersianNumbers(totalStockInSystem)}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: STOCKTAKING SESSIONS */}
      {activeTab === 'stocktake' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-base font-bold text-slate-800">برنامه‌ریزی، صورت جلسات و اسناد انبارگردانی</h3>
            <button
              onClick={() => setIsStocktakeModalOpen(true)}
              className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-slate-800"
            >
              <ClipboardCheck className="h-4 w-4" />
              ورود برگ شمارش جدید
            </button>
          </div>

          {/* List of past Stocktakes */}
          <div className="grid grid-cols-1 gap-4">
            <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <History className="h-4 w-4" />
                <span>تاریخچه صورتهای مغایرت تطبیق داده شده</span>
              </div>

              <div className="space-y-4 divide-y divide-slate-100">
                {/* Seed Stocktakes showing off */}
                <div className="pt-2">
                  <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs bg-slate-900 text-white font-mono px-2 py-0.5 rounded">STK-101-MAR</span>
                      <strong className="text-xs text-slate-800">انبارگردانی زمستان ۱۴۰۲ - انبار تفریحی</strong>
                    </div>
                    <span className="text-xs font-mono text-slate-400">۱۴۰۲/۱۲/۲۵</span>
                  </div>
                  <p className="text-xs text-slate-500 mb-2">شمارش نهایی فیزیکی انبار با حضور بازرس کل شرکت؛ اعمال تعدیل انبار صورت گرفت.</p>
                  
                  {/* Results box */}
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 font-bold">
                    <div className="flex items-center gap-1">
                      <CheckCircle className="h-3.5 w-3.5 text-emerald-500" />
                      <span>کل اقلام مغایرت گیری: ۳ محصول</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendingDown className="h-3.5 w-3.5 text-amber-500" />
                      <span>کسری فیزیکی: ۵ عدد (کابل شارژر)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                      <span>اضافات فیزیکی: ۲ عدد (کیبورد ریزر BlackWidow)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD WAREHOUSE */}
      {isWarehouseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <WarehouseIcon className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">ثبت و تعریف مرکز لجستیک (انبار جدید)</h3>
              </div>
              <button 
                onClick={() => setIsWarehouseModalOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWarehouse} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">امضای انبار (کد کوتاه)</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: w3"
                    value={whCode}
                    onChange={(e) => setWhCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono focus:outline-none focus:border-slate-800 text-center"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">نام انبار / شعبه <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: انبار غربی ستارخان"
                    value={whName}
                    onChange={(e) => setWhName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-800"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">نام مسؤول فنی انبار</label>
                <input
                  type="text"
                  placeholder="مثال: جناب آقای مرتضی اکبری"
                  value={whManager}
                  onChange={(e) => setWhManager(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">آدرس مکانی / جغرافیایی</label>
                <textarea
                  placeholder="خیابان یا شعبه استقرار مجاور..."
                  rows={2}
                  value={whLocation}
                  onChange={(e) => setWhLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsWarehouseModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف دفتری
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  ثبت انبار
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD TRANSACTION (IN/OUT/TRANSFER) */}
      {isTxModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowLeftRight className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">ثبت حواله ورود، خروج و جابجایی بین انباری</h3>
              </div>
              <button 
                onClick={() => setIsTxModalOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTransaction} className="p-5 space-y-4">
              <div className="space-y-1 block">
                <label className="text-xs font-bold text-slate-600 block mb-1">نوع عملیات انبارداری</label>
                <div className="grid grid-cols-3 gap-2 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => { setTxType('IN'); setTxFromWhId(''); }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition ${
                      txType === 'IN' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    ورود (رسید)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTxType('OUT'); setTxToWhId(''); }}
                    className={`py-1.5 rounded-lg text-xs font-bold transition ${
                      txType === 'OUT' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    خروج (حواله)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTxType('TRANSFER')}
                    className={`py-1.5 rounded-lg text-xs font-bold transition ${
                      txType === 'TRANSFER' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    انتقال بین‌انباری
                  </button>
                </div>
              </div>

              {/* Product and quantity selector */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-600">فرم انتخاب کالا یا خدمت</label>
                  <select
                    required
                    value={txProductId}
                    onChange={(e) => setTxProductId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none"
                  >
                    <option value="">-- محصول مورد نظر را انتخاب کنید --</option>
                    {products
                      .filter(p => p.type === ProductType.Product)
                      .map(p => (
                        <option key={p.id} value={p.id}>{p.code} - {p.name}</option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">تعداد کالا (عددی)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={txQty}
                    onChange={(e) => setTxQty(Math.max(1, Number(e.target.value)))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-center font-mono focus:outline-none"
                  />
                </div>
              </div>

              {/* Wh destination and origins */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {txType !== 'IN' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">انبار مبدا شمارش کالا</label>
                    <select
                      required
                      value={txFromWhId}
                      onChange={(e) => setTxFromWhId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="">-- انتخاب غرفه مبدا --</option>
                      {warehouses.map(w => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {txType !== 'OUT' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">انبار مقصد نهایی کالا</label>
                    <select
                      required
                      value={txToWhId}
                      onChange={(e) => setTxToWhId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none"
                    >
                      <option value="">-- انتخاب غرفه مقصد --</option>
                      {warehouses.map(w => (
                        <option key={w.id} value={w.id}>{w.name}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">شرح تفصیلی مبادلات</label>
                <input
                  type="text"
                  placeholder="مثال: خرید و ورود بار طبق فاکتور شماره ۱۳۳۲۴"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsTxModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  لغو پیش‌نویس
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  ثبت رسمی حواله
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: INVENTORY STOCKTAKING WORKSHEET */}
      {isStocktakeModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">برگ شمارش و تایید مغایرت انبارگردانی کالا</h3>
              </div>
              <button 
                onClick={() => setIsStocktakeModalOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStocktake} className="p-5 space-y-4 max-h-[85vh] overflow-y-auto">
              <div className="space-y-1 flex flex-col">
                <label className="text-xs font-bold text-slate-600 block">انبار هدف جهت انبارگردانی دوره‌ای</label>
                <select
                  required
                  value={stWarehouseId}
                  onChange={(e) => setStWarehouseId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-250 rounded-xl text-xs font-bold focus:outline-none"
                >
                  <option value="">-- انبار مورد نظر را جهت بازخوانی موجودی دفتری انتخاب کنید --</option>
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>

              {stWarehouseId ? (
                <div className="space-y-3">
                  <span className="text-xs font-bold text-slate-500 block mb-1">جدول شمارش فیزیکی اقلام</span>
                  <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[300px] overflow-y-auto">
                    <table className="w-full text-right border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-150 text-[10px] font-bold text-slate-500">
                          <th className="p-3">نام محصول</th>
                          <th className="p-3 text-center">موجودی دفتر کل (سیستمی)</th>
                          <th className="p-3 text-center">موجودی فیزیکی (شمارش شده)</th>
                          <th className="p-3 text-center">کسری / اضافات مغایرت</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-bold">
                        {stItems.map(item => {
                          const diff = item.countedQty - item.systemQty;
                          return (
                            <tr key={item.productId} className="hover:bg-slate-50">
                              <td className="p-3 text-slate-800 font-bold">{item.name}</td>
                              <td className="p-3 text-center text-slate-500 font-mono">{toPersianNumbers(item.systemQty)}</td>
                              <td className="p-3 text-center">
                                <input
                                  type="number"
                                  value={item.countedQty}
                                  onChange={(e) => handleCountChange(item.productId, Number(e.target.value))}
                                  className="w-20 px-2 py-1 bg-white border border-slate-300 rounded font-mono text-center font-bold"
                                />
                              </td>
                              <td className="p-3 text-center font-mono">
                                {diff === 0 ? (
                                  <span className="text-slate-400">بدون مغایرت</span>
                                ) : diff > 0 ? (
                                  <span className="text-emerald-600">+{toPersianNumbers(diff)} (اضافات)</span>
                                ) : (
                                  <span className="text-rose-500">{toPersianNumbers(diff)} (کسری فیزیکی)</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">شرح صورتجلسه و امضاکنندگان</label>
                    <input
                      type="text"
                      placeholder="مثال: اعمال کسری مغایرت طبق صورتجلسه تطبیق فیزیکی شماره ۱۲۳"
                      value={stNotes}
                      onChange={(e) => setStNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-slate-900"
                    />
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center gap-2">
                  <Archive className="h-8 w-8 text-slate-300" />
                  <span>انبار سیستم را بالا انتخاب کنید تا برگه‌های شمارش اقلام فعال شوند.</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStocktakeModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف شمارش
                </button>
                <button
                  type="submit"
                  disabled={!stWarehouseId}
                  className={`px-5 py-2 rounded-xl text-xs font-bold font-sans cursor-pointer ${
                    stWarehouseId 
                      ? 'bg-slate-900 text-white hover:bg-slate-800' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  تایید نهایی انبارگردانی دفتری
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Status Bar */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bookmark className="h-6 w-6 text-sky-400" />
          <div>
            <h4 className="font-bold text-sm">ثبت آنارشی مغایرت انبار به کمک ترازنامه دفتری حسابفا</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">در تایید برگه‌های انبارگردانی، سیستم حسابفا سندهای تعدیل را به صورت خودکار به کدینگ سرفصل سود و زیان غیر عملیاتی ارجاع میدهد.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
