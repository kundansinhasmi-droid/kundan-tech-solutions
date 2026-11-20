import React, { useState } from 'react';
import { Edit2, Plus, RefreshCw, Search, Trash2, Upload, X } from 'lucide-react';
import { createProduct, deleteProduct, updateProduct } from '../../services/catalogService';
import { uploadImageToCloudinary } from '../../services/cloudinaryService';
import { Category, Product, Store } from '../../types';
import { formatINR } from '../../utils/format';
import { validateProductInput } from '../../utils/validation';
import { ConfirmDialog } from '../ConfirmDialog';
import { SmartImage } from '../StoreVisuals';

interface ProductsManagerProps {
  store: Store;
  categories: Category[];
  products: Product[];
  onGoToCategories: () => void;
}

export function ProductsManager({
  store,
  categories,
  products,
  onGoToCategories,
}: ProductsManagerProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('0');
  const [stock, setStock] = useState('10');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [uploadPct, setUploadPct] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openAddModal = () => {
    setEditingProduct(null);
    setName('');
    setDescription('');
    setCategoryId(categories[0]?.categoryId || '');
    setPrice('');
    setDiscountPrice('0');
    setStock('10');
    setImages([]);
    setImageUrlInput('');
    setIsAvailable(true);
    setIsFeatured(false);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description);
    setCategoryId(product.categoryId);
    setPrice(String(product.price));
    setDiscountPrice(String(product.discountPrice || 0));
    setStock(String(product.stock));
    setImages(product.images || []);
    setImageUrlInput('');
    setIsAvailable(product.isAvailable);
    setIsFeatured(product.isFeatured);
    setError(null);
    setModalOpen(true);
  };

  const handleUploadImage = async (file: File, replaceIdx?: number) => {
    if (replaceIdx === undefined && images.length >= 5) {
      setError('Maximum 5 images per product.');
      return;
    }
    setError(null);
    setUploading(true);
    setReplacingIndex(replaceIdx ?? null);
    setUploadPct(0);
    try {
      const url = await uploadImageToCloudinary({
        file,
        folderType: 'products',
        storeId: store.storeId,
        onProgress: setUploadPct,
      });
      if (replaceIdx !== undefined) {
        setImages((prev) => prev.map((item, idx) => (idx === replaceIdx ? url : item)));
      } else {
        setImages((prev) => [...prev, url].slice(0, 5));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      setReplacingIndex(null);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= 5) {
      setError('Maximum 5 images per product.');
      return;
    }
    setImages((prev) => [...prev, trimmed].slice(0, 5));
    setImageUrlInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price);
    const parsedDiscount = Number(discountPrice || 0);
    const parsedStock = Number(stock || 0);

    const validationErr = validateProductInput({
      name,
      categoryId,
      price: parsedPrice,
      discountPrice: parsedDiscount,
      stock: parsedStock,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }

    const matchedCat = categories.find((c) => c.categoryId === categoryId);
    const categoryName = matchedCat?.categoryName || 'General';

    setSaving(true);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.productId, {
          name,
          description,
          categoryId,
          categoryName,
          price: parsedPrice,
          discountPrice: parsedDiscount,
          images,
          stock: parsedStock,
          isAvailable,
          isFeatured,
        });
      } else {
        await createProduct({
          storeId: store.storeId,
          storeOwnerId: store.ownerId,
          name,
          description,
          categoryId,
          categoryName,
          price: parsedPrice,
          discountPrice: parsedDiscount,
          images,
          stock: parsedStock,
          isAvailable,
          isFeatured,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteTarget.productId);
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const filtered = products.filter((p) => {
    const q = search.trim().toLowerCase();
    return (
      !q || p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Product Catalog</h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Add garments, sarees, and retail items with live INR pricing and stock tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          disabled={categories.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {categories.length === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-amber-900">
          <span>Create at least one product category before adding products.</span>
          <button
            type="button"
            onClick={onGoToCategories}
            className="px-3 py-1.5 bg-amber-900 text-white text-xs font-semibold rounded-lg self-start sm:self-auto"
          >
            Create Category
          </button>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="relative w-full max-w-xs">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
          <span className="text-xs text-slate-500 tabular-nums shrink-0">
            {filtered.length} products
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-slate-900">No products in your catalog yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Add your first product to make it visible on your storefront.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((product) => (
                  <tr key={product.productId} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={product.images[0]}
                          alt={product.name}
                          category={product.categoryName}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-[220px]">
                            {product.name}
                          </p>
                          {product.isFeatured && (
                            <p className="text-xs text-blue-800">Featured item</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{product.categoryName}</td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatINR(
                          product.discountPrice > 0 && product.discountPrice < product.price
                            ? product.discountPrice
                            : product.price
                        )}
                      </span>
                      {product.discountPrice > 0 && product.discountPrice < product.price && (
                        <span className="block text-xs text-slate-400 line-through">
                          {formatINR(product.price)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-700">
                      {product.stock}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-medium ${
                          product.isAvailable ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {product.isAvailable ? 'Available' : 'Hidden'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="p-1.5 text-slate-600 hover:text-slate-900 rounded-md hover:bg-slate-100"
                          aria-label="Edit product"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(product)}
                          className="p-1.5 text-slate-500 hover:text-red-700 rounded-md hover:bg-red-50"
                          aria-label="Delete product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h3 className="text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Banarasi Silk Saree"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {c.categoryName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Fabric details, sizes available, care instructions..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Regular Price (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sale Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Stock Qty *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-700">
                  Product Images (up to 5 · JPG, PNG, WebP · Max 5 MB)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      {uploading && replacingIndex === null
                        ? `Uploading ${uploadPct}%...`
                        : 'Upload Image'}
                    </span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                      disabled={uploading || images.length >= 5}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (file) void handleUploadImage(file);
                      }}
                    />
                  </label>

                  <div className="flex-1 flex gap-2 min-w-[200px]">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Or paste image URL"
                      className="flex-1 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Add URL
                    </button>
                  </div>
                </div>

                {uploading && (
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-900 transition-all"
                      style={{ width: `${uploadPct}%` }}
                    />
                  </div>
                )}

                {images.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-2">
                    {images.map((url, idx) => (
                      <div
                        key={url + idx}
                        className="w-24 border border-slate-200 rounded-lg overflow-hidden bg-slate-50"
                      >
                        <div className="relative h-20">
                          <img
                            src={url}
                            alt={`Product ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {uploading && replacingIndex === idx && (
                            <div className="absolute inset-0 bg-slate-950/60 text-white text-[11px] font-medium flex items-center justify-center">
                              {uploadPct}%
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between px-1.5 py-1 bg-white border-t border-slate-200 text-[11px]">
                          <label className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-900 cursor-pointer font-medium">
                            <RefreshCw className="w-3 h-3" />
                            <span>Replace</span>
                            <input
                              type="file"
                              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                              disabled={uploading}
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) void handleUploadImage(file, idx);
                              }}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-red-600 hover:text-red-800"
                            aria-label="Remove image"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAvailable}
                    onChange={(e) => setIsAvailable(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Visible on Storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Mark as Featured</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="px-5 py-2 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-blue-900 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel="Delete Product"
        danger
        busy={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
