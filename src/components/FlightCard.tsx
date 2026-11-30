import React from 'react';

import { View, Text, Pressable, StyleSheet } from 'react-native';

import { Flight } from '../data/flights';

// 定义组件接收的 Props
interface FlightCardProps {
  flight: Flight;
  onSelect: (flight: Flight) => void;
}

const FlightCard = ({ flight, onSelect }: FlightCardProps) => {
  return (
    <View style={styles.flightCard}>
      <Text style={styles.airline}>{flight.airline}</Text>

      <Text>{flight.flightNo}</Text>

      <View style={styles.flightTime}>
        <Text style={styles.time}>{flight.departure}</Text>

        <Text style={styles.duration}>{flight.duration}</Text>

        <Text style={styles.time}>{flight.arrival}</Text>
      </View>

      <Text style={styles.price}>${flight.price}</Text>

      <Pressable style={styles.selectButton} onPress={() => onSelect(flight)}>
        <Text style={styles.buttonText}>Select</Text>
      </Pressable>
    </View>
  );
};

export default FlightCard;

const styles = StyleSheet.create({
  flightCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },

  airline: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#102A43',
  },

  flightTime: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 16,
  },

  time: {
    fontSize: 20,
    fontWeight: 'bold',
  },

  duration: {
    color: '#829AB1',
  },

  price: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F2994A',
    marginBottom: 12,
  },

  selectButton: {
    backgroundColor: '#1261A0',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
