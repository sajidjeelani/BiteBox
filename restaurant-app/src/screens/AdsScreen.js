import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import api, { getApiErrorMessage } from '../config/api';
import { useLanguage } from '../context/LanguageContext';
import RestaurantHeader from '../components/RestaurantHeader';

const EMPTY_AD = {
  id: null,
  title: '',
  subtitle: '',
  badge_text: 'SPECIAL OFFER',
  cta_text: 'Order Now',
  image_url: '',
  starts_at: '',
  ends_at: '',
};

const APPROVAL_META = {
  approved: { label: 'Approved & Live', bg: '#ecfdf5', text: '#047857', border: '#a7f3d0', icon: 'checkmark-circle' },
  pending: { label: 'Pending Approval', bg: '#fffbeb', text: '#b45309', border: '#fde68a', icon: 'time' },
  rejected: { label: 'Rejected', bg: '#fef2f2', text: '#b91c1c', border: '#fecaca', icon: 'close-circle' },
};

export default function AdsScreen() {
  const { t } = useLanguage();
  const [ads, setAds] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_AD);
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

  const loadAds = useCallback(async () => {
    try {
      const res = await api.get('/vendor/ads');
      setAds(res.data?.data || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    loadAds();
  }, [loadAds]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAds();
    setRefreshing(false);
  };

  const openCreate = () => {
    setForm(EMPTY_AD);
    setModalOpen(true);
  };

  const openEdit = (ad) => {
    setForm({
      id: ad.id,
      title: ad.title || '',
      subtitle: ad.subtitle || '',
      badge_text: ad.badge_text || 'SPECIAL OFFER',
      cta_text: ad.cta_text || 'Order Now',
      image_url: ad.image_url || '',
      starts_at: ad.starts_at || '',
      ends_at: ad.ends_at || '',
    });
    setModalOpen(true);
  };

  const uploadBanner = async () => {
    setUploading(true);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        flash('Gallery permission is required to upload banner.', true);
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
        name: asset.fileName || 'ad-banner.jpg',
        type: asset.mimeType || 'image/jpeg',
      });
      fd.append('folder', 'ads');
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        setForm((prev) => ({ ...prev, image_url: url }));
        flash('Banner image uploaded.');
      }
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      flash('Headline is required.', true);
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        const res = await api.put(`/vendor/ads/${form.id}`, form);
        setAds((prev) => prev.map((a) => (a.id === form.id ? res.data?.data : a)));
        flash('Advertisement updated and resubmitted for approval.');
      } else {
        const res = await api.post('/vendor/ads', form);
        setAds((prev) => [res.data?.data, ...prev]);
        flash('Advertisement submitted for Super Admin approval.');
      }
      setModalOpen(false);
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (ad) => {
    try {
      const res = await api.patch(`/vendor/ads/${ad.id}/toggle`);
      setAds((prev) => prev.map((a) => (a.id === ad.id ? res.data?.data : a)));
      flash(res.data?.message || 'Ad status updated.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/vendor/ads/${id}`);
      setAds((prev) => prev.filter((a) => a.id !== id));
      setConfirmDeleteId(null);
      flash('Advertisement deleted.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    }
  };

  return (
    <View style={styles.root}>
      <RestaurantHeader title={t('ads')} />

      <FlatList
        data={ads}
        keyExtractor={(a) => String(a.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.topBlock}>
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.heading}>Advertisements & Promotions</Text>
                <Text style={styles.sub}>Ads go live after Super Admin approval.</Text>
              </View>
              <TouchableOpacity style={styles.addBtn} onPress={openCreate}>
                <Ionicons name="add" size={16} color="#fff" />
                <Text style={styles.addBtnText}>{t('create_ad')}</Text>
              </TouchableOpacity>
            </View>
            {notice ? <Text style={styles.notice}>{notice}</Text> : null}
            {error ? <Text style={styles.error}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="megaphone-outline" size={34} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No advertisements yet</Text>
            <Text style={styles.emptySub}>Launch a combo offer or seasonal banner for your restaurant.</Text>
          </View>
        }
        renderItem={({ item: ad }) => {
          const meta = APPROVAL_META[ad.status] || APPROVAL_META.pending;
          return (
            <View style={styles.card}>
              <View style={styles.banner}>
                {ad.image_url ? (
                  <Image source={{ uri: ad.image_url }} style={styles.bannerImg} />
                ) : null}
                <View style={styles.bannerOverlay}>
                  {ad.badge_text ? (
                    <View style={styles.badgeChip}>
                      <Text style={styles.badgeChipText}>{ad.badge_text}</Text>
                    </View>
                  ) : null}
                  <Text style={styles.adTitle}>{ad.title}</Text>
                  {ad.subtitle ? <Text style={styles.adSub}>{ad.subtitle}</Text> : null}
                </View>
              </View>

              <View style={styles.cardBody}>
                <View style={styles.metaRow}>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: meta.bg, borderColor: meta.border },
                    ]}
                  >
                    <Ionicons name={meta.icon} size={12} color={meta.text} />
                    <Text style={[styles.statusText, { color: meta.text }]}>{meta.label}</Text>
                  </View>
                  <Text style={styles.dateText}>
                    {ad.starts_at || 'Now'} → {ad.ends_at || 'Ongoing'}
                  </Text>
                </View>

                {ad.admin_note ? (
                  <View style={styles.noteBox}>
                    <Text style={styles.noteText}>
                      <Text style={{ fontWeight: '800' }}>Admin Note: </Text>
                      {ad.admin_note}
                    </Text>
                  </View>
                ) : null}

                {confirmDeleteId === ad.id ? (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmText}>Delete this ad?</Text>
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: '#dc2626' }]}
                      onPress={() => handleDelete(ad.id)}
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
                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.actBtn} onPress={() => openEdit(ad)}>
                      <Ionicons name="create-outline" size={14} color="#334155" />
                      <Text style={styles.actText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actBtn, { backgroundColor: '#fffbeb' }]}
                      onPress={() => handleToggle(ad)}
                    >
                      <Ionicons
                        name={ad.is_active ? 'pause-outline' : 'play-outline'}
                        size={14}
                        color="#b45309"
                      />
                      <Text style={[styles.actText, { color: '#b45309' }]}>
                        {ad.is_active ? 'Pause' : 'Resume'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.delIconBtn}
                      onPress={() => setConfirmDeleteId(ad.id)}
                    >
                      <Ionicons name="trash-outline" size={16} color="#dc2626" />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        }}
      />

      <Modal visible={modalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>
                {form.id ? 'Edit Advertisement' : 'New Advertisement'}
              </Text>
              <TouchableOpacity onPress={() => setModalOpen(false)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 460 }}>
              <Text style={styles.label}>Headline *</Text>
              <TextInput
                value={form.title}
                onChangeText={(v) => setForm((p) => ({ ...p, title: v }))}
                placeholder="e.g. Weekend Family Platter — Free Drinks"
                style={styles.input}
              />

              <Text style={styles.label}>Subtitle</Text>
              <TextInput
                value={form.subtitle}
                onChangeText={(v) => setForm((p) => ({ ...p, subtitle: v }))}
                placeholder="Short promo description"
                multiline
                style={[styles.input, { minHeight: 60, textAlignVertical: 'top' }]}
              />

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Badge Text</Text>
                  <TextInput
                    value={form.badge_text}
                    onChangeText={(v) => setForm((p) => ({ ...p, badge_text: v }))}
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Button Label</Text>
                  <TextInput
                    value={form.cta_text}
                    onChangeText={(v) => setForm((p) => ({ ...p, cta_text: v }))}
                    style={styles.input}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>Start Date (YYYY-MM-DD)</Text>
                  <TextInput
                    value={form.starts_at}
                    onChangeText={(v) => setForm((p) => ({ ...p, starts_at: v }))}
                    placeholder="2026-12-28"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>End Date (YYYY-MM-DD)</Text>
                  <TextInput
                    value={form.ends_at}
                    onChangeText={(v) => setForm((p) => ({ ...p, ends_at: v }))}
                    placeholder="2027-01-10"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.label}>Banner Image</Text>
              <View style={styles.uploadRow}>
                <TextInput
                  value={form.image_url}
                  onChangeText={(v) => setForm((p) => ({ ...p, image_url: v }))}
                  placeholder="Image URL or upload..."
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                />
                <TouchableOpacity
                  style={styles.uploadBtn}
                  onPress={uploadBanner}
                  disabled={uploading}
                >
                  <Ionicons name="cloud-upload-outline" size={16} color="#334155" />
                  <Text style={styles.uploadBtnText}>{uploading ? '...' : 'Upload'}</Text>
                </TouchableOpacity>
              </View>
              {form.image_url ? (
                <Image source={{ uri: form.image_url }} style={styles.previewImg} />
              ) : null}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setModalOpen(false)}
              >
                <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSave}
                disabled={saving}
              >
                <Text style={styles.saveBtnText}>
                  {saving ? t('saving') : 'Submit for Approval'}
                </Text>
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
  topBlock: { marginBottom: 12 },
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
    padding: 10,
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
    padding: 10,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderStyle: 'dashed',
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 14, fontWeight: '800', color: '#334155', marginTop: 8 },
  emptySub: { fontSize: 12, color: '#64748b', marginTop: 4, textAlign: 'center' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  banner: { backgroundColor: '#0f172a', minHeight: 96, justifyContent: 'flex-end' },
  bannerImg: { ...StyleSheet.absoluteFillObject, opacity: 0.35 },
  bannerOverlay: { padding: 14 },
  badgeChip: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 6,
  },
  badgeChipText: { color: '#fff', fontSize: 10, fontWeight: '800', textTransform: 'uppercase' },
  adTitle: { color: '#fff', fontSize: 15, fontWeight: '800' },
  adSub: { color: 'rgba(255,255,255,0.85)', fontSize: 12, marginTop: 2 },
  cardBody: { padding: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusText: { fontSize: 10, fontWeight: '800' },
  dateText: { fontSize: 11, color: '#64748b' },
  noteBox: { backgroundColor: '#fef2f2', borderRadius: 10, padding: 8, marginTop: 8 },
  noteText: { fontSize: 11, color: '#b91c1c' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  actBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  actText: { fontSize: 11, fontWeight: '800', color: '#334155' },
  delIconBtn: { marginLeft: 'auto', padding: 6 },
  confirmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  confirmText: { flex: 1, fontSize: 12, fontWeight: '700', color: '#b91c1c' },
  smallBtn: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  smallBtnWhite: { color: '#fff', fontSize: 11, fontWeight: '800' },
  smallBtnDark: { color: '#334155', fontSize: 11, fontWeight: '800' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 18 },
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
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0f172a',
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  uploadRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  uploadBtnText: { fontSize: 12, fontWeight: '800', color: '#334155' },
  previewImg: { width: '100%', height: 110, borderRadius: 12, marginBottom: 10 },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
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
