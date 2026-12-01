import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';

import { flights, Flight } from '../../data/flights';
import FlightCard from '../../components/FlightCard';
import { useNavigation } from '@react-navigation/native';

export default function FlightListScreen() {
  const navigation = useNavigation();

  const handleSelect = (flight: Flight) => {
    console.log('Selected flight:', flight);

    navigation.navigate('FlightDetail', {
      flight: flight,
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Available Flights</Text>

      <Text style={styles.route}>Shenzhen (SZX) → Tokyo (NRT)</Text>

      <FlatList
        data={flights}
        renderItem={({ item }) => (
          <FlightCard flight={item} onSelect={() => handleSelect(item)} />
        )}
        keyExtractor={item => item.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
    padding: 16,
  },

  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 8,
  },

  route: {
    fontSize: 16,
    color: '#52606D',
    marginBottom: 20,
  },
});
