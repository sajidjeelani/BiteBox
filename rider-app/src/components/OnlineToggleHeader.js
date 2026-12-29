import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function OnlineToggleHeader({ title }) {
  const { user, toggleOnline } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [busy, setBusy] = useState(false);

  const handleToggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await toggleOnline();
    } catch {
      // silent
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.header}>
      <View style={styles.left}>
        <View style={styles.logoBadge}>
          <Ionicons name="bicycle" size={18} color="#fff" />
        </View>
        <View>
          <Text style={styles.title}>{title || t('app_title')}</Text>
          <Text style={styles.sub}>{user?.name || ''}</Text>
        </View>
      </View>

      <View style={styles.right}>
        <View style={styles.langPill}>
          <TouchableOpacity
            onPress={() => setLang('ur')}
            style={[styles.langBtn, lang === 'ur' && styles.langBtnActive]}
          >
            <Text style={[styles.langText, lang === 'ur' && styles.langTextActive]}>UR</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setLang('en')}
            style={[styles.langBtn, lang === 'en' && styles.langBtnActive]}
          >
            <Text style={[styles.langText, lang === 'en' && styles.langTextActive]}>EN</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={handleToggle}
          disabled={busy}
          style={[styles.statusBtn, user?.is_online ? styles.onlineBtn : styles.offlineBtn]}
        >
          <Ionicons name="power" size={13} color="#fff" />
          <Text style={styles.statusText}>
            {user?.is_online ? t('online') : t('offline')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#fff', fontSize: 15, fontWeight: '800' },
  sub: { color: '#94a3b8', fontSize: 11 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langPill: {
    flexDirection: 'row',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 2,
  },
  langBtn: { paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8 },
  langBtnActive: { backgroundColor: '#f97316' },
  langText: { color: '#94a3b8', fontSize: 10, fontWeight: '800' },
  langTextActive: { color: '#fff' },
  statusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  onlineBtn: { backgroundColor: '#10b981' },
  offlineBtn: { backgroundColor: '#64748b' },
  statusText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
