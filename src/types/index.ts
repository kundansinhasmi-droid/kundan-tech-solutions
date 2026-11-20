import { Timestamp } from 'firebase/firestore';

export enum UserRole {
  SUPER_ADMIN = 'super_admin',
  STORE_OWNER = 'store_owner',
  CUSTOMER = 'customer',
}

export enum StoreStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  PENDING = 'pending',
}

export enum OrderStatus {
  PENDING = 'Pending',
  CONFIRMED = 'Confirmed',
  PROCESSING = 'Processing',
  READY_FOR_PICKUP = 'Ready for Pickup',
  SHIPPED = 'Shipped',
  DELIVERED = 'Delivered',
  CANCELLED = 'Cancelled',
}

export enum PaymentMethod {
  COD = 'cod',
  PAY_AT_STORE = 'pay_at_store',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  REFUNDED = 'refunded',
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Store {
  storeId: string;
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
  status: StoreStatus;
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Category {
  categoryId: string;
  storeId: string;
  storeOwnerId: string;
  categoryName: string;
  imageUrl: string;
  sortOrder: number;
  createdAt?: Timestamp | null;
}

export interface Product {
  productId: string;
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
  isDemo: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Order {
  orderId: string;
  orderNumber: string;
  storeId: string;
  storeName: string;
  storeOwnerId: string;
  customerId: string;
  customerName: string;
  phone: string;
  deliveryAddress: string;
  orderNotes: string;
  items: OrderItem[];
  subtotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomerRecord {
  customerId: string;
  storeId: string;
  storeOwnerId: string;
  uid: string;
  fullName: string;
  phone: string;
  email: string;
  totalOrders: number;
  totalSpent: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ContactInquiry {
  inquiryId: string;
  name: string;
  phone: string;
  businessName: string;
  city: string;
  message: string;
  createdAt?: Timestamp | null;
}
