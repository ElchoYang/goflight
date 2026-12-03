import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';

const { width } = Dimensions.get('window');
const SCAN_FRAME_SIZE = Math.min(width * 0.72, 280);

interface Props {
  torch: boolean;
  facing: 'back' | 'front';
  errorMessage?: string | null;
  onToggleTorch: () => void;
  onToggleFacing: () => void;
  onClose: () => void;
}

export function ScanOverlay({
  torch,
  facing,
  errorMessage,
  onToggleTorch,
  onToggleFacing,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const scanLineAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineAnim, {
          toValue: SCAN_FRAME_SIZE - 4,
          duration: 2200,
          useNativeDriver: true,
        }),
        Animated.timing(scanLineAnim, {
          toValue: 0,
          duration: 2200,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [scanLineAnim]);

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Top action bar */}
      <View style={[styles.topBar, { paddingTop: Math.max(insets.top, 16) }]}>
        <Pressable style={styles.iconButton} onPress={onClose}>
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </Pressable>

        <Text style={styles.topTitle}>Scan Boarding Pass</Text>

        <View style={styles.topRightControls}>
          <Pressable style={styles.iconButton} onPress={onToggleTorch}>
            <Ionicons
              name={torch ? 'flash' : 'flash-off'}
              size={22}
              color={torch ? '#F59E0B' : '#FFFFFF'}
            />
          </Pressable>
          <Pressable
            style={[styles.iconButton, { marginLeft: 10 }]}
            onPress={onToggleFacing}
          >
            <Ionicons
              name={facing === 'back' ? 'camera-reverse-outline' : 'camera'}
              size={22}
              color="#FFFFFF"
            />
          </Pressable>
        </View>
      </View>

      {/* Center Scan Reticle Window */}
      <View style={styles.centerContainer} pointerEvents="none">
        <View style={styles.scanBox}>
          {/* Corner accents */}
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          {/* Animated scanning beam */}
          <Animated.View
            style={[
              styles.scanLine,
              {
                transform: [{ translateY: scanLineAnim }],
              },
            ]}
          />
        </View>

        {/* Status / Error Toast */}
        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color="#EF4444" />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : (
          <Text style={styles.hintText}>
            Align boarding pass QR or barcode inside frame
          </Text>
        )}
      </View>

      {/* Bottom info */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, 24) },
        ]}
      >
        <Text style={styles.supportFormatText}>
          Supports QR code, PDF417 & Code 128
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 10,
  },
  topTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  topRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanBox: {
    width: SCAN_FRAME_SIZE,
    height: SCAN_FRAME_SIZE,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    position: 'relative',
    overflow: 'hidden',
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: '#1981ef',
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 16,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 16,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 16,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 16,
  },
  scanLine: {
    height: 3,
    backgroundColor: '#1981ef',
    width: '100%',
    shadowColor: '#1981ef',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  hintText: {
    marginTop: 24,
    color: '#F8FAFC',
    fontSize: 14,
    textAlign: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    overflow: 'hidden',
  },
  errorBanner: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    maxWidth: '85%',
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 8,
    flexShrink: 1,
  },
  bottomBar: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  supportFormatText: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 12,
  },
});
