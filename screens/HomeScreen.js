import { useEffect, useRef, useState } from 'react';
import { Alert, Clipboard, ScrollView, StyleSheet, Text, TouchableOpacity, View, Animated } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy'; 
import * as Sharing from 'expo-sharing';
import MagnetometerDAO from '../database/MagnetometerDAO';


const HomeScreen = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [currentAzimuth, setCurrentAzimuth] = useState(null);
  const [currentDirection, setCurrentDirection] = useState('');
  const [magneticField, setMagneticField] = useState(null);
  const [recordCount, setRecordCount] = useState(0);
  
  const intervalRef = useRef(null);
  const recordInterval = 2;
  
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const MagnetometerSimulator = {
  simulateAzimuth: () => Math.random() * 360,
  simulateMagneticField: () => Math.random() * 100,
  getDirectionName: (azimuth) => {
    if (azimuth >= 337.5 || azimuth < 22.5) return 'Північ';
    if (azimuth >= 22.5 && azimuth < 67.5) return 'Північний схід';
    if (azimuth >= 67.5 && azimuth < 112.5) return 'Схід';
    if (azimuth >= 112.5 && azimuth < 157.5) return 'Південний схід';
    if (azimuth >= 157.5 && azimuth < 202.5) return 'Південь';
    if (azimuth >= 202.5 && azimuth < 247.5) return 'Південний захід';
    if (azimuth >= 247.5 && azimuth < 292.5) return 'Захід';
    return 'Північний захід';
  },
  getDirectionColor: (azimuth) => {
    // простий варіант — червоний на північ, синій на схід і т.д.
    if (azimuth >= 337.5 || azimuth < 22.5) return '#e74c3c'; // Північ
    if (azimuth >= 67.5 && azimuth < 112.5) return '#3498db'; // Схід
    if (azimuth >= 157.5 && azimuth < 202.5) return '#27ae60'; // Південь
    if (azimuth >= 247.5 && azimuth < 292.5) return '#f1c40f'; // Захід
    return '#95a5a6'; // інші напрямки
  },
};


  useEffect(() => {
    loadLatestReading();   
    loadRecordCount();     
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (currentAzimuth !== null) {
      Animated.timing(rotateAnim, {
        toValue: -currentAzimuth,
        duration: 500,
        useNativeDriver: true,
      }).start();
    }
  }, [currentAzimuth]);

  const loadRecordCount = async () => {
    try {
      const readings = await MagnetometerDAO.getAllReadings();
      setRecordCount(readings.length);
    } catch (error) {
      console.error('Помилка завантаження кількості:', error);
    }
  };

  const loadLatestReading = async () => {
    try {
      const latest = await MagnetometerDAO.getLatestReading();

      if (latest) {
        setCurrentAzimuth(latest.azimuth);
        setMagneticField(latest.magnetic_field);
        setCurrentDirection(MagnetometerSimulator.getDirectionName(latest.azimuth));
      } else {
        updateReadings();
      }
    } catch (error) {
      console.error('Помилка завантаження останнього запису:', error);
    }
  };

  const updateReadings = () => {
    const azimuth = MagnetometerSimulator.simulateAzimuth();
    const field = MagnetometerSimulator.simulateMagneticField();
    
    setCurrentAzimuth(azimuth);
    setMagneticField(field);
    setCurrentDirection(MagnetometerSimulator.getDirectionName(azimuth));
  };

  const recordReading = async () => {
    const azimuth = MagnetometerSimulator.simulateAzimuth();
    const field = MagnetometerSimulator.simulateMagneticField();
    
    setCurrentAzimuth(azimuth);
    setMagneticField(field);
    setCurrentDirection(MagnetometerSimulator.getDirectionName(azimuth));

    try {
      await MagnetometerDAO.addReading(azimuth, field);
      await loadRecordCount();
    } catch (error) {
      console.error('❌ Помилка запису:', error);
      Alert.alert('Помилка', 'Не вдалося зберегти запис');
    }
  };

  const startRecording = () => {
    setIsRecording(true);
    recordReading(); 

    intervalRef.current = setInterval(() => {
      recordReading(); 
    }, recordInterval * 1000);
  };

  const stopRecording = () => {
    setIsRecording(false);

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const showDatabaseInfo = async () => {
    try {
      const dbPath = `${FileSystem.documentDirectory}SQLite/magnetometer.db`;
      const fileInfo = await FileSystem.getInfoAsync(dbPath);
      const sizeKB = fileInfo.exists && fileInfo.size ? Math.round(fileInfo.size / 1024) : 0;

      const message = `Шлях: ${dbPath}\n\nІснує: ${fileInfo.exists ? 'Так ✅' : 'Ні ❌'}\nРозмір: ${sizeKB} KB`;

      Alert.alert(
        '📁 Інформація про БД',
        message,
        [
          {
            text: 'Копіювати шлях',
            onPress: () => {
              Clipboard.setString(dbPath);
              Alert.alert('✅', 'Шлях скопійовано!');
            },
          },
          { text: 'OK' },
        ]
      );
    } catch (error) {
      console.error('❌ Помилка отримання інфо:', error);
      Alert.alert('Помилка', error.message);
    }
  };

  const exportDatabase = async () => {
    try {
      const dbPath = `${FileSystem.documentDirectory}SQLite/magnetometer.db`;
      const fileInfo = await FileSystem.getInfoAsync(dbPath);

      if (!fileInfo.exists) {
        Alert.alert('Помилка', 'Файл БД не знайдено.');
        return;
      }

      const timestamp = new Date().getTime();
      const exportPath = `${FileSystem.cacheDirectory}magnetometer_${timestamp}.db`;

      await FileSystem.copyAsync({
        from: dbPath,
        to: exportPath,
      });

      const canShare = await Sharing.isAvailableAsync();

      if (canShare) {
        await Sharing.shareAsync(exportPath, {
          mimeType: 'application/x-sqlite3',
          dialogTitle: 'Експорт бази даних',
        });

        setTimeout(async () => {
          try {
            await FileSystem.deleteAsync(exportPath, { idempotent: true });
          } catch (e) {
            console.log('⚠️ Не вдалося видалити тимчасовий файл:', e);
          }
        }, 2000);
      } else {
        Alert.alert('Помилка', 'Share недоступний');
      }
    } catch (error) {
      console.error('❌ Помилка експорту:', error);
      Alert.alert('Помилка експорту', error.message);
    }
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Очистити історію',
      'Видалити всі дані?',
      [
        { text: 'Скасувати', style: 'cancel' },
        {
          text: 'Видалити',
          style: 'destructive',
          onPress: async () => {
            const deleted = await MagnetometerDAO.deleteAllReadings();
            Alert.alert('Успіх', `Видалено ${deleted} записів`);
            setCurrentAzimuth(null);
            setCurrentDirection('');
            await loadRecordCount();
          },
        },
      ]
    );
  };

  const handleClearOldData = async () => {
    const deleted = await MagnetometerDAO.deleteOldReadings(24);
    Alert.alert('Успіх', `Видалено ${deleted} старих записів`);
    await loadRecordCount();
  };

  const compassRotation = rotateAnim.interpolate({
    inputRange: [0, 360],
    outputRange: ['0deg', '360deg'],
  });

  const directionColor = currentAzimuth !== null 
    ? MagnetometerSimulator.getDirectionColor(currentAzimuth)
    : '#95a5a6';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.compassCard}>
        <Text style={styles.label}>Компас</Text>
        
        <View style={styles.compassContainer}>
          <Animated.View style={[styles.compass, { transform: [{ rotate: compassRotation }] }]}>
            <View style={styles.northMarker}>
              <Text style={styles.northText}>N</Text>
            </View>
            <View style={styles.needle} />
          </Animated.View>
        </View>

        <View style={styles.azimuthContainer}>
          <Text style={[styles.azimuth, { color: directionColor }]}>
            {currentAzimuth !== null ? `${currentAzimuth.toFixed(1)}°` : '--°'}
          </Text>
        </View>

        <View style={[styles.directionBadge, { backgroundColor: directionColor }]}>
          <Text style={styles.directionText}>{currentDirection || 'Невідомо'}</Text>
        </View>

        {magneticField && (
          <Text style={styles.magneticField}>
            Магнітне поле: {magneticField.toFixed(2)} мкТл
          </Text>
        )}

        <Text style={styles.recordCount}>📊 Записів у БД: {recordCount}</Text>
      </View>

      <TouchableOpacity
        style={[styles.button, isRecording ? styles.stopButton : styles.startButton]}
        onPress={isRecording ? stopRecording : startRecording}
      >
        <Text style={styles.buttonText}>
          {isRecording ? '⏸ Зупинити запис' : '▶ Почати запис'}
        </Text>
      </TouchableOpacity>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>💾 База даних</Text>
        <TouchableOpacity style={styles.infoButton} onPress={showDatabaseInfo}>
          <Text style={styles.secondaryButtonText}>📁 Показати інфо про БД</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.exportButton} onPress={exportDatabase}>
          <Text style={styles.buttonText}>💾 Експортувати БД</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>🗑️ Очищення даних</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={handleClearOldData}>
          <Text style={styles.secondaryButtonText}>Видалити дані старше 24 годин</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.dangerButton} onPress={handleClearHistory}>
          <Text style={styles.buttonText}>Видалити всю історію</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.infoCard}>
        <Text style={styles.infoText}>💡 Інтервал запису: {recordInterval} секунд</Text>
        <Text style={styles.infoText}>📊 Всього записів: {recordCount}</Text>
        <Text style={styles.infoText}>🧭 Азимут вимірюється в градусах (0-360°)</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  compassCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    marginBottom: 16,
    alignItems: 'center',
    elevation: 4,
  },
  label: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  compassContainer: {
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  compass: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 4,
    borderColor: '#3498db',
    backgroundColor: '#ecf0f1',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  northMarker: {
    position: 'absolute',
    top: 10,
    backgroundColor: '#e74c3c',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  northText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  needle: {
    width: 0,
    height: 0,
    borderLeftWidth: 15,
    borderRightWidth: 15,
    borderBottomWidth: 80,
    borderStyle: 'solid',
    backgroundColor: 'transparent',
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: '#e74c3c',
    position: 'absolute',
    top: 50,
  },
  azimuthContainer: {
    marginBottom: 12,
  },
  azimuth: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  directionBadge: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 8,
  },
  directionText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  magneticField: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  recordCount: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  button: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
  },
  startButton: {
    backgroundColor: '#27ae60',
  },
  stopButton: {
    backgroundColor: '#e74c3c',
  },
  infoButton: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  exportButton: {
    backgroundColor: '#16a085',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  secondaryButton: {
    backgroundColor: '#3498db',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  dangerButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    marginBottom: 16,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
});

export default HomeScreen;