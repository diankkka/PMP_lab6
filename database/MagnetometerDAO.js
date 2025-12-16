// ============================================
// ФАЙЛ: database/MagnetometerDAO.js
// ============================================

import Database from './Database';
import DeviceInfo from '../utils/DeviceInfo';
import SyncService from '../services/SyncService';
import AsyncStorage from '@react-native-async-storage/async-storage';

class MagnetometerDAO {
  async _waitForDB() {
    let attempts = 0;
    while (!Database.getDatabase() && attempts < 50) {
      await new Promise(resolve => setTimeout(resolve, 100));
      attempts++;
    }

    const db = Database.getDatabase();
    if (!db) {
      throw new Error('База даних не ініціалізована після очікування');
    }
    return db;
  }

  // -------------------------------
  // ДОДАВАННЯ ЗАПИСУ З ПРИЛАДУ
  // -------------------------------
  async addReading(azimuth, magneticField = null, userId = null) {
    const db = await this._waitForDB();
    const timestamp = Date.now();
    const deviceInfo = await DeviceInfo.getDeviceInfo();

    try {
      console.log('➕ Додаємо запис:', {
        azimuth,
        magneticField,
        timestamp,
        deviceInfo
      });
      const currentUserId = await AsyncStorage.getItem('user_uid'); 
        if (currentUserId) {
          SyncService.uploadData(currentUserId); // завантажуємо новий запис на сервер
        }

      const result = await db.runAsync(
        `INSERT INTO magnetometer_data 
        (timestamp, azimuth, magnetic_field, measurement_type, device_id, device_name, 
         device_model, os_version, user_id, synced) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          timestamp,
          azimuth,
          magneticField,
          'compass',
          deviceInfo.device_id,
          deviceInfo.device_name,
          deviceInfo.device_model,
          deviceInfo.os_version,
          userId,
          0
        ]
      );

      console.log('✅ Запис додано, ID:', result.lastInsertRowId);
      return result.lastInsertRowId;
    } catch (error) {
      console.error('❌ Помилка додавання:', error);
      throw error;
    }
    
  }

  // -------------------------------
  // ДОДАВАННЯ ДАНИХ З СЕРВЕРА
  // -------------------------------
  async addReadingFromServer(data) {
    const db = await this._waitForDB();

    try {
      const result = await db.runAsync(
        `INSERT INTO magnetometer_data 
        (timestamp, azimuth, magnetic_field, measurement_type, device_id, device_name, 
         device_model, os_version, user_id, synced, firebase_id, is_duplicate, is_averaged) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.timestamp,
          data.azimuth,
          data.magnetic_field,
          data.measurement_type,
          data.device_id,
          data.device_name,
          data.device_model,
          data.os_version,
          data.user_id,
          data.synced || 1,
          data.firebase_id,
          data.is_duplicate ? 1 : 0,
          data.is_averaged ? 1 : 0
        ]
      );

      return result.lastInsertRowId;
    } catch (error) {
      console.error('❌ Помилка додавання з сервера:', error);
      throw error;
    }
  }

  // -------------------------------
  // ОТРИМАННЯ ВСІХ ЗАПИСІВ
  // -------------------------------
  async getAllReadings() {
    const db = await this._waitForDB();

    try {
      console.log('📖 Читаємо всі записи...');
      const results = await db.getAllAsync(
        'SELECT * FROM magnetometer_data ORDER BY timestamp DESC'
      );
      console.log('✅ Отримано записів:', results.length);
      return results;
    } catch (error) {
      console.error('❌ Помилка читання:', error);
      return [];
    }
  }

  // -------------------------------
  // ЧИТАННЯ ЗАПИСІВ ЗА ДІАПАЗОНОМ
  // -------------------------------
  async getReadingsByTimeRange(startTime, endTime, deviceIds = null) {
    const db = await this._waitForDB();

    try {
      console.log('📅 Читаємо записи з діапазону:', {
        startTime,
        endTime,
        deviceIds
      });

      let query =
        'SELECT * FROM magnetometer_data WHERE timestamp BETWEEN ? AND ?';
      const params = [startTime, endTime];

      if (deviceIds && deviceIds.length > 0) {
        const placeholders = deviceIds.map(() => '?').join(',');
        query += ` AND device_id IN (${placeholders})`;
        params.push(...deviceIds);
      }

      query += ' ORDER BY timestamp ASC';

      const results = await db.getAllAsync(query, params);
      console.log('✅ Знайдено записів:', results.length);
      return results;
    } catch (error) {
      console.error('❌ Помилка читання діапазону:', error);
      return [];
    }
  }

  // -------------------------------
  // НЕСИНХРОНІЗОВАНІ ДАНІ
  // -------------------------------
  async getUnsyncedReadings() {
    const db = await this._waitForDB();

    try {
      return await db.getAllAsync(
        'SELECT * FROM magnetometer_data WHERE synced = 0 ORDER BY timestamp ASC'
      );
    } catch (error) {
      console.error('❌ Помилка читання несинхронізованих:', error);
      return [];
    }
  }

  async markAsSynced(id, firebaseId) {
    const db = await this._waitForDB();

    try {
      await db.runAsync(
        'UPDATE magnetometer_data SET synced = 1, firebase_id = ? WHERE id = ?',
        [firebaseId, id]
      );
    } catch (error) {
      console.error('❌ Помилка позначення синхронізації:', error);
    }
  }

  // -------------------------------
  // СПИСОК ПРИСТРОЇВ
  // -------------------------------
  async getDeviceList() {
    const db = await this._waitForDB();

    try {
      const results = await db.getAllAsync(
        `SELECT DISTINCT device_id, device_name, device_model, os_version,
         (SELECT COUNT(*) FROM magnetometer_data WHERE device_id = m.device_id) as record_count
         FROM magnetometer_data m
         ORDER BY device_name`
      );

      const DEVICE_COLORS = [
        '#e74c3c',
        '#3498db',
        '#2ecc71',
        '#f39c12',
        '#9b59b6',
        '#1abc9c',
        '#e67e22',
        '#95a5a6'
      ];

      return results.map((device, index) => ({
        ...device,
        color: DEVICE_COLORS[index % DEVICE_COLORS.length]
      }));
    } catch (error) {
      console.error('❌ Помилка отримання списку пристроїв:', error);
      return [];
    }
  }

  // -------------------------------
  // ПОШУК ДУБЛІКАТІВ
  // -------------------------------
  async findDuplicates(timestamp, deviceId) {
    const db = await this._waitForDB();
    const timeWindow = 60000; // 1 хвилина

    try {
      return await db.getAllAsync(
        `SELECT * FROM magnetometer_data 
         WHERE ABS(timestamp - ?) < ? AND device_id != ?`,
        [timestamp, timeWindow, deviceId]
      );
    } catch (error) {
      console.error('❌ Помилка пошуку дублікатів:', error);
      return [];
    }
  }

  // -------------------------------
  // ВИДАЛЕННЯ
  // -------------------------------
  async deleteReading(id) {
    const db = await this._waitForDB();

    try {
      await db.runAsync('DELETE FROM magnetometer_data WHERE id = ?', [id]);
    } catch (error) {
      console.error('❌ Помилка видалення запису:', error);
    }
  }

  async deleteOldReadings(hoursOld = 24) {
    const db = await this._waitForDB();
    const cutoffTime = Date.now() - hoursOld * 60 * 60 * 1000;

    try {
      const result = await db.runAsync(
        'DELETE FROM magnetometer_data WHERE timestamp < ?',
        [cutoffTime]
      );
      console.log('🗑️ Видалено старих записів:', result.changes);
      return result.changes;
    } catch (error) {
      console.error('❌ Помилка видалення:', error);
      return 0;
    }
  }

  async deleteAllReadings() {
    const db = await this._waitForDB();

    try {
      const result = await db.runAsync('DELETE FROM magnetometer_data');
      console.log('🗑️ Видалено всіх записів:', result.changes);
      return result.changes;
    } catch (error) {
      console.error('❌ Помилка видалення всіх записів:', error);
      return 0;
    }
  }

  // -------------------------------
  // СТАТИСТИКА
  // -------------------------------
  async getStatistics(startTime = 0, endTime = Date.now()) {
    const db = await this._waitForDB();

    try {
      const stats = await db.getFirstAsync(
        `SELECT COUNT(*) as count, AVG(azimuth) as average, 
         MIN(azimuth) as minimum, MAX(azimuth) as maximum
         FROM magnetometer_data WHERE timestamp BETWEEN ? AND ?`,
        [startTime, endTime]
      );
      console.log('📊 Статистика:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Помилка статистики:', error);
      return { count: 0, average: 0, minimum: 0, maximum: 0 };
    }
  }

  async getStatisticsByDevice(deviceId, startTime = 0, endTime = Date.now()) {
    const db = await this._waitForDB();

    try {
      return await db.getFirstAsync(
        `SELECT COUNT(*) as count, AVG(azimuth) as average, 
         MIN(azimuth) as minimum, MAX(azimuth) as maximum
         FROM magnetometer_data 
         WHERE device_id = ? AND timestamp BETWEEN ? AND ?`,
        [deviceId, startTime, endTime]
      );
    } catch (error) {
      console.error('❌ Помилка статистики по пристрою:', error);
      return { count: 0, average: 0, minimum: 0, maximum: 0 };
    }
  }

  // -------------------------------
  // РОЗПОДІЛ НАПРЯМКІВ
  // -------------------------------
  async getDirectionDistribution(startTime = 0, endTime = Date.now()) {
    try {
      const readings = await this.getReadingsByTimeRange(startTime, endTime);

      const sectors = {
        'Північ': 0,
        'Північний схід': 0,
        'Схід': 0,
        'Південний схід': 0,
        'Південь': 0,
        'Південний захід': 0,
        'Захід': 0,
        'Північний захід': 0
      };

      readings.forEach(r => {
        const az = r.azimuth;
        if (az >= 337.5 || az < 22.5) sectors['Північ']++;
        else if (az >= 22.5 && az < 67.5) sectors['Північний схід']++;
        else if (az >= 67.5 && az < 112.5) sectors['Схід']++;
        else if (az >= 112.5 && az < 157.5) sectors['Південний схід']++;
        else if (az >= 157.5 && az < 202.5) sectors['Південь']++;
        else if (az >= 202.5 && az < 247.5) sectors['Південний захід']++;
        else if (az >= 247.5 && az < 292.5) sectors['Захід']++;
        else if (az >= 292.5 && az < 337.5) sectors['Північний захід']++;
      });

      return sectors;
    } catch (error) {
      console.error('❌ Помилка розподілу напрямків:', error);
      return {};
    }
  }

  // -------------------------------
  // ОСТАННІЙ ЗАПИС
  // -------------------------------
  async getLatestReading() {
    const db = await this._waitForDB();

    try {
      return await db.getFirstAsync(
        'SELECT * FROM magnetometer_data ORDER BY timestamp DESC LIMIT 1'
      );
    } catch (error) {
      console.error('❌ Помилка читання останнього запису:', error);
      return null;
    }
  }
}

export default new MagnetometerDAO();
