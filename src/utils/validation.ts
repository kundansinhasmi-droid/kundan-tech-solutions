// Validation helpers synchronized verbatim with firebase-blueprint.json bounds & patterns

const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const SLUG_PATTERN = /^[a-z0-9-]+$/;

export function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isValidIdFormat(id: string): boolean {
  return id.length >= 1 && id.length <= 128 && ID_PATTERN.test(id);
}

export function isValidSlugFormat(slug: string): boolean {
  return slug.length >= 2 && slug.length <= 80 && SLUG_PATTERN.test(slug);
}

export function validateStoreInput(input: {
  storeName: string;
  slug: string;
  category: string;
  address: string;
  city: string;
  phone: string;
}): string | null {
  if (input.storeName.trim().length < 2 || input.storeName.trim().length > 100) {
    return 'Store name must be between 2 and 100 characters.';
  }
  if (!isValidSlugFormat(input.slug.trim())) {
    return 'Store URL slug must be 2-80 lowercase letters, numbers, or hyphens.';
  }
  if (input.category.trim().length < 2 || input.category.trim().length > 60) {
    return 'Business category must be between 2 and 60 characters.';
  }
  if (input.address.trim().length < 2 || input.address.trim().length > 300) {
    return 'Store address must be between 2 and 300 characters.';
  }
  if (input.city.trim().length < 2 || input.city.trim().length > 80) {
    return 'City must be between 2 and 80 characters.';
  }
  if (input.phone.trim().length < 5 || input.phone.trim().length > 20) {
    return 'Please enter a valid contact phone number.';
  }
  return null;
}

export function validateProductInput(input: {
  name: string;
  categoryId: string;
  price: number;
  discountPrice: number;
  stock: number;
}): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > 120) {
    return 'Product name must be between 2 and 120 characters.';
  }
  if (!input.categoryId) {
    return 'Please select a product category.';
  }
  if (!Number.isFinite(input.price) || input.price <= 0 || input.price > 10000000) {
    return 'Price must be greater than ₹0.';
  }
  if (
    !Number.isFinite(input.discountPrice) ||
    input.discountPrice < 0 ||
    input.discountPrice > input.price
  ) {
    return 'Discount price must be 0 or less than or equal to the regular price.';
  }
  if (!Number.isFinite(input.stock) || input.stock < 0 || input.stock > 1000000) {
    return 'Stock quantity must be 0 or greater.';
  }
  return null;
}

export function validateOrderInput(input: {
  customerName: string;
  phone: string;
  deliveryAddress: string;
}): string | null {
  if (input.customerName.trim().length < 2 || input.customerName.trim().length > 100) {
    return 'Full name must be between 2 and 100 characters.';
  }
  if (input.phone.trim().length < 6 || input.phone.trim().length > 20) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  if (input.deliveryAddress.trim().length < 5 || input.deliveryAddress.trim().length > 400) {
    return 'Please provide a complete delivery address (at least 5 characters).';
  }
  return null;
}
