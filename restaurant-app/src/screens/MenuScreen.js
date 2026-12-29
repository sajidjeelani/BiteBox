import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  Switch,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import api, { formatPrice, getApiErrorMessage } from '../config/api';
import { useLanguage } from '../context/LanguageContext';
import RestaurantHeader from '../components/RestaurantHeader';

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

export default function MenuScreen() {
  const { t } = useLanguage();
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_ITEM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const flash = (msg, isErr = false) => {
    if (isErr) {
      setError(msg);
      setNotice('');
      setTimeout(() => setError(''), 4000);
    } else {
      setNotice(msg);
      setError('');
      setTimeout(() => setNotice(''), 3500);
    }
  };

  const load = useCallback(async () => {
    try {
      const res = await api.get('/vendor/menu');
      setCategories(res.data?.data?.categories || []);
      setItems(res.data?.data?.items || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    try {
      const res = await api.post('/vendor/categories', { name: newCategory.trim() });
      const created = res.data?.data;
      if (created) setCategories((prev) => [...prev, created]);
      setNewCategory('');
      flash('Category added.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    }
  };

  const handleDeleteCategory = async (catId) => {
    try {
      await api.delete(`/vendor/categories/${catId}`);
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      flash('Category deleted.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    }
  };

  const openCreate = () => {
    setForm({
      ...EMPTY_ITEM,
      menu_category_id: categories[0]?.id || '',
      option_groups: [],
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setForm({
      id: item.id,
      menu_category_id: item.menu_category_id,
      name: item.name || '',
      description: item.description || '',
      price: String(item.price ?? ''),
      discount_price: item.discount_price != null ? String(item.discount_price) : '',
      image_url: item.image_url || '',
      is_available: Boolean(item.is_available),
      is_blocked: Boolean(item.is_blocked),
      is_featured: Boolean(item.is_featured),
      is_vegetarian: Boolean(item.is_vegetarian),
      option_groups: (item.option_groups || []).map((g) => ({
        name: g.name || '',
        selection_type: g.selection_type || 'single',
        is_required: Boolean(g.is_required),
        min_select: Number(g.min_select ?? 0),
        max_select: Number(g.max_select ?? 1),
        options: (g.options || []).map((o) => ({
          name: o.name || '',
          price_delta: String(o.price_delta ?? 0),
          is_popular: Boolean(o.is_popular),
          is_available: o.is_available !== false,
        })),
      })),
    });
    setModalOpen(true);
  };

  const uploadItemImage = async () => {
    setUploading(true);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        flash('Gallery permission is required.', true);
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const fd = new FormData();
      fd.append('image', {
        uri: asset.uri,
        name: asset.fileName || 'item.jpg',
        type: asset.mimeType || 'image/jpeg',
      });
      fd.append('folder', 'items');
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        setForm((prev) => ({ ...prev, image_url: url }));
        flash('Item image uploaded.');
      }
    } catch (err) {
      flash(getApiErrorMessage(err), true);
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
          options: [{ name: '', price_delta: '0', is_popular: false, is_available: true }],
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
                { name: '', price_delta: '0', is_popular: false, is_available: true },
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

  const handleSaveItem = async () => {
    if (!form.name.trim() || !form.price || !form.menu_category_id) {
      flash('Name, category, and price are required.', true);
      return;
    }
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
      flash(getApiErrorMessage(err), true);
    } finally {
      setSaving(false);
    }
  };

  const toggleField = async (item, field) => {
    try {
      const res = await api.patch(`/vendor/items/${item.id}/toggle`, { field });
      if (res.data?.data) {
        setItems((prev) => prev.map((x) => (x.id === item.id ? res.data.data : x)));
      } else {
        load();
      }
      flash(res.data?.message || 'Item updated.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    }
  };

  const handleDeleteItem = async (id) => {
    try {
      await api.delete(`/vendor/items/${id}`);
      setItems((prev) => prev.filter((x) => x.id !== id));
      setConfirmDeleteId(null);
      flash('Food item deleted.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    }
  };

  const filtered = items.filter((item) =>
    `${item.name} ${item.category?.name || item.category_name || ''}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  return (
    <View style={styles.root}>
      <RestaurantHeader title={t('menu')} />

      <FlatList
        data={filtered}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heading}>Menu & Food Options</Text>
                <Text style={styles.sub}>Add, edit, block items with sizes & add-ons.</Text>
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={openCreate}>
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={styles.addBtnText}>{t('add_item')}</Text>
              </TouchableOpacity>
            </View>

            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            {error ? <Text style={styles.error}>{error}</Text> : null}

            {/* Search */}
            <View style={styles.searchWrap}>
              <Ionicons name="search-outline" size={16} color="#94a3b8" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search items or categories..."
                style={styles.searchInput}
              />
            </View>

            {/* Categories CRUD */}
            <View style={styles.catBox}>
              <Text style={styles.catTitle}>Categories ({categories.length})</Text>
              <View style={styles.catAddRow}>
                <TextInput
                  value={newCategory}
                  onChangeText={setNewCategory}
                  placeholder="New category name (e.g. BBQ)"
                  style={styles.catInput}
                />
                <TouchableOpacity style={styles.catAddBtn} onPress={handleAddCategory}>
                  <Text style={styles.catAddText}>Add</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginTop: 8 }}>
                {categories.map((cat) => (
                  <View key={cat.id} style={styles.catChip}>
                    <Text style={styles.catChipText}>{cat.name}</Text>
                    <TouchableOpacity onPress={() => handleDeleteCategory(cat.id)}>
                      <Ionicons name="close-circle" size={14} color="#94a3b8" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No menu items found.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              {item.image_url ? (
                <Image source={{ uri: item.image_url }} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbPlaceholder]}>
                  <Ionicons name="fast-food-outline" size={20} color="#94a3b8" />
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.cat}>{item.category?.name || item.category_name || 'Menu'}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.price}>{formatPrice(item.discount_price || item.price)}</Text>
                  {item.discount_price ? (
                    <Text style={styles.strikePrice}>{formatPrice(item.price)}</Text>
                  ) : null}
                  {item.is_blocked ? (
                    <View style={styles.blockedPill}>
                      <Text style={styles.blockedPillText}>Blocked</Text>
                    </View>
                  ) : null}
                  {item.option_groups?.length > 0 ? (
                    <Text style={styles.optCount}>{item.option_groups.length} opt</Text>
                  ) : null}
                </View>
              </View>
              <View style={{ alignItems: 'center' }}>
                <Switch
                  value={Boolean(item.is_available)}
                  onValueChange={() => toggleField(item, 'is_available')}
                  trackColor={{ false: '#cbd5e1', true: '#10b981' }}
                  thumbColor="#fff"
                />
                <Text style={[styles.avail, { color: item.is_available ? '#059669' : '#64748b' }]}>
                  {item.is_available ? 'On' : 'Off'}
                </Text>
              </View>
            </View>

            {confirmDeleteId === item.id ? (
              <View style={styles.confirmRow}>
                <Text style={styles.confirmText}>Delete "{item.name}"?</Text>
                <TouchableOpacity
                  style={[styles.smallBtn, { backgroundColor: '#dc2626' }]}
                  onPress={() => handleDeleteItem(item.id)}
                >
                  <Text style={styles.smallBtnWhite}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.smallBtn, { backgroundColor: '#e2e8f0' }]}
                  onPress={() => setConfirmDeleteId(null)}
                >
                  <Text style={styles.smallBtnDark}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actBtn} onPress={() => openEdit(item)}>
                  <Ionicons name="create-outline" size={14} color="#334155" />
                  <Text style={styles.actText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actBtn, { backgroundColor: item.is_blocked ? '#ecfdf5' : '#fef2f2' }]}
                  onPress={() => toggleField(item, 'is_blocked')}
                >
                  <Ionicons
                    name={item.is_blocked ? 'checkmark-circle-outline' : 'ban-outline'}
                    size={14}
                    color={item.is_blocked ? '#059669' : '#dc2626'}
                  />
                  <Text style={[styles.actText, { color: item.is_blocked ? '#059669' : '#dc2626' }]}>
                    {item.is_blocked ? 'Unblock' : 'Block'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.delIconBtn}
                  onPress={() => setConfirmDeleteId(item.id)}
                >
                  <Ionicons name="trash-outline" size={16} color="#dc2626" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      {/* Add / Edit Item Modal */}
      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{form.id ? 'Edit Food Item' : 'Add Food Item'}</Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 500 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Category *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 10 }}>
                {categories.map((cat) => {
                  const active = String(form.menu_category_id) === String(cat.id);
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setForm((p) => ({ ...p, menu_category_id: cat.id }))}
                      style={[styles.pickerChip, active && styles.pickerChipActive]}
                    >
                      <Text style={[styles.pickerChipText, active && { color: '#fff' }]}>{cat.name}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.label}>Item Name *</Text>
              <TextInput
                value={form.name}
                onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
                placeholder="e.g. Chicken Tikka (Half)"
                style={styles.input}
              />

              <Text style={styles.label}>Description</Text>
              <TextInput
                value={form.description}
                onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
                placeholder="Short item details"
                multiline
                style={[styles.input, { minHeight: 54, textAlignVertical: 'top' }]}
              />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Price (Rs.) *</Text>
                  <TextInput
                    value={form.price}
                    onChangeText={(v) => setForm((p) => ({ ...p, price: v }))}
                    keyboardType="numeric"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Discount Price (Rs.)</Text>
                  <TextInput
                    value={form.discount_price}
                    onChangeText={(v) => setForm((p) => ({ ...p, discount_price: v }))}
                    keyboardType="numeric"
                    placeholder="Optional"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.label}>Item Image</Text>
              <View style={styles.uploadRow}>
                <TextInput
                  value={form.image_url}
                  onChangeText={(v) => setForm((p) => ({ ...p, image_url: v }))}
                  placeholder="Image URL or upload..."
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                />
                <TouchableOpacity style={styles.uploadBtn} onPress={uploadItemImage} disabled={uploading}>
                  <Ionicons name="cloud-upload-outline" size={16} color="#334155" />
                  <Text style={styles.uploadBtnText}>{uploading ? '...' : 'Upload'}</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.flagsRow}>
                {[
                  { key: 'is_available', label: 'Available' },
                  { key: 'is_featured', label: 'Featured' },
                  { key: 'is_vegetarian', label: 'Veg' },
                ].map((f) => (
                  <TouchableOpacity
                    key={f.key}
                    onPress={() => setForm((p) => ({ ...p, [f.key]: !p[f.key] }))}
                    style={[styles.flagChip, form[f.key] && styles.flagChipActive]}
                  >
                    <Ionicons
                      name={form[f.key] ? 'checkbox' : 'square-outline'}
                      size={14}
                      color={form[f.key] ? '#f97316' : '#64748b'}
                    />
                    <Text style={styles.flagText}>{f.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Option Groups Builder */}
              <View style={styles.optHeader}>
                <Text style={styles.label}>Option Groups (Size, Crust, Add-ons)</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <TouchableOpacity style={styles.presetBtn} onPress={() => addOptionGroup('Size')}>
                    <Text style={styles.presetText}>+ Size</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.presetBtn} onPress={() => addOptionGroup('Add-ons')}>
                    <Text style={styles.presetText}>+ Add-ons</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {form.option_groups.map((grp, gIdx) => (
                <View key={gIdx} style={styles.groupCard}>
                  <View style={styles.groupHead}>
                    <TextInput
                      value={grp.name}
                      onChangeText={(v) => updateGroup(gIdx, { name: v })}
                      placeholder="Group name"
                      style={[styles.input, { flex: 1, marginBottom: 0 }]}
                    />
                    <TouchableOpacity
                      style={styles.typePill}
                      onPress={() =>
                        updateGroup(gIdx, {
                          selection_type: grp.selection_type === 'single' ? 'multiple' : 'single',
                        })
                      }
                    >
                      <Text style={styles.typePillText}>
                        {grp.selection_type === 'single' ? 'Single' : 'Multi'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => removeGroup(gIdx)}>
                      <Ionicons name="trash-outline" size={16} color="#dc2626" />
                    </TouchableOpacity>
                  </View>

                  {grp.options.map((opt, oIdx) => (
                    <View key={oIdx} style={styles.optRow}>
                      <TextInput
                        value={opt.name}
                        onChangeText={(v) => updateOption(gIdx, oIdx, { name: v })}
                        placeholder="Option (e.g. Large)"
                        style={[styles.input, { flex: 1.6, marginBottom: 0 }]}
                      />
                      <TextInput
                        value={String(opt.price_delta)}
                        onChangeText={(v) => updateOption(gIdx, oIdx, { price_delta: v })}
                        placeholder="+Rs"
                        keyboardType="numeric"
                        style={[styles.input, { flex: 0.7, marginBottom: 0 }]}
                      />
                      <TouchableOpacity onPress={() => removeOption(gIdx, oIdx)}>
                        <Ionicons name="close-circle" size={18} color="#94a3b8" />
                      </TouchableOpacity>
                    </View>
                  ))}

                  <TouchableOpacity onPress={() => addOption(gIdx)} style={styles.addOptBtn}>
                    <Text style={styles.addOptText}>+ Add Option</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalOpen(false)}>
                <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveItem} disabled={saving}>
                <Text style={styles.saveBtnText}>{saving ? t('saving') : t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  list: { padding: 14, paddingBottom: 28 },
  headerBlock: { marginBottom: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heading: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  addBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  notice: {
    marginTop: 8,
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    color: '#047857',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  error: {
    marginTop: 8,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    color: '#b91c1c',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
    marginTop: 10,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 13, color: '#0f172a' },
  catBox: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  catTitle: { fontSize: 11, fontWeight: '800', color: '#475569', marginBottom: 6 },
  catAddRow: { flexDirection: 'row', gap: 8 },
  catInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 12,
  },
  catAddBtn: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  catAddText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  catChipText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thumb: { width: 54, height: 54, borderRadius: 12 },
  thumbPlaceholder: {
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  cat: { fontSize: 11, color: '#64748b', marginTop: 1 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' },
  price: { fontSize: 13, fontWeight: '800', color: '#f97316' },
  strikePrice: { fontSize: 11, color: '#94a3b8', textDecorationLine: 'line-through' },
  blockedPill: { backgroundColor: '#fef2f2', borderRadius: 99, paddingHorizontal: 6, paddingVertical: 1 },
  blockedPillText: { fontSize: 10, fontWeight: '800', color: '#dc2626' },
  optCount: { fontSize: 10, color: '#64748b', fontWeight: '700' },
  avail: { fontSize: 10, fontWeight: '700', marginTop: 1 },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  actText: { fontSize: 11, fontWeight: '800', color: '#334155' },
  delIconBtn: { marginLeft: 'auto', padding: 5 },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  confirmText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#b91c1c' },
  smallBtn: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  smallBtnWhite: { color: '#fff', fontSize: 11, fontWeight: '800' },
  smallBtnDark: { color: '#334155', fontSize: 11, fontWeight: '800' },
  empty: { textAlign: 'center', color: '#94a3b8', fontSize: 13, paddingVertical: 40 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 14,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 16 },
  modalHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  label: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  pickerChip: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#f8fafc',
  },
  pickerChipActive: { backgroundColor: '#f97316', borderColor: '#f97316' },
  pickerChipText: { fontSize: 11, fontWeight: '800', color: '#334155' },
  uploadRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  uploadBtnText: { fontSize: 12, fontWeight: '800', color: '#334155' },
  flagsRow: { flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' },
  flagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  flagChipActive: { borderColor: '#f97316', backgroundColor: '#fff7ed' },
  flagText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  optHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  presetBtn: {
    backgroundColor: '#f1f5f9',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  presetText: { fontSize: 10, fontWeight: '800', color: '#0f172a' },
  groupCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 10,
    marginBottom: 10,
  },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  typePill: {
    backgroundColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  typePillText: { fontSize: 10, fontWeight: '800', color: '#334155' },
  optRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  addOptBtn: { alignSelf: 'flex-start', paddingVertical: 4 },
  addOptText: { fontSize: 11, fontWeight: '800', color: '#f97316' },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  cancelBtn: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelBtnText: { fontSize: 12, fontWeight: '800', color: '#475569' },
  saveBtn: {
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  saveBtnText: { fontSize: 12, fontWeight: '800', color: '#fff' },
});
