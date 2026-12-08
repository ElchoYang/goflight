import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { flights } from '../../data/flights';

type Props = NativeStackScreenProps<RootStackParamList, 'FlightDetail'>;

const FlightDetailScreen = ({ route }: Props) => {
  const { id } = route.params;
  const flight = flights.find(f => f.id === id);

  if (!flight) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.notFound}>Flight not found</Text>
      </View>
    );
  }

  const stopsLabel =
    flight.stops === 0 ? 'Direct flight' : `${flight.stops} stop(s)`;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Flight Details</Text>

      <View style={styles.card}>
        <Text style={styles.airline}>{flight.airline}</Text>
        <Text style={styles.flightNo}>{flight.flightNo}</Text>

        <View style={styles.route}>
          <View style={styles.airportCol}>
            <Text style={styles.time}>{flight.departure}</Text>
            <Text style={styles.city}>{flight.originCity}</Text>
            <Text style={styles.code}>{flight.originCode}</Text>
          </View>

          <View style={styles.middle}>
            <Text style={styles.duration}>{flight.duration}</Text>
            <Text style={styles.stops}>{stopsLabel}</Text>
          </View>

          <View style={[styles.airportCol, styles.airportColRight]}>
            <Text style={styles.time}>{flight.arrival}</Text>
            <Text style={styles.city}>{flight.destinationCity}</Text>
            <Text style={styles.code}>{flight.destinationCode}</Text>
          </View>
        </View>

        <Text style={styles.price}>${flight.price}</Text>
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

  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  notFound: {
    fontSize: 16,
    color: '#52606D',
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#102A43',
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

  airportCol: {
    flex: 1,
  },

  airportColRight: {
    alignItems: 'flex-end',
  },

  middle: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },

  time: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#102A43',
  },

  city: {
    fontSize: 14,
    color: '#52606D',
    marginTop: 4,
  },

  code: {
    fontSize: 12,
    color: '#829AB1',
    marginTop: 2,
  },

  duration: {
    fontWeight: 'bold',
    color: '#52606D',
  },

  stops: {
    fontSize: 12,
    color: '#BCCCDC',
    marginTop: 4,
  },

  price: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#F2994A',
  },
});
