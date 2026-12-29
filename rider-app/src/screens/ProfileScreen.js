import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import OnlineToggleHeader from '../components/OnlineToggleHeader';
import ReportsModal from '../components/ReportsModal';
import SubscriptionModal from '../components/SubscriptionModal';
import EmailPreferencesModal from '../components/EmailPreferencesModal';

export default function ProfileScreen() {
  const { logout, setUser } = useAuth();
  const { t } = useLanguage();

  const [name, setName] = useState('');
  const [reportsOpen, setReportsOpen] = useState(false);
  const [subOpen, setSubOpen] = useState(false);
  const [emailPrefsOpen, setEmailPrefsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reqField, setReqField] = useState('phone');
  const [reqValue, setReqValue] = useState('');
  const [reqReason, setReqReason] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [profRes, revRes] = await Promise.all([
        api.get('/driver/profile'),
        api.get('/driver/reviews'),
      ]);
      const u = profRes.data?.data?.user;
      if (u) {
        setName(u.name || '');
        setEmail(u.email || '');
      }
      setProfile(profRes.data?.data?.profile || null);
      setReviews(revRes.data?.data?.reviews || []);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveNameEmail = async () => {
    setSaving(true);
    setError('');
    try {
      await api.put('/driver/profile', { name: name.trim(), email: email.trim() });
      setUser((prev) => (prev ? { ...prev, name: name.trim(), email: email.trim() } : prev));
      setNotice('Name and email updated.');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangeRequest = async () => {
    if (!reqValue.trim()) {
      setError('Please enter the new requested value.');
      return;
    }
    setError('');
    try {
      await api.post('/driver/change-requests', {
        field_name: reqField,
        requested_value: reqValue.trim(),
        reason: reqReason.trim() || null,
      });
      setReqValue('');
      setReqReason('');
      setNotice('Change request sent to Super Admin.');
      setTimeout(() => setNotice(''), 3500);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  return (
    <View style={styles.root}>
      <OnlineToggleHeader title={t('profile')} />
      <ScrollView contentContainerStyle={styles.container}>
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('profile_editable')}</Text>
          <Text style={styles.label}>Full Name</Text>
          <TextInput value={name} onChangeText={setName} style={styles.input} />
          <Text style={styles.label}>Email</Text>
          <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" style={styles.input} />
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSaveNameEmail} disabled={saving}>
            <Text style={styles.primaryBtnText}>{saving ? t('saving') : t('save')}</Text>
          </TouchableOpacity>
        </View>

        {profile && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Locked Vehicle &amp; Docs</Text>
            <Text style={styles.meta}>Vehicle: {profile.vehicle_type} {profile.vehicle_number ? `(${profile.vehicle_number})` : ''}</Text>
            <Text style={styles.meta}>CNIC: {profile.cnic_number || '—'}</Text>
            <Text style={styles.meta}>Licence: {profile.licence_number || '—'}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('request_edit')}</Text>
          <Text style={styles.label}>Field (phone / vehicle_number / address / cnic_number)</Text>
          <TextInput value={reqField} onChangeText={setReqField} style={styles.input} />
          <Text style={styles.label}>Requested Value</Text>
          <TextInput value={reqValue} onChangeText={setReqValue} style={styles.input} />
          <Text style={styles.label}>Reason (optional)</Text>
          <TextInput value={reqReason} onChangeText={setReqReason} style={styles.input} />
          <TouchableOpacity style={styles.darkBtn} onPress={handleChangeRequest}>
            <Text style={styles.primaryBtnText}>{t('send_request')}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t('reviews')} ({reviews.length})</Text>
          {reviews.length === 0 ? (
            <Text style={styles.meta}>No reviews yet.</Text>
          ) : (
            reviews.slice(0, 5).map((r) => (
              <View key={r.id} style={styles.reviewRow}>
                <Text style={styles.reviewHead}>
                  ⭐ {r.rating} — {r.customer_name}
                </Text>
                {r.comment ? <Text style={styles.meta}>{r.comment}</Text> : null}
              </View>
            ))
          )}
        </View>

        <TouchableOpacity
          style={[styles.primaryBtn, { marginBottom: 10, flexDirection: 'row', justifyContent: 'center', gap: 8 }]}
          onPress={() => setSubOpen(true)}
        >
          <Ionicons name="ribbon-outline" size={16} color="#fff" />
          <Text style={styles.primaryBtnText}>Subscription Packages</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.darkBtn, { marginBottom: 10, flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: '#334155' }]}
          onPress={() => setEmailPrefsOpen(true)}
        >
          <Ionicons name="mail-outline" size={16} color="#fff" />
          <Text style={styles.primaryBtnText}>Email Preferences</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.darkBtn, { marginBottom: 10, flexDirection: 'row', justifyContent: 'center', gap: 8 }]}
          onPress={() => setReportsOpen(true)}
        >
          <Ionicons name="flag-outline" size={16} color="#fff" />
          <Text style={styles.primaryBtnText}>Reports & Support</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={18} color="#dc2626" />
          <Text style={styles.logoutText}>{t('sign_out')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <ReportsModal visible={reportsOpen} onClose={() => setReportsOpen(false)} />
      <SubscriptionModal visible={subOpen} onClose={() => setSubOpen(false)} targetType="deliveryman" />
      <EmailPreferencesModal visible={emailPrefsOpen} onClose={() => setEmailPrefsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 14, paddingBottom: 32 },
  notice: { backgroundColor: '#ecfdf5', color: '#047857', padding: 10, borderRadius: 10, marginBottom: 10, fontSize: 12, fontWeight: '700' },
  error: { backgroundColor: '#fef2f2', color: '#b91c1c', padding: 10, borderRadius: 10, marginBottom: 10, fontSize: 12, fontWeight: '700' },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, marginBottom: 12, borderWidth: 1, borderColor: '#e2e8f0' },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  label: { fontSize: 11, fontWeight: '700', color: '#475569', marginBottom: 4 },
  meta: { fontSize: 12, color: '#475569', marginBottom: 4 },
  input: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, backgroundColor: '#f8fafc', marginBottom: 10, color: '#0f172a' },
  primaryBtn: { backgroundColor: '#f97316', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  darkBtn: { backgroundColor: '#0f172a', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  reviewRow: { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 8, marginTop: 8 },
  reviewHead: { fontSize: 12, fontWeight: '700', color: '#0f172a' },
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
    marginTop: 4,
  },
  logoutText: { color: '#dc2626', fontSize: 14, fontWeight: '800' },
});
