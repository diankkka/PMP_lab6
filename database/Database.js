import * as SQLite from 'expo-sqlite';

class Database {
  constructor() {
    this.db = null;
  }

  async init() {
    try {
      console.log('🔄 Починаємо ініціалізацію БД...');
      this.db = await SQLite.openDatabaseAsync('magnetometer.db');
      console.log('✅ БД відкрита успішно');

      // ❗ Для лабораторної можна РОЗКОМЕНТУВАТИ ОДИН РАЗ
      await this.db.execAsync('DROP TABLE IF EXISTS magnetometer_data');

      await this.createTables();
      console.log('✅ База даних повністю ініціалізована');

      await this.verifyTables();
    } catch (error) {
      console.error('❌ Помилка БД:', error);
    }
  }

  async createTables() {
    try {
      console.log('🔄 Створюємо таблиці...');

      // -------------------------
      // 1️⃣ СТВОРЕННЯ ТАБЛИЦІ
      // -------------------------
      await this.db.execAsync(`
        CREATE TABLE IF NOT EXISTS magnetometer_data (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          timestamp INTEGER NOT NULL,
          azimuth REAL NOT NULL,
          magnetic_field REAL,
          measurement_type TEXT NOT NULL,
          device_id TEXT NOT NULL,
          device_name TEXT,
          device_model TEXT,
          os_version TEXT,
          user_id TEXT,
          synced INTEGER DEFAULT 0,
          firebase_id TEXT,
          is_duplicate INTEGER DEFAULT 0,
          is_averaged INTEGER DEFAULT 0
        );
      `);

      // -------------------------
      // 2️⃣ СТВОРЕННЯ ІНДЕКСІВ
      // -------------------------
      await this.db.execAsync(`
        CREATE INDEX IF NOT EXISTS idx_timestamp ON magnetometer_data(timestamp);
        CREATE INDEX IF NOT EXISTS idx_azimuth ON magnetometer_data(azimuth);
        CREATE INDEX IF NOT EXISTS idx_device_id ON magnetometer_data(device_id);
        CREATE INDEX IF NOT EXISTS idx_user_id ON magnetometer_data(user_id);
        CREATE INDEX IF NOT EXISTS idx_synced ON magnetometer_data(synced);
      `);

      console.log('✅ Таблиця та індекси створені');
    } catch (error) {
      console.error('❌ Помилка створення таблиць:', error);
    }
  }

  async verifyTables() {
    try {
      const tables = await this.db.getAllAsync(
        "SELECT name FROM sqlite_master WHERE type='table'"
      );
      console.log('📋 Таблиці у БД:', tables);

      const count = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM magnetometer_data'
      );
      console.log('📊 Кількість записів у БД:', count.count);
    } catch (error) {
      console.error('❌ Помилка перевірки таблиць:', error);
    }
  }

  getDatabase() {
    if (!this.db) {
      console.warn('⚠️ База даних не ініціалізована!');
    }
    return this.db;
  }
}

export default new Database();
