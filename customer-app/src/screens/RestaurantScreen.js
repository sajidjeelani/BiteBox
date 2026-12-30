import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import AppHeader from '../components/AppHeader';
import ReportsModal from '../components/ReportsModal';

export default function RestaurantScreen({ route, navigation }) {
  const { identifier, preview } = route.params || {};
  const { user, currencySymbol } = useAuth();
  const { addItem, itemCount } = useCart();
  const { t } = useLanguage();

  const [rest, setRest] = useState(preview || null);
  const [selectedCat, setSelectedCat] = useState('all');
  const [activeItem, setActiveItem] = useState(null);
  const [selectedOpts, setSelectedOpts] = useState({});
  const [specialNote, setSpecialNote] = useState('');
  const [notice, setNotice] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [coupons, setCoupons] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/restaurants/${identifier}`);
      setRest(res.data?.data || preview || null);
    } catch {
      // keep preview
    }
    try {
      const cRes = await api.get(`/restaurants/${identifier}/coupons`);
      setCoupons(Array.isArray(cRes.data?.data) ? cRes.data.data : []);
    } catch {
      setCoupons([]);
    }
  }, [identifier, preview]);

  useEffect(() => {
    load();
  }, [load]);

  const categories = rest?.menu_categories || rest?.categories || [];

  const handleOpenItem = (item) => {
    if (!item.option_groups || item.option_groups.length === 0) {
      addItem(rest, item, []);
      setNotice(`${item.name} added to cart.`);
      setTimeout(() => setNotice(''), 2000);
      return;
    }
    const defaults = {};
    item.option_groups.forEach((g) => {
      if (g.selection_type === 'single' && g.is_required && g.options?.[0]) {
        defaults[g.id] = [g.options[0]];
      } else {
        defaults[g.id] = [];
      }
    });
    setSelectedOpts(defaults);
    setSpecialNote('');
    setActiveItem(item);
  };

  const toggleOption = (group, opt) => {
    setSelectedOpts((prev) => {
      const current = prev[group.id] || [];
      if (group.selection_type === 'single') {
        return { ...prev, [group.id]: [opt] };
      }
      const exists = current.some((o) => o.id === opt.id);
      if (exists) {
        return { ...prev, [group.id]: current.filter((o) => o.id !== opt.id) };
      }
      return { ...prev, [group.id]: [...current, opt] };
    });
  };

  const confirmAddItem = () => {
    if (!activeItem) return;
    const flatOpts = Object.values(selectedOpts).flat();
    addItem(rest, activeItem, flatOpts, specialNote.trim());
    setNotice(`${activeItem.name} added to cart.`);
    setTimeout(() => setNotice(''), 2000);
    setActiveItem(null);
  };

  const handleReportTap = () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    setReportOpen(true);
  };

  const visibleCats =
    selectedCat === 'all'
      ? categories
      : categories.filter((c) => String(c.id) === String(selectedCat));

  return (
    <View style={styles.root}>
      <AppHeader
        title={rest?.name || 'Restaurant'}
        showBack
        onBack={() => navigation.goBack()}
        rightSlot={
          <TouchableOpacity
            style={styles.cartPill}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Cart' })}
          >
            <Ionicons name="bag-handle-outline" size={16} color="#fff" />
            <Text style={styles.cartPillText}>{itemCount}</Text>
          </TouchableOpacity>
        }
      />

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.heroCard}>
          {rest?.banner_url ? (
            <Image source={{ uri: rest.banner_url }} style={styles.banner} />
          ) : (
            <View style={[styles.banner, styles.bannerPlaceholder]}>
              <Ionicons name="restaurant-outline" size={38} color="#fff" />
            </View>
          )}
          <View style={styles.heroBody}>
            <Text style={styles.name}>{rest?.name}</Text>
            {rest?.cuisine_type ? <Text style={styles.cuisine}>{rest.cuisine_type}</Text> : null}
            {rest?.description ? <Text style={styles.desc}>{rest.description}</Text> : null}

            <View style={styles.badgeRow}>
              <TouchableOpacity style={styles.reportBtn} onPress={handleReportTap}>
                <Ionicons name="flag-outline" size={13} color="#dc2626" />
                <Text style={styles.reportBtnText}>{t('report')}</Text>
              </TouchableOpacity>
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={13} color="#f59e0b" />
                <Text style={styles.ratingText}>
                  {Number(rest?.rating || 4.8).toFixed(1)} ({rest?.total_reviews || 0})
                </Text>
              </View>
              <View style={styles.infoBadge}>
                <Ionicons name="time-outline" size={13} color="#475569" />
                <Text style={styles.infoText}>{rest?.estimated_delivery_minutes || 35} mins</Text>
              </View>
              <View style={styles.infoBadge}>
                <Ionicons name="bicycle-outline" size={13} color="#475569" />
                <Text style={styles.infoText}>{formatPrice(rest?.delivery_fee ?? 80, currencySymbol)}</Text>
              </View>
            </View>
          </View>
        </View>

        {coupons.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, paddingBottom: 8, gap: 8 }}>
            {coupons.map((c) => (
              <View key={c.id} style={{ backgroundColor: '#fff7ed', borderWidth: 1, borderColor: '#fdba74', borderStyle: 'dashed', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 }}>
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#0f172a' }}>
                  {c.code} • {c.discount_type === 'percentage' ? `${Number(c.discount_value)}% OFF` : c.discount_type === 'free_delivery' ? 'FREE DELIVERY' : `Rs. ${Number(c.discount_value)} OFF`}
                </Text>
                <Text style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{c.title} • Min Rs. {Number(c.min_order_amount || 0)}</Text>
              </View>
            ))}
          </ScrollView>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          <TouchableOpacity
            onPress={() => setSelectedCat('all')}
            style={[styles.catChip, selectedCat === 'all' && styles.catChipActive]}
          >
            <Text style={[styles.catText, selectedCat === 'all' && styles.catTextActive]}>
              {t('all_categories')}
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedCat(String(cat.id))}
              style={[styles.catChip, selectedCat === String(cat.id) && styles.catChipActive]}
            >
              <Text style={[styles.catText, selectedCat === String(cat.id) && styles.catTextActive]}>
                {cat.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {visibleCats.map((cat) => (
          <View key={cat.id} style={styles.catSection}>
            <Text style={styles.sectionTitle}>{cat.name}</Text>
            {(cat.items || cat.menu_items || []).map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.itemCard}
                onPress={() => handleOpenItem(item)}
                activeOpacity={0.8}
              >
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.itemName}>{item.name}</Text>
                  {item.description ? (
                    <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
                  ) : null}
                  <View style={styles.priceRow}>
                    <Text style={styles.itemPrice}>
                      {formatPrice(item.discount_price || item.price, currencySymbol)}
                    </Text>
                    {item.discount_price ? (
                      <Text style={styles.strikePrice}>{formatPrice(item.price, currencySymbol)}</Text>
                    ) : null}
                  </View>
                </View>
                <View style={{ alignItems: 'center', gap: 6 }}>
                  {item.image_url ? (
                    <Image source={{ uri: item.image_url }} style={styles.itemImg} />
                  ) : (
                    <View style={[styles.itemImg, styles.itemImgPlaceholder]}>
                      <Ionicons name="fast-food-outline" size={20} color="#f97316" />
                    </View>
                  )}
                  <View style={styles.addCircle}>
                    <Ionicons name="add" size={16} color="#fff" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Option Groups Modal */}
      <Modal visible={Boolean(activeItem)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>{activeItem?.name}</Text>
              <TouchableOpacity onPress={() => setActiveItem(null)}>
                <Ionicons name="close" size={22} color="#64748b" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 380 }}>
              {(activeItem?.option_groups || []).map((grp) => (
                <View key={grp.id} style={styles.grpBox}>
                  <Text style={styles.grpTitle}>
                    {grp.name} {grp.is_required ? '(Required)' : '(Optional)'}
                  </Text>
                  {(grp.options || []).map((opt) => {
                    const picked = (selectedOpts[grp.id] || []).some((o) => o.id === opt.id);
                    return (
                      <TouchableOpacity
                        key={opt.id}
                        style={[styles.optRow, picked && styles.optRowActive]}
                        onPress={() => toggleOption(grp, opt)}
                      >
                        <Ionicons
                          name={
                            grp.selection_type === 'single'
                              ? picked ? 'radio-button-on' : 'radio-button-off'
                              : picked ? 'checkbox' : 'square-outline'
                          }
                          size={18}
                          color={picked ? '#f97316' : '#94a3b8'}
                        />
                        <Text style={styles.optName}>{opt.name}</Text>
                        {Number(opt.price_delta) > 0 ? (
                          <Text style={styles.optPrice}>+{formatPrice(opt.price_delta, currencySymbol)}</Text>
                        ) : null}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ))}
              <Text style={styles.grpTitle}>Special Instructions</Text>
              <TextInput
                value={specialNote}
                onChangeText={setSpecialNote}
                placeholder="e.g. Less spicy, extra raita"
                style={styles.noteInput}
              />
            </ScrollView>
            <TouchableOpacity style={styles.confirmAddBtn} onPress={confirmAddItem}>
              <Text style={styles.confirmAddText}>{t('add_to_cart')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ReportsModal
        visible={reportOpen}
        onClose={() => setReportOpen(false)}
        initialPrefill={{
          category: 'restaurant_issue',
          subject: rest?.name ? `Issue with ${rest.name}` : 'Restaurant Issue',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  notice: {
    backgroundColor: '#ecfdf5',
    color: '#047857',
    textAlign: 'center',
    paddingVertical: 7,
    fontSize: 12,
    fontWeight: '800',
  },
  cartPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0f172a',
    borderRadius: 99,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  cartPillText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  scroll: { padding: 14, paddingBottom: 32 },
  heroCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  banner: { width: '100%', height: 140 },
  bannerPlaceholder: { backgroundColor: '#f97316', alignItems: 'center', justifyContent: 'center' },
  heroBody: { padding: 14 },
  name: { fontSize: 20, fontWeight: '900', color: '#0f172a' },
  cuisine: { fontSize: 12, fontWeight: '700', color: '#f97316', marginTop: 2 },
  desc: { fontSize: 12, color: '#475569', marginTop: 6 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  reportBtnText: { fontSize: 11, fontWeight: '800', color: '#dc2626' },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fffbeb',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  ratingText: { fontSize: 11, fontWeight: '800', color: '#b45309' },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  infoText: { fontSize: 11, fontWeight: '700', color: '#334155' },
  catRow: { gap: 7, marginBottom: 14 },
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
  catSection: { marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', marginBottom: 8 },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 12,
    marginBottom: 9,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  itemName: { fontSize: 14, fontWeight: '800', color: '#0f172a' },
  itemDesc: { fontSize: 11, color: '#64748b', marginTop: 3 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  itemPrice: { fontSize: 13, fontWeight: '800', color: '#f97316' },
  strikePrice: { fontSize: 11, color: '#94a3b8', textDecorationLine: 'line-through' },
  itemImg: { width: 64, height: 64, borderRadius: 12 },
  itemImgPlaceholder: { backgroundColor: '#fff7ed', alignItems: 'center', justifyContent: 'center' },
  addCircle: {
    backgroundColor: '#f97316',
    borderRadius: 99,
    paddingHorizontal: 12,
    paddingVertical: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 18 },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    marginBottom: 10,
  },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', flex: 1 },
  grpBox: { marginBottom: 12 },
  grpTitle: { fontSize: 12, fontWeight: '800', color: '#334155', marginBottom: 6 },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 6,
  },
  optRowActive: { borderColor: '#f97316', backgroundColor: '#fff7ed' },
  optName: { flex: 1, fontSize: 13, color: '#0f172a', fontWeight: '600' },
  optPrice: { fontSize: 12, fontWeight: '800', color: '#f97316' },
  noteInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 12,
  },
  confirmAddBtn: {
    backgroundColor: '#f97316',
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmAddText: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
