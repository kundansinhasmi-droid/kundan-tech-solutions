import {
  collection,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ContactInquiry,
  Order,
  Product,
  Store,
  StoreStatus,
  UserProfile,
  UserRole,
} from '../types';

export interface PlatformAdminData {
  users: UserProfile[];
  stores: Store[];
  products: Product[];
  orders: Order[];
  inquiries: ContactInquiry[];
}

export async function fetchPlatformAdminData(): Promise<PlatformAdminData> {
  try {
    const [usersSnap, storesSnap, productsSnap, ordersSnap, inquiriesSnap] = await Promise.all([
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'stores')),
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'orders')),
      getDocs(collection(db, 'contactInquiries')),
    ]);

    const sortByCreatedDesc = <T extends { createdAt?: { toMillis?: () => number } | null }>(
      items: T[]
    ) =>
      items.sort(
        (a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0)
      );

    return {
      users: sortByCreatedDesc(usersSnap.docs.map((d) => d.data() as UserProfile)),
      stores: sortByCreatedDesc(storesSnap.docs.map((d) => d.data() as Store)),
      products: sortByCreatedDesc(productsSnap.docs.map((d) => d.data() as Product)),
      orders: sortByCreatedDesc(ordersSnap.docs.map((d) => d.data() as Order)),
      inquiries: sortByCreatedDesc(inquiriesSnap.docs.map((d) => d.data() as ContactInquiry)),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin/platform-overview');
  }
}

export async function adminUpdateStoreStatus(storeId: string, status: StoreStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'stores', storeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}`);
  }
}

export async function adminUpdateUserAccount(
  uid: string,
  updates: { role?: UserRole; isActive?: boolean }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}
