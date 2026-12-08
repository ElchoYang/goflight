import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker, {
  DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Airport, airports, airportLabel } from '../data/airports';
import AirportPickerModal from '../components/AirportPickerModal';

const DEFAULT_FROM = airports[0]; // SZX
const DEFAULT_TO = airports[5]; // NRT

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultDepartureDate(): Date {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d;
}

export default function SearchFlightScreen() {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [from, setFrom] = useState<Airport>(DEFAULT_FROM);
  const [to, setTo] = useState<Airport>(DEFAULT_TO);
  const [date, setDate] = useState<Date>(defaultDepartureDate);
  const [passengers, setPassengers] = useState(1);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const changePassengers = (delta: number) => {
    setPassengers(p => Math.min(9, Math.max(1, p + delta)));
  };

  const onDateChange = (_event: DateTimePickerChangeEvent, selectedDate?: Date) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(false);
    setDate(currentDate);
  };

  const onSelectAirport = (airport: Airport) => {
    if (pickerTarget === 'from') {
      setFrom(airport);
    } else if (pickerTarget === 'to') {
      setTo(airport);
    }
    setPickerTarget(null);
  };

  const onSearch = () => {
    if (from.code === to.code) {
      Alert.alert(
        'Invalid route',
        'Departure and arrival airports must be different.',
      );
      return;
    }

    navigation.navigate('FlightResults', {
      searchParams: {
        from: from.code,
        to: to.code,
        date: formatDate(date),
        passengers,
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.content}>
        {/* Route selection */}
        <View style={styles.routeBlock}>
          <AirportField
            label="FROM"
            airport={from}
            onPress={() => setPickerTarget('from')}
          />

          <Pressable style={styles.swapButton} onPress={swap}>
            <Ionicons name="swap-vertical" size={20} color="#1981ef" />
          </Pressable>

          <AirportField
            label="TO"
            airport={to}
            onPress={() => setPickerTarget('to')}
          />
        </View>

        {/* Date & passengers */}
        <View style={styles.card}>
          <Pressable
            style={styles.fieldRow}
            onPress={() => setShowDatePicker(true)}
          >
            <View>
              <Text style={styles.fieldLabel}>DEPARTURE DATE</Text>
              <Text style={styles.fieldValue}>{formatDate(date)}</Text>
            </View>
            <Ionicons name="calendar-outline" size={20} color="#52606D" />
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.fieldRow}>
            <View>
              <Text style={styles.fieldLabel}>PASSENGERS</Text>
              <Text style={styles.fieldValue}>
                {passengers} {passengers === 1 ? 'Adult' : 'Adults'}
              </Text>
            </View>

            <View style={styles.stepper}>
              <Pressable
                style={[
                  styles.stepButton,
                  passengers <= 1 && styles.stepButtonDisabled,
                ]}
                onPress={() => changePassengers(-1)}
                disabled={passengers <= 1}
              >
                <Ionicons
                  name="remove"
                  size={18}
                  color={passengers <= 1 ? '#BCCCDC' : '#102A43'}
                />
              </Pressable>

              <Text style={styles.stepCount}>{passengers}</Text>

              <Pressable
                style={[
                  styles.stepButton,
                  passengers >= 9 && styles.stepButtonDisabled,
                ]}
                onPress={() => changePassengers(1)}
                disabled={passengers >= 9}
              >
                <Ionicons
                  name="add"
                  size={18}
                  color={passengers >= 9 ? '#BCCCDC' : '#102A43'}
                />
              </Pressable>
            </View>
          </View>
        </View>

        <Pressable style={styles.searchButton} onPress={onSearch}>
          <Ionicons name="search" size={18} color="#FFFFFF" />
          <Text style={styles.searchButtonText}>Search Flights</Text>
        </Pressable>
      </ScrollView>

      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          minimumDate={new Date()}
          onValueChange={onDateChange}
          onDismiss={() => setShowDatePicker(false)}
        />
      )}

      {/* Shared Airport picker modal */}
      <AirportPickerModal
        visible={pickerTarget !== null}
        target={pickerTarget}
        selectedAirport={pickerTarget === 'from' ? from : to}
        onSelect={onSelectAirport}
        onClose={() => setPickerTarget(null)}
      />
    </SafeAreaView>
  );
}

function AirportField({
  label,
  airport,
  onPress,
}: {
  label: string;
  airport: Airport;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.airportField} onPress={onPress}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.airportValue}>{airportLabel(airport)}</Text>
      <Text style={styles.airportSub}>{airport.name}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },

  content: {
    padding: 20,
  },

  routeBlock: {
    marginBottom: 16,
  },

  airportField: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },

  fieldLabel: {
    fontSize: 11,
    color: '#888',
    marginBottom: 6,
    fontWeight: '600',
  },

  airportValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#172B4D',
  },

  airportSub: {
    fontSize: 12,
    color: '#829AB1',
    marginTop: 4,
  },

  swapButton: {
    backgroundColor: '#E3F2FD',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: -4,
    marginBottom: 6,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },

  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },

  fieldValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#172B4D',
  },

  divider: {
    height: 1,
    backgroundColor: '#E9EEF3',
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  stepButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F0F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  stepButtonDisabled: {
    backgroundColor: '#F5F7FA',
  },

  stepCount: {
    minWidth: 22,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172B4D',
  },

  searchButton: {
    backgroundColor: '#123B70',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },

  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
