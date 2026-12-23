import { useEffect, useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Ban,
  CheckCircle2,
  Search,
  X,
  Upload,
  Layers,
} from 'lucide-react';
import api from '../../services/api';

const EMPTY_ITEM = {
  id: null,
  menu_category_id: '',
  name: '',
  description: '',
  price: '',
  discount_price: '',
  image_url: '',
  is_available: true,
  is_blocked: false,
  is_featured: false,
  is_vegetarian: false,
  option_groups: [],
};

export default function VendorMenuPage() {
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_ITEM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(null);

  const loadMenu = async () => {
    setLoading(true);
    try {
      const res = await api.get('/vendor/menu');
      setCategories(res.data?.data?.categories || []);
      setItems(res.data?.data?.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(''), 3500);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      const res = await api.post('/vendor/categories', { name: newCategory.trim() });
      setCategories((prev) => [...prev, res.data?.data]);
      setNewCategory('');
      flash('Category added.');
    } catch (err) {
      flash(err.response?.data?.message || 'Could not add category.');
    }
  };

  const openCreateModal = () => {
    setForm({
      ...EMPTY_ITEM,
      menu_category_id: categories[0]?.id || '',
      option_groups: [],
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setForm({
      id: item.id,
      menu_category_id: item.menu_category_id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      discount_price: item.discount_price ?? '',
      image_url: item.image_url || '',
      is_available: item.is_available,
      is_blocked: item.is_blocked,
      is_featured: item.is_featured,
      is_vegetarian: item.is_vegetarian,
      option_groups: (item.option_groups || []).map((g) => ({
        name: g.name,
        selection_type: g.selection_type,
        is_required: g.is_required,
        min_select: g.min_select,
        max_select: g.max_select,
        options: (g.options || []).map((o) => ({
          name: o.name,
          price_delta: o.price_delta,
          is_popular: o.is_popular,
          is_available: o.is_available,
        })),
      })),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'items');
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setForm((prev) => ({ ...prev, image_url: res.data?.data?.url || '' }));
    } catch {
      flash('Image upload failed (max 4MB).');
    } finally {
      setUploading(false);
    }
  };

  const addOptionGroup = (preset = 'Size') => {
    const isMulti = preset === 'Add-ons';
    setForm((prev) => ({
      ...prev,
      option_groups: [
        ...prev.option_groups,
        {
          name: preset,
          selection_type: isMulti ? 'multiple' : 'single',
          is_required: !isMulti,
          min_select: isMulti ? 0 : 1,
          max_select: isMulti ? 4 : 1,
          options: [{ name: '', price_delta: 0, is_popular: false, is_available: true }],
        },
      ],
    }));
  };

  const updateGroup = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      option_groups: prev.option_groups.map((g, i) => (i === idx ? { ...g, ...patch } : g)),
    }));
  };

  const removeGroup = (idx) => {
    setForm((prev) => ({
      ...prev,
      option_groups: prev.option_groups.filter((_, i) => i !== idx),
    }));
  };

  const addOption = (gIdx) => {
    setForm((prev) => ({
      ...prev,
      option_groups: prev.option_groups.map((g, i) =>
        i === gIdx
          ? {
              ...g,
              options: [
                ...g.options,
                { name: '', price_delta: 0, is_popular: false, is_available: true },
              ],
            }
          : g
      ),
    }));
  };

  const updateOption = (gIdx, oIdx, patch) => {
    setForm((prev) => ({
      ...prev,
      option_groups: prev.option_groups.map((g, i) =>
        i === gIdx
          ? {
              ...g,
              options: g.options.map((o, j) => (j === oIdx ? { ...o, ...patch } : o)),
            }
          : g
      ),
    }));
  };

  const removeOption = (gIdx, oIdx) => {
    setForm((prev) => ({
      ...prev,
      option_groups: prev.option_groups.map((g, i) =>
        i === gIdx ? { ...g, options: g.options.filter((_, j) => j !== oIdx) } : g
      ),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discount_price: form.discount_price === '' ? null : Number(form.discount_price),
        option_groups: form.option_groups
          .filter((g) => g.name.trim())
          .map((g) => ({
            ...g,
            options: g.options
              .filter((o) => o.name.trim())
              .map((o) => ({ ...o, price_delta: Number(o.price_delta || 0) })),
          })),
      };

      if (form.id) {
        const res = await api.put(`/vendor/items/${form.id}`, payload);
        setItems((prev) => prev.map((x) => (x.id === form.id ? res.data?.data : x)));
        flash('Food item updated.');
      } else {
        const res = await api.post('/vendor/items', payload);
        setItems((prev) => [res.data?.data, ...prev]);
        flash('Food item added to menu.');
      }
      setModalOpen(false);
    } catch (err) {
      flash(err.response?.data?.message || 'Could not save food item.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (item, field) => {
    try {
      const res = await api.patch(`/vendor/items/${item.id}/toggle`, { field });
      setItems((prev) => prev.map((x) => (x.id === item.id ? res.data?.data : x)));
      flash(res.data?.message || 'Item updated.');
    } catch {
      flash('Could not update item.');
    }
  };

  const handleDelete = async (item) => {
    try {
      await api.delete(`/vendor/items/${item.id}`);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
      setConfirmDelete(null);
      flash('Food item deleted.');
    } catch {
      flash('Could not delete item.');
    }
  };

  const filtered = items.filter((item) =>
    `${item.name} ${item.category_name || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Menu & Food Options</h1>
          <p className="text-xs text-slate-500">
            Add, edit, block/unblock food items with sizes, flavours, crusts, and add-ons.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          <span>Add Food Item</span>
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Categories + Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-2">
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="New category (e.g. Pizza, BBQ)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-orange-400"
          />
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            + Category
          </button>
        </form>

        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="bg-transparent text-xs outline-none"
          />
        </div>
      </div>

      {/* Items List */}
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading menu items...
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border bg-white p-4 shadow-xs transition ${
                item.is_blocked ? 'border-rose-200 bg-rose-50/30 opacity-85' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {item.category_name || 'Uncategorized'}
                      </span>
                      {item.is_blocked && (
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          Blocked
                        </span>
                      )}
                      {!item.is_available && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                          Sold Out
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 truncate text-sm font-extrabold text-slate-900">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-500">
                      {item.description || 'No description'}
                    </p>
                  </div>
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                  )}
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs">
                  <span className="font-extrabold text-slate-900">
                    Rs. {Number(item.discount_price ?? item.price).toLocaleString()}
                  </span>
                  {item.discount_price && (
                    <span className="text-[11px] text-slate-400 line-through">
                      Rs. {Number(item.price).toLocaleString()}
                    </span>
                  )}
                  {item.option_groups?.length > 0 && (
                    <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-600">
                      <Layers className="h-3 w-3" />
                      {item.option_groups.length} Option Groups
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openEditModal(item)}
                  className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleToggle(item, 'is_available')}
                  className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] font-bold text-amber-700 hover:bg-amber-100"
                >
                  {item.is_available ? 'Mark Sold Out' : 'Mark Available'}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggle(item, 'is_blocked')}
                  className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                    item.is_blocked
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                  }`}
                >
                  <Ban className="h-3 w-3" />
                  {item.is_blocked ? 'Unblock' : 'Block'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(item)}
                  className="ml-auto rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                  title="Delete Item"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inline Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <h3 className="text-base font-extrabold text-slate-900">Delete Food Item?</h3>
            <p className="mt-2 text-xs text-slate-600">
              Are you sure you want to remove <strong>{confirmDelete.name}</strong> from your menu?
            </p>
            <div className="mt-5 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(confirmDelete)}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700"
              >
                Delete Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Food Item Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSave}
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h3 className="text-base font-extrabold text-slate-900">
                {form.id ? 'Edit Food Item' : 'Add New Food Item'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Item Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Category *</label>
                  <select
                    required
                    value={form.menu_category_id}
                    onChange={(e) => setForm({ ...form, menu_category_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  >
                    <option value="">Select category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-bold text-slate-700">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Base Price (Rs.) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold text-slate-700">Discount Price (Rs.)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.discount_price}
                    onChange={(e) => setForm({ ...form, discount_price: e.target.value })}
                    placeholder="Optional"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              {/* Image Upload */}
              <div>
                <label className="mb-1 block font-bold text-slate-700">Food Image</label>
                <div className="flex items-center gap-3">
                  <input
                    value={form.image_url}
                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                    placeholder="Paste image URL or upload file..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-orange-400"
                  />
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              {/* Flags */}
              <div className="flex flex-wrap gap-4 pt-1">
                {[
                  ['is_available', 'Available'],
                  ['is_featured', 'Featured'],
                  ['is_vegetarian', 'Vegetarian'],
                  ['is_blocked', 'Blocked'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(form[key])}
                      onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                      className="accent-orange-500"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              {/* Option Groups Builder (Sizes, Flavours, Crust, Add-ons) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-slate-900">
                      Sizes, Flavours & Add-ons
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Shown when customers click this food item.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['Size', 'Flavour', 'Add-ons'].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addOptionGroup(preset)}
                        className="rounded-lg border border-orange-200 bg-white px-2.5 py-1 text-[11px] font-bold text-orange-600 hover:bg-orange-50"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {form.option_groups.map((group, gIdx) => (
                    <div key={gIdx} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={group.name}
                          onChange={(e) => updateGroup(gIdx, { name: e.target.value })}
                          placeholder="Group name (e.g. Size)"
                          className="min-w-[140px] flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold outline-none"
                        />
                        <select
                          value={group.selection_type}
                          onChange={(e) =>
                            updateGroup(gIdx, { selection_type: e.target.value })
                          }
                          className="rounded-lg border border-slate-200 px-2 py-1.5 font-semibold"
                        >
                          <option value="single">Single Choice</option>
                          <option value="multiple">Multiple Choice</option>
                        </select>
                        <label className="flex items-center gap-1 font-semibold">
                          <input
                            type="checkbox"
                            checked={group.is_required}
                            onChange={(e) =>
                              updateGroup(gIdx, {
                                is_required: e.target.checked,
                                min_select: e.target.checked ? 1 : 0,
                              })
                            }
                          />
                          Required
                        </label>
                        <button
                          type="button"
                          onClick={() => removeGroup(gIdx)}
                          className="rounded-lg p-1 text-rose-500 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2.5 space-y-1.5">
                        {group.options.map((opt, oIdx) => (
                          <div key={oIdx} className="flex items-center gap-2">
                            <input
                              value={opt.name}
                              onChange={(e) =>
                                updateOption(gIdx, oIdx, { name: e.target.value })
                              }
                              placeholder="Option (e.g. Large, Extra Cheese)"
                              className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 outline-none"
                            />
                            <input
                              type="number"
                              min="0"
                              value={opt.price_delta}
                              onChange={(e) =>
                                updateOption(gIdx, oIdx, { price_delta: e.target.value })
                              }
                              placeholder="+Rs."
                              className="w-24 rounded-lg border border-slate-200 px-2.5 py-1 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => removeOption(gIdx, oIdx)}
                              className="text-slate-400 hover:text-rose-500"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => addOption(gIdx)}
                          className="text-[11px] font-bold text-orange-600 hover:underline"
                        >
                          + Add option row
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-6 py-4">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-orange-500 px-5 py-2 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-60"
              >
                {saving ? 'Saving...' : form.id ? 'Save Changes' : 'Create Food Item'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
