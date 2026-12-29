import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getApiBaseUrl, setApiBaseUrl, getApiErrorMessage } from '../config/api';

export default function LoginScreen({ navigation }) {
  const { login, register } = useAuth();
  const { t } = useLanguage();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [showApi, setShowApi] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    setBusy(true);
    try {
      await setApiBaseUrl(apiUrl);
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          password,
          password_confirmation: password,
        });
      }
      if (navigation?.canGoBack()) {
        navigation.goBack();
      }
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.logoWrap}>
        <View style={styles.logo}>
          <Text style={styles.logoText}>B</Text>
        </View>
        <Text style={styles.brand}>BiteBox</Text>
        <Text style={styles.tagline}>0% Commission Food Delivery • Sukkur</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.modeRow}>
          <TouchableOpacity
            onPress={() => { setMode('login'); setError(''); }}
            style={[styles.modeBtn, mode === 'login' && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, mode === 'login' && styles.modeTextActive]}>
              {t('sign_in')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { setMode('register'); setError(''); }}
            style={[styles.modeBtn, mode === 'register' && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, mode === 'register' && styles.modeTextActive]}>
              {t('register')}
            </Text>
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {mode === 'register' ? (
          <>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Ali Raza"
              style={styles.input}
            />
            <Text style={styles.label}>Phone Number</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="03001234567"
              keyboardType="phone-pad"
              style={styles.input}
            />
          </>
        ) : null}

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="customer@bitebox.pk"
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="••••••••"
          secureTextEntry
          style={styles.input}
        />

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={busy}>
          <Text style={styles.submitText}>
            {busy ? 'Please wait...' : mode === 'login' ? t('sign_in') : t('register')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.apiToggle} onPress={() => setShowApi((v) => !v)}>
          <Ionicons name="server-outline" size={14} color="#64748b" />
          <Text style={styles.apiToggleText}>Server API URL Settings</Text>
        </TouchableOpacity>

        {showApi ? (
          <TextInput
            value={apiUrl}
            onChangeText={setApiUrl}
            autoCapitalize="none"
            placeholder="http://localhost:8000/api/v1"
            style={[styles.input, { marginTop: 6 }]}
          />
        ) : null}
      </View>

      {navigation?.canGoBack() ? (
        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <Text style={styles.backLinkText}>Continue browsing as guest</Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: '#f1f5f9', justifyContent: 'center', padding: 18 },
  logoWrap: { alignItems: 'center', marginBottom: 20 },
  logo: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: '#f97316',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: { color: '#fff', fontSize: 30, fontWeight: '900' },
  brand: { fontSize: 24, fontWeight: '900', color: '#0f172a', marginTop: 8 },
  tagline: { fontSize: 12, color: '#64748b', marginTop: 2 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  modeBtn: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 11,
    paddingVertical: 9,
    alignItems: 'center',
  },
  modeBtnActive: { backgroundColor: '#0f172a' },
  modeText: { fontSize: 12, fontWeight: '800', color: '#475569' },
  modeTextActive: { color: '#fff' },
  error: {
    backgroundColor: '#fef2f2',
    color: '#b91c1c',
    padding: 10,
    borderRadius: 10,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  label: { fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    marginBottom: 12,
    color: '#0f172a',
  },
  submitBtn: {
    backgroundColor: '#f97316',
    borderRadius: 13,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 4,
  },
  submitText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  apiToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 14,
  },
  apiToggleText: { fontSize: 11, fontWeight: '700', color: '#64748b' },
  backLink: { marginTop: 16, alignItems: 'center' },
  backLinkText: { fontSize: 13, fontWeight: '700', color: '#f97316' },
});
