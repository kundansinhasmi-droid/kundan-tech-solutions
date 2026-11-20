import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { cancelPendingOrderByCustomer, subscribeCustomerOrders } from '../services/orderService';
import { Order, OrderStatus } from '../types';
import { formatINR, formatTimestamp } from '../utils/format';

export function CustomerOrdersPage() {
  const { firebaseUser, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!firebaseUser) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsub = subscribeCustomerOrders(firebaseUser.uid, (list) => {
      setOrders(list);
      setLoading(false);
    });
    return () => unsub();
  }, [firebaseUser, authLoading]);

  const handleConfirmCancel = async () => {
    if (!cancelOrderId) return;
    setCancelling(true);
    try {
      await cancelPendingOrderByCustomer(cancelOrderId);
    } finally {
      setCancelling(false);
      setCancelOrderId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            My Order History
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track live order status updates from local stores.
          </p>
        </div>

        {!authLoading && !firebaseUser ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">Sign in to view your orders</h2>
            <p className="text-sm text-slate-600 mt-1">
              Use the account you placed your order with to check status updates.
            </p>
            <Link
              to="/login"
              className="mt-5 inline-block px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900"
            >
              Sign In
            </Link>
          </div>
        ) : loading ? (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div key={i} className="h-36 bg-white border border-slate-200 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Package className="w-8 h-8 text-slate-400 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-900">No orders placed yet</h2>
            <p className="text-sm text-slate-500 mt-1">
              Browse active stores and submit an order to see it listed here.
            </p>
            <Link
              to="/"
              className="mt-5 inline-block px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-blue-900"
            >
              Explore Stores
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.orderId}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(order.createdAt)}</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900 mt-1">{order.storeName}</h2>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-900 border border-slate-200">
                      {order.orderStatus}
                    </span>
                    <span className="text-base font-bold text-slate-900 tabular-nums">
                      {formatINR(order.total)}
                    </span>
                  </div>
                </div>

                <ul className="divide-y divide-slate-100 text-sm">
                  {order.items.map((item, idx) => (
                    <li key={item.productId + idx} className="py-2 flex justify-between gap-4">
                      <span className="text-slate-700">
                        {item.name} × <span className="tabular-nums">{item.quantity}</span>
                      </span>
                      <span className="font-medium text-slate-900 tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
                  <div>
                    <span>Delivery: {order.deliveryAddress}</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    <span>
                      {order.paymentMethod === 'pay_at_store' ? 'Pay at Store' : 'Cash on Delivery'} (
                      {order.paymentStatus})
                    </span>
                  </div>
                  {order.orderStatus === OrderStatus.PENDING && (
                    <button
                      type="button"
                      onClick={() => setCancelOrderId(order.orderId)}
                      className="text-red-700 font-medium hover:underline self-start sm:self-auto"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer />

      <ConfirmDialog
        open={Boolean(cancelOrderId)}
        title="Cancel Pending Order"
        message="Are you sure you want to cancel this order request? This action cannot be undone."
        confirmLabel="Yes, Cancel Order"
        danger
        busy={cancelling}
        onConfirm={() => void handleConfirmCancel()}
        onCancel={() => setCancelOrderId(null)}
      />
    </div>
  );
}
