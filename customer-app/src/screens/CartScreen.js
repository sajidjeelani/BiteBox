import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice, getApiErrorMessage } from '../config/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLanguage } from '../context/LanguageContext';
import AppHeader from '../components/AppHeader';

const PAYMENTS = [
  { key: 'cod', label: 'Cash on Delivery (COD)' },
  { key: 'easypaisa', label: 'Easypaisa' },
  { key: 'jazzcash', label: 'JazzCash' },
  { key: 'card', label: 'Bank / Card Transfer' },
];

export default function CartScreen({ navigation }) {
  const { user, currencySymbol } = useAuth();
  const { restaurant, items, subtotal, deliveryFee, total, updateQty, clearCart } = useCart();
  const { t } = useLanguage();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [promoPreview, setPromoPreview] = useState(null);

  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get('/addresses');
      const list = res.data?.data || [];
      setAddresses(list);
      const def = list.find((a) => a.is_default) || list[0];
      if (def) setSelectedAddressId(def.id);
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const placeOrder = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }
    if (!restaurant || items.length === 0) return;
    if (!selectedAddressId && (!phone.trim() || !street.trim())) {
      setError('Select a saved address or enter phone and street address.');
      return;
    }
    setPlacing(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        restaurant_id: restaurant.id,
        payment_method: paymentMethod,
        payment_reference: paymentRef.trim() || undefined,
        coupon_code: appliedCoupon || undefined,
        customer_notes: notes.trim() || undefined,
        items: items.map((x) => ({
          menu_item_id: x.menu_item_id,
          quantity: x.quantity,
          selected_option_ids: x.selected_option_ids || [],
          special_instructions: x.special_instructions || undefined,
        })),
        ...(selectedAddressId
          ? { address_id: selectedAddressId }
          : {
              new_address: {
                label: 'Home',
                recipient_name: user.name,
                phone: phone.trim(),
                street_address: street.trim(),
                area: area.trim() || undefined,
                save_address: true,
              },
            }),
      };
      const res = await api.post('/orders', payload);
      clearCart();
      setSuccess(`Order ${res.data?.data?.order_number || ''} placed successfully!`);
      navigation.navigate('Orders');
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.root}>
        <AppHeader title={t('cart')} />
        <View style={styles.emptyWrap}>
          <Ionicons name="bag-outline" size={46} color="#cbd5e1" />
          <Text style={styles.emptyTitle}>{t('empty_cart')}</Text>
          {success ? <Text style={styles.success}>{success}</Text> : null}
          <TouchableOpacity style={styles.browseBtn} onPress={() => navigation.navigate('Home')}>
            <Text style={styles.browseText}>Browse Restaurants</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppHeader
        title={t('cart')}
        rightSlot={
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        }
      />
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.restTitle}>{restaurant?.name}</Text>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <View style={styles.card}>
          {items.map((item) => (
            <View key={item.key} style={styles.itemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                {item.selected_options?.length > 0 ? (
                  <Text style={styles.itemOpts}>
                    {item.selected_options.map((o) => o.name).join(', ')}
                  </Text>
                ) : null}
                <Text style={styles.itemPrice}>
                  {formatPrice(item.unit_price * item.quantity, currencySymbol)}
                </Text>
              </View>
              <View style={styles.qtyBox}>
                <TouchableOpacity onPress={() => updateQty(item.key, -1)} style={styles.qtyBtn}>
                  <Text style={styles.qtyBtnText}>−</Text>
                </TouchableOpacity>
                <Text style={styles.qtyVal}>{item.quantity}</Text>
                <TouchableOpacity onPress={() => updateQty(item.key, 1)} style={styles.qtyBtn}>
                  <Text style={styles.qtyBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Delivery Address</Text>
          {addresses.map((addr) => {
            const active = selectedAddressId === addr.id;
            return (
              <TouchableOpacity
                key={addr.id}
                onPress={() => setSelectedAddressId(addr.id)}
                style={[styles.addrCard, active && styles.addrCardActive]}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={17}
                  color={active ? '#f97316' : '#94a3b8'}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.addrLabel}>{addr.label}</Text>
                  <Text style={styles.addrText}>{addr.street_address}{addr.area ? `, ${addr.area}` : ''}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
          {!selectedAddressId ? (
            <>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone (e.g. 03001234567)"
                keyboardType="phone-pad"
                style={styles.input}
              />
              <TextInput
                value={street}
                onChangeText={setStreet}
                placeholder="Full street address"
                style={styles.input}
              />
              <TextInput
                value={area}
                onChangeText={setArea}
                placeholder="Area (e.g. Military Road, Sukkur)"
                style={styles.input}
              />
            </>
          ) : (
            <TouchableOpacity onPress={() => setSelectedAddressId(null)}>
              <Text style={styles.linkText}>+ Use a different address</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Payment Method</Text>
          {PAYMENTS.map((pm) => {
            const active = paymentMethod === pm.key;
            return (
              <TouchableOpacity
                key={pm.key}
                onPress={() => setPaymentMethod(pm.key)}
                style={[styles.addrCard, active && styles.addrCardActive]}
              >
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={17}
                  color={active ? '#f97316' : '#94a3b8'}
                />
                <Text style={styles.addrLabel}>{pm.label}</Text>
              </TouchableOpacity>
            );
          })}
          {paymentMethod !== 'cod' ? (
            <TextInput
              value={paymentRef}
              onChangeText={setPaymentRef}
              placeholder="Transaction ID / Reference (optional)"
              style={styles.input}
            />
          ) : null}
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Order notes for kitchen or rider..."
            style={styles.input}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.secTitle}>Coupon Code</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            <TextInput
              value={couponInput}
              onChangeText={(txt) => setCouponInput(txt.toUpperCase())}
              placeholder="Enter coupon code"
              autoCapitalize="characters"
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
            />
            <TouchableOpacity
              onPress={async () => {
                if (appliedCoupon) {
                  setAppliedCoupon('');
                  setCouponInput('');
                  setPromoPreview(null);
                  setError('');
                  return;
                }
                if (!couponInput.trim() || !user) return;
                setError('');
                try {
                  const res = await api.post('/promotions/preview', {
                    restaurant_id: restaurant.id,
                    coupon_code: couponInput.trim().toUpperCase(),
                    items: items.map((x) => ({ menu_item_id: x.menu_item_id, quantity: x.quantity })),
                  });
                  setPromoPreview(res.data?.data || null);
                  setAppliedCoupon(couponInput.trim().toUpperCase());
                } catch (err) {
                  setPromoPreview(null);
                  setAppliedCoupon('');
                  setError(getApiErrorMessage(err));
                }
              }}
              style={{ backgroundColor: appliedCoupon ? '#dc2626' : '#0f172a', borderRadius: 11, paddingHorizontal: 14, justifyContent: 'center' }}
            >
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '800' }}>{appliedCoupon ? 'Remove' : 'Apply'}</Text>
            </TouchableOpacity>
          </View>
          {promoPreview?.applied_label ? (
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669', marginBottom: 6 }}>
              Applied: {promoPreview.applied_label}
            </Text>
          ) : null}
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>{t('subtotal')}</Text>
            <Text style={styles.sumVal}>{formatPrice(promoPreview?.original_subtotal ?? subtotal, currencySymbol)}</Text>
          </View>
          <View style={styles.sumRow}>
            <Text style={styles.sumLabel}>{t('delivery_fee')}</Text>
            <Text style={styles.sumVal}>{formatPrice(promoPreview?.effective_delivery_fee ?? deliveryFee, currencySymbol)}</Text>
          </View>
          {promoPreview?.discount_amount > 0 ? (
            <View style={styles.sumRow}>
              <Text style={[styles.sumLabel, { color: '#059669' }]}>Discount</Text>
              <Text style={[styles.sumVal, { color: '#059669' }]}>- {formatPrice(promoPreview.discount_amount, currencySymbol)}</Text>
            </View>
          ) : null}
          <View style={[styles.sumRow, { borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 8, marginTop: 4 }]}>
            <Text style={styles.totalLabel}>{t('total')}</Text>
            <Text style={styles.totalVal}>{formatPrice(promoPreview?.total_amount ?? total, currencySymbol)}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.orderBtn} onPress={placeOrder} disabled={placing}>
          <Text style={styles.orderBtnText}>
            {placing ? 'Placing Order...' : `${t('place_order')} • ${formatPrice(total, currencySymbol)}`}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f1f5f9' },
  clearText: { fontSize: 12, fontWeight: '800', color: '#dc2626' },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#334155', marginTop: 10 },
  success: { fontSize: 12, fontWeight: '700', color: '#059669', marginTop: 8 },
  browseBtn: { backgroundColor: '#f97316', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 11, marginTop: 16 },
  browseText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  container: { padding: 14, paddingBottom: 32 },
  restTitle: { fontSize: 16, fontWeight: '900', color: '#0f172a', marginBottom: 10 },
  error: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: 10,
    borderRadius: 11,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  secTitle: { fontSize: 12, fontWeight: '800', color: '#0f172a', textTransform: 'uppercase', marginBottom: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  itemName: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  itemOpts: { fontSize: 11, color: '#64748b', marginTop: 2 },
  itemPrice: { fontSize: 12, fontWeight: '800', color: '#f97316', marginTop: 3 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  qtyBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  qtyVal: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 11,
    padding: 10,
    marginBottom: 7,
  },
  addrCardActive: { borderColor: '#f97316', backgroundColor: '#fff7ed' },
  addrLabel: { fontSize: 13, fontWeight: '800', color: '#0f172a' },
  addrText: { fontSize: 11, color: '#475569' },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 9,
    fontSize: 13,
    marginTop: 6,
  },
  linkText: { fontSize: 12, fontWeight: '800', color: '#f97316', marginTop: 4 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 5 },
  sumLabel: { fontSize: 13, color: '#475569' },
  sumVal: { fontSize: 13, fontWeight: '700', color: '#0f172a' },
  totalLabel: { fontSize: 15, fontWeight: '900', color: '#0f172a' },
  totalVal: { fontSize: 15, fontWeight: '900', color: '#f97316' },
  orderBtn: { backgroundColor: '#f97316', borderRadius: 14, paddingVertical: 15, alignItems: 'center' },
  orderBtnText: { color: '#fff', fontSize: 14, fontWeight: '900' },
});
