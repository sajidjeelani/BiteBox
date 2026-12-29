import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import api, { formatPrice } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import RestaurantHeader from '../components/RestaurantHeader';

export default function DashboardScreen() {
  const { setRestaurant } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [chartMode, setChartMode] = useState('daily');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/vendor/dashboard');
      const payload = res.data?.data || null;
      setData(payload);
      if (payload?.restaurant) {
        setRestaurant((prev) => ({ ...(prev || {}), ...payload.restaurant }));
      }
    } catch {
      // silent
    }
  }, [setRestaurant]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const kpis = data?.kpis || {};
  const rawSeries = data?.charts?.[chartMode] || [];
  // Always display newest / current period first on the left
  const chartData = [...rawSeries].reverse();
  const maxVal = Math.max(100, ...chartData.map((d) => Number(d.earnings || 0)));
  const periodTotal = chartData.reduce((s, d) => s + Number(d.earnings || 0), 0);
  const periodOrders = chartData.reduce((s, d) => s + Number(d.orders || 0), 0);

  return (
    <View style={styles.root}>
      <RestaurantHeader title={t('dashboard')} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.grid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('today_earnings')}</Text>
            <Text style={[styles.kpiVal, { color: '#059669' }]}>{formatPrice(kpis.today_earnings)}</Text>
            <Text style={styles.kpiSub}>Orders: {kpis.today_orders ?? 0}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('total_earnings')}</Text>
            <Text style={styles.kpiVal}>{formatPrice(kpis.total_earnings)}</Text>
            <Text style={styles.kpiSub}>Avg: {formatPrice(kpis.avg_order_value)}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('active_orders')}</Text>
            <Text style={[styles.kpiVal, { color: '#f97316' }]}>{kpis.current_orders ?? 0}</Text>
            <Text style={styles.kpiSub}>All: {kpis.all_orders ?? 0}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('delivered')}</Text>
            <Text style={styles.kpiVal}>{kpis.delivered_orders ?? 0}</Text>
            <Text style={styles.kpiSub}>Menu: {kpis.menu_items_count ?? 0} items</Text>
          </View>
        </View>

        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View style={{ flex: 1, minWidth: 140 }}>
              <Text style={styles.chartTitle}>{t('earnings_overview')}</Text>
              <Text style={styles.kpiSub}>
                {formatPrice(periodTotal)} • {periodOrders} {periodOrders === 1 ? 'order' : 'orders'}
              </Text>
            </View>
            <View style={styles.modeSwitch}>
              {['daily', 'weekly', 'monthly'].map((mode) => (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setChartMode(mode)}
                  style={[styles.modeBtn, chartMode === mode && styles.modeBtnActive]}
                >
                  <Text style={[styles.modeText, chartMode === mode && styles.modeTextActive]}>
                    {t(mode)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {chartData.length === 0 ? (
            <Text style={{ textAlign: 'center', color: '#94a3b8', fontSize: 12, paddingVertical: 28 }}>
              No earnings data yet.
            </Text>
          ) : (
            <ScrollView
              key={chartMode}
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginTop: 14 }}
              contentContainerStyle={{ flexGrow: 1, paddingRight: 8 }}
            >
              <View style={styles.barsRow}>
                {chartData.map((pt, idx) => {
                  const amt = Number(pt.earnings || 0);
                  const height = amt > 0 ? Math.max(10, Math.round((amt / maxVal) * 120)) : 4;
                  return (
                    <View key={`${chartMode}-${pt.label || idx}`} style={styles.barCol}>
                      <Text style={[styles.barAmount, amt <= 0 && { color: '#cbd5e1' }]}>
                        {amt > 0 ? `Rs.${amt}` : '0'}
                      </Text>
                      <View style={styles.barTrack}>
                        <View
                          style={[
                            styles.barFill,
                            {
                              height,
                              backgroundColor: amt > 0 ? '#10b981' : '#e2e8f0',
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.barLabel}>{pt.label}</Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 14, paddingBottom: 28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  kpiCard: {
    width: '48.2%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 4,
  },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: '#64748b', textTransform: 'uppercase' },
  kpiVal: { fontSize: 19, fontWeight: '800', color: '#0f172a', marginTop: 4 },
  kpiSub: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chartHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  chartTitle: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  modeSwitch: { flexDirection: 'row', backgroundColor: '#f1f5f9', borderRadius: 10, padding: 2 },
  modeBtn: { paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#f97316' },
  modeText: { fontSize: 10, fontWeight: '700', color: '#475569' },
  modeTextActive: { color: '#fff' },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 4, paddingBottom: 4 },
  barCol: { alignItems: 'center', width: 46 },
  barAmount: { fontSize: 9, fontWeight: '800', color: '#0f172a', marginBottom: 4, minHeight: 12 },
  barTrack: {
    width: 26,
    height: 124,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: 8 },
  barLabel: { fontSize: 9, fontWeight: '600', color: '#64748b', marginTop: 4 },
});
