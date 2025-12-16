import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import MagnetometerDAO from '../database/MagnetometerDAO';

const StatisticsScreen = () => {
  const [allTimeStats, setAllTimeStats] = useState({});
  const [todayStats, setTodayStats] = useState({});
  const [weekStats, setWeekStats] = useState({});
  const [directionDistribution, setDirectionDistribution] = useState({});

  useEffect(() => {
    loadStatistics();
  }, []);

  const loadStatistics = async () => {
    const now = Date.now();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startOfWeek = now - 7 * 24 * 60 * 60 * 1000;

    const allStats = await MagnetometerDAO.getStatistics();
    setAllTimeStats(allStats);

    const todayData = await MagnetometerDAO.getStatistics(startOfToday.getTime(), now);
    setTodayStats(todayData);

    const weekData = await MagnetometerDAO.getStatistics(startOfWeek, now);
    setWeekStats(weekData);

    const distribution = await MagnetometerDAO.getDirectionDistribution(0, now);
    setDirectionDistribution(distribution);
  };

  const StatCard = ({ title, stats }) => (
    <View style={statsStyles.section}>
      <Text style={statsStyles.sectionTitle}>{title}</Text>
      <View style={statsStyles.statRow}>
        <View style={statsStyles.statItem}>
          <Text style={statsStyles.statLabel}>Середнє</Text>
          <Text style={statsStyles.statValue}>
            {stats.average ? `${stats.average.toFixed(1)}°` : '--'}
          </Text>
        </View>
        <View style={statsStyles.statItem}>
          <Text style={statsStyles.statLabel}>Мінімум</Text>
          <Text style={statsStyles.statValue}>
            {stats.minimum ? `${stats.minimum.toFixed(1)}°` : '--'}
          </Text>
        </View>
      </View>
      <View style={statsStyles.statRow}>
        <View style={statsStyles.statItem}>
          <Text style={statsStyles.statLabel}>Максимум</Text>
          <Text style={statsStyles.statValue}>
            {stats.maximum ? `${stats.maximum.toFixed(1)}°` : '--'}
          </Text>
        </View>
        <View style={statsStyles.statItem}>
          <Text style={statsStyles.statLabel}>Записів</Text>
          <Text style={statsStyles.statValue}>{stats.count || 0}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <ScrollView style={statsStyles.container}>
      <StatCard title="📅 Статистика за сьогодні" stats={todayStats} />
      <StatCard title="📆 Статистика за тиждень" stats={weekStats} />
      <StatCard title="🌍 Загальна статистика" stats={allTimeStats} />

      <View style={statsStyles.section}>
        <Text style={statsStyles.sectionTitle}>🧭 Розподіл по напрямках</Text>
        {Object.entries(directionDistribution).map(([direction, count]) => (
          <View key={direction} style={statsStyles.directionRow}>
            <Text style={statsStyles.directionName}>{direction}</Text>
            <Text style={statsStyles.directionCount}>{count} записів</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={statsStyles.refreshButton} onPress={loadStatistics}>
        <Text style={statsStyles.refreshButtonText}>🔄 Оновити статистику</Text>
      </TouchableOpacity>

      <View style={statsStyles.infoCard}>
        <Text style={statsStyles.infoTitle}>💡 Про азимут</Text>
        <Text style={statsStyles.infoText}>• 0° / 360° - Північ (N)</Text>
        <Text style={statsStyles.infoText}>• 90° - Схід (E)</Text>
        <Text style={statsStyles.infoText}>• 180° - Південь (S)</Text>
        <Text style={statsStyles.infoText}>• 270° - Захід (W)</Text>
      </View>
    </ScrollView>
  );
};

const statsStyles = StyleSheet.create({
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
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginHorizontal: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#e74c3c',
  },
  directionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  directionName: {
    fontSize: 16,
    color: '#333',
  },
  directionCount: {
    fontSize: 16,
    color: '#666',
    fontWeight: '600',
  },
  refreshButton: {
    backgroundColor: '#27ae60',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 2,
  },
  refreshButtonText: {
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


export default StatisticsScreen;