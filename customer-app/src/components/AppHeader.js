import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';

export default function AppHeader({ title, showBack, onBack, rightSlot }) {
  const { lang, setLang } = useLanguage();

  return (
    <View style={styles.bar}>
      <View style={styles.left}>
        {showBack ? (
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#0f172a" />
          </TouchableOpacity>
        ) : (
          <View style={styles.logoBox}>
            <Text style={styles.logoText}>B</Text>
          </View>
        )}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.right}>
        <TouchableOpacity
          onPress={() => setLang(lang === 'ur' ? 'en' : 'ur')}
          style={styles.langBtn}
        >
          <Text style={[styles.langText, lang === 'ur' && styles.langActive]}>UR</Text>
          <Text style={styles.langSep}>/</Text>
          <Text style={[styles.langText, lang === 'en' && styles.langActive]}>EN</Text>
        </TouchableOpacity>
        {rightSlot}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  left: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, paddingRight: 8 },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#f97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: '#fff', fontSize: 16, fontWeight: '900' },
  title: { fontSize: 16, fontWeight: '800', color: '#0f172a', flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#f8fafc',
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  langText: { fontSize: 10, fontWeight: '800', color: '#94a3b8' },
  langActive: { color: '#f97316' },
  langSep: { fontSize: 10, color: '#cbd5e1', marginHorizontal: 2 },
});
