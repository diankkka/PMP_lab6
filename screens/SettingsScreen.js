
// ============================================
// ФАЙЛ 5: screens/SettingsScreen.js (НОВИЙ)
// ============================================
import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase';
import SyncService from '../services/SyncService';
import MagnetometerDAO from '../database/MagnetometerDAO';

const SettingsScreen = ({ user, onLogout }) => {
  const [syncStrategy, setSyncStrategy] = useState('keep_all');
  const [devices, setDevices] = useState([]);
  const [selectedDevices, setSelectedDevices] = useState(new Set());

  useEffect(() => {
    loadSettings();
    loadDevices();
  }, []);

  const loadSettings = async () => {
    const strategy = await SyncService.getSyncStrategy();
    setSyncStrategy(strategy);
  };

  const loadDevices = async () => {
    const deviceList = await MagnetometerDAO.getDeviceList();
    setDevices(deviceList);
    setSelectedDevices(new Set(deviceList.map(d => d.device_id)));
  };

  const handleStrategyChange = async (strategy) => {
    setSyncStrategy(strategy);
    await SyncService.setSyncStrategy(strategy);
    Alert.alert('Успіх', 'Стратегію синхронізації змінено');
  };

  const handleLogout = async () => {
    Alert.alert(
      'Вихід',
      'Ви впевнені, що хочете вийти?',
      [
        { text: 'Скасувати', style: 'cancel' },
        {
          text: 'Вийти',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(auth);
              onLogout();
            } catch (error) {
              Alert.alert('Помилка', 'Не вдалося вийти');
            }
          },
        },
      ]
    );
  };

  const toggleDevice = (deviceId) => {
    const newSelected = new Set(selectedDevices);
    if (newSelected.has(deviceId)) {
      newSelected.delete(deviceId);
    } else {
      newSelected.add(deviceId);
    }
    setSelectedDevices(newSelected);
  };

  const strategies = [
    { id: 'keep_all', name: 'Зберігати всі записи', desc: 'Всі дублікати будуть збережені' },
    { id: 'average', name: 'Усереднювати значення', desc: 'Дублікати будуть усереднені' },
    { id: 'newest', name: 'Найновіший запис', desc: 'Залишити тільки найновіший запис' },
  ];

  return (
    <ScrollView style={settingsStyles.container}>
      <View style={settingsStyles.section}>
        <Text style={settingsStyles.sectionTitle}>👤 Користувач</Text>
        <Text style={settingsStyles.email}>{user?.email}</Text>
      </View>

      <View style={settingsStyles.section}>
        <Text style={settingsStyles.sectionTitle}>🔄 Стратегія синхронізації</Text>
        <Text style={settingsStyles.description}>
          Виберіть, як обробляти дублікати при синхронізації
        </Text>
        
        {strategies.map((strategy) => (
          <TouchableOpacity
            key={strategy.id}
            style={[
              settingsStyles.strategyButton,
              syncStrategy === strategy.id && settingsStyles.strategyButtonActive
            ]}
            onPress={() => handleStrategyChange(strategy.id)}
          >
            <View style={settingsStyles.strategyContent}>
              <Text style={[
                settingsStyles.strategyName,
                syncStrategy === strategy.id && settingsStyles.strategyNameActive
              ]}>
                {strategy.name}
              </Text>
              <Text style={settingsStyles.strategyDesc}>{strategy.desc}</Text>
            </View>
            {syncStrategy === strategy.id && (
              <Text style={settingsStyles.checkmark}>✓</Text>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <View style={settingsStyles.section}>
        <Text style={settingsStyles.sectionTitle}>📱 Пристрої</Text>
        <Text style={settingsStyles.description}>
          Виберіть пристрої для відображення на графіках
        </Text>
        
        {devices.length === 0 ? (
          <Text style={settingsStyles.noDevices}>Немає збережених пристроїв</Text>
        ) : (
          devices.map((device) => (
            <TouchableOpacity
              key={device.device_id}
              style={settingsStyles.deviceButton}
              onPress={() => toggleDevice(device.device_id)}
            >
              <View style={settingsStyles.deviceInfo}>
                <View style={[
                  settingsStyles.deviceColor,
                  { backgroundColor: device.color }
                ]} />
                <View>
                  <Text style={settingsStyles.deviceName}>{device.device_name}</Text>
                  <Text style={settingsStyles.deviceModel}>{device.device_model}</Text>
                </View>
              </View>
              <View style={[
                settingsStyles.checkbox,
                selectedDevices.has(device.device_id) && settingsStyles.checkboxActive
              ]}>
                {selectedDevices.has(device.device_id) && (
                  <Text style={settingsStyles.checkboxText}>✓</Text>
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      <TouchableOpacity style={settingsStyles.logoutButton} onPress={handleLogout}>
        <Text style={settingsStyles.logoutText}>🚪 Вийти з акаунту</Text>
      </TouchableOpacity>

      <View style={settingsStyles.infoCard}>
        <Text style={settingsStyles.infoTitle}>ℹ️ Інформація</Text>
        <Text style={settingsStyles.infoText}>• Синхронізація відбувається автоматично</Text>
        <Text style={settingsStyles.infoText}>• Дані зберігаються локально та в хмарі</Text>
        <Text style={settingsStyles.infoText}>• Можна працювати офлайн</Text>
      </View>
    </ScrollView>
  );
};

const settingsStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  email: {
    fontSize: 16,
    color: '#333',
  },
  strategyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#ddd',
    marginBottom: 8,
  },
  strategyButtonActive: {
    borderColor: '#e74c3c',
    backgroundColor: '#fff5f5',
  },
  strategyContent: {
    flex: 1,
  },
  strategyName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  strategyNameActive: {
    color: '#e74c3c',
  },
  strategyDesc: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  checkmark: {
    fontSize: 24,
    color: '#e74c3c',
    fontWeight: 'bold',
  },
  deviceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    marginBottom: 8,
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  deviceColor: {
    width: 16,
    height: 16,
    borderRadius: 8,
    marginRight: 12,
  },
  deviceName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  deviceModel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    backgroundColor: '#e74c3c',
    borderColor: '#e74c3c',
  },
  checkboxText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  noDevices: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
  },
  logoutButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
});

export default SettingsScreen;