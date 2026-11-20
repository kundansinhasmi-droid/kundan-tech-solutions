import { useState } from 'react';
import { updateOrderStatusByOwner } from '../../services/orderService';
import { Order, OrderStatus, PaymentStatus } from '../../types';
import { formatINR, formatTimestamp } from '../../utils/format';

interface OrdersManagerProps {
  orders: Order[];
}

const ORDER_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.READY_FOR_PICKUP,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
  OrderStatus.CANCELLED,
];

export function OrdersManager({ orders }: OrdersManagerProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = orders.filter((o) => statusFilter === 'all' || o.orderStatus === statusFilter);

  const handleStatusChange = async (
    order: Order,
    nextOrderStatus: OrderStatus,
    nextPaymentStatus: PaymentStatus
  ) => {
    setError(null);
    setUpdatingId(order.orderId);
    try {
      await updateOrderStatusByOwner(order.orderId, nextOrderStatus, nextPaymentStatus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Incoming Orders</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Confirm customer orders, update fulfillment progress, and record payment collection.
        </p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 p-1 bg-slate-200/70 rounded-lg self-start">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          All ({orders.length})
        </button>
        {ORDER_STATUSES.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              statusFilter === st ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          No orders in this status.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const isTerminal =
              order.orderStatus === OrderStatus.DELIVERED ||
              order.orderStatus === OrderStatus.CANCELLED;

            return (
              <div
                key={order.orderId}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-900">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {order.paymentMethod === 'pay_at_store'
                          ? 'Pay at Store'
                          : 'Cash on Delivery'}
                      </span>
                    </div>
                    <p className="text-base font-bold text-slate-900 mt-1">
                      {order.customerName} · <span className="font-mono">{order.phone}</span>
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">{order.deliveryAddress}</p>
                    {order.orderNotes && (
                      <p className="text-xs text-blue-900 mt-1">Note: {order.orderNotes}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatINR(order.total)}
                    </span>

                    <select
                      disabled={isTerminal || updatingId === order.orderId}
                      value={order.orderStatus}
                      onChange={(e) => {
                        const nextStatus = e.target.value as OrderStatus;
                        const nextPayment =
                          nextStatus === OrderStatus.DELIVERED
                            ? PaymentStatus.PAID
                            : order.paymentStatus;
                        void handleStatusChange(order, nextStatus, nextPayment);
                      }}
                      className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg disabled:bg-slate-100"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <select
                      disabled={isTerminal || updatingId === order.orderId}
                      value={order.paymentStatus}
                      onChange={(e) =>
                        void handleStatusChange(
                          order,
                          order.orderStatus,
                          e.target.value as PaymentStatus
                        )
                      }
                      className="px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg disabled:bg-slate-100"
                    >
                      <option value={PaymentStatus.PENDING}>Payment: Pending</option>
                      <option value={PaymentStatus.PAID}>Payment: Paid</option>
                      <option value={PaymentStatus.REFUNDED}>Payment: Refunded</option>
                    </select>
                  </div>
                </div>

                <ul className="divide-y divide-slate-100 text-xs">
                  {order.items.map((item, idx) => (
                    <li key={item.productId + idx} className="py-1.5 flex justify-between">
                      <span className="text-slate-700">
                        {item.name} × <span className="tabular-nums">{item.quantity}</span>
                      </span>
                      <span className="font-medium text-slate-900 tabular-nums">
                        {formatINR(item.price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
