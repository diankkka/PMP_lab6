import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import ChartScreen from './screens/ChartScreen';
import HomeScreen from './screens/HomeScreen';
import StatisticsScreen from './screens/StatisticsScreen';
import AuthScreen from './screens/AuthScreen';
import Database from './database/Database';
import SyncService from './services/SyncService';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Tab = createBottomTabNavigator();

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);

  useEffect(() => {
    initializeApp();
  }, []);

  // якщо user змінюється, запускаємо авто-синхронізацію
  useEffect(() => {
    if (user?.uid) {
      SyncService.startAutoSync(user.uid);
    }
  }, [user]);

  const initializeApp = async () => {
    try {
      await Database.init();

      // намагаємося автоматично підхопити збереженого користувача
      const savedUid = await AsyncStorage.getItem('user_uid');
      if (savedUid) {
        setUser({ uid: savedUid });
      }

      setIsLoading(false);
    } catch (err) {
      console.error('Помилка ініціалізації:', err);
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={appStyles.centerContainer}>
        <ActivityIndicator size="large" color="#e74c3c" />
        <Text style={appStyles.loadingText}>Завантаження...</Text>
      </View>
    );
  }

  if (!user) {
    return <AuthScreen onAuthSuccess={setUser} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#e74c3c',
          tabBarInactiveTintColor: '#95a5a6',
          tabBarStyle: {
            backgroundColor: '#fff',
            borderTopWidth: 1,
            borderTopColor: '#ecf0f1',
            elevation: 8,
            height: 60,
            paddingBottom: 8,
            paddingTop: 8,
          },
          tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
          headerStyle: { backgroundColor: '#e74c3c', elevation: 4 },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold', fontSize: 20 },
        }}
      >
        <Tab.Screen
          name="Home"
          component={HomeScreen}
          options={{
            tabBarLabel: 'Головна',
            tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>🏠</Text>,
            headerTitle: '🧭 Компас',
          }}
        />
        <Tab.Screen
          name="Chart"
          component={ChartScreen}
          options={{
            tabBarLabel: 'Графік',
            tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>📊</Text>,
            headerTitle: '📊 Графіки',
          }}
        />
        <Tab.Screen
          name="Statistics"
          component={StatisticsScreen}
          options={{
            tabBarLabel: 'Статистика',
            tabBarIcon: ({ color, size }) => <Text style={{ fontSize: size, color }}>📈</Text>,
            headerTitle: '📈 Статистика',
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const appStyles = StyleSheet.create({
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' },
  loadingText: { marginTop: 16, fontSize: 16, color: '#666' },
});

export { HomeScreen, ChartScreen, StatisticsScreen };
