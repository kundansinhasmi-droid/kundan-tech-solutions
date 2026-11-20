import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  CustomerRecord,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from '../types';
import { generateId, generateOrderNumber } from '../utils/format';
import { sanitizeText } from '../utils/validation';

export async function placeOrder(params: {
  storeId: string;
  storeName: string;
  storeOwnerId: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  orderNotes: string;
  items: OrderItem[];
  paymentMethod: PaymentMethod;
}): Promise<{ orderId: string; orderNumber: string; total: number }> {
  const orderId = generateId('ord');
  const orderNumber = generateOrderNumber();

  const sanitizedItems = params.items.slice(0, 50).map((item) => ({
    productId: item.productId,
    name: sanitizeText(item.name, 120),
    price: Number(item.price),
    quantity: Math.max(1, Math.floor(Number(item.quantity))),
    imageUrl: sanitizeText(item.imageUrl || '', 1000),
  }));

  const subtotal = sanitizedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const total = subtotal;

  const orderPayload = {
    orderId,
    orderNumber,
    storeId: params.storeId,
    storeName: sanitizeText(params.storeName, 100),
    storeOwnerId: params.storeOwnerId,
    customerId: params.customerId,
    customerName: sanitizeText(params.customerName, 100),
    phone: sanitizeText(params.phone, 20),
    deliveryAddress: sanitizeText(params.deliveryAddress, 400),
    orderNotes: sanitizeText(params.orderNotes || '', 500),
    items: sanitizedItems,
    subtotal,
    total,
    paymentMethod: params.paymentMethod,
    paymentStatus: PaymentStatus.PENDING,
    orderStatus: OrderStatus.PENDING,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), orderPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `orders/${orderId}`);
  }

  // Upsert store-scoped customer directory entry cleanly using list query
  const customerDocId = `${params.storeId}_${params.customerId}`;
  try {
    const existingCustomerQuery = query(
      collection(db, 'customers'),
      where('uid', '==', params.customerId),
      where('storeId', '==', params.storeId)
    );
    const snap = await getDocs(existingCustomerQuery);
    if (snap.empty) {
      await setDoc(doc(db, 'customers', customerDocId), {
        customerId: customerDocId,
        storeId: params.storeId,
        storeOwnerId: params.storeOwnerId,
        uid: params.customerId,
        fullName: sanitizeText(params.customerName, 100),
        phone: sanitizeText(params.phone, 20),
        email: sanitizeText(params.customerEmail || 'customer@local.in', 150),
        totalOrders: 1,
        totalSpent: total,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingDoc = snap.docs[0];
      const prev = existingDoc.data() as CustomerRecord;
      await updateDoc(doc(db, 'customers', existingDoc.id), {
        fullName: sanitizeText(params.customerName, 100),
        phone: sanitizeText(params.phone, 20),
        email: sanitizeText(params.customerEmail || prev.email, 150),
        totalOrders: (prev.totalOrders || 0) + 1,
        totalSpent: (prev.totalSpent || 0) + total,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Customer directory sync is secondary; order itself is persisted
  }

  return { orderId, orderNumber, total };
}

export function subscribeCustomerOrders(
  customerId: string,
  onChange: (orders: Order[]) => void
): () => void {
  const q = query(collection(db, 'orders'), where('customerId', '==', customerId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      onChange(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `orders?customerId=${customerId}`);
    }
  );
}

export function subscribeStoreOrders(
  storeId: string,
  storeOwnerId: string,
  onChange: (orders: Order[]) => void
): () => void {
  const q = query(
    collection(db, 'orders'),
    where('storeId', '==', storeId),
    where('storeOwnerId', '==', storeOwnerId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as Order)
        .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      onChange(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `orders?storeId=${storeId}`);
    }
  );
}

export function subscribeStoreCustomers(
  storeId: string,
  storeOwnerId: string,
  onChange: (customers: CustomerRecord[]) => void
): () => void {
  const q = query(
    collection(db, 'customers'),
    where('storeId', '==', storeId),
    where('storeOwnerId', '==', storeOwnerId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as CustomerRecord)
        .sort((a, b) => (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0));
      onChange(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `customers?storeId=${storeId}`);
    }
  );
}

export async function updateOrderStatusByOwner(
  orderId: string,
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus,
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function cancelPendingOrderByCustomer(orderId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: OrderStatus.CANCELLED,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function submitContactInquiry(params: {
  name: string;
  phone: string;
  businessName: string;
  city: string;
  message: string;
}): Promise<void> {
  const inquiryId = generateId('inq');
  try {
    await setDoc(doc(db, 'contactInquiries', inquiryId), {
      inquiryId,
      name: sanitizeText(params.name, 100),
      phone: sanitizeText(params.phone, 20),
      businessName: sanitizeText(params.businessName || '', 120),
      city: sanitizeText(params.city || 'Sitamarhi, Bihar', 80),
      message: sanitizeText(params.message, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactInquiries/${inquiryId}`);
  }
}
