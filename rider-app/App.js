import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  Platform,
  SafeAreaView,
  StatusBar as RNStatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { LanguageProvider } from './src/context/LanguageContext';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ensureOrderNotificationChannel } from './src/utils/notifications';
import LoginScreen from './src/screens/LoginScreen';
import MainTabs from './src/screens/MainTabs';

const navigationRef = createNavigationContainerRef();

function RootNavigator() {
  const { user, loading } = useAuth();
  const responseListener = useRef(null);

  useEffect(() => {
    ensureOrderNotificationChannel();

    responseListener.current = Notifications.addNotificationResponseReceivedListener(() => {
      if (user && navigationRef.isReady()) {
        navigationRef.navigate('Active');
      }
    });

    return () => {
      if (responseListener.current) {
        Notifications.removeNotificationSubscription(responseListener.current);
      }
    };
  }, [user]);

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color="#f97316" />
      </View>
    );
  }

  return user ? <MainTabs /> : <LoginScreen />;
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <SafeAreaView style={styles.root}>
          <StatusBar style="light" backgroundColor="#0f172a" translucent />
          <NavigationContainer ref={navigationRef}>
            <RootNavigator />
          </NavigationContainer>
        </SafeAreaView>
      </AuthProvider>
    </LanguageProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 24 : 0,
  },
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f172a',
  },
});
