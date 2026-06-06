import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  Settings, 
  Boxes, 
  PackageCheck, 
  Layers, 
  Tags, 
  TrendingUp, 
  ArrowUpRight, 
  Check, 
  AlertTriangle,
  X,
  FileSpreadsheet,
  Coins,
  ArrowRightLeft,
  Printer
} from 'lucide-react';
import { Product, ProductType, AppSettings } from '../types';
import { formatCurrency, toPersianNumbers, alertService } from '../utils';

interface ProductsProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onBulkUpdatePrices: (criteria: {
    target: 'salesPrice' | 'purchasePrice';
    method: 'percentage' | 'fixed';
    value: number;
    groupFilter?: string;
  }) => void;
  onConfirmStocktaking: (rows: { productId: string; actualQty: number }[]) => void;
  initialTab?: 'list' | 'create' | 'updates' | 'barcodes' | 'group-barcodes';
  settings?: AppSettings;
}

export default function Products({
  products,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onBulkUpdatePrices,
  onConfirmStocktaking,
  initialTab = 'list',
  settings
}: ProductsProps) {
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<'ALL' | ProductType>('ALL');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [isStocktakingOpen, setIsStocktakingOpen] = useState(false);
  const [isBarcodeOpen, setIsBarcodeOpen] = useState(false);

  // Form states (Products/Services creation)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCode, setFormCode] = useState('');
  const [formName, setFormName] = useState('');
  const [formGroup, setFormGroup] = useState('');
  const [formUnit, setFormUnit] = useState('عدد');
  const [formPurchasePrice, setFormPurchasePrice] = useState(0);
  const [formSalesPrice, setFormSalesPrice] = useState(0);
  const [formStock, setFormStock] = useState(0);
  const [formMinStock, setFormMinStock] = useState(3);
  const [formType, setFormType] = useState<ProductType>(ProductType.Product);
  const [formBarcode, setFormBarcode] = useState('');
  const [formShopBarcode, setFormShopBarcode] = useState('');

  // Bulk Price Update Form State
  const [bulkTarget, setBulkTarget] = useState<'salesPrice' | 'purchasePrice'>('salesPrice');
  const [bulkMethod, setBulkMethod] = useState<'percentage' | 'fixed'>('percentage');
  const [bulkValue, setBulkValue] = useState(0);
  const [bulkGroup, setBulkGroup] = useState('ALL');

  // Barcode Print states
  const [barcodeCount, setBarcodeCount] = useState<number>(1);
  const [selectedBarcodeIds, setSelectedBarcodeIds] = useState<string[]>([]);
  const [barcodeShopName, setBarcodeShopName] = useState('فروشگاه مرکزی حسابفا');

  // Stocktaking Form State
  const [stocktakingCounts, setStocktakingCounts] = useState<{ [productId: string]: number }>({});

  // Sync menu selections
  React.useEffect(() => {
    if (initialTab === 'create') {
      setIsFormOpen(true);
      setEditingId(null);
    } else if (initialTab === 'updates') {
      setIsBulkOpen(true);
    } else if (initialTab === 'barcodes' || initialTab === 'group-barcodes') {
      setIsBarcodeOpen(true);
      const haveBarcodes = products.filter(p => !!p.barcode && p.type === ProductType.Product).map(p => p.id);
      setSelectedBarcodeIds(haveBarcodes.slice(0, initialTab === 'barcodes' ? 1 : 5));
    }
  }, [initialTab, products]);

  // Unique groups from products list
  const docGroups = Array.from(new Set(products.map(p => p.group).filter(Boolean)));

  const handleOpenForm = (prod?: Product) => {
    if (prod) {
      setEditingId(prod.id);
      setFormCode(prod.code);
      setFormName(prod.name);
      setFormGroup(prod.group);
      setFormUnit(prod.unit);
      setFormPurchasePrice(prod.purchasePrice);
      setFormSalesPrice(prod.salesPrice);
      setFormStock(prod.stock);
      setFormMinStock(prod.minStock);
      setFormType(prod.type);
      setFormBarcode(prod.barcode || '');
      setFormShopBarcode(prod.shopBarcode || '');
    } else {
      setEditingId(null);
      const prefix = settings?.productPrefix || 'PROD-';
      const startNum = settings?.productStartNumber || 1000;
      const nextCode = `${prefix}${startNum + products.length}`;
      const generatedShopBarcode = `209${Date.now().toString().slice(-10)}`;

      setFormCode(nextCode);
      setFormName('');
      setFormGroup('');
      setFormUnit('عدد');
      setFormPurchasePrice(0);
      setFormSalesPrice(0);
      setFormStock(0);
      setFormMinStock(3);
      setFormType(ProductType.Product);
      setFormBarcode('');
      setFormShopBarcode(generatedShopBarcode);
    }
    setIsFormOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) {
      alertService.error('خطای اعتبار سنجی', 'نام کالا و کد سیستمی آن نمی‌تواند خالی باشد.');
      return;
    }

    if (editingId) {
      onEditProduct({
        id: editingId,
        code: formCode,
        name: formName,
        group: formGroup || 'عمومی',
        unit: formUnit,
        purchasePrice: Number(formPurchasePrice),
        salesPrice: Number(formSalesPrice),
        stock: formType === ProductType.Service ? 0 : Number(formStock),
        minStock: Number(formMinStock),
        type: formType,
        barcode: formBarcode,
        shopBarcode: formShopBarcode,
      });
      alertService.success('بروزرسانی شد', `مشخصات کالا/خدمات «${formName}» در سیستم اصلاح گردید.`);
    } else {
      onAddProduct({
        code: formCode,
        name: formName,
        group: formGroup || 'عمومی',
        unit: formUnit,
        purchasePrice: Number(formPurchasePrice),
        salesPrice: Number(formSalesPrice),
        stock: formType === ProductType.Service ? 0 : Number(formStock),
        minStock: Number(formMinStock),
        type: formType,
        barcode: formBarcode,
        shopBarcode: formShopBarcode,
      });
      alertService.success('ذخیره کالا', `مورد «${formName}» با موفقیت به انبارداری اضافه شد.`);
    }
    setIsFormOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    alertService.confirm(
      'آیا از حذف کالا کاتالوگ مطمئن هستید؟',
      `با حذف «${name}»، فاکتورهای خریداری‌شده قبلی لطمه نخواهند دید اما کالا از فهرست کاتالوگ شما خارج می‌گردد.`,
      'بله، حذف از کاتالوگ',
      'انصراف دفتری'
    ).then((result) => {
      if (result.isConfirmed) {
        onDeleteProduct(id);
        alertService.success('سیستم انبارداری', `آیتم «${name}» با موفقیت حذف گردید.`);
      }
    });
  };

  const handleApplyBulkUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (bulkValue === 0) {
      alertService.error('مقدار نادرست', 'لطفاً مقداری بزرگتر یا کوچکتر از صفر برای اعمال فاکتور وارد کنید.');
      return;
    }

    const groupLabel = bulkGroup === 'ALL' ? 'همه گروه‌ها' : `گروه «${bulkGroup}»`;
    const targetLabel = bulkTarget === 'salesPrice' ? 'قیمت فروش کالا' : 'قیمت خرید کالا';
    const descLabel = bulkMethod === 'percentage' ? `${bulkValue}٪` : `${formatCurrency(bulkValue)}`;

    alertService.confirm(
      'تایید بروزرسانی دسته‌جمعی لیست قیمت؟',
      `آیا مایلید قیمت سیستم برای کالا در ${groupLabel} به بزرگی ${descLabel} بر روی شاخص ${targetLabel} اعمال شود؟`,
      'اعمال فاکتور قیمت',
      'انصراف'
    ).then((res) => {
      if (res.isConfirmed) {
        onBulkUpdatePrices({
          target: bulkTarget,
          method: bulkMethod,
          value: bulkValue,
          groupFilter: bulkGroup === 'ALL' ? undefined : bulkGroup,
        });
        setIsBulkOpen(false);
        alertService.success('بروزرسانی انبوه', 'لیست قیمت‌های کاتالوگ انبار با موفقیت تعدیل یافت.');
      }
    });
  };

  // Stocktaking Form helpers
  const handleOpenStocktaking = () => {
    const counts: { [productId: string]: number } = {};
    products.filter(p => p.type === ProductType.Product).forEach(p => {
      counts[p.id] = p.stock;
    });
    setStocktakingCounts(counts);
    setIsStocktakingOpen(true);
  };

  const handleSaveStocktaking = () => {
    const rows = Object.entries(stocktakingCounts).map(([productId, actualQty]) => ({
      productId,
      actualQty: Number(actualQty),
    }));

    onConfirmStocktaking(rows);
    setIsStocktakingOpen(false);
    alertService.success('انبارگردانی تایید شد', 'کسری و اضافات انبار بر مبنای اسناد شمارش تعدیل گردیده و موجودی کالا اصلاح شد.');
  };

  // Searching & Filtering
  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.group.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGroup = selectedGroup === 'ALL' || p.group === selectedGroup;
    const matchesType = selectedType === 'ALL' || p.type === selectedType;

    return matchesSearch && matchesGroup && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Title & Speed Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800">کاتالوگ کالاها و خدمات (انبارداری)</h2>
          <p className="text-sm text-slate-500 mt-1">ویرایش لیست قیمت، پیگیری کاردکس انبارگردانی، هشدار موجودی بحرانی کالاها</p>
        </div>
        <div className="flex flex-wrap gap-2">
          
          <button
            onClick={() => handleOpenStocktaking()}
            className="bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 text-xs font-bold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRightLeft className="h-4 w-4" />
            انبارگردانی (تعدیل موجودی)
          </button>

          <button
            onClick={() => setIsBulkOpen(true)}
            className="bg-slate-100 text-slate-800 hover:bg-slate-200 text-xs font-bold py-2.5 px-3.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
          >
            <Tags className="h-4 w-4" />
            بروزرسانی گروهی قیمت‌ها
          </button>

          <button
            onClick={() => handleOpenForm()}
            id="register-new-product-master-btn"
            className="bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 shadow-lg shadow-slate-900/10 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            ثبت آیتم جدید (کالا/خدمت)
          </button>

        </div>
      </div>

      {/* Grid Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute right-3.5 top-3 h-4.5 w-4.5 text-slate-400" />
          <input
            type="text"
            placeholder="جستجوی کالا بر اساس نام، بارکد، گروه..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-4 pr-10 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white transition"
          />
        </div>

        {/* Categories selector */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Groups Dropdown */}
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-slate-400 font-bold">دسته‌بندی:</span>
            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              className="bg-transparent font-sans text-slate-700 font-semibold focus:outline-none"
            >
              <option value="ALL">همه موارد</option>
              {docGroups.map((grp) => (
                <option key={grp} value={grp}>{grp}</option>
              ))}
            </select>
          </div>

          {/* Types (Product vs service) */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSelectedType('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                selectedType === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              کل موجودی
            </button>
            <button
              onClick={() => setSelectedType(ProductType.Product)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                selectedType === ProductType.Product ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              کالاها
            </button>
            <button
              onClick={() => setSelectedType(ProductType.Service)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                selectedType === ProductType.Service ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              خدمات
            </button>
          </div>
        </div>
      </div>

      {/* Main Catalog Tables */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-700 text-xs font-bold border-b border-slate-100">
                <th className="p-4">کد کالا</th>
                <th className="p-4">نام کالا / خدمت</th>
                <th className="p-4">گروه</th>
                <th className="p-4">واحد</th>
                <th className="p-4 text-left">بهای خرید (ریال)</th>
                <th className="p-4 text-left">بهای فروش (ریال)</th>
                <th className="p-4 text-center">موجودی فیزیکی</th>
                <th className="p-4">اقدامات سیستمی</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-slate-400 text-xs font-medium">
                    هیچ کالا یا خدماتی منطبق بر فیلتر انتخاب شده یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isService = p.type === ProductType.Service;
                  const isLowStock = !isService && p.stock <= p.minStock;
                  
                  return (
                    <tr key={p.id} className="border-b border-slate-50 last:border-none hover:bg-slate-50/50 transition text-xs">
                      <td className="p-4 font-mono text-slate-500">{toPersianNumbers(p.code)}</td>
                      <td className="p-4">
                        <div className="font-bold text-slate-800 flex items-center gap-1.5">
                          {p.name}
                          {isLowStock && (
                            <span className="bg-amber-50 text-amber-600 border border-amber-200 text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-0.5 font-bold">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              کسری انبار
                            </span>
                          )}
                          {isService && (
                            <span className="bg-blue-50 text-blue-600 border border-blue-100 text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                              خدمات غیرفیزیکی
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-400 mt-1 font-mono">
                          {p.barcode && <span>بارکد اصلی: {p.barcode}</span>}
                          {p.shopBarcode && <span className="text-indigo-500 font-bold">بارکد فروشگاه: {p.shopBarcode}</span>}
                        </div>
                      </td>
                      <td className="p-4 text-slate-500">{p.group}</td>
                      <td className="p-4 text-slate-400 font-medium">{p.unit}</td>
                      <td className="p-4 text-left font-mono font-bold text-slate-600">
                        {isService ? '---' : formatCurrency(p.purchasePrice, '')}
                      </td>
                      <td className="p-4 text-left font-mono font-bold text-slate-800">
                        {formatCurrency(p.salesPrice, '')}
                      </td>
                      <td className="p-4 text-center">
                        {isService ? (
                          <span className="text-slate-400 font-medium">غیرفیزیکی</span>
                        ) : (
                          <span className={`font-mono font-bold px-2 py-1 rounded-lg ${
                            isLowStock ? 'bg-amber-50 text-amber-700 font-black' : 'text-slate-800'
                          }`}>
                            {toPersianNumbers(p.stock)}
                          </span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleOpenForm(p)}
                            title="ویرایش آیتم کاتالوگ"
                            className="p-1 px-2 border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 rounded-lg transition"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          
                          <button
                            onClick={() => handleDelete(p.id, p.name)}
                            title="حذف از کدهای انبارداری"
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

      {/* Product Form Modal (ثبت و ویرایش کالا) */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Boxes className="h-5 w-5 text-sky-400" />
                <h3 className="font-bold text-sm">{editingId ? 'اصلاح کالا/خدمات در انبار کاتالوگ' : 'افزودن کالا/خدمت جدید'}</h3>
              </div>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
              
              {/* Type Switcher */}
              <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                <span className="text-xs font-bold text-slate-500">نوع آیتم کاتالوگ:</span>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer text-slate-700">
                    <input
                      type="radio"
                      name="formType"
                      checked={formType === ProductType.Product}
                      onChange={() => setFormType(ProductType.Product)}
                      disabled={editingId !== null}
                      className="accent-slate-900"
                    />
                    کالا (فیزیکی/انبارکردنی)
                  </label>
                  <label className="flex items-center gap-1.5 text-xs font-bold cursor-pointer text-slate-700">
                    <input
                      type="radio"
                      name="formType"
                      checked={formType === ProductType.Service}
                      onChange={() => setFormType(ProductType.Service)}
                      disabled={editingId !== null}
                      className="accent-slate-900"
                    />
                    خدمات (ساعتی/یکبارمصرف)
                  </label>
                </div>
              </div>

              {/* Code & Name Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">کد سیستمی کالا / بارکد <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">نام کامل کالا / عنوان خدمات <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: مانیتور ۲۴ اینچ سامسونگ"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Barcode inputs row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">بارکد اصلی خود کالا (مثلا بارکد بسته‌بندی)</label>
                  <input
                    type="text"
                    placeholder="مثل: 6901234567891"
                    value={formBarcode}
                    onChange={(e) => setFormBarcode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block flex items-center justify-between">
                    <span>بارکد فروشگاهی اختصاصی (تولید خودکار)</span>
                    <button
                      type="button"
                      onClick={() => setFormShopBarcode(`209${Date.now().toString().slice(-10)}`)}
                      className="text-[10px] text-indigo-600 font-extrabold hover:underline cursor-pointer"
                    >
                      تولید مجدد
                    </button>
                  </label>
                  <input
                    type="text"
                    required
                    value={formShopBarcode}
                    onChange={(e) => setFormShopBarcode(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono text-indigo-700"
                  />
                </div>
              </div>

              {/* Category selector and Unit of measurement */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">گروه کالا / دسته‌بندی</label>
                  <input
                    type="text"
                    placeholder="مثال: قطعات سخت افزار"
                    value={formGroup}
                    onChange={(e) => setFormGroup(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">واحد اندازه‌گیری</label>
                  <input
                    type="text"
                    placeholder="مثال: عدد، بسته، دوره، ساعت"
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white"
                  />
                </div>
              </div>

              {/* Purchase and Sales Prices */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">قیمت خرید واحد (ریال)</label>
                  <input
                    type="number"
                    disabled={formType === ProductType.Service}
                    value={formPurchasePrice}
                    onChange={(e) => setFormPurchasePrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">قیمت فروش واحد (ریال)</label>
                  <input
                    type="number"
                    value={formSalesPrice}
                    onChange={(e) => setFormSalesPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                  />
                </div>
              </div>

              {/* Stock and Limit warnings */}
              {formType === ProductType.Product && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">موجودی انبار اول دوره</label>
                    <input
                      type="number"
                      value={formStock}
                      onChange={(e) => setFormStock(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600 block">حداقل کالا برای هشدار کسری انبار</label>
                    <input
                      type="number"
                      value={formMinStock}
                      onChange={(e) => setFormMinStock(Number(e.target.value))}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 focus:bg-white font-mono"
                    />
                  </div>
                </div>
              )}

              {/* Form buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف دفتری
                </button>
                <button
                  type="submit"
                  id="save-product-btn"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  ذخیره در انبارداری
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Bulk Pricing Update Modal (بروزرسانی گروهی قیمت کالا) */}
      {isBulkOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tags className="h-5 w-5 text-amber-400" />
                <h3 className="font-bold text-sm">بروزرسانی انبوه و گروهی قیمت‌ها</h3>
              </div>
              <button 
                onClick={() => setIsBulkOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplyBulkUpdate} className="p-5 space-y-4">
              
              {/* Product grouping selection */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">انتخاب دسته/گروه کالا هدف:</label>
                <select
                  value={bulkGroup}
                  onChange={(e) => setBulkGroup(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                >
                  <option value="ALL">همه گزینه‌های کاتالوگ</option>
                  {docGroups.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              {/* Price target: Purchase vs sales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">ستون قیمت مورد تغییر:</label>
                  <select
                    value={bulkTarget}
                    onChange={(e) => setBulkTarget(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  >
                    <option value="salesPrice">تغییر قیمت فروش (بهای فروش)</option>
                    <option value="purchasePrice">تغییر قیمت خرید (بهای خرید)</option>
                  </select>
                </div>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block">روش محاسبه تغییرات:</label>
                  <select
                    value={bulkMethod}
                    onChange={(e) => setBulkMethod(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900"
                  >
                    <option value="percentage">افزایش بر اساس درصد (٪)</option>
                    <option value="fixed">افزایش ریالی قیمت واحد (عدد ثابت)</option>
                  </select>
                </div>
              </div>

              {/* Value Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600 block">فاکتور تغییر قیمت (منفی وارد کنید برای کاهش):</label>
                <input
                  type="number"
                  placeholder={bulkMethod === 'percentage' ? 'مثال: 15 (یعنی ۱۵ درصد افزایش قیمت)' : 'مثال: 500000 (یعنی ۵۰۰,۰۰۰ ریال افزایش قیمت)'}
                  value={bulkValue}
                  onChange={(e) => setBulkValue(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-slate-900 font-mono text-left"
                />
              </div>

              {/* Form buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBulkOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف دفتری
                </button>
                <button
                  type="submit"
                  id="bulk-update-confirm-btn"
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer flex items-center gap-1.5"
                >
                  <PackageCheck className="h-4.5 w-4.5 text-emerald-400" />
                  اعمال تغییرات روی کاتالوگ
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Stocktaking Counting Sheet Modal (برگ انبارگردانی کالاها) */}
      {isStocktakingOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5 text-amber-400" />
                <h3 className="font-bold text-sm">انبارگردانی دوره محاسباتی جاری</h3>
              </div>
              <button 
                onClick={() => setIsStocktakingOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-[11px] text-slate-500 font-medium bg-amber-50 text-amber-800 p-2.5 rounded-lg border border-amber-200">
                ⚠️ دقت کنید: پس از اتمام شمارش، مغایرت انبار (کسری/اضافه انبارگردانی) به صورت اتوماتیک حساب شده و موجودی سیستم با مقادیر واقعی شمارش شده جایگزین می‌گردد.
              </p>

              <div className="border border-slate-200 rounded-xl max-h-96 overflow-y-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="bg-slate-150 text-slate-700 text-xs font-bold border-b border-slate-200">
                      <th className="p-3">نام کالا</th>
                      <th className="p-3 text-center">موجودی دفتر سیستم</th>
                      <th className="p-3 text-center">موجودی شمارش شده</th>
                      <th className="p-3 text-left">مغایرت انبار</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.filter(p => p.type === ProductType.Product).map((p) => {
                      const actualQty = stocktakingCounts[p.id] ?? p.stock;
                      const difference = actualQty - p.stock;
                      
                      return (
                        <tr key={p.id} className="border-b border-slate-100 text-xs">
                          <td className="p-3 font-bold text-slate-800">{p.name}</td>
                          <td className="p-3 text-center font-mono text-slate-500">{toPersianNumbers(p.stock)}</td>
                          <td className="p-3 text-center">
                            <input
                              type="number"
                              min={0}
                              value={actualQty}
                              onChange={(e) => setStocktakingCounts({
                                ...stocktakingCounts,
                                [p.id]: Number(e.target.value)
                              })}
                              className="w-20 px-2.5 py-1 border border-slate-200 rounded-lg focus:outline-none focus:border-slate-900 font-mono text-center"
                            />
                          </td>
                          <td className={`p-3 text-left font-bold font-mono ${
                            difference < 0 ? 'text-rose-600' : difference > 0 ? 'text-emerald-600' : 'text-slate-400'
                          }`}>
                            {difference === 0 ? '۰ (بدون مغایرت)' : toPersianNumbers(difference > 0 ? `+${difference}` : difference)}
                            {difference < 0 && <span className="text-[10px] mr-1">(کسری)</span>}
                            {difference > 0 && <span className="text-[10px] mr-1">(اضافه)</span>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Form buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsStocktakingOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 hover:bg-slate-200 rounded-xl text-xs font-bold font-sans cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSaveStocktaking}
                  className="px-5 py-2 bg-slate-900 text-white hover:bg-slate-800 rounded-xl text-xs font-bold font-sans cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="h-4 w-4 text-emerald-400" />
                  ثبت تعدیل‌ها و اتمام انبارگردانی
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* Barcode Print Studio Modal */}
      {isBarcodeOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[85vh]">
            <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Tags className="h-5 w-5 text-indigo-400" />
                <h3 className="font-bold text-sm">استودیو چاپ بارکد برچسب کالا (تکی و گروهی)</h3>
              </div>
              <button 
                onClick={() => setIsBarcodeOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 overflow-y-auto">
              
              {/* Left Column: Selector Panel */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-700 pb-2 border-b border-slate-100">تنظیمات شیت چاپ</h4>
                
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block flex items-center gap-1">عنوان فروشگاه روی برچسب:</label>
                  <input
                    type="text"
                    value={barcodeShopName}
                    onChange={(e) => setBarcodeShopName(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-900"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600 block font-sans">تعداد برچسب از هر کالا:</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={barcodeCount}
                    onChange={(e) => setBarcodeCount(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-slate-900 font-mono text-left"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-600 block">انتخاب محصولات کاتالوگ جهت چاپ برچسب:</label>
                  <div className="border border-slate-200 rounded-xl max-h-56 overflow-y-auto p-2 bg-slate-50 divide-y divide-slate-100">
                    {products.filter(p => p.type === ProductType.Product).map((p) => {
                      const isSelected = selectedBarcodeIds.includes(p.id);
                      return (
                        <label key={p.id} className="flex items-center gap-3 p-2 hover:bg-white rounded-lg cursor-pointer transition">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {
                              if (isSelected) {
                                setSelectedBarcodeIds(selectedBarcodeIds.filter(id => id !== p.id));
                              } else {
                                setSelectedBarcodeIds([...selectedBarcodeIds, p.id]);
                              }
                            }}
                            className="rounded text-indigo-600 focus:ring-slate-500 h-4 w-4"
                          />
                          <div className="flex-1">
                            <div className="text-xs font-bold text-slate-800">{p.name}</div>
                            <div className="text-[10px] text-slate-400 font-mono font-medium">کد بارکد: {p.barcode || '729000102003'}</div>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Mini Printable Sheet Preview Panel */}
              <div className="bg-slate-100 rounded-2xl p-4 flex flex-col justify-between max-h-[500px]">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-200">
                  <h4 className="text-xs font-black text-slate-700">پیش‌نمایش شیت چاپی (کاغذ لیبل حرارتی)</h4>
                  <span className="text-[10px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded-full font-mono">
                    {selectedBarcodeIds.length * barcodeCount} برچسب کل
                  </span>
                </div>

                {/* Print Labels Loop */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                  {selectedBarcodeIds.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-2 py-10">
                      <AlertTriangle className="h-8 w-8 text-slate-300" />
                      <div className="text-xs font-bold text-center">هیچ کالایی جهت ایجاد شیت انتخاب نشده است.</div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2" id="print-sheet-labels-scroller">
                      {selectedBarcodeIds.map((id) => {
                        const prod = products.find(p => p.id === id);
                        if (!prod) return null;
                        
                        return Array.from({ length: barcodeCount }).map((_, step) => (
                          <div key={`${id}-${step}`} className="p-3 bg-white border border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-between text-center min-h-[140px] shadow-xs">
                            <div className="text-[9px] font-black tracking-wide text-slate-400 uppercase">{barcodeShopName}</div>
                            <div className="text-[11px] font-bold text-slate-800 mt-1 line-clamp-1 leading-tight">{prod.name}</div>
                            <div className="text-[10px] font-extrabold text-slate-950 mt-1">{formatCurrency(prod.salesPrice)}</div>
                            
                            <div className="mt-2.5 flex flex-col items-center">
                              <div className="flex items-center h-7 gap-[1px]">
                                <div className="w-[1.5px] h-full bg-black"></div>
                                <div className="w-[2.5px] h-full bg-black"></div>
                                <div className="w-[1px] h-full bg-black"></div>
                                <div className="w-[3px] h-full bg-black"></div>
                                <div className="w-[1.5px] h-full bg-black"></div>
                                <div className="w-[1px] h-full bg-black"></div>
                                <div className="w-[4px] h-full bg-black"></div>
                                <div className="w-[2px] h-full bg-black"></div>
                                <div className="w-[1px] h-full bg-black"></div>
                                <div className="w-[3.5px] h-full bg-black"></div>
                                <div className="w-[1.5px] h-full bg-black"></div>
                                <div className="w-[1px] h-full bg-black"></div>
                                <div className="w-[2.5px] h-full bg-black"></div>
                              </div>
                              <span className="text-[8px] text-slate-500 font-mono mt-1 select-all">{prod.barcode || '729000102003'}</span>
                            </div>
                          </div>
                        ));
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div className="text-[10px] text-slate-400">فقط برچسب‌های کالا نمایش داده می‌شوند.</div>
                  <button
                    onClick={() => {
                      if (selectedBarcodeIds.length === 0) return;
                      const win = window.open('', '_blank');
                      if (win) {
                        win.document.write(`
                          <html>
                            <head>
                              <title>چاپ بارکد گروهی حسابفا</title>
                              <style>
                                body { font-family: Tahoma, Arial; direction: rtl; padding: 25px; text-align: center; background-color: #fff; }
                                .grid-labels { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
                                .label-card { border: 1px dashed #333; padding: 15px; border-radius: 8px; text-align: center; background: #fff; min-height: 150px; display: flex; flex-direction: column; justify-content: space-between; align-items: center; }
                                .title { font-size: 10px; font-weight: bold; color: #555; text-transform: uppercase; }
                                .prod-name { font-size: 12px; font-weight: bold; margin: 4px 0; color: #111; }
                                .price { font-size: 11px; font-weight: bold; color: #000; margin-top: 2px; }
                                .barcode-lines { display: flex; height: 32px; justify-content: center; align-items: center; gap: 1.5px; margin-top: 8px; }
                                .line { width: 1.5px; height: 100%; background: #000; }
                                .line.thick { width: 3.5px; }
                                .line.thin { width: 0.8px; }
                                .code-text { font-size: 9px; font-family: monospace; display: block; margin-top: 4px; color: #444; }
                                @media print {
                                  body { padding: 0; }
                                  .label-card { page-break-inside: avoid; }
                                }
                              </style>
                            </head>
                            <body>
                              <h3 style="margin-bottom: 20px; font-size: 14px;">کارتابل چاپی برچسب امنیتی محصولات دفتری</h3>
                              <div class="grid-labels">
                                ${selectedBarcodeIds.map(id => {
                                  const prod = products.find(p => p.id === id)!;
                                  return Array.from({ length: barcodeCount }).map(() => `
                                    <div class="label-card">
                                      <div class="title">${barcodeShopName}</div>
                                      <div class="prod-name">${prod.name}</div>
                                      <div class="price">قیمت فروش: ${prod.salesPrice.toLocaleString('fa-IR')} تومان</div>
                                      <div class="barcode-lines">
                                        <div class="line"></div>
                                        <div class="line thick"></div>
                                        <div class="line thin"></div>
                                        <div class="line"></div>
                                        <div class="line thick"></div>
                                        <div class="line"></div>
                                        <div class="line thin"></div>
                                        <div class="line thick"></div>
                                        <div class="line"></div>
                                        <div class="line thin"></div>
                                        <div class="line thick"></div>
                                      </div>
                                      <span class="code-text">${prod.barcode || '729000102003'}</span>
                                    </div>
                                  `).join('');
                                }).join('')}
                              </div>
                              <script>
                                setTimeout(() => { window.print(); }, 500);
                              </script>
                            </body>
                          </html>
                        `);
                        win.document.close();
                      } else {
                        alertService.error('خطای دسترسی مرورگر', 'لطفا مسدودکننده پاپ‌آپ (Pop-up Blockers) مرورگر خود را موقتا خاموش کنید.');
                      }
                    }}
                    disabled={selectedBarcodeIds.length === 0}
                    className="bg-indigo-600 text-white font-black hover:bg-indigo-700 text-xs py-2 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4" />
                    چاپ لیبل‌ها
                  </button>
                </div>

              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
