"use client";

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Upload,
  Plus,
  CheckCircle,
  List,
  Lock,
  Trash2,
  Edit,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  Phone,
  MessageSquare,
  Check,
  RotateCcw,
} from 'lucide-react';
import {
  addProduct,
  getProducts,
  deleteProduct,
  updateProduct,
  setAllProductsPriceOnRequest,
} from '@/lib/actions/product';
import {
  getInquiries,
  updateInquiryStatus,
  deleteInquiry,
  type InquiryStatus,
} from '@/lib/actions/inquiry';
import { checkAdminSession, loginAdmin, logoutAdmin } from '@/lib/actions/auth';
import { normalizeCategory } from '@/lib/utils/categories';
import { formatProductPrice, resolvePriceMode, type PriceMode } from '@/lib/utils/pricing';
import imageCompression from 'browser-image-compression';

interface InquiryItem {
  id: string;
  name: string;
  contact: string;
  message: string;
  status: InquiryStatus;
  emailSent: boolean;
  createdAt: string | null;
}

export default function AdminPanel() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<'add' | 'list' | 'inquiries'>('add');
  const [productToEdit, setProductToEdit] = useState<any>(null);
  const [newInquiryCount, setNewInquiryCount] = useState<number>(0);

  const refreshNewInquiryCount = useCallback(async () => {
    const res = await getInquiries();
    if (res.success && res.inquiries) {
      const count = res.inquiries.filter((inq) => inq.status === 'new').length;
      setNewInquiryCount(count);
    }
  }, []);

  // Check server-side HttpOnly session cookie on mount
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await checkAdminSession();
        if (!active) return;
        setIsAuthenticated(Boolean(res.authenticated));
      } catch {
        if (!active) return;
        setIsAuthenticated(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refreshNewInquiryCount();
    }
  }, [isAuthenticated, refreshNewInquiryCount]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoggingIn(true);
    try {
      const res = await loginAdmin(password, rememberMe);
      if (res.success) {
        setIsAuthenticated(true);
        setPassword('');
      } else {
        setError(res.error || 'Грешна парола');
      }
    } catch {
      setError('Възникна грешка при вход. Опитайте отново.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch (err) {
      console.error(err);
    }
    setIsAuthenticated(false);
    setPassword('');
    setNewInquiryCount(0);
  };

  const handleEditProduct = (product: any) => {
    setProductToEdit(product);
    setActiveTab('add');
  };

  // Loading state while checking session
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-custom-gold border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-custom-cream text-custom-forest rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
            <Lock size={32} />
          </div>
          <h1 className="text-2xl font-serif font-bold text-gray-800 mb-2">Защитен Достъп</h1>
          <p className="text-gray-500 mb-6 text-sm">Въведете администраторската парола за достъп до ателието.</p>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none text-center tracking-widest text-lg"
                placeholder="••••••••"
                autoFocus
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
              {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
            </div>

            <label className="flex items-center justify-center gap-2 cursor-pointer text-xs text-gray-600 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-gray-300 text-custom-forest focus:ring-custom-forest h-4 w-4"
              />
              <span>Запомни ме на това устройство (30 дни)</span>
            </label>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-custom-forest disabled:opacity-60 hover:bg-custom-forest/90 text-white font-bold py-3 px-4 rounded-lg transition-colors shadow-md"
            >
              {isLoggingIn ? 'Проверка...' : 'Вход'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100">
            <Link href="/" className="inline-flex items-center gap-2 text-xs text-custom-muted hover:text-custom-forest transition-colors">
              <ArrowLeft size={14} />
              <span>Обратно към сайта</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row">
      {/* Sidebar / Top Navigation on mobile */}
      <aside className="w-full md:w-64 bg-white border-b md:border-b-0 md:border-r border-gray-200 flex flex-col md:h-screen md:sticky md:top-0 z-30">
        <div className="p-4 md:p-6 border-b border-gray-200 flex items-center justify-between">
          <h1 className="text-lg md:text-xl font-serif font-bold text-gray-800">Kazanlak Admin</h1>
          <Link href="/" className="text-xs font-semibold text-custom-forest hover:text-custom-gold transition-colors flex items-center gap-1.5 md:hidden">
            <ArrowLeft size={14} />
            <span>Сайт</span>
          </Link>
        </div>

        <nav className="flex md:flex-col p-2 md:p-4 gap-2 overflow-x-auto md:overflow-y-auto flex-1">
          <button
            onClick={() => { setActiveTab('add'); setProductToEdit(null); }}
            className={`flex items-center justify-center md:justify-start gap-2.5 px-3 py-2.5 md:px-4 md:py-3 rounded-lg text-sm transition-colors whitespace-nowrap ${activeTab === 'add' ? 'bg-custom-cream text-custom-forest font-bold shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <Plus size={18} />
            <span>{productToEdit ? 'Редакция' : 'Добави'}</span>
          </button>
          <button
            onClick={() => setActiveTab('list')}
            className={`flex items-center justify-center md:justify-start gap-2.5 px-3 py-2.5 md:px-4 md:py-3 rounded-lg text-sm transition-colors whitespace-nowrap ${activeTab === 'list' ? 'bg-custom-cream text-custom-forest font-bold shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <List size={18} />
            <span>Всички Продукти</span>
          </button>
          <button
            onClick={() => setActiveTab('inquiries')}
            className={`flex items-center justify-center md:justify-start gap-2.5 px-3 py-2.5 md:px-4 md:py-3 rounded-lg text-sm transition-colors whitespace-nowrap ${activeTab === 'inquiries' ? 'bg-custom-cream text-custom-forest font-bold shadow-sm' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            <MessageSquare size={18} />
            <span className="flex-1 text-left">Запитвания</span>
            {newInquiryCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold">
                {newInquiryCount}
              </span>
            )}
          </button>
        </nav>

        <div className="p-3 md:p-4 border-t border-gray-200 flex md:flex-col gap-2 justify-between">
          <Link href="/" className="hidden md:flex items-center gap-2 px-4 py-2 text-xs font-medium text-custom-charcoal/70 hover:text-custom-gold transition-colors">
            <ArrowLeft size={16} />
            <span>Към началната страница</span>
          </Link>
          <button onClick={handleLogout} className="w-full flex items-center justify-center md:justify-start gap-2 px-3 py-2 md:px-4 md:py-2.5 rounded-lg text-left text-xs md:text-sm text-red-600 hover:bg-red-50 transition-colors">
            <Lock size={16} />
            <span className="font-medium">Изход</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 md:p-8">
        {activeTab === 'add' && (
          <AddProductForm
            key={productToEdit?.id || 'new'}
            initialData={productToEdit}
            onCancelEdit={() => { setProductToEdit(null); setActiveTab('list'); }}
          />
        )}
        {activeTab === 'list' && <ProductList onEdit={handleEditProduct} />}
        {activeTab === 'inquiries' && (
          <InquiriesList onCountChange={setNewInquiryCount} />
        )}
      </main>
    </div>
  );
}

function AddProductForm({ initialData, onCancelEdit }: { initialData?: any, onCancelEdit?: () => void }) {
  const [imagesPreview, setImagesPreview] = useState<string[]>(
    initialData?.images || (initialData?.image ? [initialData.image] : [])
  );
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [priceMode, setPriceMode] = useState<PriceMode>(
    initialData ? resolvePriceMode(initialData) : 'request'
  );
  const formRef = useRef<HTMLFormElement>(null);

  const isEdit = !!initialData;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length > 0) {
      setFiles(prev => [...prev, ...selectedFiles]);
      const newPreviews = selectedFiles.map(f => URL.createObjectURL(f));
      setImagesPreview(prev => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    setImagesPreview(prev => prev.filter((_, i) => i !== index));
    const oldImagesCount = imagesPreview.length - files.length;
    if (index >= oldImagesCount) {
      setFiles(prev => prev.filter((_, i) => i !== (index - oldImagesCount)));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isEdit && files.length === 0) {
      setMessage({ type: 'error', text: 'Моля, качете поне една снимка!' });
      return;
    }

    setIsSubmitting(true);
    setMessage({ type: '', text: '' });

    const formData = new FormData(e.currentTarget);
    formData.set('priceMode', priceMode);

    // Compress images before upload
    const options = {
      maxSizeMB: 1,
      maxWidthOrHeight: 1920,
      useWebWorker: true
    };

    for (const f of files) {
      try {
        const compressedFile = await imageCompression(f, options);
        formData.append('images', compressedFile);
      } catch (error) {
        console.error("Image compression error", error);
        formData.append('images', f);
      }
    }

    // Pass existing images that were NOT deleted
    const oldImagesLeft = imagesPreview.filter(p => p.startsWith('http'));
    formData.append('existingImages', JSON.stringify(oldImagesLeft));

    let result;
    if (isEdit) {
      formData.append('id', initialData.id);
      result = await updateProduct(formData);
    } else {
      result = await addProduct(formData);
    }

    if (result.success) {
      setMessage({ type: 'success', text: result.message! });
      if (!isEdit) {
        formRef.current?.reset();
        setFiles([]);
        setImagesPreview([]);
        setPriceMode('request');
      }
    } else {
      setMessage({ type: 'error', text: result.error! });
    }

    setIsSubmitting(false);
  };

  const initialCategory = normalizeCategory(initialData?.category) || 'Icons';

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="max-w-4xl mx-auto">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{isEdit ? 'Редакция на Продукт' : 'Нов Продукт'}</h2>
          <p className="text-gray-500 mt-1">{isEdit ? 'Променете желаните полета и запазете.' : 'Добавете информация и снимка директно в сайта.'}</p>
        </div>
        <div className="flex gap-3">
          {isEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg font-medium transition-colors"
            >
              Отказ
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="bg-custom-forest disabled:bg-gray-400 hover:bg-custom-forest/90 text-white px-6 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 shadow-sm"
          >
            {isSubmitting ? 'Запазване...' : <><CheckCircle size={18} /> {isEdit ? 'Запази Промените' : 'Запази Продукта'}</>}
          </button>
        </div>
      </div>

      {message.text && (
        <div className={`p-4 mb-6 rounded-lg ${message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Основна Информация</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Име на продукта (BG) *</label>
                <input defaultValue={initialData?.name_bg || initialData?.name || ''} required name="name_bg" type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Описание (BG)</label>
                <textarea defaultValue={initialData?.description_bg || initialData?.description || ''} name="description_bg" rows={4} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none"></textarea>
              </div>
            </div>
            <div className="mt-6 pt-6 border-t border-gray-100 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Име на продукта (EN)</label>
                <input defaultValue={initialData?.name_en || ''} name="name_en" type="text" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Описание (EN)</label>
                <textarea defaultValue={initialData?.description_en || ''} name="description_en" rows={3} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none"></textarea>
              </div>
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Снимки {isEdit ? '' : '*'}</h3>
            <div className="grid grid-cols-2 gap-4 mb-4">
              {imagesPreview.map((src, index) => (
                <div key={index} className="relative aspect-square rounded-lg border border-gray-200 overflow-hidden group bg-gray-50">
                  <img src={src} alt="Preview" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <button type="button" onClick={() => removeImage(index)} className="text-white text-xs bg-red-500 px-3 py-1 rounded">Изтрий</button>
                  </div>
                </div>
              ))}
              <label className="aspect-square rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 hover:border-custom-gold hover:text-custom-gold transition-colors cursor-pointer bg-gray-50 hover:bg-custom-cream">
                <Upload size={24} className="mb-2" />
                <span className="text-sm font-medium text-center px-2">Качи още снимки<br/>(до 5MB)</span>
                <input type="file" multiple accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
            </div>
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Детайли</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Режим на цената</label>
                <select
                  name="priceMode"
                  value={priceMode}
                  onChange={(e) => setPriceMode(e.target.value as PriceMode)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none bg-white"
                >
                  <option value="request">Цена при запитване</option>
                  <option value="from">Ориентировъчна (От €...)</option>
                  <option value="exact">Точна цена</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Цена (EUR) {priceMode === 'request' ? '(по избор)' : '*'}
                </label>
                <div className="relative">
                  <input
                    defaultValue={initialData?.price ?? ''}
                    required={priceMode !== 'request'}
                    disabled={priceMode === 'request'}
                    name="price"
                    type="number"
                    step="0.01"
                    min="0"
                    className="w-full pl-4 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none disabled:bg-gray-100 disabled:text-gray-400"
                    placeholder="0.00"
                  />
                  <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none text-gray-500">€</div>
                </div>
                {priceMode === 'request' && (
                  <p className="text-xs text-gray-500 mt-1">
                    В сайта ще се показва „Цена при запитване“.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Категория</label>
                <select
                  defaultValue={initialCategory}
                  name="category"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none bg-white"
                >
                  <option value="Icons">Икони</option>
                  <option value="Reliefs">Релефи</option>
                  <option value="Panels">Пана</option>
                  <option value="Custom">По поръчка</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Наличност</label>
                <select defaultValue={initialData?.stockStatus || 'В наличност'} name="stockStatus" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none bg-white">
                  <option>В наличност</option>
                  <option>Изработва се по поръчка</option>
                  <option>Изчерпан</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Материал</label>
                <input defaultValue={initialData?.material || ''} name="material" type="text" placeholder="напр. Орех, Дъб, Липа" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Размери</label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Широчина</label>
                    <div className="relative">
                      <input
                        defaultValue={initialData?.width || ''}
                        name="width"
                        type="number"
                        step="0.1"
                        min="0"
                        className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none"
                        placeholder="30"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400 text-xs">см</div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Височина</label>
                    <div className="relative">
                      <input
                        defaultValue={initialData?.height || ''}
                        name="height"
                        type="number"
                        step="0.1"
                        min="0"
                        className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-custom-gold outline-none"
                        placeholder="45"
                      />
                      <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400 text-xs">см</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}

function ProductList({ onEdit }: { onEdit: (p: any) => void }) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bulkMessage, setBulkMessage] = useState<{ type: string; text: string }>({ type: '', text: '' });
  const [isUpdatingBulk, setIsUpdatingBulk] = useState(false);

  const fetchProducts = async () => {
    setLoading(true);
    const res = await getProducts();
    if (res.success) {
      setProducts(res.products || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (id: string, imageUrl: string) => {
    if (confirm('Сигурни ли сте, че искате да изтриете този продукт? Тази стъпка е необратима.')) {
      await deleteProduct(id, imageUrl);
      fetchProducts();
    }
  };

  const handleSetAllPriceOnRequest = async () => {
    if (
      !confirm(
        'Сигурни ли сте, че искате да зададете всички продукти като „Цена при запитване“? Старите числови цени ще останат запазени в базата данни.'
      )
    ) {
      return;
    }

    setIsUpdatingBulk(true);
    setBulkMessage({ type: '', text: '' });
    const res = await setAllProductsPriceOnRequest();
    if (res.success) {
      setBulkMessage({ type: 'success', text: res.message || 'Обновено успешно!' });
      await fetchProducts();
    } else {
      setBulkMessage({ type: 'error', text: res.error || 'Възникна грешка.' });
    }
    setIsUpdatingBulk(false);
  };

  const categoryLabels: Record<string, string> = {
    Icons: 'Икони',
    Reliefs: 'Релефи',
    Panels: 'Пана',
    Custom: 'По поръчка',
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Зареждане на продуктите...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Всички Продукти ({products.length})</h2>
        {products.length > 0 && (
          <button
            type="button"
            disabled={isUpdatingBulk}
            onClick={handleSetAllPriceOnRequest}
            className="px-4 py-2.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {isUpdatingBulk ? 'Обновяване...' : 'Задай всички като „Цена при запитване“'}
          </button>
        )}
      </div>

      {bulkMessage.text && (
        <div
          className={`p-4 mb-6 rounded-lg text-sm ${
            bulkMessage.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {bulkMessage.text}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-4 font-semibold text-gray-600">Снимка</th>
                <th className="p-4 font-semibold text-gray-600">Име</th>
                <th className="p-4 font-semibold text-gray-600">Категория</th>
                <th className="p-4 font-semibold text-gray-600">Цена</th>
                <th className="p-4 font-semibold text-gray-600">Наличност</th>
                <th className="p-4 font-semibold text-gray-600 text-right">Действия</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => {
                const formatted = formatProductPrice(p, {
                  price_on_request: 'Цена при запитване',
                  price_from: 'От',
                });
                const catKey = normalizeCategory(p.category);
                return (
                  <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="p-4">
                      <img src={p.image} alt="thumb" className="w-16 h-16 object-cover rounded shadow-sm border border-gray-200" />
                    </td>
                    <td className="p-4">
                      <span className="font-medium text-gray-800 block">{p.name_bg || p.name}</span>
                      {(p.dimensions || (p.width && p.height)) && (
                        <span className="inline-block mt-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded border border-gray-200">
                          {p.dimensions || `${p.width} × ${p.height} см`}
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700 font-medium">
                        {categoryLabels[catKey] || p.category || '—'}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={formatted.mode === 'request' ? 'text-custom-forest font-semibold text-sm' : 'text-custom-gold font-bold'}>
                        {formatted.label}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-gray-500">{p.stockStatus}</span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-3 justify-end">
                        <button onClick={() => onEdit(p)} className="flex items-center gap-1 text-blue-500 hover:text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded transition-colors text-sm font-medium">
                          <Edit size={16} /> Редакция
                        </button>
                        <button onClick={() => handleDelete(p.id, p.image)} className="flex items-center gap-1 text-red-500 hover:text-red-700 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded transition-colors text-sm font-medium">
                          <Trash2 size={16} /> Изтрий
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {products.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">Няма намерени продукти.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InquiriesList({ onCountChange }: { onCountChange: (count: number) => void }) {
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInquiries = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await getInquiries();
    if (res.success && res.inquiries) {
      setInquiries(res.inquiries);
      onCountChange(res.inquiries.filter((i) => i.status === 'new').length);
    } else {
      setError(res.error || 'Грешка при зареждане на запитванията.');
    }
    setLoading(false);
  }, [onCountChange]);

  useEffect(() => {
    fetchInquiries();
  }, [fetchInquiries]);

  const handleStatusChange = async (id: string, status: InquiryStatus) => {
    const res = await updateInquiryStatus(id, status);
    if (res.success) {
      await fetchInquiries();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Сигурни ли сте, че искате да изтриете това запитване?')) return;
    const res = await deleteInquiry(id);
    if (res.success) {
      await fetchInquiries();
    }
  };

  const formatContactLink = (contact: string) => {
    const trimmed = contact.trim();
    if (trimmed.includes('@')) {
      return { type: 'email' as const, href: `mailto:${trimmed}` };
    }
    const digits = trimmed.replace(/[^\d+]/g, '');
    const viberDigits = digits.replace(/^\+/, '');
    return {
      type: 'phone' as const,
      telHref: `tel:${digits}`,
      viberHref: `viber://chat?number=${viberDigits}`,
    };
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Зареждане на запитванията...</div>;
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Запитвания ({inquiries.length})</h2>
        <button
          type="button"
          onClick={fetchInquiries}
          className="px-3 py-2 text-xs font-semibold border border-gray-200 bg-white hover:bg-gray-50 rounded-lg text-gray-700"
        >
          Обнови
        </button>
      </div>

      {error && (
        <div className="p-4 mb-6 rounded-lg bg-red-50 text-red-800 border border-red-200 text-sm">
          {error}
        </div>
      )}

      {inquiries.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">
          Все още няма получени запитвания от контактната форма.
        </div>
      ) : (
        <div className="space-y-4">
          {inquiries.map((inq) => {
            const linkInfo = formatContactLink(inq.contact);
            const dateStr = inq.createdAt
              ? new Date(inq.createdAt).toLocaleString('bg-BG', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
              : '—';

            return (
              <div
                key={inq.id}
                className={`bg-white rounded-xl border p-5 shadow-sm ${
                  inq.status === 'new' ? 'border-amber-300 ring-1 ring-amber-100' : 'border-gray-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-gray-900">{inq.name}</h3>
                      {inq.status === 'new' ? (
                        <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                          Ново
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                          Обработено
                        </span>
                      )}
                      <span className="text-xs text-gray-400">{dateStr}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      {linkInfo.type === 'email' ? (
                        <a
                          href={linkInfo.href}
                          className="inline-flex items-center gap-1.5 text-custom-forest hover:text-custom-gold font-medium underline"
                        >
                          <Mail size={14} />
                          <span>{inq.contact}</span>
                        </a>
                      ) : (
                        <>
                          <a
                            href={linkInfo.telHref}
                            className="inline-flex items-center gap-1.5 text-custom-forest hover:text-custom-gold font-medium underline"
                          >
                            <Phone size={14} />
                            <span>{inq.contact}</span>
                          </a>
                          <a
                            href={linkInfo.viberHref}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-[#7360F2]/10 text-[#7360F2] hover:bg-[#7360F2]/20 text-xs font-semibold"
                          >
                            Viber
                          </a>
                        </>
                      )}
                    </div>

                    {inq.message && (
                      <p className="mt-2 p-3 bg-gray-50 rounded-lg border border-gray-100 text-sm text-gray-700 whitespace-pre-wrap">
                        {inq.message}
                      </p>
                    )}
                  </div>

                  <div className="flex sm:flex-col gap-2 shrink-0">
                    {inq.status === 'new' ? (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(inq.id, 'contacted')}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold border border-emerald-200"
                      >
                        <Check size={14} />
                        <span>Обработено</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(inq.id, 'new')}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold"
                      >
                        <RotateCcw size={14} />
                        <span>Върни като ново</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(inq.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold"
                    >
                      <Trash2 size={14} />
                      <span>Изтрий</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
