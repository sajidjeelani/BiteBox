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
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../config/api';
import { useLanguage } from '../context/LanguageContext';
import OnlineToggleHeader from '../components/OnlineToggleHeader';

const DEFAULT_PAYMENTS = {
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
  const { t, isRomanUrdu } = useLanguage();
  const [form, setForm] = useState(DEFAULT_PAYMENTS);
  const [allowDirect, setAllowDirect] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/driver/payments')
      .then((res) => {
        const d = res.data?.data;
        if (d) {
          setAllowDirect(Boolean(d.allow_direct_payment));
          setForm({ ...DEFAULT_PAYMENTS, ...(d.payment_settings || {}) });
        }
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  const pickAndUploadQr = async (key) => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError('Gallery permission is required to upload a QR code.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });
    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setUploadingKey(key);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', {
        uri: asset.uri,
        name: asset.fileName || 'qr.jpg',
        type: asset.mimeType || 'image/jpeg',
      });
      const res = await api.post('/driver/payments/qr', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.url;
      if (url) {
        setForm((prev) => ({ ...prev, [key]: url }));
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setUploadingKey('');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await api.put('/driver/payments', { payment_settings: form });
      setNotice(isRomanUrdu ? 'Payment settings save ho gayin!' : 'Payment settings saved!');
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const renderMethod = (label, enabledKey, titleKey, numberKey, qrKey, isBank = false) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{label}</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>{t('enabled')}</Text>
          <Switch
            value={Boolean(form[enabledKey])}
            onValueChange={(v) => setForm((p) => ({ ...p, [enabledKey]: v }))}
            trackColor={{ false: '#cbd5e1', true: '#fdba74' }}
            thumbColor={form[enabledKey] ? '#f97316' : '#f1f5f9'}
          />
        </View>
      </View>

      <Text style={styles.label}>{t('account_title')}</Text>
      <TextInput
        value={form[titleKey] || ''}
        onChangeText={(v) => setForm((p) => ({ ...p, [titleKey]: v }))}
        style={styles.input}
      />

      <Text style={styles.label}>{isBank ? t('iban_number') : t('wallet_number')}</Text>
      <TextInput
        value={form[numberKey] || ''}
        onChangeText={(v) => setForm((p) => ({ ...p, [numberKey]: v }))}
        style={styles.input}
      />

      {isBank && (
        <>
          <Text style={styles.label}>{t('bank_name')}</Text>
          <TextInput
            value={form.bank_name || ''}
            onChangeText={(v) => setForm((p) => ({ ...p, bank_name: v }))}
            style={styles.input}
          />
        </>
      )}

      <View style={styles.qrBox}>
        {form[qrKey] ? (
          <Image source={{ uri: form[qrKey] }} style={styles.qrImg} resizeMode="contain" />
        ) : (
          <Ionicons name="qr-code-outline" size={44} color="#cbd5e1" />
        )}
        <TouchableOpacity
          style={styles.uploadBtn}
          disabled={uploadingKey === qrKey}
          onPress={() => pickAndUploadQr(qrKey)}
        >
          <Ionicons name="cloud-upload-outline" size={16} color="#334155" />
          <Text style={styles.uploadBtnText}>
            {uploadingKey === qrKey ? t('uploading') : t('upload_qr')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <OnlineToggleHeader title={t('payments_qr')} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={[styles.banner, allowDirect ? styles.bannerOk : styles.bannerWarn]}>
          <Text style={[styles.bannerText, { color: allowDirect ? '#065f46' : '#92400e' }]}>
            {allowDirect
              ? isRomanUrdu
                ? 'Super Admin ne Direct Payment chalu kar di hai.'
                : 'Direct Payment is enabled by Super Admin.'
              : isRomanUrdu
              ? 'Direct Payment abhi Admin ki taraf se band hai — details save rakh sakte hain.'
              : 'Direct Payment is currently disabled by Admin — you can save your details now.'}
          </Text>
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        {loading ? (
          <Text style={styles.loadingText}>{t('loading')}</Text>
        ) : (
          <>
            {renderMethod('EasyPaisa', 'easypaisa_enabled', 'easypaisa_account_title', 'easypaisa_number', 'easypaisa_qr_url')}
            {renderMethod('JazzCash', 'jazzcash_enabled', 'jazzcash_account_title', 'jazzcash_number', 'jazzcash_qr_url')}
            {renderMethod('Bank Transfer', 'bank_enabled', 'bank_account_title', 'bank_iban', 'bank_qr_url', true)}

            <View style={styles.card}>
              <Text style={styles.label}>{t('instructions')}</Text>
              <TextInput
                value={form.payment_instructions || ''}
                onChangeText={(v) => setForm((p) => ({ ...p, payment_instructions: v }))}
                multiline
                numberOfLines={3}
                style={[styles.input, { height: 76, textAlignVertical: 'top' }]}
              />
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.7 }]}
              disabled={saving}
              onPress={handleSave}
            >
              <Text style={styles.saveBtnText}>{saving ? t('saving') : t('save')}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 14, paddingBottom: 32 },
  banner: { borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1 },
  bannerOk: { backgroundColor: '#ecfdf5', borderColor: '#a7f3d0' },
  bannerWarn: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  bannerText: { fontSize: 12, fontWeight: '700' },
  notice: {
    backgroundColor: '#ecfdf5',
    color: '#047857',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  error: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  loadingText: { textAlign: 'center', marginTop: 24, color: '#64748b' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  switchLabel: { fontSize: 11, fontWeight: '700', color: '#475569' },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    backgroundColor: '#f8fafc',
    marginBottom: 10,
    color: '#0f172a',
  },
  qrBox: {
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#cbd5e1',
    borderRadius: 12,
    padding: 14,
    backgroundColor: '#f8fafc',
  },
  qrImg: { width: 110, height: 110, marginBottom: 10, borderRadius: 8 },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  uploadBtnText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  saveBtn: {
    backgroundColor: '#f97316',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
