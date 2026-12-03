import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, NavigationProp, ParamListBase } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';

export default function MyTripsScreen() {
  const navigation = useNavigation<NavigationProp<ParamListBase>>();

  const handleScanPress = () => {
    navigation.navigate('Camera');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Trips</Text>
        <Pressable style={styles.scanIconHeader} onPress={handleScanPress}>
          <Ionicons name="camera-outline" size={22} color="#123B70" />
        </Pressable>
      </View>

      {/* Empty State Container */}
      <View style={styles.content}>
        <View style={styles.illustrationCircle}>
          <Ionicons name="camera-outline" size={54} color="#1981ef" />
        </View>

        <Text style={styles.emptyTitle}>Take a Travel Photo</Text>
        <Text style={styles.emptyDesc}>
          Capture your boarding pass, luggage tag, or travel moments to save with your journey.
        </Text>

        <Pressable style={styles.scanCard} onPress={handleScanPress}>
          <View style={styles.scanCardIcon}>
            <Ionicons name="camera" size={26} color="#FFFFFF" />
          </View>
          <View style={styles.scanCardText}>
            <Text style={styles.scanCardTitle}>Take Photo</Text>
            <Text style={styles.scanCardSubtitle}>
              Capture and preview travel documents or memories
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#123B70',
  },
  scanIconHeader: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -40,
  },
  illustrationCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(25, 129, 239, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 14,
    lineHeight: 22,
    color: '#64748B',
    textAlign: 'center',
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scanCardIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1981ef',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  scanCardText: {
    flex: 1,
  },
  scanCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 3,
  },
  scanCardSubtitle: {
    fontSize: 12,
    color: '#64748B',
  },
});
