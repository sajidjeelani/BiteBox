import React, { useCallback, useEffect, useState } from 'react';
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
import AppHeader from '../components/AppHeader';
import ReportsModal from '../components/ReportsModal';
import EmailPreferencesModal from '../components/EmailPreferencesModal';

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [addresses, setAddresses] = useState([]);
  const [label, setLabel] = useState('Home');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [emailPrefsOpen, setEmailPrefsOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/addresses');
      setAddresses(res.data?.data || []);
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const addAddress = async () => {
    if (!phone.trim() || !street.trim()) {
      setError('Phone and street address are required.');
      return;
    }
    setError('');
    setNotice('');
    try {
      await api.post('/addresses', {
        label: label.trim() || 'Home',
        recipient_name: user?.name,
        phone: phone.trim(),
        street_address: street.trim(),
        area: area.trim() || null,
      });
      setStreet('');
      setArea('');
      setShowAdd(false);
      setNotice('Address saved.');
      loadAddresses();
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const deleteAddress = async (id) => {
    try {
      await api.delete(`/addresses/${id}`);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  if (!user) {
    return (
      <View style={styles.root}>
        <AppHeader title={t('profile')} />
        <View style={styles.emptyWrap}>
          <Ionicons name="person-circle-outline" size={56} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Welcome to BiteBox</Text>
          <Text style={styles.emptySub}>Sign in to manage addresses, orders, and reports.</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginBtnText}>{t('sign_in')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader title={t('profile')} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.name}>{user.name}</Text>
          <Text style={styles.meta}>{user.email}</Text>
          {user.phone ? <Text style={styles.meta}>{user.phone}</Text> : null}
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.card}>
          <View style={styles.secHead}>
            <Text style={styles.secTitle}>{t('saved_addresses')} ({addresses.length})</Text>
            <TouchableOpacity onPress={() => setShowAdd((v) => !v)}>
              <Text style={styles.addLink}>{showAdd ? 'Cancel' : '+ Add'}</Text>
            </TouchableOpacity>
          </View>

          {showAdd ? (
            <View style={{ marginBottom: 12 }}>
              <TextInput value={label} onChangeText={setLabel} placeholder="Label (Home, Office)" style={styles.input} />
              <TextInput value={phone} onChangeText={setPhone} placeholder="Phone" keyboardType="phone-pad" style={styles.input} />
              <TextInput value={street} onChangeText={setStreet} placeholder="Full street address" style={styles.input} />
              <TextInput value={area} onChangeText={setArea} placeholder="Area (Sukkur)" style={styles.input} />
              <TouchableOpacity style={styles.saveAddrBtn} onPress={addAddress}>
                <Text style={styles.saveAddrText}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {addresses.length === 0 ? (
            <Text style={styles.emptyAddr}>No saved addresses yet.</Text>
          ) : (
            addresses.map((a) => (
              <View key={a.id} style={styles.addrRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrLabel}>{a.label}</Text>
                  <Text style={styles.addrSub}>{a.street_address}{a.area ? `, ${a.area}` : ''}</Text>
                </View>
                <TouchableOpacity onPress={() => deleteAddress(a.id)}>
                  <Ionicons name="trash-outline" size={17} color="#dc2626" />
                </TouchableOpacity>
              </View>
            ))
          )}
        </View>

        <TouchableOpacity style={[styles.reportsBtn, { backgroundColor: '#2563eb' }]} onPress={() => setEmailPrefsOpen(true)}>
          <Ionicons name="mail-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>Email Notifications</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.reportsBtn} onPress={() => setReportsOpen(true)}>
          <Ionicons name="flag-outline" size={18} color="#fff" />
          <Text style={styles.btnText}>{t('reports_support')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <Ionicons name="log-out-outline" size={18} color="#dc2626" />
          <Text style={styles.logoutText}>{t('sign_out')}</Text>
        </TouchableOpacity>
      </ScrollView>

      <EmailPreferencesModal visible={emailPrefsOpen} onClose={() => setEmailPrefsOpen(false)} />
      <ReportsModal visible={reportsOpen} onClose={() => setReportsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: '#0f172a', marginTop: 8 },
  emptySub: { fontSize: 12, color: '#64748b', marginTop: 4, textAlign: 'center' },
  loginBtn: { backgroundColor: '#f97316', borderRadius: 12, paddingHorizontal: 26, paddingVertical: 12, marginTop: 16 },
  loginBtnText: { color: '#fff', fontWeight: '800', fontSize: 14 },
  container: { padding: 14, paddingBottom: 32 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  name: { fontSize: 18, fontWeight: '900', color: '#0f172a' },
  meta: { fontSize: 12, color: '#475569', marginTop: 2 },
  notice: { backgroundColor: '#ecfdf5', color: '#047857', padding: 10, borderRadius: 10, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  error: { backgroundColor: '#fef2f2', color: '#b91c1c', padding: 10, borderRadius: 10, fontSize: 12, fontWeight: '700', marginBottom: 10 },
  secHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  secTitle: { fontSize: 12, fontWeight: '800', color: '#0f172a', textTransform: 'uppercase' },
  addLink: { fontSize: 12, fontWeight: '800', color: '#f97316' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 8,
  },
  saveAddrBtn: { backgroundColor: '#f97316', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
  saveAddrText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  emptyAddr: { fontSize: 12, color: '#94a3b8' },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  addrLabel: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  addrSub: { fontSize: 11, color: '#64748b' },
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
