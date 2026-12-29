import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../config/api';

const CATEGORIES = [
  { value: 'order_issue', label: 'Order Issue' },
  { value: 'late_delivery', label: 'Late Delivery' },
  { value: 'payment_issue', label: 'Payment Issue' },
  { value: 'customer_issue', label: 'Customer Issue' },
  { value: 'restaurant_issue', label: 'Restaurant Issue' },
  { value: 'app_bug', label: 'App Problem' },
  { value: 'other', label: 'Other' },
];

const STATUS_COLORS = {
  open: { bg: '#fef3c7', text: '#92400e' },
  in_review: { bg: '#dbeafe', text: '#1e40af' },
  resolved: { bg: '#d1fae5', text: '#065f46' },
  dismissed: { bg: '#e2e8f0', text: '#334155' },
};

export default function ReportsModal({ visible, onClose }) {
  const [reports, setReports] = useState([]);
  const [category, setCategory] = useState('order_issue');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/reports');
      setReports(res.data?.data || []);
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    if (visible) load();
  }, [visible, load]);

  const handleSubmit = async () => {
    if (!subject.trim() || !description.trim()) {
      setNotice('Please enter both subject and details.');
      return;
    }
    setSubmitting(true);
    setNotice('');
    try {
      await api.post('/reports', {
        category,
        order_number: orderNumber.trim() || null,
        subject: subject.trim(),
        description: description.trim(),
      });
      setOrderNumber('');
      setSubject('');
      setDescription('');
      setNotice('Report submitted! Admin will review it shortly.');
      load();
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Reports & Support</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.body}>
          {notice ? (
            <View style={styles.noticeBox}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Submit a New Report</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c.value}
                    onPress={() => setCategory(c.value)}
                    style={[styles.chip, category === c.value && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, category === c.value && styles.chipTextActive]}>
                      {c.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>

            <TextInput
              value={orderNumber}
              onChangeText={setOrderNumber}
              placeholder="Order # (optional, e.g. BB-10038)"
              style={styles.input}
            />
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Subject"
              style={styles.input}
            />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Describe what happened..."
              multiline
              numberOfLines={3}
              style={[styles.input, { minHeight: 74, textAlignVertical: 'top' }]}
            />
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={submitting}
              style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
            >
              <Text style={styles.submitText}>
                {submitting ? 'Submitting...' : 'Submit Report'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>My Submitted Reports ({reports.length})</Text>
          {reports.map((r) => {
            const sc = STATUS_COLORS[r.status] || STATUS_COLORS.dismissed;
            return (
              <View key={r.id} style={styles.card}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.reportNum}>{r.report_number}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
                    <Text style={[styles.statusText, { color: sc.text }]}>{r.status_label}</Text>
                  </View>
                </View>
                <Text style={styles.reportSub}>{r.subject}</Text>
                <Text style={styles.reportDesc}>{r.description}</Text>
                {(r.admin_action || r.admin_feedback) ? (
                  <View style={styles.feedbackBox}>
                    <Text style={styles.feedbackTitle}>Admin Feedback</Text>
                    {r.admin_action ? (
                      <Text style={styles.feedbackText}>Action: {r.admin_action}</Text>
                    ) : null}
                    {r.admin_feedback ? (
                      <Text style={styles.feedbackText}>{r.admin_feedback}</Text>
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '800' },
  closeBtn: { padding: 4 },
  body: { padding: 14, paddingBottom: 30 },
  noticeBox: {
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  noticeText: { color: '#065f46', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginBottom: 10 },
  sectionTitle: { fontSize: 13, fontWeight: '800', color: '#334155', marginBottom: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f1f5f9',
  },
  chipActive: { backgroundColor: '#f97316' },
  chipText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  chipTextActive: { color: '#fff' },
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
  submitBtn: {
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  submitText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  reportNum: { fontSize: 12, fontWeight: '800', color: '#0f172a' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: '800' },
  reportSub: { fontSize: 13, fontWeight: '700', color: '#0f172a', marginTop: 6 },
  reportDesc: { fontSize: 12, color: '#475569', marginTop: 3 },
  feedbackBox: {
    marginTop: 8,
    backgroundColor: '#ecfdf5',
    borderRadius: 10,
    padding: 9,
    borderWidth: 1,
    borderColor: '#a7f3d0',
  },
  feedbackTitle: { fontSize: 11, fontWeight: '800', color: '#065f46' },
  feedbackText: { fontSize: 11, color: '#065f46', marginTop: 2 },
});
