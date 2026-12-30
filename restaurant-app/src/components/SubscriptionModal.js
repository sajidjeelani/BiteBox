import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { formatPrice, getApiErrorMessage } from '../config/api';

export default function SubscriptionModal({ visible, onClose, targetType = 'restaurant' }) {
  const [packages, setPackages] = useState([]);
  const [mySub, setMySub] = useState(null);
  const [notes, setNotes] = useState('');
  const [cnic, setCnic] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [pkgRes, subRes] = await Promise.all([
        api.get('/packages', { params: { target_type: targetType } }),
        api.get('/my-subscription').catch(() => null),
      ]);
      setPackages(pkgRes.data?.data || []);
      setMySub(subRes?.data?.data || null);
    } catch {
      // silent
    }
  }, [targetType]);

  useEffect(() => {
    if (visible) {
      setNotice('');
      setError('');
      load();
    }
  }, [visible, load]);

  const subscribe = async (pkg) => {
    if (pkg.requires_cnic) {
      const digits = cnic.replace(/\D/g, '');
      if (digits.length !== 13) {
        setError(`Enter a valid 13-digit CNIC number (e.g. 45504-1234567-8) to subscribe to ${pkg.name}.`);
        return;
      }
    }
    setBusyId(pkg.id);
    setError('');
    setNotice('');
    try {
      await api.post('/subscription-requests', {
        package_id: pkg.id,
        applicant_cnic: pkg.requires_cnic ? cnic.trim() : undefined,
        notes: notes.trim() || undefined,
      });
      setNotes('');
      setCnic('');
      setNotice(`Request for ${pkg.name} sent to Admin for review.`);
      load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.head}>
            <Text style={styles.title}>Subscription Packages</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color="#64748b" />
            </TouchableOpacity>
          </View>

          {mySub?.active_package ? (
            <View style={styles.currentBox}>
              <Text style={styles.currentTitle}>
                Active: {mySub.active_package.name}
                {mySub.subscription_ends_at ? ` (until ${mySub.subscription_ends_at})` : ''}
              </Text>
              <Text style={styles.currentSub}>
                Orders this month: {mySub.usage?.orders_this_month ?? 0}
                {mySub.active_package.max_orders != null
                  ? ` / ${mySub.active_package.max_orders}`
                  : ' (Unlimited)'}
                {targetType === 'restaurant'
                  ? ` • Menu items: ${mySub.usage?.menu_items_count ?? 0}${
                      mySub.active_package.max_menu_items != null
                        ? ` / ${mySub.active_package.max_menu_items}`
                        : ' (Unlimited)'
                    }`
                  : ''}
              </Text>
            </View>
          ) : null}

          {notice ? <Text style={styles.notice}>{notice}</Text> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <ScrollView style={{ maxHeight: 440 }}>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional note / payment ref for Admin..."
              style={styles.input}
            />

            {packages.map((pkg) => {
              const isCurrent = mySub?.active_package?.id === pkg.id;
              return (
                <View key={pkg.id} style={styles.pkgCard}>
                  <View style={styles.pkgHead}>
                    <Text style={styles.pkgName}>{pkg.name}</Text>
                    <Text style={styles.pkgPrice}>
                      {pkg.price === 0 ? 'Free' : formatPrice(pkg.price)}
                      {pkg.duration_days === 7 ? ' / 7d' : ' / mo'}
                    </Text>
                  </View>

                  <View style={styles.featList}>
                    <Text style={styles.feat}>
                      • {pkg.max_orders == null ? 'Unlimited allowed orders' : `Max ${pkg.max_orders} allowed orders`}
                    </Text>
                    <Text style={styles.feat}>• Order Notifications</Text>
                    <Text style={styles.feat}>
                      • Web Portal Access: {pkg.web_portal_access ? 'Included' : 'Not included'}
                    </Text>
                    <Text style={styles.feat}>
                      • {pkg.cod_payout_label || 'Instant Cash on COD delivery'}
                    </Text>
                    <Text style={styles.feat}>
                      • {pkg.digital_payout_days === 0
                        ? 'Same day Cash receive on Digital Payments'
                        : `${pkg.digital_payout_days} Days Cash receive on Digital Payments`}
                    </Text>
                    {targetType === 'restaurant' ? (
                      <Text style={styles.feat}>
                        • {pkg.max_menu_items == null ? 'Unlimited Menu Items' : `${pkg.max_menu_items} Menu Items`}
                      </Text>
                    ) : null}
                    {pkg.requires_cnic ? (
                      <Text style={[styles.feat, { color: '#be123c', fontWeight: '700' }]}>
                        • Valid CNIC card required to subscribe
                      </Text>
                    ) : null}
                  </View>

                  {pkg.requires_cnic ? (
                    <TextInput
                      value={cnic}
                      onChangeText={setCnic}
                      placeholder="Valid CNIC (e.g. 45504-1234567-8)"
                      keyboardType="number-pad"
                      style={[styles.input, { marginTop: 8, marginBottom: 0, borderColor: '#fda4af' }]}
                    />
                  ) : null}

                  <TouchableOpacity
                    disabled={isCurrent || busyId === pkg.id}
                    onPress={() => subscribe(pkg)}
                    style={[styles.subBtn, isCurrent && styles.subBtnCurrent]}
                  >
                    <Text style={[styles.subBtnText, isCurrent && { color: '#047857' }]}>
                      {isCurrent
                        ? 'Current Active Plan'
                        : busyId === pkg.id
                        ? 'Sending...'
                        : 'Subscribe / Request Plan'}
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'center',
    padding: 14,
  },
  card: { backgroundColor: '#fff', borderRadius: 20, padding: 16 },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a' },
  currentBox: {
    backgroundColor: '#fff7ed',
    borderColor: '#fed7aa',
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
  },
  currentTitle: { fontSize: 12, fontWeight: '800', color: '#9a3412' },
  currentSub: { fontSize: 11, color: '#c2410c', marginTop: 2 },
  notice: {
    backgroundColor: '#ecfdf5',
    color: '#047857',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  error: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: 9,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    fontSize: 12,
    marginBottom: 10,
  },
  pkgCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 12,
    marginBottom: 10,
  },
  pkgHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pkgName: { fontSize: 15, fontWeight: '800', color: '#0f172a' },
  pkgPrice: { fontSize: 13, fontWeight: '900', color: '#f97316' },
  featList: { marginTop: 6, gap: 2 },
  feat: { fontSize: 11, color: '#475569' },
  subBtn: {
    backgroundColor: '#f97316',
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
    marginTop: 10,
  },
  subBtnCurrent: { backgroundColor: '#d1fae5' },
  subBtnText: { color: '#fff', fontSize: 12, fontWeight: '800' },
});
