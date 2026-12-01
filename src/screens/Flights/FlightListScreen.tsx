import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';

import { flights, Flight } from '../../data/flights';
import FlightCard from '../../components/FlightCard';
import { CompositeScreenProps,CompositeNavigationProp, useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp,BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { BottomTabParamList,RootStackParamList } from '../../navigation/types';
import { NativeStackNavigationProp,NativeStackScreenProps } from '@react-navigation/native-stack';

// type FlightTabNavigation = CompositeNavigationProp<BottomTabNavigationProp<BottomTabParamList,'FlightsTab'>,NativeStackNavigationProp<RootStackParamList>
// >
type FlightsTabScreenProps = CompositeScreenProps<
  BottomTabScreenProps<BottomTabParamList, 'FlightsTab'>,
  NativeStackScreenProps<RootStackParamList>
>;

export default function FlightListScreen({ navigation }: FlightsTabScreenProps) {
  // const navigation = useNavigation<FlightTabNavigation>();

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
