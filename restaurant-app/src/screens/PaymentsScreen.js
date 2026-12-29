import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Switch,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import api, { getApiErrorMessage } from '../config/api';
import { useLanguage } from '../context/LanguageContext';
import RestaurantHeader from '../components/RestaurantHeader';

const EMPTY = {
  cod_enabled: true,
  easypaisa_enabled: false,
  easypaisa_account_title: '',
  easypaisa_number: '',
  easypaisa_qr_url: '',
  jazzcash_enabled: false,
  jazzcash_account_title: '',
  jazzcash_number: '',
  jazzcash_qr_url: '',
  bank_enabled: false,
  bank_name: '',
  bank_account_title: '',
  bank_iban: '',
  bank_qr_url: '',
  payment_instructions: '',
};

export default function PaymentsScreen() {
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY);
  const [allowDirect, setAllowDirect] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/vendor/restaurant')
      .then((res) => {
        const rest = res.data?.data;
        if (rest) {
          setAllowDirect(Boolean(rest.allow_direct_payment));
          setForm({ ...EMPTY, ...(rest.payment_settings || {}) });
        }
      })
      .catch(() => {});
  }, []);

  const uploadQr = async (field) => {
    setError('');
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError('Gallery permission is required to upload QR code.');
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
        name: 'qr.png',
        type: asset.mimeType || 'image/png',
      });
      const res = await api.post('/vendor/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        setForm((p) => ({ ...p, [field]: url }));
        setNotice('QR image uploaded. Tap Save to persist.');
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.put('/vendor/restaurant/payments', { payment_settings: form });
      setNotice('Payment settings saved.');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <RestaurantHeader title={t('payments_qr')} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.badge, allowDirect ? styles.badgeOn : styles.badgeOff]}>
          <Text style={[styles.badgeText, { color: allowDirect ? '#065f46' : '#475569' }]}>
            {allowDirect
              ? 'Direct Payments Enabled by Super Admin'
              : 'Direct Payments Disabled (Managed by Super Admin)'}
          </Text>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>Cash on Delivery (COD)</Text>
            <Switch
              value={Boolean(form.cod_enabled)}
              onValueChange={(v) => setForm((p) => ({ ...p, cod_enabled: v }))}
              trackColor={{ false: '#cbd5e1', true: '#10b981' }}
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>EasyPaisa</Text>
            <Switch
              value={Boolean(form.easypaisa_enabled)}
              onValueChange={(v) => setForm((p) => ({ ...p, easypaisa_enabled: v }))}
              trackColor={{ false: '#cbd5e1', true: '#10b981' }}
            />
          </View>
          <TextInput
            value={form.easypaisa_account_title}
            onChangeText={(v) => setForm((p) => ({ ...p, easypaisa_account_title: v }))}
            placeholder="Account Title"
            style={styles.input}
          />
          <TextInput
            value={form.easypaisa_number}
            onChangeText={(v) => setForm((p) => ({ ...p, easypaisa_number: v }))}
            placeholder="Wallet Number"
            keyboardType="phone-pad"
            style={styles.input}
          />
          {form.easypaisa_qr_url ? (
            <Image source={{ uri: form.easypaisa_qr_url }} style={styles.qrPreview} />
          ) : null}
          <TouchableOpacity style={styles.uploadBtn} onPress={() => uploadQr('easypaisa_qr_url')}>
            <Text style={styles.uploadText}>Upload EasyPaisa QR</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>JazzCash</Text>
            <Switch
              value={Boolean(form.jazzcash_enabled)}
              onValueChange={(v) => setForm((p) => ({ ...p, jazzcash_enabled: v }))}
              trackColor={{ false: '#cbd5e1', true: '#10b981' }}
            />
          </View>
          <TextInput
            value={form.jazzcash_account_title}
            onChangeText={(v) => setForm((p) => ({ ...p, jazzcash_account_title: v }))}
            placeholder="Account Title"
            style={styles.input}
          />
          <TextInput
            value={form.jazzcash_number}
            onChangeText={(v) => setForm((p) => ({ ...p, jazzcash_number: v }))}
            placeholder="Wallet Number"
            keyboardType="phone-pad"
            style={styles.input}
          />
          {form.jazzcash_qr_url ? (
            <Image source={{ uri: form.jazzcash_qr_url }} style={styles.qrPreview} />
          ) : null}
          <TouchableOpacity style={styles.uploadBtn} onPress={() => uploadQr('jazzcash_qr_url')}>
            <Text style={styles.uploadText}>Upload JazzCash QR</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.cardTitle}>Bank Transfer</Text>
            <Switch
              value={Boolean(form.bank_enabled)}
              onValueChange={(v) => setForm((p) => ({ ...p, bank_enabled: v }))}
              trackColor={{ false: '#cbd5e1', true: '#10b981' }}
            />
          </View>
          <TextInput
            value={form.bank_name}
            onChangeText={(v) => setForm((p) => ({ ...p, bank_name: v }))}
            placeholder="Bank Name (e.g. Meezan Bank)"
            style={styles.input}
          />
          <TextInput
            value={form.bank_account_title}
            onChangeText={(v) => setForm((p) => ({ ...p, bank_account_title: v }))}
            placeholder="Account Title"
            style={styles.input}
          />
          <TextInput
            value={form.bank_iban}
            onChangeText={(v) => setForm((p) => ({ ...p, bank_iban: v }))}
            placeholder="IBAN / Account Number"
            style={styles.input}
          />
          {form.bank_qr_url ? (
            <Image source={{ uri: form.bank_qr_url }} style={styles.qrPreview} />
          ) : null}
          <TouchableOpacity style={styles.uploadBtn} onPress={() => uploadQr('bank_qr_url')}>
            <Text style={styles.uploadText}>Upload Bank QR</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          <Text style={styles.saveText}>{saving ? t('saving') : t('save')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 14, paddingBottom: 30 },
  badge: { borderRadius: 12, padding: 10, marginBottom: 12, borderWidth: 1 },
  badgeOn: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  badgeOff: { backgroundColor: '#f8fafc', borderColor: '#cbd5e1' },
  badgeText: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
  notice: { backgroundColor: '#ecfdf5', color: '#047857', padding: 10, borderRadius: 10, marginBottom: 10, fontSize: 12, fontWeight: '700' },
  error: { backgroundColor: '#fef2f2', color: '#b91c1c', padding: 10, borderRadius: 10, marginBottom: 10, fontSize: 12, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, backgroundColor: '#f8fafc', marginBottom: 8, color: '#0f172a' },
  qrPreview: { width: 120, height: 120, borderRadius: 12, alignSelf: 'center', marginVertical: 8 },
  uploadBtn: { backgroundColor: '#e2e8f0', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  uploadText: { color: '#0f172a', fontSize: 12, fontWeight: '700' },
  saveBtn: { backgroundColor: '#f97316', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 4 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
