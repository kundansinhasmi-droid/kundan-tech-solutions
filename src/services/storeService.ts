import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Store, StoreStatus } from '../types';
import { generateId, slugify } from '../utils/format';
import { sanitizeText } from '../utils/validation';

export async function isSlugAvailable(slug: string, currentStoreId?: string): Promise<boolean> {
  const cleanSlug = slugify(slug);
  if (!cleanSlug || cleanSlug.length < 2) return false;
  try {
    const slugDoc = await getDoc(doc(db, 'storeSlugs', cleanSlug));
    if (!slugDoc.exists()) return true;
    const data = slugDoc.data() as { storeId: string };
    return Boolean(currentStoreId && data.storeId === currentStoreId);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `storeSlugs/${cleanSlug}`);
  }
}

export async function createStore(params: {
  ownerId: string;
  storeName: string;
  slug: string;
  description: string;
  category: string;
  logoUrl: string;
  bannerUrl: string;
  address: string;
  city: string;
  phone: string;
  businessHours: string;
  acceptsCod: boolean;
  acceptsPayAtStore: boolean;
  isDemo?: boolean;
}): Promise<Store> {
  const storeId = generateId('store');
  const cleanSlug = slugify(params.slug || params.storeName);

  const available = await isSlugAvailable(cleanSlug);
  if (!available) {
    throw new Error(`Store URL "/store/${cleanSlug}" is already taken. Please choose another slug.`);
  }

  const batch = writeBatch(db);
  const storeRef = doc(db, 'stores', storeId);
  const slugRef = doc(db, 'storeSlugs', cleanSlug);

  const storePayload = {
    storeId,
    ownerId: params.ownerId,
    storeName: sanitizeText(params.storeName, 100),
    slug: cleanSlug,
    description: sanitizeText(params.description, 1000),
    category: sanitizeText(params.category, 60),
    logoUrl: sanitizeText(params.logoUrl, 1000),
    bannerUrl: sanitizeText(params.bannerUrl, 1000),
    address: sanitizeText(params.address, 300),
    city: sanitizeText(params.city, 80),
    phone: sanitizeText(params.phone, 20),
    businessHours: sanitizeText(params.businessHours, 150),
    acceptsCod: Boolean(params.acceptsCod),
    acceptsPayAtStore: Boolean(params.acceptsPayAtStore),
    status: StoreStatus.ACTIVE,
    isDemo: Boolean(params.isDemo),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  batch.set(storeRef, storePayload);
  batch.set(slugRef, {
    slug: cleanSlug,
    storeId,
    ownerId: params.ownerId,
    createdAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    const createdSnap = await getDoc(storeRef);
    return createdSnap.data() as Store;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `stores/${storeId}`);
  }
}

export async function updateStore(
  storeId: string,
  ownerId: string,
  previousSlug: string,
  updates: {
    storeName: string;
    slug: string;
    description: string;
    category: string;
    logoUrl: string;
    bannerUrl: string;
    address: string;
    city: string;
    phone: string;
    businessHours: string;
    acceptsCod: boolean;
    acceptsPayAtStore: boolean;
  }
): Promise<void> {
  const cleanNewSlug = slugify(updates.slug);
  const slugChanged = cleanNewSlug !== previousSlug;

  if (slugChanged) {
    const available = await isSlugAvailable(cleanNewSlug, storeId);
    if (!available) {
      throw new Error(`Store URL "/store/${cleanNewSlug}" is already in use.`);
    }
  }

  const batch = writeBatch(db);
  const storeRef = doc(db, 'stores', storeId);

  batch.update(storeRef, {
    storeName: sanitizeText(updates.storeName, 100),
    slug: cleanNewSlug,
    description: sanitizeText(updates.description, 1000),
    category: sanitizeText(updates.category, 60),
    logoUrl: sanitizeText(updates.logoUrl, 1000),
    bannerUrl: sanitizeText(updates.bannerUrl, 1000),
    address: sanitizeText(updates.address, 300),
    city: sanitizeText(updates.city, 80),
    phone: sanitizeText(updates.phone, 20),
    businessHours: sanitizeText(updates.businessHours, 150),
    acceptsCod: Boolean(updates.acceptsCod),
    acceptsPayAtStore: Boolean(updates.acceptsPayAtStore),
    updatedAt: serverTimestamp(),
  });

  if (slugChanged) {
    batch.set(doc(db, 'storeSlugs', cleanNewSlug), {
      slug: cleanNewSlug,
      storeId,
      ownerId,
      createdAt: serverTimestamp(),
    });
    if (previousSlug) {
      batch.delete(doc(db, 'storeSlugs', previousSlug));
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}`);
  }
}

export async function getActiveStores(): Promise<Store[]> {
  try {
    const q = query(collection(db, 'stores'), where('status', '==', StoreStatus.ACTIVE));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Store);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'stores');
  }
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const cleanSlug = slugify(slug);
  if (!cleanSlug) return null;
  try {
    const slugSnap = await getDoc(doc(db, 'storeSlugs', cleanSlug));
    if (slugSnap.exists()) {
      const { storeId } = slugSnap.data() as { storeId: string };
      const storeSnap = await getDoc(doc(db, 'stores', storeId));
      if (storeSnap.exists()) {
        return storeSnap.data() as Store;
      }
    }
    const q = query(
      collection(db, 'stores'),
      where('slug', '==', cleanSlug),
      where('status', '==', StoreStatus.ACTIVE)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as Store;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `stores/slug/${cleanSlug}`);
  }
}

export async function getStoreByOwner(ownerId: string): Promise<Store | null> {
  try {
    const q = query(collection(db, 'stores'), where('ownerId', '==', ownerId));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return snap.docs[0].data() as Store;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `stores?ownerId=${ownerId}`);
  }
}

export function subscribeOwnerStore(
  ownerId: string,
  onChange: (store: Store | null) => void
): () => void {
  const q = query(collection(db, 'stores'), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.empty ? null : (snap.docs[0].data() as Store));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `stores?ownerId=${ownerId}`);
    }
  );
}

export async function setStoreStatusAdmin(storeId: string, status: StoreStatus): Promise<void> {
  try {
    await updateDoc(doc(db, 'stores', storeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `stores/${storeId}`);
  }
}
