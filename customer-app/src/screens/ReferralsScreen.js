import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Share,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../config/api';
import AppHeader from '../components/AppHeader';

export default function ReferralsScreen({ navigation, route }) {
  const refType = route?.params?.type || 'customer';
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/referrals/dashboard', { params: { type: refType } });
      setData(res.data?.data || null);
    } catch {
      setData(null);
    } finally {
      setRefreshing(false);
    }
  }, [refType]);

  useEffect(() => {
    load();
  }, [load]);

  const handleShare = async () => {
    if (!data?.referral_url) return;
    try {
      await Share.share({
        message: `Join BiteBox using my referral code ${data.referral_code}: ${data.referral_url}`,
      });
    } catch {}
  };

  const s = data?.stats || {};

  return (
    <View style={styles.root}>
      <AppHeader title="Referral Program" showBack onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />
        }
      >
        <View style={styles.hero}>
          <Text style={styles.heroBadge}>INVITE &amp; EARN</Text>
          <Text style={styles.heroTitle}>{data?.reward_rule?.label || 'Share BiteBox & Earn Rewards'}</Text>
          <View style={styles.codeBox}>
            <View>
              <Text style={styles.codeLabel}>YOUR CODE</Text>
              <Text style={styles.codeVal}>{data?.referral_code || '—'}</Text>
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Ionicons name="share-social-outline" size={16} color="#0f172a" />
              <Text style={styles.shareBtnText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.grid}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total</Text>
            <Text style={styles.statVal}>{s.total || 0}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Pending</Text>
            <Text style={[styles.statVal, { color: '#d97706' }]}>{s.pending || 0}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Successful</Text>
            <Text style={[styles.statVal, { color: '#059669' }]}>{s.successful || 0}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>
              {refType === 'customer' ? 'Available' : 'Free Days'}
            </Text>
            <Text style={[styles.statVal, { color: '#f97316' }]}>
              {refType === 'customer' ? s.available_rewards || 0 : `+${s.extra_subscription_days || 0}d`}
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Referral History</Text>
          {(data?.referrals || []).length === 0 ? (
            <Text style={styles.empty}>No referrals yet. Share your code above to start earning!</Text>
          ) : (
            data.referrals.map((r) => (
              <View key={r.id} style={styles.row}>
                <View>
                  <Text style={styles.rowName}>{r.referred_name}</Text>
                  <Text style={styles.rowSub}>
                    {r.reward_type === 'discount_percent'
                      ? `${Number(r.reward_value)}% Off (${r.reward_status})`
                      : `+${Number(r.reward_value)} Days (${r.reward_status})`}
                  </Text>
                </View>
                <Text style={styles.rowStatus}>{String(r.status).toUpperCase()}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  container: { padding: 14, paddingBottom: 32 },
  hero: { backgroundColor: '#0f172a', borderRadius: 18, padding: 18, marginBottom: 12 },
  heroBadge: { color: '#fb923c', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: '#fff', fontSize: 20, fontWeight: '900', marginTop: 6 },
  codeBox: {
    marginTop: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeLabel: { color: '#cbd5e1', fontSize: 10, fontWeight: '700' },
  codeVal: { color: '#fff', fontSize: 18, fontWeight: '900', letterSpacing: 1.5, marginTop: 2 },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#fff', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 8 },
  shareBtnText: { color: '#0f172a', fontSize: 12, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  statCard: { flex: 1, minWidth: '45%', backgroundColor: '#fff', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#e2e8f0' },
  statLabel: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  statVal: { fontSize: 22, fontWeight: '900', color: '#0f172a', marginTop: 4 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: '#e2e8f0' },
  secTitle: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginBottom: 8 },
  empty: { fontSize: 12, color: '#64748b', textAlign: 'center', paddingVertical: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9' },
  rowName: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  rowSub: { fontSize: 11, color: '#64748b', marginTop: 2 },
  rowStatus: { fontSize: 10, fontWeight: '800', color: '#f97316' },
});
