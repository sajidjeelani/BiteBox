import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../config/api';

const FALLBACK_CATEGORIES = [
  { key: 'restaurant_issue', label: 'Restaurant Issue' },
  { key: 'order_issue', label: 'Order Issue' },
  { key: 'rider_issue', label: 'Rider Issue' },
  { key: 'payment_issue', label: 'Payment Issue' },
  { key: 'app_bug', label: 'App Bug' },
  { key: 'other', label: 'Other' },
];

const STATUS_STYLE = {
  open: { bg: '#fffbeb', text: '#b45309' },
  in_review: { bg: '#eff6ff', text: '#1d4ed8' },
  resolved: { bg: '#ecfdf5', text: '#047857' },
  dismissed: { bg: '#f1f5f9', text: '#475569' },
};

export default function ReportsModal({ visible, onClose, initialPrefill }) {
  const [tab, setTab] = useState('submit');
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [reports, setReports] = useState([]);
  const [category, setCategory] = useState('restaurant_issue');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [catRes, repRes] = await Promise.all([
        api.get('/reports/categories'),
        api.get('/reports'),
      ]);
      const cats = catRes.data?.data;
      if (Array.isArray(cats) && cats.length) {
        setCategories(
          cats.map((c) => (typeof c === 'string' ? { key: c, label: c.replace(/_/g, ' ') } : c))
        );
      }
      setReports(repRes.data?.data || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    loadData();
    if (initialPrefill) {
      if (initialPrefill.category) setCategory(initialPrefill.category);
      if (initialPrefill.subject) setSubject(initialPrefill.subject);
      setTab('submit');
    }
  }, [visible, initialPrefill, loadData]);

  const handleSubmit = async () => {
    if (!subject.trim() || !description.trim()) {
      setError('Subject and details are required.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await api.post('/reports', {
        category,
        subject: subject.trim(),
        description: description.trim(),
        order_id: initialPrefill?.order_id || undefined,
      });
      setSubject('');
      setDescription('');
      setNotice('Report submitted. Admin will review and reply here.');
      await loadData();
      setTab('history');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <Text style={styles.title}>Reports & Support</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#64748b" />
            </TouchableOpacity>
          </View>

          <View style={styles.tabRow}>
            <TouchableOpacity
              onPress={() => setTab('submit')}
              style={[styles.tabBtn, tab === 'submit' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'submit' && styles.tabTextActive]}>
                Submit Report
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setTab('history')}
              style={[styles.tabBtn, tab === 'history' && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, tab === 'history' && styles.tabTextActive]}>
                My Reports ({reports.length})
              </Text>
            </TouchableOpacity>
          </View>

          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <ScrollView style={{ maxHeight: 420 }}>
            {tab === 'submit' ? (
              <View>
                <Text style={styles.label}>Category</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, marginBottom: 10 }}>
                  {categories.map((cat) => {
                    const key = cat.key || cat.value || cat.id;
                    const active = category === key;
                    return (
                      <TouchableOpacity
                        key={key}
                        onPress={() => setCategory(key)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && { color: '#fff' }]}>
                          {cat.label || key}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <Text style={styles.label}>Subject *</Text>
                <TextInput
                  value={subject}
                  onChangeText={setSubject}
                  placeholder="Brief issue title"
                  style={styles.input}
                />

                <Text style={styles.label}>Details *</Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder="Explain what happened..."
                  multiline
                  style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
                />

                <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={saving}>
                  <Text style={styles.submitText}>{saving ? 'Submitting...' : 'Submit Report'}</Text>
                </TouchableOpacity>
              </View>
            ) : reports.length === 0 ? (
              <Text style={styles.empty}>No reports submitted yet.</Text>
            ) : (
              reports.map((r) => {
                const st = STATUS_STYLE[r.status] || STATUS_STYLE.open;
                return (
                  <View key={r.id} style={styles.reportCard}>
                    <View style={styles.reportHead}>
                      <Text style={styles.reportSubj}>{r.subject}</Text>
                      <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                        <Text style={[styles.statusText, { color: st.text }]}>
                          {String(r.status || 'open').replace(/_/g, ' ')}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.reportDesc}>{r.description}</Text>
                    {r.admin_feedback ? (
                      <View style={styles.feedbackBox}>
                        <Text style={styles.feedbackText}>
                          <Text style={{ fontWeight: '800' }}>Admin Reply: </Text>
                          {r.admin_feedback}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 18 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tabBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: '#0f172a' },
  tabText: { fontSize: 12, fontWeight: '800', color: '#475569' },
  tabTextActive: { color: '#fff' },
  notice: {
    backgroundColor: '#ecfdf5',
    color: '#047857',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  error: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  label: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 4 },
  chip: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: '#f8fafc',
  },
  chipActive: { backgroundColor: '#f97316', borderColor: '#f97316' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#334155', textTransform: 'capitalize' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 10,
  },
  submitBtn: {
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  empty: { textAlign: 'center', color: '#94a3b8', paddingVertical: 28, fontSize: 13 },
  reportCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  reportHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  reportSubj: { fontSize: 13, fontWeight: '800', color: '#0f172a', flex: 1 },
  statusPill: { borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 10, fontWeight: '800', textTransform: 'capitalize' },
  reportDesc: { fontSize: 12, color: '#475569', marginTop: 4 },
  feedbackBox: { backgroundColor: '#eff6ff', borderRadius: 8, padding: 8, marginTop: 6 },
  feedbackText: { fontSize: 11, color: '#1e40af' },
});
