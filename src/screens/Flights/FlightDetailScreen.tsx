import React from 'react';

import { View, Text, StyleSheet } from 'react-native';

import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from '../../navigation/types';
import { flights } from '../../data/flights';
type Props = NativeStackScreenProps<RootStackParamList, 'FlightDetail'>;

const FlightDetailScreen = ({ route }: Props) => {
  // 获取上一个页面传递的航班对象
  const id = route.params.id;
  const flight = flights.find(f => f.id === id);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Flight Details</Text>

      <View style={styles.card}>
        <Text style={styles.airline}>{flight?.airline}</Text>

        <Text style={styles.flightNo}>{flight?.flightNo}</Text>

        <View style={styles.route}>
          <View>
            <Text style={styles.time}>{flight?.departure}</Text>
            <Text>Shenzhen (SZX)</Text>
          </View>

          <View>
            <Text style={styles.duration}>{flight?.duration}</Text>
            <Text>Direct Flight</Text>
          </View>

          <View>
            <Text style={styles.time}>{flight?.arrival}</Text>
            <Text>Tokyo (NRT)</Text>
          </View>
        </View>

        <Text style={styles.price}>${flight?.price}</Text>
      </View>
    </View>
  );
};

export default FlightDetailScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F5F7FA',
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },

  card: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
  },

  airline: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
  },

  flightNo: {
    color: '#829AB1',
    marginTop: 4,
  },

  route: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 30,
  },

  time: {
    fontSize: 22,
    fontWeight: 'bold',
  },

  duration: {
    fontWeight: 'bold',
  },

  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#F2994A',
  },
});
