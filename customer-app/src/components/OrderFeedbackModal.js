import React, { useState } from 'react';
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

function StarRow({ value, onChange }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onChange(star)}>
          <Ionicons
            name={star <= value ? 'star' : 'star-outline'}
            size={28}
            color={star <= value ? '#f59e0b' : '#cbd5e1'}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

export default function OrderFeedbackModal({ visible, order, onClose, onSubmitted }) {
  const [foodRating, setFoodRating] = useState(5);
  const [foodComment, setFoodComment] = useState('');
  const [restRating, setRestRating] = useState(5);
  const [restComment, setRestComment] = useState('');
  const [riderRating, setRiderRating] = useState(5);
  const [riderComment, setRiderComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!order) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        food_rating: foodRating,
        food_comment: foodComment.trim() || null,
        restaurant_rating: restRating,
        restaurant_comment: restComment.trim() || null,
        ...(order.rider_id
          ? {
              rider_rating: riderRating,
              rider_comment: riderComment.trim() || null,
            }
          : {}),
      };
      await api.post(`/orders/${order.id}/feedback`, payload);
      setFoodComment('');
      setRestComment('');
      setRiderComment('');
      onSubmitted?.();
      onClose();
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
            <View>
              <Text style={styles.title}>Rate Order {order?.order_number}</Text>
              <Text style={styles.sub}>{order?.restaurant?.name || 'Restaurant'}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#64748b" />
            </TouchableOpacity>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <ScrollView style={{ maxHeight: 420 }}>
            <View style={styles.section}>
              <Text style={styles.label}>Food Quality *</Text>
              <StarRow value={foodRating} onChange={setFoodRating} />
              <TextInput
                value={foodComment}
                onChangeText={setFoodComment}
                placeholder="How was the taste and packaging?"
                style={styles.input}
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>Restaurant Service *</Text>
              <StarRow value={restRating} onChange={setRestRating} />
              <TextInput
                value={restComment}
                onChangeText={setRestComment}
                placeholder="Any comment for the restaurant?"
                style={styles.input}
              />
            </View>

            {order?.rider_id ? (
              <View style={styles.section}>
                <Text style={styles.label}>Rider Delivery</Text>
                <StarRow value={riderRating} onChange={setRiderRating} />
                <TextInput
                  value={riderComment}
                  onChangeText={setRiderComment}
                  placeholder="How was the delivery experience?"
                  style={styles.input}
                />
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={saving}>
              <Text style={styles.submitText}>{saving ? 'Submitting...' : 'Submit Feedback'}</Text>
            </TouchableOpacity>
          </View>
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
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  error: {
    marginTop: 8,
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
  },
  section: { marginTop: 14 },
  label: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 13,
    marginTop: 8,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 14,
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
  cancelText: { fontSize: 12, fontWeight: '800', color: '#475569' },
  submitBtn: {
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  submitText: { fontSize: 12, fontWeight: '800', color: '#fff' },
});
