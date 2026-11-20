import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { signInWithGoogle } from '../services/authService';
import { placeOrder } from '../services/orderService';
import { PaymentMethod, UserRole } from '../types';
import { formatINR, getEffectivePrice } from '../utils/format';
import { validateOrderInput } from '../utils/validation';
import { SmartImage } from './StoreVisuals';

export function CartDrawer() {
  const { firebaseUser, profile, refreshProfile } = useAuth();
  const {
    store,
    items,
    subtotal,
    total,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.COD);
  const [submitting, setSubmitting] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    orderNumber: string;
    total: number;
    storeName: string;
  } | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.fullName || '');
      setPhone((prev) => prev || profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    if (store) {
      if (store.acceptsCod) {
        setPaymentMethod(PaymentMethod.COD);
      } else if (store.acceptsPayAtStore) {
        setPaymentMethod(PaymentMethod.PAY_AT_STORE);
      }
    }
  }, [store]);

  if (!isDrawerOpen) return null;

  const handleQuickGoogleSignIn = async () => {
    setError(null);
    setAuthBusy(true);
    try {
      await signInWithGoogle(UserRole.CUSTOMER);
      await refreshProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!firebaseUser) {
      setError('Please sign in first to submit and track your order.');
      return;
    }
    if (!store || items.length === 0) {
      setError('Your cart is empty.');
      return;
    }

    const validationError = validateOrderInput({
      customerName,
      phone,
      deliveryAddress,
    });
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const orderItems = items.map((item) => ({
        productId: item.product.productId,
        name: item.product.name,
        price: getEffectivePrice(item.product.price, item.product.discountPrice),
        quantity: item.quantity,
        imageUrl: item.product.images[0] || '',
      }));

      const res = await placeOrder({
        storeId: store.storeId,
        storeName: store.storeName,
        storeOwnerId: store.storeOwnerId,
        customerId: firebaseUser.uid,
        customerEmail: firebaseUser.email || profile?.email || 'customer@local.in',
        customerName: customerName.trim(),
        phone: phone.trim(),
        deliveryAddress: deliveryAddress.trim(),
        orderNotes: orderNotes.trim(),
        items: orderItems,
        paymentMethod,
      });

      setReceipt({
        orderNumber: res.orderNumber,
        total: res.total,
        storeName: store.storeName,
      });
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setReceipt(null);
    setError(null);
    closeDrawer();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white h-full flex flex-col border-l border-slate-200 shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Your Shopping Bag</h2>
            {store && !receipt && (
              <p className="text-xs text-slate-500 mt-0.5 truncate max-w-[260px]">
                Ordering from {store.storeName}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close shopping bag"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {receipt ? (
            <div className="py-8 text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <p className="text-xs font-mono text-slate-500 uppercase tracking-wider">
                Order Request Submitted
              </p>
              <h3 className="text-xl font-bold text-slate-900 mt-1">
                Order {receipt.orderNumber}
              </h3>
              <p className="text-sm text-slate-600 mt-2">
                Your order from <span className="font-medium text-slate-900">{receipt.storeName}</span>{' '}
                is now <span className="font-medium text-slate-900">Pending</span> confirmation.
              </p>
              <div className="mt-6 p-4 bg-slate-50 border border-slate-200 rounded-xl text-left space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Payable</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatINR(receipt.total)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Payment Mode</span>
                  <span className="font-medium text-slate-900">
                    {paymentMethod === PaymentMethod.PAY_AT_STORE
                      ? 'Pay at Store'
                      : 'Cash on Delivery'}
                  </span>
                </div>
              </div>
              <div className="mt-6 flex flex-col gap-2">
                <Link
                  to="/orders"
                  onClick={handleClose}
                  className="w-full py-2.5 px-4 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-blue-900 transition-colors"
                >
                  Track My Order
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full py-2.5 px-4 border border-slate-300 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Continue Browsing
                </button>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">Your bag is empty</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-xs mx-auto">
                Add items from a local store catalog to place a Cash on Delivery or Pay-at-Store order.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <ul className="divide-y divide-slate-200">
                {items.map((item) => {
                  const unitPrice = getEffectivePrice(
                    item.product.price,
                    item.product.discountPrice
                  );
                  return (
                    <li key={item.product.productId} className="py-4 first:pt-0 flex gap-3">
                      <SmartImage
                        src={item.product.images[0]}
                        alt={item.product.name}
                        category={item.product.categoryName}
                        className="w-16 h-16 rounded-lg object-cover shrink-0 border border-slate-200"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {formatINR(unitPrice)} each
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                updateQuantity(item.product.productId, item.quantity - 1)
                              }
                              className="p-1.5 text-slate-600 hover:text-slate-900"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-medium tabular-nums text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                updateQuantity(item.product.productId, item.quantity + 1)
                              }
                              className="p-1.5 text-slate-600 hover:text-slate-900"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold text-slate-900 tabular-nums">
                              {formatINR(unitPrice * item.quantity)}
                            </span>
                            <button
                              type="button"
                              aria-label="Remove item"
                              onClick={() => removeItem(item.product.productId)}
                              className="text-slate-400 hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery / Pickup</span>
                  <span className="text-emerald-700 font-medium">Coordinated by Store</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-base">
                  <span>Total</span>
                  <span className="tabular-nums">{formatINR(total)}</span>
                </div>
              </div>

              {!firebaseUser ? (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-3">
                  <p className="text-sm font-semibold text-slate-900">
                    Sign in to submit your order
                  </p>
                  <p className="text-xs text-slate-600">
                    Signing in protects your order history and lets you track status updates from the store.
                  </p>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleQuickGoogleSignIn()}
                      className="w-full py-2.5 px-4 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-blue-900 disabled:opacity-50 transition-colors"
                    >
                      {authBusy ? 'Signing in...' : 'Continue with Google'}
                    </button>
                    <Link
                      to="/login"
                      onClick={closeDrawer}
                      className="w-full text-center py-2 px-4 border border-slate-300 bg-white text-slate-800 text-sm font-medium rounded-lg hover:bg-slate-50"
                    >
                      Sign In with Email
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handlePlaceOrder} className="space-y-4">
                  <h3 className="text-sm font-bold text-slate-900">Delivery &amp; Order Details</h3>

                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                      {error}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={20}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 98350 12345"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Delivery Address / Pickup Landmark *
                    </label>
                    <textarea
                      required
                      rows={2}
                      maxLength={400}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House/Ward no, Mohalla, Sitamarhi, PIN"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Order Notes (Size, Color, Timing)
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Optional note for the shopkeeper"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Payment Method
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {store?.acceptsCod !== false && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod(PaymentMethod.COD)}
                          className={`py-2 px-3 text-xs font-medium rounded-lg border text-left transition-colors ${
                            paymentMethod === PaymentMethod.COD
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          Cash on Delivery
                        </button>
                      )}
                      {store?.acceptsPayAtStore && (
                        <button
                          type="button"
                          onClick={() => setPaymentMethod(PaymentMethod.PAY_AT_STORE)}
                          className={`py-2 px-3 text-xs font-medium rounded-lg border text-left transition-colors ${
                            paymentMethod === PaymentMethod.PAY_AT_STORE
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          Pay at Store Pickup
                        </button>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 px-4 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 transition-colors"
                  >
                    {submitting ? 'Submitting Order...' : `Submit Order (${formatINR(total)})`}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
