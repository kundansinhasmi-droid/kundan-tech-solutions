import {
  collection,
  deleteDoc,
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
import { Category, Product } from '../types';
import { generateId } from '../utils/format';
import { sanitizeText } from '../utils/validation';

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

export async function getStoreCategories(storeId: string): Promise<Category[]> {
  try {
    const q = query(collection(db, 'categories'), where('storeId', '==', storeId));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `categories?storeId=${storeId}`);
  }
}

export function subscribeStoreCategories(
  storeId: string,
  onChange: (categories: Category[]) => void
): () => void {
  const q = query(collection(db, 'categories'), where('storeId', '==', storeId));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as Category)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onChange(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `categories?storeId=${storeId}`);
    }
  );
}

export async function createCategory(params: {
  storeId: string;
  storeOwnerId: string;
  categoryName: string;
  imageUrl?: string;
  sortOrder?: number;
}): Promise<Category> {
  const categoryId = generateId('cat');
  const payload = {
    categoryId,
    storeId: params.storeId,
    storeOwnerId: params.storeOwnerId,
    categoryName: sanitizeText(params.categoryName, 60),
    imageUrl: sanitizeText(params.imageUrl || '', 1000),
    sortOrder: Number.isFinite(params.sortOrder) ? Number(params.sortOrder) : 0,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'categories', categoryId), payload);
    return { ...payload, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `categories/${categoryId}`);
  }
}

export async function updateCategory(
  categoryId: string,
  updates: { categoryName: string; imageUrl?: string; sortOrder?: number }
): Promise<void> {
  try {
    await updateDoc(doc(db, 'categories', categoryId), {
      categoryName: sanitizeText(updates.categoryName, 60),
      imageUrl: sanitizeText(updates.imageUrl || '', 1000),
      sortOrder: Number.isFinite(updates.sortOrder) ? Number(updates.sortOrder) : 0,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `categories/${categoryId}`);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------

export async function getPublicAvailableProducts(limitCount = 24): Promise<Product[]> {
  try {
    const q = query(collection(db, 'products'), where('isAvailable', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product).slice(0, limitCount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function getStoreAvailableProducts(storeId: string): Promise<Product[]> {
  try {
    const q = query(
      collection(db, 'products'),
      where('storeId', '==', storeId),
      where('isAvailable', '==', true)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `products?storeId=${storeId}`);
  }
}

export function subscribeOwnerProducts(
  storeId: string,
  storeOwnerId: string,
  onChange: (products: Product[]) => void
): () => void {
  const q = query(
    collection(db, 'products'),
    where('storeId', '==', storeId),
    where('storeOwnerId', '==', storeOwnerId)
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => d.data() as Product));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `products?storeId=${storeId}`);
    }
  );
}

export async function createProduct(params: {
  storeId: string;
  storeOwnerId: string;
  name: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  discountPrice: number;
  images: string[];
  stock: number;
  isAvailable: boolean;
  isFeatured: boolean;
  isDemo?: boolean;
}): Promise<Product> {
  const productId = generateId('prod');
  const cleanImages = params.images
    .map((u) => sanitizeText(u, 1000))
    .filter(Boolean)
    .slice(0, 5);

  const payload = {
    productId,
    storeId: params.storeId,
    storeOwnerId: params.storeOwnerId,
    name: sanitizeText(params.name, 120),
    description: sanitizeText(params.description, 1500),
    categoryId: params.categoryId,
    categoryName: sanitizeText(params.categoryName, 60),
    price: Number(params.price),
    discountPrice: Number(params.discountPrice || 0),
    images: cleanImages,
    stock: Number(params.stock),
    isAvailable: Boolean(params.isAvailable),
    isFeatured: Boolean(params.isFeatured),
    isDemo: Boolean(params.isDemo),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'products', productId), payload);
    return { ...payload, createdAt: null, updatedAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${productId}`);
  }
}

export async function updateProduct(
  productId: string,
  updates: {
    name: string;
    description: string;
    categoryId: string;
    categoryName: string;
    price: number;
    discountPrice: number;
    images: string[];
    stock: number;
    isAvailable: boolean;
    isFeatured: boolean;
  }
): Promise<void> {
  const cleanImages = updates.images
    .map((u) => sanitizeText(u, 1000))
    .filter(Boolean)
    .slice(0, 5);

  try {
    await updateDoc(doc(db, 'products', productId), {
      name: sanitizeText(updates.name, 120),
      description: sanitizeText(updates.description, 1500),
      categoryId: updates.categoryId,
      categoryName: sanitizeText(updates.categoryName, 60),
      price: Number(updates.price),
      discountPrice: Number(updates.discountPrice || 0),
      images: cleanImages,
      stock: Number(updates.stock),
      isAvailable: Boolean(updates.isAvailable),
      isFeatured: Boolean(updates.isFeatured),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}
