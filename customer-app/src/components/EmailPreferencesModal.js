import React, { useEffect, useState } from 'react';
import { View, Text, Modal, TouchableOpacity, Switch, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';

const PREF_ITEMS = [
  { key: 'new_order', label: 'New Order Emails' },
  { key: 'order_processing', label: 'Order Processing Updates' },
  { key: 'order_delivered', label: 'Order Delivered Emails' },
  { key: 'order_cancelled', label: 'Order Cancelled Emails' },
  { key: 'subscription_updates', label: 'Subscription & Plan Emails' },
  { key: 'reports_updates', label: 'Reports & Support Updates' },
];

export default function EmailPreferencesModal({ visible, onClose }) {
  const [email, setEmail] = useState('');
  const [prefs, setPrefs] = useState({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!visible) return;
    setNotice('');
    api
      .get('/email-preferences')
      .then((res) => {
        setEmail(res.data?.data?.email || '');
        setPrefs(res.data?.data?.preferences || {});
      })
      .catch(() => {});
  }, [visible]);

  const handleSave = async () => {
    setSaving(true);
    setNotice('');
    try {
      const res = await api.put('/email-preferences', prefs);
      setPrefs(res.data?.data?.preferences || prefs);
      setNotice('Email preferences saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <View>
              <Text style={styles.title}>Email Preferences</Text>
              {email ? <Text style={styles.sub}>{email}</Text> : null}
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#64748b" />
            </TouchableOpacity>
          </View>

          {notice ? <Text style={styles.notice}>{notice}</Text> : null}

          <ScrollView style={{ maxHeight: 360 }}>
            {PREF_ITEMS.map((item) => (
              <View key={item.key} style={styles.row}>
                <Text style={styles.label}>{item.label}</Text>
                <Switch
                  value={prefs[item.key] !== false}
                  onValueChange={(v) => setPrefs((p) => ({ ...p, [item.key]: v }))}
                  trackColor={{ false: '#cbd5e1', true: '#f97316' }}
                  thumbColor="#fff"
                />
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Preferences'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'center', padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 18 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 11, color: '#64748b' },
  notice: { backgroundColor: '#ecfdf5', color: '#047857', padding: 8, borderRadius: 9, fontSize: 12, fontWeight: '700', marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', flex: 1, paddingRight: 8 },
  saveBtn: { backgroundColor: '#f97316', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginTop: 12 },
  saveText: { color: '#fff', fontSize: 13, fontWeight: '800' },
});
