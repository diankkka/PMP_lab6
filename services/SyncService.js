
// ============================================
// ФАЙЛ 3: services/SyncService.js (НОВИЙ)
// ============================================
import { ref, push, set, get, query, orderByChild } from 'firebase/database';
import { database } from '../config/firebase';
import MagnetometerDAO from '../database/MagnetometerDAO';
import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';

class SyncService {
  constructor() {
    this.isSyncing = false;
    this.syncStrategy = 'keep_all'; // 'keep_all', 'average', 'newest'
    this.listeners = [];
  }

  async setSyncStrategy(strategy) {
    this.syncStrategy = strategy;
    await AsyncStorage.setItem('sync_strategy', strategy);
  }

  async getSyncStrategy() {
    const strategy = await AsyncStorage.getItem('sync_strategy');
    return strategy || 'keep_all';
  }

  addSyncListener(callback) {
    this.listeners.push(callback);
  }

  notifyListeners(status) {
    this.listeners.forEach(cb => cb(status));
  }

  async uploadData(userId) {
    if (this.isSyncing) return;
    this.isSyncing = true;
    this.notifyListeners('uploading');

    try {
      const unsyncedData = await MagnetometerDAO.getUnsyncedReadings();
      console.log('📤 Завантаження на сервер:', unsyncedData.length, 'записів');

      for (const record of unsyncedData) {
        const userRef = ref(database, `users/${userId}/magnetometer_data`);
        const newRecordRef = push(userRef);
        
        await set(newRecordRef, {
          timestamp: record.timestamp,
          azimuth: record.azimuth,
          magnetic_field: record.magnetic_field,
          measurement_type: record.measurement_type,
          device_id: record.device_id,
          device_name: record.device_name,
          device_model: record.device_model,
          os_version: record.os_version,
        });

        await MagnetometerDAO.markAsSynced(record.id, newRecordRef.key);
      }

      console.log('✅ Дані успішно завантажено');
      this.notifyListeners('uploaded');
    } catch (error) {
      console.error('❌ Помилка завантаження:', error);
      this.notifyListeners('error');
    } finally {
      this.isSyncing = false;
    }
  }

  async downloadData(userId) {
    if (this.isSyncing) return;
    this.isSyncing = true;
    this.notifyListeners('downloading');

    try {
      const userRef = ref(database, `users/${userId}/magnetometer_data`);
      const snapshot = await get(userRef);

      if (!snapshot.exists()) {
        console.log('ℹ️ Немає даних на сервері');
        this.notifyListeners('synced');
        this.isSyncing = false;
        return;
      }

      const serverData = [];
      snapshot.forEach((child) => {
        serverData.push({
          firebase_id: child.key,
          ...child.val()
        });
      });

      console.log('📥 Завантажено з сервера:', serverData.length, 'записів');

      const strategy = await this.getSyncStrategy();
      await this.processConflicts(serverData, strategy);

      console.log('✅ Дані успішно синхронізовано');
      this.notifyListeners('synced');
    } catch (error) {
      console.error('❌ Помилка завантаження:', error);
      this.notifyListeners('error');
    } finally {
      this.isSyncing = false;
    }
  }

  async processConflicts(serverData, strategy) {
    const localData = await MagnetometerDAO.getAllReadings();
    const localFirebaseIds = new Set(localData.map(r => r.firebase_id).filter(Boolean));

    for (const serverRecord of serverData) {
      if (localFirebaseIds.has(serverRecord.firebase_id)) {
        continue;
      }

      if (strategy === 'keep_all') {
        await this.keepAllStrategy(serverRecord);
      } else if (strategy === 'average') {
        await this.averageStrategy(serverRecord, localData);
      } else if (strategy === 'newest') {
        await this.newestStrategy(serverRecord, localData);
      }
    }
  }

  async keepAllStrategy(serverRecord) {
    const duplicates = await MagnetometerDAO.findDuplicates(
      serverRecord.timestamp,
      serverRecord.device_id
    );

    await MagnetometerDAO.addReadingFromServer({
      ...serverRecord,
      synced: 1,
      is_duplicate: duplicates.length > 0
    });
  }

  async averageStrategy(serverRecord, localData) {
    const timeWindow = 60000; // 1 хвилина
    const similarRecords = localData.filter(r => 
      Math.abs(r.timestamp - serverRecord.timestamp) < timeWindow
    );

    if (similarRecords.length === 0) {
      await MagnetometerDAO.addReadingFromServer({
        ...serverRecord,
        synced: 1
      });
    } else {
      const allAzimuths = [...similarRecords.map(r => r.azimuth), serverRecord.azimuth];
      const avgAzimuth = allAzimuths.reduce((a, b) => a + b, 0) / allAzimuths.length;

      for (const record of similarRecords) {
        await MagnetometerDAO.deleteReading(record.id);
      }

      await MagnetometerDAO.addReadingFromServer({
        ...serverRecord,
        azimuth: avgAzimuth,
        synced: 1,
        is_averaged: true
      });
    }
  }

  async newestStrategy(serverRecord, localData) {
    const timeWindow = 60000;
    const similarRecords = localData.filter(r => 
      Math.abs(r.timestamp - serverRecord.timestamp) < timeWindow
    );

    if (similarRecords.length === 0) {
      await MagnetometerDAO.addReadingFromServer({
        ...serverRecord,
        synced: 1
      });
    } else {
      const newestLocal = similarRecords.reduce((newest, current) => 
        current.timestamp > newest.timestamp ? current : newest
      );

      if (serverRecord.timestamp > newestLocal.timestamp) {
        for (const record of similarRecords) {
          await MagnetometerDAO.deleteReading(record.id);
        }

        await MagnetometerDAO.addReadingFromServer({
          ...serverRecord,
          synced: 1
        });
      }
    }
  }

  async autoSync(userId) {
    const netInfo = await NetInfo.fetch();
    
    if (netInfo.isConnected) {
      await this.uploadData(userId);
      await this.downloadData(userId);
    }
  }

  startAutoSync(userId, intervalMinutes = 5) {
    NetInfo.addEventListener(state => {
      if (state.isConnected && !this.isSyncing) {
        this.autoSync(userId);
      }
    });

    setInterval(() => {
      this.autoSync(userId);
    }, intervalMinutes * 60 * 1000);
  }
}

export default new SyncService();