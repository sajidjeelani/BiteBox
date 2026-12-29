import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AppHeader from '../components/AppHeader';
import OrderFeedbackModal from '../components/OrderFeedbackModal';
import ReportsModal from '../components/ReportsModal';

const STEPS = ['ordered', 'confirmed', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered'];
const STEP_LABELS = ['Ordered', 'Confirmed', 'Preparing', 'Ready', 'Picked Up', 'Delivered'];

export default function OrdersScreen({ navigation }) {
  const { user, currencySymbol } = useAuth();
  const { t } = useLanguage();
  const [scope, setScope] = useState('active');
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [rateOrder, setRateOrder] = useState(null);
  const [reportOrder, setReportOrder] = useState(null);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/orders', { params: { scope } });
      setOrders(res.data?.data || []);
    } catch {
      // silent
    }
  }, [user, scope]);

  useEffect(() => {
    load();
    const timer = scope === 'active' ? setInterval(load, 10000) : null;
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [load, scope]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  if (!user) {
    return (
      <View style={styles.root}>
        <AppHeader title={t('orders')} />
        <View style={styles.emptyWrap}>
          <Ionicons name="receipt-outline" size={44} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>Sign in to track your orders</Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.loginBtnText}>{t('sign_in')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader title={t('orders')} />

      <View style={styles.scopeRow}>
        <TouchableOpacity
          onPress={() => setScope('active')}
          style={[styles.scopeBtn, scope === 'active' && styles.scopeBtnActive]}
        >
          <Text style={[styles.scopeText, scope === 'active' && styles.scopeTextActive]}>
            {t('active_orders')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setScope('history')}
          style={[styles.scopeBtn, scope === 'history' && styles.scopeBtnActive]}
        >
          <Text style={[styles.scopeText, scope === 'history' && styles.scopeTextActive]}>
            {t('order_history')}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={orders}
        keyExtractor={(o) => String(o.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {scope === 'active' ? 'No active orders right now.' : 'No past orders yet.'}
          </Text>
        }
        renderItem={({ item: order }) => {
          const stepIdx = STEPS.indexOf(order.status === 'pending' ? 'ordered' : order.status);
          const displayStatus =
            order.status === 'out_for_delivery' ? 'Picked Up' : order.status_label || order.status;
          const etaMins = order.eta?.minutes ?? order.eta?.eta_minutes;
          const isLiveGps = Boolean(order.eta?.is_live_gps);

          return (
            <View style={styles.card}>
              <View style={styles.cardHead}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderNum}>{order.order_number}</Text>
                  <Text style={styles.restName}>{order.restaurant?.name || 'Restaurant'}</Text>
                </View>
                <View style={styles.statusPill}>
                  <Text style={styles.statusText}>{displayStatus}</Text>
                </View>
              </View>

              {scope === 'active' && etaMins ? (
                <View style={styles.etaBox}>
                  <Ionicons name="time-outline" size={14} color="#047857" />
                  <Text style={styles.etaText}>
                    {t('expected_arrival')}: in {etaMins} minutes
                  </Text>
                  {isLiveGps ? (
                    <View style={styles.livePill}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveText}>{t('live_gps')}</Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              {scope === 'active' && order.status !== 'cancelled' ? (
                <View style={styles.progressRow}>
                  {STEPS.map((s, idx) => (
                    <View key={s} style={{ flex: 1, alignItems: 'center' }}>
                      <View
                        style={[
                          styles.bar,
                          { backgroundColor: idx <= stepIdx ? '#f97316' : '#e2e8f0' },
                        ]}
                      />
                      <Text
                        style={[
                          styles.barLabel,
                          { color: idx <= stepIdx ? '#ea580c' : '#94a3b8' },
                        ]}
                        numberOfLines={1}
                      >
                        {STEP_LABELS[idx]}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}

              <Text style={styles.itemsText}>
                {(order.items || []).map((i) => `${i.quantity}x ${i.item_name}`).join(', ')}
              </Text>

              <View style={styles.footer}>
                <Text style={styles.totalText}>
                  {String(order.payment_method || 'COD').toUpperCase()}: {formatPrice(order.total_amount, currencySymbol)}
                </Text>
                <View style={{ flexDirection: 'row', gap: 7 }}>
                  <TouchableOpacity
                    style={styles.reportBtn}
                    onPress={() => setReportOrder(order)}
                  >
                    <Ionicons name="flag-outline" size={13} color="#dc2626" />
                    <Text style={styles.reportText}>{t('report')}</Text>
                  </TouchableOpacity>
                  {order.status === 'delivered' && !order.has_feedback ? (
                    <TouchableOpacity
                      style={styles.rateBtn}
                      onPress={() => setRateOrder(order)}
                    >
                      <Ionicons name="star-outline" size={13} color="#fff" />
                      <Text style={styles.rateText}>{t('rate_order')}</Text>
                    </TouchableOpacity>
                  ) : null}
                  {order.has_feedback && order.feedback ? (
                    <View style={styles.ratedPill}>
                      <Ionicons name="star" size={12} color="#f59e0b" />
                      <Text style={styles.ratedText}>{order.feedback.food_rating}/5</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          );
        }}
      />

      <OrderFeedbackModal
        visible={Boolean(rateOrder)}
        order={rateOrder}
        onClose={() => setRateOrder(null)}
        onSubmitted={load}
      />

      <ReportsModal
        visible={Boolean(reportOrder)}
        onClose={() => setReportOrder(null)}
        initialPrefill={
          reportOrder
            ? {
                category: 'order_issue',
                subject: `Order ${reportOrder.order_number} issue`,
                order_id: reportOrder.id,
              }
            : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: '#334155', marginTop: 10 },
  loginBtn: { backgroundColor: '#f97316', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 11, marginTop: 14 },
  loginBtnText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  scopeRow: { flexDirection: 'row', gap: 8, padding: 14, paddingBottom: 6 },
  scopeBtn: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  scopeBtnActive: { backgroundColor: '#f97316', borderColor: '#f97316' },
  scopeText: { fontSize: 12, fontWeight: '800', color: '#475569' },
  scopeTextActive: { color: '#fff' },
  list: { padding: 14, paddingTop: 8, paddingBottom: 28 },
  emptyText: { textAlign: 'center', color: '#94a3b8', fontSize: 13, paddingVertical: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  orderNum: { fontSize: 14, fontWeight: '900', color: '#0f172a' },
  restName: { fontSize: 12, color: '#64748b', marginTop: 1 },
  statusPill: { backgroundColor: '#fff7ed', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 10, fontWeight: '800', color: '#c2410c' },
  etaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginTop: 10,
  },
  etaText: { fontSize: 12, fontWeight: '800', color: '#065f46', flex: 1 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#059669',
    borderRadius: 99,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  liveDot: { width: 6, height: 6, borderRadius: 99, backgroundColor: '#fff' },
  liveText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  progressRow: { flexDirection: 'row', gap: 4, marginTop: 12 },
  bar: { height: 4, width: '100%', borderRadius: 99 },
  barLabel: { fontSize: 8, fontWeight: '700', marginTop: 3 },
  itemsText: { fontSize: 12, color: '#475569', marginTop: 10 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    flexWrap: 'wrap',
    gap: 8,
  },
  totalText: { fontSize: 13, fontWeight: '900', color: '#0f172a' },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#fef2f2',
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  reportText: { fontSize: 11, fontWeight: '800', color: '#dc2626' },
  rateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f97316',
    borderRadius: 9,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  rateText: { fontSize: 11, fontWeight: '800', color: '#fff' },
  ratedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#fffbeb',
    borderRadius: 9,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  ratedText: { fontSize: 11, fontWeight: '800', color: '#b45309' },
});
