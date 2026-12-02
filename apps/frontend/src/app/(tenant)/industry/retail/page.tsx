'use client';

import React, { useState } from 'react';
import {
  ShoppingCart,
  Barcode,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Search,
  CheckCircle2,
  Package,
  Layers,
  FileText,
} from 'lucide-react';

interface CartItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  qty: number;
}

const CATALOG = [
  { id: 'PROD-1', name: 'Premium Espresso Beans (1kg)', sku: 'BEANS-ESP-1K', price: 28.5, stock: 142 },
  { id: 'PROD-2', name: 'Organic Almond Milk (1L)', sku: 'MILK-ALM-1L', price: 4.8, stock: 320 },
  { id: 'PROD-3', name: 'Stainless Steel Travel Tumbler', sku: 'ACC-TUM-SS', price: 19.99, stock: 45 },
  { id: 'PROD-4', name: 'Paper Filter Packs (100ct)', sku: 'FILT-PAP-100', price: 6.5, stock: 89 },
  { id: 'PROD-5', name: 'Artisan Vanilla Syrup (750ml)', sku: 'SYR-VAN-750', price: 12.0, stock: 68 },
];

export default function RetailPOSWorkspace() {
  const [cart, setCart] = useState<CartItem[]>([
    { id: 'PROD-1', name: 'Premium Espresso Beans (1kg)', sku: 'BEANS-ESP-1K', price: 28.5, qty: 2 },
    { id: 'PROD-2', name: 'Organic Almond Milk (1L)', sku: 'MILK-ALM-1L', price: 4.8, qty: 4 },
  ]);

  const [search, setSearch] = useState('');
  const [pricingTier, setPricingTier] = useState<'RETAIL' | 'WHOLESALE_TIER1' | 'DISTRIBUTOR'>('RETAIL');
  const [checkoutComplete, setCheckoutComplete] = useState(false);

  const discountMultiplier = pricingTier === 'DISTRIBUTOR' ? 0.75 : pricingTier === 'WHOLESALE_TIER1' ? 0.85 : 1.0;

  const addToCart = (product: typeof CATALOG[0]) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === product.id);
      if (existing) {
        return prev.map((i) => (i.id === product.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: Math.max(1, i.qty + delta) } : i))
        .filter((i) => i.qty > 0)
    );
  };

  const removeItem = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const subtotal = cart.reduce((acc, i) => acc + i.price * i.qty * discountMultiplier, 0);
  const tax = subtotal * 0.08;
  const total = subtotal + tax;

  return (
    <div className="space-y-6">
      {/* POS Top Header */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20">
            <ShoppingCart className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Retail & Wholesale POS Terminal</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Live barcode scanning, cashier register, wholesale pricing tiers, and inventory sync.
            </p>
          </div>
        </div>

        {/* Pricing Tier Selector */}
        <div className="flex items-center space-x-2 bg-slate-100 p-1.5 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setPricingTier('RETAIL')}
            className={`px-3 py-1.5 rounded-lg transition ${
              pricingTier === 'RETAIL' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Retail Price
          </button>
          <button
            onClick={() => setPricingTier('WHOLESALE_TIER1')}
            className={`px-3 py-1.5 rounded-lg transition ${
              pricingTier === 'WHOLESALE_TIER1' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Wholesale (15% Off)
          </button>
          <button
            onClick={() => setPricingTier('DISTRIBUTOR')}
            className={`px-3 py-1.5 rounded-lg transition ${
              pricingTier === 'DISTRIBUTOR' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Distributor (25% Off)
          </button>
        </div>
      </div>

      {/* POS Grid: Catalog on Left, Live Cart on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Product Catalog & Barcode Simulation */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex items-center space-x-3">
            <Barcode className="w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Scan Barcode or Search SKU / Product Name..."
              className="w-full text-sm focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {CATALOG.map((prod) => (
              <div
                key={prod.id}
                onClick={() => addToCart(prod)}
                className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs hover:border-emerald-500 hover:shadow-md transition cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                    {prod.sku}
                  </span>
                  <h4 className="font-bold text-sm text-slate-900 mt-1">{prod.name}</h4>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-base font-extrabold text-slate-900">
                    ${(prod.price * discountMultiplier).toFixed(2)}
                  </span>
                  <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                    {prod.stock} in stock
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Active Register Cart & Checkout */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <h3 className="font-bold text-slate-900 text-sm">Active Order Register</h3>
              <span className="text-xs font-mono font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
                Register #01 (HQ)
              </span>
            </div>

            {/* Cart Items */}
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between"
                >
                  <div className="truncate mr-2">
                    <h5 className="font-bold text-xs text-slate-900 truncate">{item.name}</h5>
                    <span className="text-[10px] text-slate-500">
                      ${(item.price * discountMultiplier).toFixed(2)} each
                    </span>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => updateQty(item.id, -1)}
                      className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-slate-800 w-4 text-center">{item.qty}</span>
                    <button
                      onClick={() => updateQty(item.id, 1)}
                      className="w-6 h-6 rounded bg-white border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-slate-400 hover:text-red-500 ml-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Summary & Checkout Button */}
          <div className="mt-6 pt-4 border-t border-slate-100 space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Subtotal:</span>
              <span className="font-semibold text-slate-800">${subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Estimated Tax (8%):</span>
              <span className="font-semibold text-slate-800">${tax.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-100">
              <span>Total Due:</span>
              <span className="text-emerald-600">${total.toFixed(2)}</span>
            </div>

            {checkoutComplete ? (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-xs font-bold text-emerald-800 flex items-center justify-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Invoice & Receipt #INV-9281 Dispatched!</span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  onClick={() => setCheckoutComplete(true)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center space-x-1 shadow-sm transition"
                >
                  <Banknote className="w-4 h-4" />
                  <span>Cash Payment</span>
                </button>
                <button
                  onClick={() => setCheckoutComplete(true)}
                  className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-blue-600 text-white font-bold text-xs flex items-center justify-center space-x-1 shadow-sm transition"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Card / UPI</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
