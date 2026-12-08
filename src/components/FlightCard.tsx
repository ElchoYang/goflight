import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Flight } from '../data/flights';

interface FlightCardProps {
  flight: Flight;
  onSelect: (flight: Flight) => void;
}

const FlightCard = ({ flight, onSelect }: FlightCardProps) => {
  const stopsLabel =
    flight.stops === 0 ? 'Direct' : `${flight.stops} stop${flight.stops > 1 ? 's' : ''}`;

  return (
    <View style={styles.flightCard}>
      <View style={styles.topRow}>
        <Text style={styles.airline}>{flight.airline}</Text>
        <Text style={styles.flightNo}>{flight.flightNo}</Text>
      </View>

      <Text style={styles.route}>
        {flight.originCity} ({flight.originCode}) → {flight.destinationCity} (
        {flight.destinationCode})
      </Text>

      <View style={styles.flightTime}>
        <Text style={styles.time}>{flight.departure}</Text>
        <View style={styles.durationBlock}>
          <Text style={styles.duration}>{flight.duration}</Text>
          <Text style={styles.stops}>{stopsLabel}</Text>
        </View>
        <Text style={styles.time}>{flight.arrival}</Text>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.price}>${flight.price}</Text>
        <Pressable style={styles.selectButton} onPress={() => onSelect(flight)}>
          <Text style={styles.buttonText}>Select</Text>
        </Pressable>
      </View>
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

  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  airline: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#102A43',
  },

  flightNo: {
    fontSize: 14,
    color: '#829AB1',
  },

  route: {
    fontSize: 13,
    color: '#52606D',
    marginTop: 6,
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
    color: '#102A43',
  },

  durationBlock: {
    alignItems: 'center',
  },

  duration: {
    color: '#829AB1',
    fontSize: 14,
  },

  stops: {
    color: '#BCCCDC',
    fontSize: 12,
    marginTop: 2,
  },

  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  price: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#F2994A',
  },

  selectButton: {
    backgroundColor: '#1261A0',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 8,
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
