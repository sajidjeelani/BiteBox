import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import DashboardScreen from './DashboardScreen';
import OrdersScreen from './OrdersScreen';
import PaymentsScreen from './PaymentsScreen';
import ReferralsScreen from './ReferralsScreen';
import ProfileScreen from './ProfileScreen';

const Tab = createBottomTabNavigator();

function ActiveOrdersTab() {
  return <OrdersScreen initialScope="active" />;
}

function HistoryOrdersTab() {
  return <OrdersScreen initialScope="history" />;
}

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
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
        tabBarIcon: ({ color, size }) => {
          const iconMap = {
            Dashboard: 'speedometer-outline',
            Active: 'bicycle-outline',
            History: 'time-outline',
            Payments: 'qr-code-outline',
            Referrals: 'gift-outline',
            Profile: 'person-circle-outline',
          };
          return <Ionicons name={iconMap[route.name] || 'ellipse-outline'} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ title: t('dashboard') }} />
      <Tab.Screen name="Active" component={ActiveOrdersTab} options={{ title: t('active') }} />
      <Tab.Screen name="History" component={HistoryOrdersTab} options={{ title: t('history') }} />
      <Tab.Screen name="Payments" component={PaymentsScreen} options={{ title: t('payments_qr') }} />
      <Tab.Screen name="Referrals" component={ReferralsScreen} options={{ title: 'Referrals' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t('profile') }} />
    </Tab.Navigator>
  );
}
