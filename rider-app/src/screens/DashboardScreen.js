import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import OnlineToggleHeader from '../components/OnlineToggleHeader';

export default function DashboardScreen() {
  const { setUser } = useAuth();
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [chartMode, setChartMode] = useState('daily');

  const load = useCallback(async () => {
    try {
      const res = await api.get('/driver/dashboard');
      const payload = res.data?.data || null;
      setData(payload);
      if (payload?.driver && typeof payload.driver.is_online !== 'undefined') {
        const nextOnline = Boolean(payload.driver.is_online);
        setUser((prev) =>
          prev && prev.is_online !== nextOnline
            ? { ...prev, is_online: nextOnline }
            : prev
        );
      }
    } catch {
      // silent
    }
  }, [setUser]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const stats = data?.stats || {};
  const rawChartData =
    chartMode === 'daily'
      ? data?.earnings_chart?.daily || []
      : data?.earnings_chart?.monthly || [];
  // Show newest / current date first (from end date backwards)
  const chartData = [...rawChartData].reverse();
  const maxVal = Math.max(100, ...chartData.map((d) => Number(d.amount || d.earning || 0)));
  const periodTotal = chartData.reduce((sum, d) => sum + Number(d.amount || d.earning || 0), 0);
  const periodOrders = chartData.reduce((sum, d) => sum + Number(d.orders || 0), 0);

  return (
    <View style={styles.root}>
      <OnlineToggleHeader title={t('dashboard')} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.grid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('total_earning')}</Text>
            <Text style={[styles.kpiVal, { color: '#059669' }]}>
              {formatPrice(stats.total_earning)}
            </Text>
            <Text style={styles.kpiSub}>Today: {formatPrice(stats.today_earning)}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('cash_in_hand')}</Text>
            <Text style={styles.kpiVal}>{formatPrice(stats.cash_in_hand)}</Text>
            <Text style={styles.kpiSub}>COD Today: {formatPrice(stats.cod_collected_today ?? 0)}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('delivered_today')}</Text>
            <Text style={styles.kpiVal}>{stats.delivered_today ?? 0}</Text>
            <Text style={styles.kpiSub}>Total: {stats.total_delivered ?? 0}</Text>
          </View>

          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{t('active_orders')}</Text>
            <Text style={[styles.kpiVal, { color: '#f97316' }]}>
              {stats.active_orders ?? 0}
            </Text>
            <Text style={styles.kpiSub}>
              {t('my_rating')}: {stats.avg_rating ?? '—'}
            </Text>
          </View>
        </View>

        {/* Assigned Package */}
        <View style={styles.packageCard}>
          <Ionicons name="cube-outline" size={22} color="#4f46e5" />
          <View style={{ flex: 1 }}>
            <Text style={styles.packageLabel}>ASSIGNED PACKAGE</Text>
            <Text style={styles.packageName}>
              {data?.driver?.package?.name || 'No package assigned yet'}
            </Text>
          </View>
        </View>

        {/* Earnings Chart with amounts always visible above bars */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View style={{ flex: 1, minWidth: 150 }}>
              <Text style={styles.chartTitle}>{t('earnings_overview')}</Text>
              <Text style={styles.kpiSub}>
                {formatPrice(periodTotal)} • {periodOrders} {periodOrders === 1 ? 'order' : 'orders'}
              </Text>
            </View>
            <View style={styles.modeSwitch}>
              <TouchableOpacity
                onPress={() => setChartMode('daily')}
                style={[styles.modeBtn, chartMode === 'daily' && styles.modeBtnActive]}
              >
                <Text style={[styles.modeText, chartMode === 'daily' && styles.modeTextActive]}>
                  {t('daily')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setChartMode('monthly')}
                style={[styles.modeBtn, chartMode === 'monthly' && styles.modeBtnActive]}
              >
                <Text style={[styles.modeText, chartMode === 'monthly' && styles.modeTextActive]}>
                  {t('monthly')}
                </Text>
              </TouchableOpacity>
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
                  const amt = Number(pt.amount ?? pt.earning ?? 0);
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
  kpiVal: { fontSize: 20, fontWeight: '800', color: '#0f172a', marginTop: 4 },
  kpiSub: { fontSize: 11, color: '#94a3b8', marginTop: 2 },
  packageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#eef2ff',
    borderWidth: 1,
    borderColor: '#c7d2fe',
    borderRadius: 16,
    padding: 14,
    marginTop: 12,
  },
  packageLabel: { fontSize: 10, fontWeight: '800', color: '#4338ca' },
  packageName: { fontSize: 14, fontWeight: '800', color: '#0f172a', marginTop: 2 },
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
  modeBtn: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  modeBtnActive: { backgroundColor: '#f97316' },
  modeText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  modeTextActive: { color: '#fff' },
  barsRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 4, paddingBottom: 4 },
  barCol: { alignItems: 'center', width: 44 },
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
