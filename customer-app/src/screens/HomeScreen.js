import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import AppHeader from '../components/AppHeader';

export default function HomeScreen({ navigation }) {
  const { currencySymbol } = useAuth();
  const { t } = useLanguage();
  const [cities, setCities] = useState([]);
  const [selectedCity, setSelectedCity] = useState(null);
  const [cityUnavailable, setCityUnavailable] = useState(false);
  const [storeStatus, setStoreStatus] = useState({ accepting_orders: true, close_reason: '' });
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [search, setSearch] = useState('');
  const [restaurants, setRestaurants] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadCities = useCallback(async () => {
    try {
      const res = await api.get('/cities', { params: { active_only: true } });
      const list = res.data?.data || [];
      setCities(list);
      if (list.length === 0) {
        setCityUnavailable(true);
        setSelectedCity(null);
        return null;
      }
      setCityUnavailable(false);
      setSelectedCity((prev) => {
        if (prev && list.find((c) => c.id === prev.id)) return prev;
        return list.find((c) => c.slug === 'sukkur') || list[0];
      });
      return list;
    } catch {
      return null;
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const [statusRes, catRes, restRes] = await Promise.all([
        api.get('/store-status').catch(() => null),
        api.get('/categories').catch(() => null),
        api.get('/restaurants', {
          params: {
            ...(selectedCity?.id ? { city_id: selectedCity.id } : {}),
            ...(selectedCat ? { category: selectedCat } : {}),
            ...(search.trim() ? { q: search.trim() } : {}),
          },
        }),
      ]);
      if (statusRes?.data?.data) setStoreStatus(statusRes.data.data);
      if (Array.isArray(catRes?.data?.data)) setCategories(catRes.data.data);
      setRestaurants(restRes.data?.data || []);
    } catch {
      // silent
    }
  }, [selectedCat, search, selectedCity?.id]);

  useEffect(() => {
    loadCities();
  }, [loadCities]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCities();
    await load();
    setRefreshing(false);
  };

  const cityName = selectedCity?.name || 'Sukkur';

  return (
    <View style={styles.root}>
      <AppHeader title={`BiteBox • ${cityName}`} />

      {cityUnavailable ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <Ionicons name="location-outline" size={48} color="#f97316" />
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#0f172a', textAlign: 'center', marginTop: 12 }}>
            Our services is not available in your city yet.
          </Text>
          <Text style={{ fontSize: 12, color: '#64748b', textAlign: 'center', marginTop: 6 }}>
            We are expanding across Pakistan. Pull down to refresh or check back soon.
          </Text>
        </View>
      ) : (
      <FlatList
        data={restaurants}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View style={styles.headBlock}>
            {cities.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, marginBottom: 10 }}
              >
                {cities.map((c) => {
                  const active = selectedCity?.id === c.id;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      onPress={() => setSelectedCity(c)}
                      style={[
                        styles.catChip,
                        active && { backgroundColor: '#0f172a', borderColor: '#0f172a' },
                      ]}
                    >
                      <Text style={[styles.catText, active && { color: '#fff' }]}>
                        📍 {c.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}

            {!storeStatus.accepting_orders ? (
              <View style={styles.closedBanner}>
                <Ionicons name="alert-circle" size={16} color="#b91c1c" />
                <Text style={styles.closedBannerText}>
                  {storeStatus.close_reason || 'Orders are temporarily paused right now.'}
                </Text>
              </View>
            ) : null}

            <View style={styles.searchWrap}>
              <Ionicons name="search-outline" size={18} color="#94a3b8" />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t('search_placeholder')}
                style={styles.searchInput}
                returnKeyType="search"
              />
              {search ? (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons name="close-circle" size={18} color="#94a3b8" />
                </TouchableOpacity>
              ) : null}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catRow}
            >
              <TouchableOpacity
                onPress={() => setSelectedCat('')}
                style={[styles.catChip, !selectedCat && styles.catChipActive]}
              >
                <Text style={[styles.catText, !selectedCat && styles.catTextActive]}>
                  {t('all_categories')}
                </Text>
              </TouchableOpacity>
              {categories.map((cat) => {
                const slug = cat.slug || String(cat.id);
                const active = selectedCat === slug;
                return (
                  <TouchableOpacity
                    key={slug}
                    onPress={() => setSelectedCat(active ? '' : slug)}
                    style={[styles.catChip, active && styles.catChipActive]}
                  >
                    <Text style={[styles.catText, active && styles.catTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={<Text style={styles.empty}>No restaurants found.</Text>}
        renderItem={({ item: rest }) => (
          <TouchableOpacity
            style={styles.card}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('Restaurant', { identifier: rest.slug || rest.id, preview: rest })}
          >
            {rest.banner_url ? (
              <Image source={{ uri: rest.banner_url }} style={styles.banner} />
            ) : (
              <View style={[styles.banner, styles.bannerPlaceholder]}>
                <Ionicons name="restaurant-outline" size={30} color="#fff" />
              </View>
            )}
            <View style={styles.statusOverlay}>
              <View style={[styles.openBadge, { backgroundColor: rest.is_open ? '#059669' : '#475569' }]}>
                <Text style={styles.openText}>{rest.is_open ? t('open_now') : t('closed_now')}</Text>
              </View>
            </View>

            <View style={styles.cardBody}>
              <View style={styles.titleRow}>
                <Text style={styles.restName} numberOfLines={1}>{rest.name}</Text>
                <View style={styles.ratingBadge}>
                  <Ionicons name="star" size={12} color="#f59e0b" />
                  <Text style={styles.ratingText}>{Number(rest.rating || 4.8).toFixed(1)}</Text>
                </View>
              </View>
              {rest.cuisine_type ? <Text style={styles.cuisine}>{rest.cuisine_type}</Text> : null}
              <View style={styles.metaRow}>
                <View style={styles.metaItem}>
                  <Ionicons name="time-outline" size={13} color="#64748b" />
                  <Text style={styles.metaText}>{rest.estimated_delivery_minutes || 35} mins</Text>
                </View>
                <View style={styles.metaItem}>
                  <Ionicons name="bicycle-outline" size={13} color="#64748b" />
                  <Text style={styles.metaText}>{formatPrice(rest.delivery_fee ?? 80, currencySymbol)}</Text>
                </View>
                {rest.primary_branch?.area ? (
                  <Text style={styles.areaText} numberOfLines={1}>• {rest.primary_branch.area}</Text>
                ) : null}
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  list: { padding: 14, paddingBottom: 28 },
  headBlock: { marginBottom: 12 },
  closedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  closedBannerText: { fontSize: 12, fontWeight: '700', color: '#b91c1c', flex: 1 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 12,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 13, color: '#0f172a' },
  catRow: { gap: 7, paddingTop: 10 },
  catChip: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 99,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  catChipActive: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
  catText: { fontSize: 12, fontWeight: '700', color: '#334155' },
  catTextActive: { color: '#fff' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  banner: { width: '100%', height: 132 },
  bannerPlaceholder: {
    backgroundColor: '#f97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusOverlay: { position: 'absolute', top: 10, left: 10 },
  openBadge: { borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 },
  openText: { color: '#fff', fontSize: 10, fontWeight: '800' },
  cardBody: { padding: 12 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  restName: { fontSize: 16, fontWeight: '800', color: '#0f172a', flex: 1 },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#fffbeb',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingText: { fontSize: 11, fontWeight: '800', color: '#b45309' },
  cuisine: { fontSize: 12, color: '#f97316', fontWeight: '700', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  areaText: { fontSize: 11, color: '#64748b', flex: 1 },
  empty: { textAlign: 'center', color: '#94a3b8', fontSize: 13, paddingVertical: 40 },
});
