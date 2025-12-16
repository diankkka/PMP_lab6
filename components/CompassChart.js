import React from 'react';
import { View, Text, StyleSheet, Dimensions, ScrollView } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import Database from '../database/Database';
import MagnetometerDAO from '../database/MagnetometerDAO';

const screenWidth = Dimensions.get('window').width;

const CompassChart = ({ data, timeRange }) => {
  if (!data || data.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>Немає даних для відображення</Text>
      </View>
    );
  }

  const prepareChartData = () => {
    const maxPoints = 20;
    const step = Math.ceil(data.length / maxPoints);
    const sampledData = data.filter((_, index) => index % step === 0);
    
    return {
      labels: sampledData.map(item => {
        const date = new Date(item.timestamp);
        if (timeRange === '1h') {
          return date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
        } else if (timeRange === '24h') {
          return date.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
        } else {
          return date.toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
        }
      }),
      datasets: [{
        data: sampledData.map(item => item.azimuth),
      }]
    };
  };

  const chartData = prepareChartData();
  const chartWidth = Math.max(screenWidth - 32, chartData.labels.length * 50);

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <LineChart
          data={chartData}
          width={chartWidth}
          height={280}
          chartConfig={{
            backgroundColor: '#fff',
            backgroundGradientFrom: '#fff',
            backgroundGradientTo: '#fff',
            decimalPlaces: 1,
            color: (opacity = 1) => `rgba(231, 76, 60, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
            propsForDots: {
              r: '4',
              strokeWidth: '2',
              stroke: '#e74c3c'
            },
          }}
          bezier
          style={styles.chart}
          yAxisSuffix="°"
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    elevation: 3,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  emptyContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
});

export default CompassChart;