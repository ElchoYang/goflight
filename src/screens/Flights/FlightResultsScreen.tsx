import React, { useMemo } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { flights, Flight } from '../../data/flights';
import { findAirport } from '../../data/airports';
import FlightCard from '../../components/FlightCard';

type Props = NativeStackScreenProps<RootStackParamList, 'FlightResults'>;

export default function FlightResultsScreen({ route, navigation }: Props) {
  const params = route.params?.searchParams;
  const from = params ? findAirport(params.from) : undefined;
  const to = params ? findAirport(params.to) : undefined;

  const results = useMemo(() => {
    const filtered = params
      ? flights.filter(
          f => f.originCode === params.from && f.destinationCode === params.to,
        )
      : flights;
    return [...filtered].sort((a, b) => a.price - b.price);
  }, [params]);

  const handleSelect = (flight: Flight) => {
    navigation.navigate('FlightDetail', { id: flight.id });
  };

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Summary bar */}
      <View style={styles.summaryBar}>
        <View style={styles.summaryInfo}>
          <Text style={styles.routeText}>
            {from ? `${from.city} (${from.code})` : 'All'} →{' '}
            {to ? `${to.city} (${to.code})` : 'All'}
          </Text>
          {params && (
            <Text style={styles.metaText}>
              {params.date} · {params.passengers}{' '}
              {params.passengers === 1 ? 'passenger' : 'passengers'}
            </Text>
          )}
        </View>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {results.length} {results.length === 1 ? 'flight' : 'flights'}
          </Text>
        </View>
      </View>

      {results.length === 0 ? (
        <EmptyState
          fromCity={from?.city}
          toCity={to?.city}
          onModify={() => navigation.goBack()}
        />
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <FlightCard flight={item} onSelect={handleSelect} />
          )}
        />
      )}
    </SafeAreaView>
  );
}

function EmptyState({
  fromCity,
  toCity,
  onModify,
}: {
  fromCity?: string;
  toCity?: string;
  onModify: () => void;
}) {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name="airplane-outline" size={44} color="#1981ef" />
      </View>
      <Text style={styles.emptyTitle}>No flights found</Text>
      <Text style={styles.emptyDesc}>
        We couldn't find flights{fromCity ? ` from ${fromCity}` : ''}
        {toCity ? ` to ${toCity}` : ''}. Try a different route or date.
      </Text>
      <Pressable style={styles.modifyButton} onPress={onModify}>
        <Text style={styles.modifyButtonText}>Modify Search</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },

  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9EEF3',
  },

  summaryInfo: {
    flex: 1,
    paddingRight: 12,
  },

  routeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#102A43',
  },

  metaText: {
    fontSize: 13,
    color: '#52606D',
    marginTop: 4,
  },

  countBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },

  countText: {
    color: '#1261A0',
    fontSize: 13,
    fontWeight: 'bold',
  },

  listContent: {
    padding: 16,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },

  emptyIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(25, 129, 239, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },

  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#102A43',
    marginBottom: 10,
  },

  emptyDesc: {
    fontSize: 14,
    lineHeight: 22,
    color: '#52606D',
    textAlign: 'center',
    marginBottom: 24,
  },

  modifyButton: {
    backgroundColor: '#123B70',
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 10,
  },

  modifyButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
