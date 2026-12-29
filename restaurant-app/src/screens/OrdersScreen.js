import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import api, { formatPrice, getApiErrorMessage } from '../config/api';
import { useLanguage } from '../context/LanguageContext';
import RestaurantHeader from '../components/RestaurantHeader';
import OrderQuickViewModal from '../components/OrderQuickViewModal';

const FILTERS = [
  { key: 'active', label: 'Active' },
  { key: '', label: 'All' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function OrdersScreen() {
  const { t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('active');
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/vendor/orders', {
        params: statusFilter ? { status: statusFilter } : undefined,
      });
      setOrders(res.data?.data?.orders || []);
    } catch {
      // silent
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 6000);
    return () => clearInterval(timer);
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const updateStatus = async (orderId, nextStatus) => {
    setBusyId(orderId);
    setNotice('');
    try {
      await api.patch(`/vendor/orders/${orderId}/status`, { status: nextStatus });
      load();
    } catch (err) {
      setNotice(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const renderOrder = ({ item }) => {
    const busy = busyId === item.id;
    return (
      <View style={styles.card}>
        <View style={styles.cardHead}>
          <TouchableOpacity onPress={() => setSelectedOrder(item)}>
            <Text style={styles.orderNum}>{item.order_number} ›</Text>
          </TouchableOpacity>
          <View style={styles.headRight}>
            <View style={styles.statusPill}>
              <Text style={styles.statusText}>{item.status_label || item.status}</Text>
            </View>
            <Text style={styles.total}>{formatPrice(item.total_amount)}</Text>
          </View>
        </View>

        <Text style={styles.customer}>{item.delivery_recipient_name || item.customer?.name || 'Customer'}</Text>
        <Text style={styles.items}>
          {(item.items || []).map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
        </Text>

        {['ordered', 'pending', 'confirmed', 'preparing'].includes(item.status) && (
          <View style={styles.actions}>
            {item.status === 'ordered' || item.status === 'pending' ? (
              <TouchableOpacity
                disabled={busy}
                onPress={() => updateStatus(item.id, 'confirmed')}
                style={[styles.actBtn, { backgroundColor: '#2563eb' }]}
              >
                <Text style={styles.actText}>{t('confirm_order')}</Text>
              </TouchableOpacity>
            ) : null}

            {item.status === 'confirmed' ? (
              <TouchableOpacity
                disabled={busy}
                onPress={() => updateStatus(item.id, 'preparing')}
                style={[styles.actBtn, { backgroundColor: '#4f46e5' }]}
              >
                <Text style={styles.actText}>{t('mark_preparing')}</Text>
              </TouchableOpacity>
            ) : null}

            {item.status === 'preparing' ? (
              <TouchableOpacity
                disabled={busy}
                onPress={() => updateStatus(item.id, 'ready_for_pickup')}
                style={[styles.actBtn, { backgroundColor: '#10b981' }]}
              >
                <Text style={styles.actText}>{t('mark_ready')}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              disabled={busy}
              onPress={() => updateStatus(item.id, 'cancelled')}
              style={[styles.actBtn, { backgroundColor: '#fef2f2', borderWidth: 1, borderColor: '#fecaca' }]}
            >
              <Text style={[styles.actText, { color: '#dc2626' }]}>{t('cancel')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.root}>
      <RestaurantHeader title={t('orders')} />
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key || 'all'}
            onPress={() => setStatusFilter(f.key)}
            style={[styles.filterBtn, statusFilter === f.key && styles.filterBtnActive]}
          >
            <Text style={[styles.filterText, statusFilter === f.key && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {notice ? <Text style={styles.error}>{notice}</Text> : null}

      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        renderItem={renderOrder}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.empty}>No orders in this filter.</Text>
        }
      />

      <OrderQuickViewModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  filterRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 14, paddingVertical: 10 },
  filterBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0' },
  filterBtnActive: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
  filterText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  filterTextActive: { color: '#fff' },
  error: { marginHorizontal: 14, marginBottom: 8, padding: 8, borderRadius: 10, backgroundColor: '#fef2f2', color: '#b91c1c', fontSize: 12, fontWeight: '700' },
  list: { paddingHorizontal: 14, paddingBottom: 24 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNum: { fontSize: 15, fontWeight: '800', color: '#f97316' },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusPill: { backgroundColor: '#fff7ed', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 10, fontWeight: '800', color: '#c2410c' },
  total: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  customer: { fontSize: 13, fontWeight: '700', color: '#0f172a', marginTop: 6 },
  items: { fontSize: 12, color: '#64748b', marginTop: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  actBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  actText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  empty: { textAlign: 'center', color: '#94a3b8', fontSize: 13, paddingVertical: 40 },
});
