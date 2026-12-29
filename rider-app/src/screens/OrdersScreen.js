import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Linking,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice, getApiErrorMessage } from '../config/api';
import { useLanguage } from '../context/LanguageContext';
import OnlineToggleHeader from '../components/OnlineToggleHeader';
import OrderQuickViewModal from '../components/OrderQuickViewModal';

export default function OrdersScreen({ initialScope = 'active' }) {
  const { t } = useLanguage();
  const [scope, setScope] = useState(initialScope);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [quickViewOrder, setQuickViewOrder] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await api.get('/driver/orders', { params: { scope } });
      setOrders(res.data?.data || []);
      setError('');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      if (!silent) setLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    load(false);
    const timer = setInterval(() => load(true), 6000);
    return () => clearInterval(timer);
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load(true);
    setRefreshing(false);
  };

  const handleStatus = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    setError('');
    try {
      const res = await api.patch(`/driver/orders/${orderId}/status`, { status: nextStatus });
      setNotice(res.data?.message || 'Status updated.');
      setTimeout(() => setNotice(''), 3500);
      await load(true);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const tabs = initialScope === 'active'
    ? [{ key: 'active', label: t('active') }]
    : [
        { key: 'history', label: t('history') },
        { key: 'delivered', label: t('delivered') },
        { key: 'cancelled', label: t('cancelled') },
      ];

  return (
    <View style={styles.root}>
      <OnlineToggleHeader
        title={initialScope === 'active' ? t('active_deliveries') : t('order_history')}
      />

      {tabs.length > 1 && (
        <View style={styles.tabsRow}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setScope(tab.key)}
              style={[styles.tabBtn, scope === tab.key && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, scope === tab.key && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {notice ? (
        <View style={styles.noticeBox}>
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={orders}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {loading ? t('loading') : t('no_orders')}
            </Text>
          </View>
        }
        renderItem={({ item: o }) => {
          const isActive = !['delivered', 'cancelled'].includes(o.status);

          return (
            <View style={styles.card}>
              <View style={styles.cardTop}>
                <TouchableOpacity onPress={() => setQuickViewOrder(o)}>
                  <Text style={styles.orderNum}>#{o.order_number} ›</Text>
                </TouchableOpacity>
                <View style={styles.topRight}>
                  <Text style={styles.statusPill}>{o.status_label || o.status}</Text>
                  <Text style={styles.amount}>{formatPrice(o.total_amount)}</Text>
                </View>
              </View>

              <View style={styles.locBox}>
                <Text style={styles.locLabel}>{t('pickup')}</Text>
                <Text style={styles.locName}>{o.restaurant?.name}</Text>
                <Text style={styles.locSub}>
                  {o.restaurant?.address || o.restaurant?.area || ''}
                </Text>
              </View>

              <View style={styles.locBox}>
                <Text style={[styles.locLabel, { color: '#059669' }]}>{t('dropoff')}</Text>
                <Text style={styles.locName}>{o.customer?.name}</Text>
                <Text style={styles.locSub}>
                  {[o.customer?.address, o.customer?.area].filter(Boolean).join(', ')}
                </Text>
              </View>

              <View style={styles.actionsRow}>
                {isActive && o.customer?.phone ? (
                  <TouchableOpacity
                    style={styles.callBtn}
                    onPress={() => Linking.openURL(`tel:${o.customer.phone}`)}
                  >
                    <Ionicons name="call" size={14} color="#334155" />
                    <Text style={styles.callBtnText}>{t('call_customer')}</Text>
                  </TouchableOpacity>
                ) : (
                  <View />
                )}

                {isActive && (
                  <View style={styles.statusBtns}>
                    {!o.driver_status && (
                      <TouchableOpacity
                        disabled={updatingId === o.id}
                        onPress={() => handleStatus(o.id, 'at_restaurant')}
                        style={[styles.actionBtn, { backgroundColor: '#f59e0b' }]}
                      >
                        <Text style={styles.actionText}>{t('at_restaurant')}</Text>
                      </TouchableOpacity>
                    )}
                    {o.driver_status === 'at_restaurant' && (
                      <TouchableOpacity
                        disabled={updatingId === o.id}
                        onPress={() => handleStatus(o.id, 'leaving_restaurant')}
                        style={[styles.actionBtn, { backgroundColor: '#0284c7' }]}
                      >
                        <Text style={styles.actionText}>{t('leaving_restaurant')}</Text>
                      </TouchableOpacity>
                    )}
                    {o.driver_status === 'leaving_restaurant' && (
                      <TouchableOpacity
                        disabled={updatingId === o.id}
                        onPress={() => handleStatus(o.id, 'delivered')}
                        style={[styles.actionBtn, { backgroundColor: '#059669' }]}
                      >
                        <Text style={styles.actionText}>{t('mark_delivered')}</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </View>
          );
        }}
      />

      <OrderQuickViewModal order={quickViewOrder} onClose={() => setQuickViewOrder(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 14,
    marginTop: 12,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#0f172a' },
  tabText: { fontSize: 12, fontWeight: '700', color: '#64748b' },
  tabTextActive: { color: '#fff' },
  noticeBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    marginHorizontal: 14,
    marginTop: 10,
    borderRadius: 12,
    padding: 10,
  },
  noticeText: { color: '#047857', fontSize: 12, fontWeight: '700' },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    marginHorizontal: 14,
    marginTop: 10,
    borderRadius: 12,
    padding: 10,
  },
  errorText: { color: '#b91c1c', fontSize: 12, fontWeight: '700' },
  list: { padding: 14, paddingBottom: 24 },
  empty: { paddingVertical: 48, alignItems: 'center' },
  emptyText: { fontSize: 13, color: '#64748b', fontWeight: '600' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 10,
    marginBottom: 10,
  },
  orderNum: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusPill: {
    backgroundColor: '#ffedd5',
    color: '#c2410c',
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    overflow: 'hidden',
  },
  amount: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  locBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  locLabel: { fontSize: 9, fontWeight: '800', color: '#f97316', letterSpacing: 0.6 },
  locName: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginTop: 2 },
  locSub: { fontSize: 11, color: '#64748b', marginTop: 1 },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
    flexWrap: 'wrap',
    gap: 8,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  callBtnText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  statusBtns: { flexDirection: 'row', gap: 6 },
  actionBtn: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  actionText: { color: '#fff', fontSize: 11, fontWeight: '800' },
});
