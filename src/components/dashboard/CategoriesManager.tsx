import React, { useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { createCategory, deleteCategory, updateCategory } from '../../services/catalogService';
import { uploadImageToCloudinary } from '../../services/cloudinaryService';
import { Category, Store } from '../../types';
import { ConfirmDialog } from '../ConfirmDialog';
import { SmartImage } from '../StoreVisuals';

interface CategoriesManagerProps {
  store: Store;
  categories: Category[];
}

export function CategoriesManager({ store, categories }: CategoriesManagerProps) {
  const [name, setName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [editing, setEditing] = useState<Category | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const handleImageUpload = async (file: File) => {
    setError(null);
    setUploading(true);
    setUploadPct(0);
    try {
      const url = await uploadImageToCloudinary({
        file,
        folderType: 'categories',
        storeId: store.storeId,
        onProgress: setUploadPct,
      });
      setImageUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Category image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Category name is required.');
      return;
    }

    setBusy(true);
    try {
      if (editing) {
        await updateCategory(editing.categoryId, {
          categoryName: name.trim(),
          imageUrl: imageUrl.trim(),
          sortOrder: Number(sortOrder || 0),
        });
        setEditing(null);
      } else {
        await createCategory({
          storeId: store.storeId,
          storeOwnerId: store.ownerId,
          categoryName: name.trim(),
          imageUrl: imageUrl.trim(),
          sortOrder: Number(sortOrder || categories.length + 1),
        });
      }
      setName('');
      setImageUrl('');
      setSortOrder(String(categories.length + 2));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await deleteCategory(deleteTarget.categoryId);
    } finally {
      setBusy(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Product Categories</h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Organize your storefront catalog into clear sections with optional category images.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-1 w-full">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {editing ? 'Rename Category' : 'New Category Name'} *
            </label>
            <input
              type="text"
              required
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Women's Sarees"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-900"
            />
          </div>
          <div className="w-full sm:w-28">
            <label className="block text-xs font-medium text-slate-700 mb-1">Order</label>
            <input
              type="number"
              min={0}
              max={1000}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-3 flex-1">
            <SmartImage
              src={imageUrl}
              alt={name || 'Category image'}
              category={name || 'Category'}
              className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
            />
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploading
                    ? `Uploading ${uploadPct}%...`
                    : imageUrl
                      ? 'Replace Image'
                      : 'Upload Category Image'}
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  disabled={uploading}
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void handleImageUpload(file);
                  }}
                />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy || uploading}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-blue-900 disabled:opacity-50 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>{editing ? 'Save Update' : 'Add Category'}</span>
            </button>
            {editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setName('');
                  setImageUrl('');
                }}
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-700"
              >
                Cancel
              </button>
            )}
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
      </form>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {categories.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No categories created yet. Add your first category above.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {categories.map((cat) => (
                <tr key={cat.categoryId} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-mono text-slate-500 tabular-nums w-24">
                    {cat.sortOrder}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <SmartImage
                        src={cat.imageUrl}
                        alt={cat.categoryName}
                        category={cat.categoryName}
                        className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <span className="font-semibold text-slate-900">{cat.categoryName}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(cat);
                          setName(cat.categoryName);
                          setImageUrl(cat.imageUrl || '');
                          setSortOrder(String(cat.sortOrder));
                        }}
                        className="p-1.5 text-slate-600 hover:text-slate-900 rounded hover:bg-slate-100"
                        aria-label="Edit category"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cat)}
                        className="p-1.5 text-slate-500 hover:text-red-700 rounded hover:bg-red-50"
                        aria-label="Delete category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category"
        message={`Remove category "${deleteTarget?.categoryName}"? Existing products keep their text label until edited.`}
        confirmLabel="Delete Category"
        danger
        busy={busy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
