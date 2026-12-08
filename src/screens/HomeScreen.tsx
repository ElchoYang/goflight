import React, { useState } from 'react';
import {
  ScrollView,
  View,
  Text,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import DateTimePicker, {
  DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import {
  NavigationProp,
  ParamListBase,
  useNavigation,
} from '@react-navigation/native';
import { Airport, airports, airportLabel } from '../data/airports';
import AirportPickerModal from '../components/AirportPickerModal';

const destinations = [
  {
    city: 'Tokyo',
    country: 'Japan',
    price: '$320',
  },
  {
    city: 'Singapore',
    country: 'Singapore',
    price: '$180',
  },
  {
    city: 'Bangkok',
    country: 'Thailand',
    price: '$150',
  },
  {
    city: 'Seoul',
    country: 'South Korea',
    price: '$280',
  },
];

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const [from, setFrom] = useState<Airport>(airports[0]); // SZX
  const [to, setTo] = useState<Airport>(airports[5]); // NRT
  const [passenger, setPassenger] = useState(1);
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);

  const swapLocations = () => {
    setFrom(to);
    setTo(from);
  };

  const changePassenger = (delta: number) => {
    setPassenger(prev => Math.min(9, Math.max(1, prev + delta)));
  };

  const onChangeDepartureDate = (
    _event: DateTimePickerChangeEvent,
    selectedDate?: Date,
  ) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(false);
    setDate(currentDate);
  };

  const onSearchFlights = () => {
    if (from.code === to.code) {
      Alert.alert(
        'Invalid Route',
        'Departure and arrival airports must be different.',
      );
      return;
    }

    navigation.navigate('FlightResults', {
      searchParams: {
        from: from.code,
        to: to.code,
        date: formatDate(date),
        passengers: passenger,
      },
    });
  };

  const onFlightdetail = () => {
    navigation.navigate('FlightList');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={true}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>✈ SkyAir</Text>
            <Text style={styles.subtitle}>Your Journey, Our Priority</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.scanButton}
              onPress={() => navigation.navigate('Camera')}
              accessibilityLabel="Open camera"
            >
              <Ionicons name="camera-outline" size={22} color="#123B70" />
            </Pressable>
            <Text style={styles.avatar}>👤</Text>
          </View>
        </View>

        {/* Welcome */}
        <View style={styles.welcome}>
          <Text style={styles.welcomeTitle}>Where would you like to go?</Text>
          <Text style={styles.welcomeDesc}>
            Discover your next destination.
          </Text>
        </View>

        {/* Flight Search Card */}
        <View style={styles.searchCard}>
          <Text style={styles.cardTitle}>Book Your Flight</Text>

          {/* FROM clickable */}
          <Pressable
            style={styles.locationBox}
            onPress={() => setPickerTarget('from')}
          >
            <Text style={styles.label}>FROM</Text>
            <Text style={styles.location}>{airportLabel(from)}</Text>
            <Text style={styles.airportSub}>{from.name}</Text>
          </Pressable>

          <View>
            <Pressable style={styles.swapButton} onPress={swapLocations}>
              <Ionicons name="swap-vertical" size={20} color="#31b2ee" />
            </Pressable>
          </View>

          {/* TO clickable */}
          <Pressable
            style={styles.locationBox}
            onPress={() => setPickerTarget('to')}
          >
            <Text style={styles.label}>TO</Text>
            <Text style={styles.location}>{airportLabel(to)}</Text>
            <Text style={styles.airportSub}>{to.name}</Text>
          </Pressable>

          <View style={styles.detailsRow}>
            <View>
              <Text style={styles.label}>DEPARTURE</Text>
              <Pressable onPress={() => setShowDatePicker(true)}>
                <Text style={styles.detail}>{formatDate(date)}</Text>
              </Pressable>
              {showDatePicker && (
                <DateTimePicker
                  testID="dateTimePicker"
                  value={date}
                  mode="date"
                  display="default"
                  minimumDate={new Date()}
                  onValueChange={onChangeDepartureDate}
                  onDismiss={() => setShowDatePicker(false)}
                />
              )}
            </View>

            <View>
              <Text style={styles.label}>PASSENGERS</Text>
              <View style={styles.passengerControls}>
                <Pressable
                  style={[
                    styles.stepBtn,
                    passenger <= 1 && styles.stepBtnDisabled,
                  ]}
                  onPress={() => changePassenger(-1)}
                  disabled={passenger <= 1}
                >
                  <Text style={styles.stepBtnText}>-</Text>
                </Pressable>
                <Text style={styles.detail}>
                  {passenger} {passenger === 1 ? 'Adult' : 'Adults'}
                </Text>
                <Pressable
                  style={[
                    styles.stepBtn,
                    passenger >= 9 && styles.stepBtnDisabled,
                  ]}
                  onPress={() => changePassenger(1)}
                  disabled={passenger >= 9}
                >
                  <Text style={styles.stepBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <Pressable style={styles.searchButton} onPress={onSearchFlights}>
            <Text style={styles.searchButtonText}>Search Flights</Text>
          </Pressable>
        </View>

        {/* Popular Destinations */}
        <View style={styles.popularSection}>
          <Text style={styles.sectionTitle}>Popular Destinations</Text>

          {destinations.map(item => (
            <Pressable onPress={onFlightdetail} key={item.city}>
              <View style={styles.destinationCard}>
                <View>
                  <Text style={styles.city}>{item.city}</Text>
                  <Text style={styles.country}>{item.country}</Text>
                </View>

                <Text style={styles.price}>From {item.price}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Airport Picker Modal with Search & Location */}
      <AirportPickerModal
        visible={pickerTarget !== null}
        target={pickerTarget}
        selectedAirport={pickerTarget === 'from' ? from : to}
        onSelect={airport => {
          if (pickerTarget === 'from') {
            setFrom(airport);
          } else if (pickerTarget === 'to') {
            setTo(airport);
          }
          setPickerTarget(null);
        }}
        onClose={() => setPickerTarget(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F6FA',
  },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },

  logo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#123B70',
  },

  subtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 4,
  },

  avatar: {
    fontSize: 28,
  },

  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  scanButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F0F4F8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  welcome: {
    paddingHorizontal: 20,
    marginTop: 15,
    marginBottom: 20,
  },

  welcomeTitle: {
    fontSize: 23,
    fontWeight: 'bold',
    color: '#172B4D',
  },

  welcomeDesc: {
    color: '#777',
    marginTop: 8,
  },

  searchCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    elevation: 4,
  },

  cardTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#123B70',
    marginBottom: 18,
  },

  locationBox: {
    backgroundColor: '#F4F6FA',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
  },

  label: {
    fontSize: 11,
    color: '#888',
    marginBottom: 6,
    fontWeight: '600',
  },

  location: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#172B4D',
  },

  airportSub: {
    fontSize: 12,
    color: '#829AB1',
    marginTop: 2,
  },

  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 15,
  },

  detail: {
    fontSize: 14,
    fontWeight: '600',
    color: '#172B4D',
  },

  passengerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },

  stepBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F0F4F8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  stepBtnDisabled: {
    opacity: 0.4,
  },

  stepBtnText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#123B70',
  },

  swapButton: {
    backgroundColor: '#E3F2FD',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: -2,
    marginBottom: 8,
  },

  searchButton: {
    backgroundColor: '#123B70',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },

  searchButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  popularSection: {
    padding: 20,
    marginTop: 10,
  },

  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#172B4D',
    marginBottom: 15,
  },

  destinationCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 12,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  city: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#172B4D',
  },

  country: {
    color: '#888',
    marginTop: 4,
  },

  price: {
    color: '#E58A25',
    fontWeight: 'bold',
  },
});
