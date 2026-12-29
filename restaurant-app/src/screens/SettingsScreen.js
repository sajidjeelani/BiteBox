import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  Image,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import api, { getApiErrorMessage } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import RestaurantHeader from '../components/RestaurantHeader';
import ReportsModal from '../components/ReportsModal';
import SubscriptionModal from '../components/SubscriptionModal';
import EmailPreferencesModal from '../components/EmailPreferencesModal';

const DAYS = [
  ['monday', 'Monday'],
  ['tuesday', 'Tuesday'],
  ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'],
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['sunday', 'Sunday'],
];

const DEFAULT_HOURS = Object.fromEntries(
  DAYS.map(([key]) => [key, { open: '12:00', close: '23:30', closed: false }])
);

const DELIVERY_MODES = [
  { value: 'bitebox_delivery', title: 'BiteBox Fleet', desc: 'Use BiteBox riders' },
  { value: 'own_delivery', title: 'Own Delivery', desc: 'Use your own riders' },
  { value: 'both', title: 'Both Options', desc: 'BiteBox or own riders' },
];

export default function SettingsScreen() {
  const { user, restaurant, setRestaurant, logout } = useAuth();
  const { t } = useLanguage();
  const [reportsOpen, setReportsOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [emailPrefsOpen, setEmailPrefsOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    description: '',
    cuisine_type: '',
    phone: '',
    email: '',
    whatsapp: '',
    website: '',
    food_authority_license_no: '',
    logo_url: '',
    banner_url: '',
    min_order_amount: '0',
    delivery_fee: '80',
    delivery_mode: 'bitebox_delivery',
    own_delivery_fee: '',
    avg_prep_minutes: '25',
    address: '',
    area: '',
    delivery_radius_km: '8',
  });
  const [hours, setHours] = useState(DEFAULT_HOURS);

  const hydrate = (rest) => {
    if (!rest) return;
    setForm({
      name: rest.name || '',
      description: rest.description || '',
      cuisine_type: rest.cuisine_type || '',
      phone: rest.phone || '',
      email: rest.email || '',
      whatsapp: rest.whatsapp || '',
      website: rest.website || '',
      food_authority_license_no: rest.food_authority_license_no || '',
      logo_url: rest.logo_url || '',
      banner_url: rest.banner_url || '',
      min_order_amount: String(rest.min_order_amount ?? 0),
      delivery_fee: String(rest.delivery_fee ?? 80),
      delivery_mode: rest.delivery_mode || 'bitebox_delivery',
      own_delivery_fee: rest.own_delivery_fee != null ? String(rest.own_delivery_fee) : '',
      avg_prep_minutes: String(rest.avg_prep_minutes ?? 25),
      address: rest.primary_branch?.address || '',
      area: rest.primary_branch?.area || '',
      delivery_radius_km: String(rest.primary_branch?.delivery_radius_km ?? 8),
    });
    if (rest.working_hours && Object.keys(rest.working_hours).length > 0) {
      setHours({ ...DEFAULT_HOURS, ...rest.working_hours });
    }
  };

  useEffect(() => {
    hydrate(restaurant);
    api
      .get('/vendor/restaurant')
      .then((res) => {
        const rest = res.data?.data;
        if (rest) {
          setRestaurant((prev) => ({ ...(prev || {}), ...rest }));
          hydrate(rest);
        }
      })
      .catch(() => {});
  }, []);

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

  const uploadImage = async (field, folder) => {
    setUploading(field);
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
        name: asset.fileName || `${folder}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      fd.append('folder', folder);
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        setForm((p) => ({ ...p, [field]: url }));
        flash('Image uploaded. Tap Save All Settings.');
      }
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    } finally {
      setUploading('');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        min_order_amount: Number(form.min_order_amount || 0),
        delivery_fee: Number(form.delivery_fee || 0),
        own_delivery_fee: form.own_delivery_fee === '' ? null : Number(form.own_delivery_fee),
        avg_prep_minutes: Number(form.avg_prep_minutes || 25),
        delivery_radius_km: Number(form.delivery_radius_km || 8),
      };
      const [profileRes, hoursRes] = await Promise.all([
        api.put('/vendor/restaurant', payload),
        api.put('/vendor/restaurant/hours', { working_hours: hours }),
      ]);
      const updated = {
        ...(profileRes.data?.data || {}),
        working_hours: hoursRes.data?.data?.working_hours || hours,
      };
      setRestaurant((prev) => ({ ...(prev || {}), ...updated }));
      flash('Restaurant profile, delivery mode & hours saved.');
    } catch (err) {
      flash(getApiErrorMessage(err), true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <RestaurantHeader title={t('settings')} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Profile & Settings</Text>
            <Text style={styles.sub}>Owner: {user?.name} ({user?.email})</Text>
          </View>
          <TouchableOpacity style={styles.saveTopBtn} onPress={handleSave} disabled={saving}>
            <Ionicons name="save-outline" size={15} color="#fff" />
            <Text style={styles.saveTopText}>{saving ? t('saving') : 'Save All'}</Text>
          </TouchableOpacity>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {/* Branding & Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Branding & Details</Text>
          <Text style={styles.label}>Restaurant Name</Text>
          <TextInput
            value={form.name}
            onChangeText={(v) => setForm((p) => ({ ...p, name: v }))}
            style={styles.input}
          />
          <Text style={styles.label}>Cuisine Type</Text>
          <TextInput
            value={form.cuisine_type}
            onChangeText={(v) => setForm((p) => ({ ...p, cuisine_type: v }))}
            style={styles.input}
          />
          <Text style={styles.label}>Description</Text>
          <TextInput
            value={form.description}
            onChangeText={(v) => setForm((p) => ({ ...p, description: v }))}
            multiline
            style={[styles.input, { minHeight: 56, textAlignVertical: 'top' }]}
          />

          <Text style={styles.label}>Logo Image</Text>
          <View style={styles.uploadRow}>
            {form.logo_url ? <Image source={{ uri: form.logo_url }} style={styles.logoPreview} /> : null}
            <TextInput
              value={form.logo_url}
              onChangeText={(v) => setForm((p) => ({ ...p, logo_url: v }))}
              placeholder="Logo URL..."
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => uploadImage('logo_url', 'logos')}
              disabled={uploading === 'logo_url'}
            >
              <Text style={styles.uploadBtnText}>{uploading === 'logo_url' ? '...' : 'Upload'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>Cover Banner</Text>
          <View style={styles.uploadRow}>
            <TextInput
              value={form.banner_url}
              onChangeText={(v) => setForm((p) => ({ ...p, banner_url: v }))}
              placeholder="Banner URL..."
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <TouchableOpacity
              style={styles.uploadBtn}
              onPress={() => uploadImage('banner_url', 'banners')}
              disabled={uploading === 'banner_url'}
            >
              <Text style={styles.uploadBtnText}>{uploading === 'banner_url' ? '...' : 'Upload'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Contact & Address */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Contact & Address</Text>
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Phone</Text>
              <TextInput value={form.phone} onChangeText={(v) => setForm((p) => ({ ...p, phone: v }))} style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>WhatsApp</Text>
              <TextInput value={form.whatsapp} onChangeText={(v) => setForm((p) => ({ ...p, whatsapp: v }))} style={styles.input} />
            </View>
          </View>
          <Text style={styles.label}>Email</Text>
          <TextInput value={form.email} onChangeText={(v) => setForm((p) => ({ ...p, email: v }))} keyboardType="email-address" style={styles.input} />
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Website</Text>
              <TextInput value={form.website} onChangeText={(v) => setForm((p) => ({ ...p, website: v }))} style={styles.input} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>License No.</Text>
              <TextInput
                value={form.food_authority_license_no}
                onChangeText={(v) => setForm((p) => ({ ...p, food_authority_license_no: v }))}
                style={styles.input}
              />
            </View>
          </View>
          <Text style={styles.label}>Area</Text>
          <TextInput value={form.area} onChangeText={(v) => setForm((p) => ({ ...p, area: v }))} style={styles.input} />
          <Text style={styles.label}>Full Street Address</Text>
          <TextInput value={form.address} onChangeText={(v) => setForm((p) => ({ ...p, address: v }))} style={styles.input} />
        </View>

        {/* Delivery Option & Prep Time */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Option & Prep Time</Text>
          <View style={{ gap: 8, marginBottom: 12 }}>
            {DELIVERY_MODES.map((opt) => {
              const active = form.delivery_mode === opt.value;
              return (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => setForm((p) => ({ ...p, delivery_mode: opt.value }))}
                  style={[styles.modeCard, active && styles.modeCardActive]}
                >
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={18}
                    color={active ? '#f97316' : '#94a3b8'}
                  />
                  <View>
                    <Text style={styles.modeTitle}>{opt.title}</Text>
                    <Text style={styles.modeDesc}>{opt.desc}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Own Delivery Fee (Rs.)</Text>
              <TextInput
                value={form.own_delivery_fee}
                onChangeText={(v) => setForm((p) => ({ ...p, own_delivery_fee: v }))}
                keyboardType="numeric"
                placeholder="e.g. 60"
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Min Order (Rs.)</Text>
              <TextInput
                value={form.min_order_amount}
                onChangeText={(v) => setForm((p) => ({ ...p, min_order_amount: v }))}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>
          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Avg Prep Time (min)</Text>
              <TextInput
                value={form.avg_prep_minutes}
                onChangeText={(v) => setForm((p) => ({ ...p, avg_prep_minutes: v }))}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Delivery Radius (km)</Text>
              <TextInput
                value={form.delivery_radius_km}
                onChangeText={(v) => setForm((p) => ({ ...p, delivery_radius_km: v }))}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>
        </View>

        {/* Working Hours */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Working Hours (24h HH:MM)</Text>
          {DAYS.map(([key, label]) => {
            const row = hours[key] || { open: '12:00', close: '23:30', closed: false };
            return (
              <View key={key} style={styles.dayRow}>
                <Text style={styles.dayLabel}>{label.slice(0, 3)}</Text>
                <TextInput
                  value={row.open}
                  editable={!row.closed}
                  onChangeText={(v) => setHours((p) => ({ ...p, [key]: { ...row, open: v } }))}
                  style={[styles.timeInput, row.closed && { opacity: 0.4 }]}
                />
                <Text style={{ color: '#94a3b8', fontSize: 11 }}>to</Text>
                <TextInput
                  value={row.close}
                  editable={!row.closed}
                  onChangeText={(v) => setHours((p) => ({ ...p, [key]: { ...row, close: v } }))}
                  style={[styles.timeInput, row.closed && { opacity: 0.4 }]}
                />
                <View style={{ alignItems: 'center' }}>
                  <Switch
                    value={Boolean(row.closed)}
                    onValueChange={(v) => setHours((p) => ({ ...p, [key]: { ...row, closed: v } }))}
                    trackColor={{ false: '#cbd5e1', true: '#f43f5e' }}
                    thumbColor="#fff"
                  />
                  <Text style={{ fontSize: 9, color: row.closed ? '#e11d48' : '#64748b', fontWeight: '700' }}>
                    {row.closed ? 'Closed' : 'Open'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        <TouchableOpacity style={styles.saveFullBtn} onPress={handleSave} disabled={saving}>
          <Ionicons name="save-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>{saving ? t('saving') : 'Save All Settings'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.reportsBtn, { backgroundColor: '#ea580c' }]} onPress={() => setSubOpen(true)}>
          <Ionicons name="card-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>Subscription Package</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.reportsBtn, { backgroundColor: '#2563eb' }]} onPress={() => setEmailPrefsOpen(true)}>
          <Ionicons name="mail-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>Email Notifications</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.reportsBtn} onPress={() => setReportsOpen(true)}>
          <Ionicons name="flag-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>{t('reports')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={18} color="#dc2626" />
          <Text style={styles.logoutText}>{t('sign_out')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <SubscriptionModal visible={subOpen} onClose={() => setSubOpen(false)} />
      <EmailPreferencesModal visible={emailPrefsOpen} onClose={() => setEmailPrefsOpen(false)} />
      <ReportsModal visible={reportsOpen} onClose={() => setReportsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 14, paddingBottom: 34 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  heading: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  saveTopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  saveTopText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  notice: {
    marginBottom: 10,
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
    marginBottom: 10,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    color: '#b91c1c',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#0f172a',
    marginBottom: 10,
    backgroundColor: '#fff',
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  uploadRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  logoPreview: { width: 38, height: 38, borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  uploadBtn: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  uploadBtnText: { fontSize: 11, fontWeight: '800', color: '#334155' },
  modeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 10,
  },
  modeCardActive: { borderColor: '#f97316', backgroundColor: '#fff7ed' },
  modeTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  modeDesc: { fontSize: 11, color: '#64748b' },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    backgroundColor: '#f8fafc',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
  },
  dayLabel: { width: 34, fontSize: 12, fontWeight: '800', color: '#334155' },
  timeInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 8,
    paddingVertical: 5,
    fontSize: 12,
    width: 66,
    textAlign: 'center',
  },
  saveFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f97316',
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 10,
  },
  reportsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0f172a',
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 10,
  },
  btnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 14,
    paddingVertical: 13,
  },
  logoutText: { color: '#dc2626', fontSize: 14, fontWeight: '800' },
});
