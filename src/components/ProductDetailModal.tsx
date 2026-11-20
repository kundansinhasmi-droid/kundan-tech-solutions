import { useState } from 'react';
import { Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { Product } from '../types';
import { formatINR, getDiscountPercent, getEffectivePrice } from '../utils/format';
import { SmartImage } from './StoreVisuals';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const effectivePrice = getEffectivePrice(product.price, product.discountPrice);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const inStock = product.isAvailable && product.stock > 0;
  const activeImg = product.images[selectedIdx] || product.images[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 p-2 bg-white/90 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
          {/* Left: Gallery */}
          <div className="space-y-3">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-50">
              <SmartImage
                src={activeImg}
                alt={product.name}
                category={product.categoryName}
                className="w-full h-full object-cover"
              />
            </div>
            {product.images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto">
                {product.images.map((url, idx) => (
                  <button
                    key={url + idx}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border shrink-0 ${
                      selectedIdx === idx ? 'border-slate-900 ring-2 ring-slate-900/20' : 'border-slate-200'
                    }`}
                  >
                    <SmartImage
                      src={url}
                      alt={`${product.name} ${idx + 1}`}
                      category={product.categoryName}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase Module */}
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>{product.categoryName}</span>
                <span aria-hidden="true">·</span>
                <span>{inStock ? `${product.stock} in stock` : 'Out of stock'}</span>
                {product.isDemo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Demo Item</span>
                  </>
                )}
              </div>

              <h2 className="text-2xl font-bold text-slate-900 mt-2">{product.name}</h2>

              <div className="flex items-baseline gap-3 mt-4 tabular-nums">
                <span className="text-2xl font-bold text-slate-900">
                  {formatINR(effectivePrice)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-base text-slate-400 line-through">
                      {formatINR(product.price)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700">
                      Save {discountPct}%
                    </span>
                  </>
                )}
              </div>

              <p className="text-sm text-slate-600 leading-relaxed mt-4 whitespace-pre-line">
                {product.description || 'Quality retail product available for local delivery and store pickup.'}
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-200 space-y-4">
              {inStock && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-700">Quantity</span>
                  <div className="inline-flex items-center border border-slate-300 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="p-2 text-slate-600 hover:text-slate-900"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="px-4 text-sm font-semibold tabular-nums text-slate-900">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                      className="p-2 text-slate-600 hover:text-slate-900"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={!inStock}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="w-full py-3 px-5 inline-flex items-center justify-center gap-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                {inStock ? 'Add to Shopping Bag' : 'Currently Out of Stock'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
