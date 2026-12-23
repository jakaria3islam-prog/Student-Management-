import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useSms } from '../store/SmsContext';
import { useLanguage } from '../i18n/LanguageContext';
import type { StoreOrder } from '../types/sms';
import { StatusText, inputCls, labelCls, primaryBtnCls } from './ui/Primitives';

export function EcommerceView() {
  const { db, addStoreProduct, updateStoreProductStock, updateStoreOrderStatus } = useSms();
  const { t } = useLanguage();
  const sym = db.settings.currencySymbol;
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [price, setPrice] = useState(0);
  const [stock, setStock] = useState(0);

  const revenue = db.storeOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#141233]">{t('storefrontTitle')}</h2>
        <p className="text-sm text-[#5B5F7A] mt-0.5">{t('storefrontSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4">
          <p className="text-xs text-[#5B5F7A]">{t('storeRevenue')}</p>
          <p className="text-2xl font-bold text-[#141233] tabular-nums mt-1">{sym}{revenue.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4">
          <p className="text-xs text-[#5B5F7A]">{t('activeProducts')}</p>
          <p className="text-2xl font-bold text-[#231F6B] tabular-nums mt-1">{db.storeProducts.length}</p>
        </div>
        <div className="bg-white border border-[#E5E7F0] rounded-xl p-4">
          <p className="text-xs text-[#5B5F7A]">{t('orders')}</p>
          <p className="text-2xl font-bold text-[#F25C05] tabular-nums mt-1">{db.storeOrders.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-5">
          <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7F0]">
              <h3 className="text-sm font-semibold text-[#141233]">{t('recentOrders')}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-5 py-3">{t('order')}</th>
                    <th className="px-4 py-3">{t('customer')}</th>
                    <th className="px-4 py-3">{t('items')}</th>
                    <th className="px-4 py-3 text-right">{t('total')}</th>
                    <th className="px-5 py-3 text-right">{t('status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {db.storeOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-5 py-3 font-mono text-xs">{o.orderNumber}</td>
                      <td className="px-4 py-3 font-medium text-[#141233]">{o.customerName}</td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A]">{o.itemsSummary}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{sym}{o.total.toLocaleString()}</td>
                      <td className="px-5 py-3 text-right">
                        <select
                          value={o.status}
                          onChange={(e) => updateStoreOrderStatus(o.id, e.target.value as StoreOrder['status'])}
                          className="text-xs px-2 py-1 border border-[#E5E7F0] rounded-md bg-white"
                        >
                          <option value="processing">{t('processing')}</option>
                          <option value="shipped">{t('shipped')}</option>
                          <option value="delivered">{t('delivered')}</option>
                          <option value="cancelled">{t('cancelled')}</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {db.storeOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#5B5F7A]">
                        —
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7F0]">
              <h3 className="text-sm font-semibold text-[#141233]">{t('catalogProducts')}</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F8F8FC] text-left text-xs text-[#5B5F7A] border-b border-[#E5E7F0]">
                    <th className="px-5 py-3">{t('sku')}</th>
                    <th className="px-4 py-3">{t('productName')}</th>
                    <th className="px-4 py-3">{t('category')}</th>
                    <th className="px-4 py-3 text-right">{t('price')}</th>
                    <th className="px-4 py-3 text-right">{t('stock')}</th>
                    <th className="px-5 py-3 text-right">{t('status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7F0]">
                  {db.storeProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3 font-mono text-xs text-[#5B5F7A]">{p.sku}</td>
                      <td className="px-4 py-3 font-medium text-[#141233]">{p.name}</td>
                      <td className="px-4 py-3 text-xs text-[#5B5F7A]">{p.category}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{sym}{p.price.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          value={p.stock}
                          onChange={(e) => updateStoreProductStock(p.id, Number(e.target.value))}
                          className="w-16 px-2 py-1 text-right text-xs rounded border border-[#E5E7F0] tabular-nums"
                        />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <StatusText label={p.stock > 0 ? t('inStock') : t('outOfStock')} tone={p.stock > 0 ? 'success' : 'danger'} />
                      </td>
                    </tr>
                  ))}
                  {db.storeProducts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-8 text-center text-xs text-[#5B5F7A]">
                        —
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !sku.trim()) return;
            addStoreProduct({ sku: sku.trim().toUpperCase(), name: name.trim(), category, price: Number(price), stock: Number(stock), status: 'active' });
            setName('');
            setSku('');
          }}
          className="bg-white border border-[#E5E7F0] rounded-xl p-5 space-y-3 self-start"
        >
          <h3 className="text-sm font-semibold text-[#141233]">{t('addStoreProduct')}</h3>
          <div><label className={labelCls}>{t('productName')}</label><input required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></div>
          <div><label className={labelCls}>{t('sku')}</label><input required value={sku} onChange={(e) => setSku(e.target.value)} placeholder="WK-NEW-001" className={inputCls} /></div>
          <div><label className={labelCls}>{t('category')}</label><input value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className={labelCls}>{t('price')} ({db.settings.currencyCode})</label><input type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value))} className={inputCls} /></div>
            <div><label className={labelCls}>{t('stock')}</label><input type="number" min={0} value={stock} onChange={(e) => setStock(Number(e.target.value))} className={inputCls} /></div>
          </div>
          <button type="submit" className={`${primaryBtnCls} w-full`}><Plus className="h-4 w-4" /> {t('addProductBtn')}</button>
        </form>
      </div>
    </div>
  );
}
