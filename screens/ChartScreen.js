import { useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CompassChart from '../components/CompassChart';
import MagnetometerDAO from '../database/MagnetometerDAO';

const ChartScreen = () => {
  const [data, setData] = useState([]);
  const [timeRange, setTimeRange] = useState('24h');
  const [refreshing, setRefreshing] = useState(false);
  const [statistics, setStatistics] = useState({ min: null, max: null, average: null });

  useEffect(() => {
    loadData();
  }, [timeRange]);

  const loadData = async () => {
    const now = Date.now();
    let startTime;

    switch (timeRange) {
      case '1h':
        startTime = now - 60 * 60 * 1000;
        break;
      case '24h':
        startTime = now - 24 * 60 * 60 * 1000;
        break;
      case '7d':
        startTime = now - 7 * 24 * 60 * 60 * 1000;
        break;
      default:
        startTime = 0;
    }

    const readings = await MagnetometerDAO.getReadingsByTimeRange(startTime, now);
    setData(readings);

    if (readings.length > 0) {
      const values = readings.map(r => r.azimuth);
      setStatistics({
        min: Math.min(...values),
        max: Math.max(...values),
        average: values.reduce((a, b) => a + b, 0) / values.length,
      });
    } else {
      setStatistics({ min: null, max: null, average: null });
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const timeRangeOptions = [
    { label: 'Остання година', value: '1h' },
    { label: 'Останні 24 години', value: '24h' },
    { label: 'Останній тиждень', value: '7d' },
  ];

  return (
    <ScrollView
      style={chartStyles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      <View style={chartStyles.timeRangeContainer}>
        {timeRangeOptions.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              chartStyles.timeRangeButton,
              timeRange === option.value && chartStyles.timeRangeButtonActive,
            ]}
            onPress={() => setTimeRange(option.value)}
          >
            <Text
              style={[
                chartStyles.timeRangeText,
                timeRange === option.value && chartStyles.timeRangeTextActive,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={chartStyles.statsContainer}>
        <View style={chartStyles.statBox}>
          <Text style={chartStyles.statLabel}>Мінімум</Text>
          <Text style={[chartStyles.statValue, { color: '#3498db' }]}>
            {statistics.min !== null ? `${statistics.min.toFixed(1)}°` : '--'}
          </Text>
        </View>
        <View style={chartStyles.statBox}>
          <Text style={chartStyles.statLabel}>Середнє</Text>
          <Text style={[chartStyles.statValue, { color: '#27ae60' }]}>
            {statistics.average !== null ? `${statistics.average.toFixed(1)}°` : '--'}
          </Text>
        </View>
        <View style={chartStyles.statBox}>
          <Text style={chartStyles.statLabel}>Максимум</Text>
          <Text style={[chartStyles.statValue, { color: '#e74c3c' }]}>
            {statistics.max !== null ? `${statistics.max.toFixed(1)}°` : '--'}
          </Text>
        </View>
      </View>

      <View style={chartStyles.chartContainer}>
        <Text style={chartStyles.chartTitle}>🧭 Графік азимута</Text>
        <CompassChart data={data} timeRange={timeRange} />
      </View>

      <View style={chartStyles.infoCard}>
        <Text style={chartStyles.infoText}>• Записів: {data.length}</Text>
        <Text style={chartStyles.infoText}>• Потягніть вниз для оновлення</Text>
        <Text style={chartStyles.infoText}>• Прокручуйте графік горизонтально</Text>
        <Text style={chartStyles.infoText}>• Азимут: 0° = Північ, 90° = Схід</Text>
      </View>
    </ScrollView>
  );
};

const chartStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 16,
  },
  timeRangeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  timeRangeButton: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
    elevation: 1,
  },
  timeRangeButtonActive: {
    backgroundColor: '#e74c3c',
    elevation: 3,
  },
  timeRangeText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  timeRangeTextActive: {
    color: '#fff',
    fontWeight: 'bold',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginHorizontal: 4,
    alignItems: 'center',
    elevation: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  chartContainer: {
    marginBottom: 16,
  },
  chartTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
});

export default ChartScreen;