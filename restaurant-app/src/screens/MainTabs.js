import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import DashboardScreen from './DashboardScreen';
import OrdersScreen from './OrdersScreen';
import MenuScreen from './MenuScreen';
import AdsScreen from './AdsScreen';
import PaymentsScreen from './PaymentsScreen';
import ReferralsScreen from './ReferralsScreen';
import SettingsScreen from './SettingsScreen';

const Tab = createBottomTabNavigator();

export default function MainTabs() {
  const { t } = useLanguage();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#f97316',
        tabBarInactiveTintColor: '#64748b',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#e2e8f0',
          height: 60,
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 9, fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          const iconMap = {
            Dashboard: 'speedometer-outline',
            Orders: 'receipt-outline',
            Menu: 'fast-food-outline',
            Ads: 'megaphone-outline',
            Payments: 'qr-code-outline',
            Referrals: 'gift-outline',
            Settings: 'settings-outline',
          };
          return <Ionicons name={iconMap[route.name] || 'ellipse-outline'} size={size - 2} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: t('dashboard') }} />
      <Tab.Screen name="Orders" component={OrdersScreen} options={{ title: t('orders') }} />
      <Tab.Screen name="Menu" component={MenuScreen} options={{ title: t('menu') }} />
      <Tab.Screen name="Ads" component={AdsScreen} options={{ title: t('ads') }} />
      <Tab.Screen name="Payments" component={PaymentsScreen} options={{ title: t('payments_qr') }} />
      <Tab.Screen name="Referrals" component={ReferralsScreen} options={{ title: 'Referrals' }} />
      <Tab.Screen name="Settings" component={SettingsScreen} options={{ title: t('settings') }} />
    </Tab.Navigator>
  );
}
