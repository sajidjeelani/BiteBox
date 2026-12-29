import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatPrice } from '../config/api';
import { useLanguage } from '../context/LanguageContext';

export default function OrderQuickViewModal({ order, onClose }) {
  const { t } = useLanguage();
  if (!order) return null;

  const isCompletedOrCancelled = ['delivered', 'cancelled'].includes(order.status);
  const items = order.items || [];

  return (
    <Modal visible={Boolean(order)} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.orderNum}>#{order.order_number}</Text>
              <Text style={styles.statusText}>
                {order.status_label || order.status} • {(order.payment_method || '').toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color="#334155" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {order.restaurant && (
              <View style={styles.card}>
                <Text style={styles.cardLabel}>{t('pickup')}</Text>
                <Text style={styles.cardTitle}>{order.restaurant.name}</Text>
                <Text style={styles.cardSub}>
                  {order.restaurant.address || order.restaurant.area || ''}
                </Text>
              </View>
            )}

            {order.customer && (
              <View style={styles.card}>
                <Text style={styles.cardLabel}>{t('customer')}</Text>
                <Text style={styles.cardTitle}>{order.customer.name}</Text>
                <Text style={styles.cardSub}>
                  {[order.customer.address, order.customer.area].filter(Boolean).join(', ')}
                </Text>
                {!isCompletedOrCancelled && order.customer.phone ? (
                  <TouchableOpacity
                    style={styles.callRow}
                    onPress={() => Linking.openURL(`tel:${order.customer.phone}`)}
                  >
                    <Ionicons name="call" size={14} color="#0284c7" />
                    <Text style={styles.callText}>{order.customer.phone}</Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            )}

            <Text style={styles.sectionHeading}>
              {t('order_items')} ({items.length})
            </Text>
            <View style={styles.itemsBox}>
              {items.map((it, idx) => (
                <View key={it.id || idx} style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {it.quantity}x {it.item_name}
                  </Text>
                  <Text style={styles.itemPrice}>{formatPrice(it.total_price)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.summaryBox}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t('subtotal')}</Text>
                <Text style={styles.summaryVal}>{formatPrice(order.subtotal)}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t('delivery_fee')}</Text>
                <Text style={styles.summaryVal}>{formatPrice(order.delivery_fee)}</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>{t('total')}</Text>
                <Text style={styles.totalVal}>{formatPrice(order.total_amount)}</Text>
              </View>
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.footerBtn} onPress={onClose}>
            <Text style={styles.footerBtnText}>{t('close')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    paddingBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  orderNum: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  statusText: { fontSize: 12, fontWeight: '600', color: '#f97316', marginTop: 2 },
  closeBtn: { padding: 6, borderRadius: 10, backgroundColor: '#f1f5f9' },
  body: { padding: 16 },
  card: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardLabel: { fontSize: 10, fontWeight: '700', color: '#f97316', letterSpacing: 0.6 },
  cardTitle: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  cardSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  callRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  callText: { fontSize: 13, fontWeight: '700', color: '#0284c7' },
  sectionHeading: { fontSize: 12, fontWeight: '800', color: '#475569', marginTop: 6, marginBottom: 6 },
  itemsBox: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  itemName: { fontSize: 13, fontWeight: '600', color: '#0f172a', flex: 1, paddingRight: 8 },
  itemPrice: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  summaryBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  summaryLabel: { fontSize: 12, color: '#64748b' },
  summaryVal: { fontSize: 12, fontWeight: '700', color: '#334155' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#cbd5e1', marginTop: 6, paddingTop: 8 },
  totalLabel: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  totalVal: { fontSize: 15, fontWeight: '800', color: '#f97316' },
  footerBtn: {
    marginHorizontal: 16,
    backgroundColor: '#0f172a',
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
  },
  footerBtnText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
