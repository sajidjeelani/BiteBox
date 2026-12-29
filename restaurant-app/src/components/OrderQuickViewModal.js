import React from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPrice } from '../config/api';

export default function OrderQuickViewModal({ order, onClose }) {
  if (!order) return null;

  return (
    <Modal visible={Boolean(order)} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <View>
              <Text style={styles.orderNum}>{order.order_number}</Text>
              <Text style={styles.status}>{order.status_label || order.status}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#475569" />
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 360 }}>
            <View style={styles.section}>
              <Text style={styles.label}>CUSTOMER</Text>
              <Text style={styles.val}>{order.delivery_recipient_name || order.customer?.name || 'Customer'}</Text>
              {order.delivery_area ? <Text style={styles.sub}>{order.delivery_area}</Text> : null}
              {order.delivery_address ? <Text style={styles.sub}>{order.delivery_address}</Text> : null}
            </View>

            <View style={styles.section}>
              <Text style={styles.label}>ITEMS</Text>
              {(order.items || []).map((item, idx) => (
                <View key={item.id || idx} style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {item.quantity}x {item.item_name}
                  </Text>
                  <Text style={styles.itemPrice}>{formatPrice(item.total_price)}</Text>
                </View>
              ))}
            </View>

            {order.customer_notes ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>Customer Note</Text>
                <Text style={styles.noteText}>{order.customer_notes}</Text>
              </View>
            ) : null}

            <View style={styles.totalBox}>
              <View style={styles.itemRow}>
                <Text style={styles.sub}>Subtotal</Text>
                <Text style={styles.sub}>{formatPrice(order.subtotal)}</Text>
              </View>
              <View style={styles.itemRow}>
                <Text style={styles.sub}>Delivery Fee</Text>
                <Text style={styles.sub}>{formatPrice(order.delivery_fee)}</Text>
              </View>
              <View style={[styles.itemRow, { marginTop: 6 }]}>
                <Text style={styles.totalLabel}>Total ({String(order.payment_method || 'cod').toUpperCase()})</Text>
                <Text style={styles.totalVal}>{formatPrice(order.total_amount)}</Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 10,
    marginBottom: 10,
  },
  orderNum: { fontSize: 17, fontWeight: '800', color: '#0f172a' },
  status: { fontSize: 11, fontWeight: '700', color: '#f97316', marginTop: 2 },
  closeBtn: { padding: 6, backgroundColor: '#f1f5f9', borderRadius: 10 },
  section: { marginBottom: 12 },
  label: { fontSize: 10, fontWeight: '800', color: '#94a3b8', marginBottom: 4 },
  val: { fontSize: 14, fontWeight: '700', color: '#0f172a' },
  sub: { fontSize: 12, color: '#64748b', marginTop: 1 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  itemName: { fontSize: 13, color: '#0f172a', fontWeight: '600', flex: 1, paddingRight: 8 },
  itemPrice: { fontSize: 13, color: '#0f172a', fontWeight: '700' },
  noteBox: {
    backgroundColor: '#fff7ed',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#fed7aa',
    marginBottom: 12,
  },
  noteLabel: { fontSize: 10, fontWeight: '800', color: '#c2410c' },
  noteText: { fontSize: 12, color: '#7c2d12', marginTop: 2 },
  totalBox: {
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 10,
  },
  totalLabel: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  totalVal: { fontSize: 16, fontWeight: '800', color: '#059669' },
});
