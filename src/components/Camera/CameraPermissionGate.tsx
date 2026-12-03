import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { CameraAccess } from '../../hooks/useCameraAccess';

interface Props {
  access: CameraAccess;
  onRequest: () => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export function CameraPermissionGate({
  access,
  onRequest,
  onOpenSettings,
  onClose,
}: Props) {
  if (access === 'unknown') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1981ef" />
      </View>
    );
  }

  const isBlocked = access === 'blocked';

  return (
    <View style={styles.container}>
      <Pressable style={styles.closeButton} onPress={onClose}>
        <Ionicons name="close" size={28} color="#FFFFFF" />
      </Pressable>

      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <Ionicons
            name={isBlocked ? 'lock-closed-outline' : 'camera-outline'}
            size={48}
            color="#1981ef"
          />
        </View>

        <Text style={styles.title}>
          {isBlocked ? 'Camera Access Restricted' : 'Camera Access Needed'}
        </Text>

        <Text style={styles.description}>
          {isBlocked
            ? 'Camera permission has been disabled. Please enable camera access in your device settings to scan boarding passes.'
            : 'goFlight needs camera access to scan QR codes and barcodes on your boarding pass to import flights automatically.'}
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={isBlocked ? onOpenSettings : onRequest}
        >
          <Text style={styles.primaryButtonText}>
            {isBlocked ? 'Open Settings' : 'Allow Camera Access'}
          </Text>
        </Pressable>

        <Pressable style={styles.secondaryButton} onPress={onClose}>
          <Text style={styles.secondaryButtonText}>Not Now</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  content: {
    alignItems: 'center',
    width: '100%',
    maxWidth: 320,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(25, 129, 239, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: '#94A3B8',
    textAlign: 'center',
    marginBottom: 32,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: '#1981ef',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#64748B',
    fontSize: 14,
  },
});
