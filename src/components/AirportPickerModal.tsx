import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Modal,
  FlatList,
  Alert,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Airport, airports } from '../data/airports';
import { useLocationAccess } from '../hooks/useLocationAccess';

const POPULAR_AIRPORT_CODES = ['SZX', 'CAN', 'HKG', 'PEK', 'PVG', 'NRT', 'SIN'];

interface AirportPickerModalProps {
  visible: boolean;
  target: 'from' | 'to' | null;
  selectedAirport?: Airport;
  onSelect: (airport: Airport) => void;
  onClose: () => void;
}

export default function AirportPickerModal({
  visible,
  target,
  selectedAirport,
  onSelect,
  onClose,
}: AirportPickerModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { isLocating, locateNearestAirport } = useLocationAccess();

  const handleClose = () => {
    setSearchQuery('');
    onClose();
  };

  const handleSelect = (airport: Airport) => {
    setSearchQuery('');
    onSelect(airport);
  };

  const handleLocateNearby = async () => {
    const result = await locateNearestAirport();
    if (result) {
      handleSelect(result.airport);
      Alert.alert(
        '已定位到附近机场',
        `为您匹配到 ${result.airport.city} (${result.airport.code})，距离约 ${result.distanceKm} 公里。`,
      );
    }
  };

  const filteredAirports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return airports;
    }
    return airports.filter(item => {
      return (
        item.code.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={handleClose}
    >
      <View style={styles.modalBackdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalSheet}
        >
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {target === 'from' ? 'Select Departure' : 'Select Arrival'}
            </Text>
            <Pressable style={styles.modalClose} onPress={handleClose}>
              <Ionicons name="close" size={22} color="#102A43" />
            </Pressable>
          </View>

          {/* Locate Current City Button */}
          <Pressable
            style={styles.locateBar}
            onPress={handleLocateNearby}
            disabled={isLocating}
          >
            {isLocating ? (
              <ActivityIndicator size="small" color="#1981ef" />
            ) : (
              <Ionicons name="navigate-circle" size={20} color="#1981ef" />
            )}
            <Text style={styles.locateBarText}>
              {isLocating
                ? '正在获取 GPS 位置并匹配最近机场...'
                : '定位当前位置 / 附近机场'}
            </Text>
          </Pressable>

          {/* Search Input Bar */}
          <View style={styles.searchContainer}>
            <Ionicons
              name="search"
              size={18}
              color="#829AB1"
              style={styles.searchIcon}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="搜索城市、三字码 (如 PEK) 或机场..."
              placeholderTextColor="#9AA5B1"
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCorrect={false}
              autoCapitalize="none"
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <Pressable
                style={styles.clearButton}
                onPress={() => setSearchQuery('')}
              >
                <Ionicons name="close-circle" size={18} color="#829AB1" />
              </Pressable>
            )}
          </View>

          {/* Popular City Chips */}
          <View style={styles.chipsSection}>
            <Text style={styles.chipsTitle}>热门城市：</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipsScroll}
            >
              {POPULAR_AIRPORT_CODES.map(code => {
                const item = airports.find(a => a.code === code);
                if (!item) return null;
                const active = selectedAirport?.code === item.code;
                return (
                  <Pressable
                    key={item.code}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => handleSelect(item)}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {item.city} ({item.code})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Airports list */}
          <FlatList
            data={filteredAirports}
            keyExtractor={item => item.code}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="airplane-outline" size={40} color="#BCCCDC" />
                <Text style={styles.emptyText}>
                  未找到与 "{searchQuery}" 相关的机场
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const active = selectedAirport?.code === item.code;
              return (
                <Pressable
                  style={[
                    styles.airportRow,
                    active && styles.airportRowActive,
                  ]}
                  onPress={() => handleSelect(item)}
                >
                  <View style={styles.airportInfo}>
                    <View style={styles.airportCityRow}>
                      <Text style={styles.airportCity}>{item.city}</Text>
                      <Text style={styles.airportCountry}>
                        · {item.country}
                      </Text>
                    </View>
                    <Text style={styles.airportName}>{item.name}</Text>
                  </View>

                  <View style={styles.airportRight}>
                    <Text style={styles.airportCode}>{item.code}</Text>
                    {active && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#1981ef"
                      />
                    )}
                  </View>
                </Pressable>
              );
            }}
          />
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    justifyContent: 'flex-end',
  },

  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    minHeight: '60%',
    paddingBottom: 24,
  },

  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
  },

  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#102A43',
  },

  modalClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F0F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  locateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    gap: 8,
  },

  locateBarText: {
    fontSize: 14,
    color: '#1981ef',
    fontWeight: '600',
    flex: 1,
  },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F4F8',
    borderRadius: 10,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    height: 42,
    marginBottom: 10,
  },

  searchIcon: {
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#102A43',
    paddingVertical: 0,
  },

  clearButton: {
    padding: 4,
  },

  chipsSection: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },

  chipsTitle: {
    fontSize: 12,
    color: '#829AB1',
    marginBottom: 6,
    fontWeight: '500',
  },

  chipsScroll: {
    gap: 8,
  },

  chip: {
    backgroundColor: '#F0F4F8',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },

  chipActive: {
    backgroundColor: '#1981ef',
  },

  chipText: {
    fontSize: 12,
    color: '#486581',
    fontWeight: '500',
  },

  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  airportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E9EEF3',
  },

  airportRowActive: {
    backgroundColor: '#F0F7FF',
  },

  airportInfo: {
    flex: 1,
    paddingRight: 12,
  },

  airportCityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },

  airportCity: {
    fontSize: 16,
    fontWeight: '600',
    color: '#172B4D',
  },

  airportCountry: {
    fontSize: 12,
    color: '#829AB1',
    marginLeft: 4,
  },

  airportName: {
    fontSize: 12,
    color: '#829AB1',
    marginTop: 2,
  },

  airportRight: {
    alignItems: 'flex-end',
    gap: 6,
  },

  airportCode: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#52606D',
  },

  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 10,
  },

  emptyText: {
    fontSize: 14,
    color: '#829AB1',
  },
});
