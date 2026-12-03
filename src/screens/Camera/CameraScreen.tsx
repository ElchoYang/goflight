import React, { useRef, useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  Pressable,
  ActivityIndicator,
  AppState,
  AppStateStatus,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, CameraType, FlashMode } from 'expo-camera';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useCameraAccess } from '../../hooks/useCameraAccess';
import { CameraPermissionGate } from '../../components/Camera/CameraPermissionGate';

export default function CameraScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { access, request, openSettings } = useCameraAccess();

  const cameraRef = useRef<CameraView>(null);
  const [facing, setFacing] = useState<CameraType>('back');
  const [flash, setFlash] = useState<FlashMode>('off');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [takingPhoto, setTakingPhoto] = useState(false);
  const [appState, setAppState] = useState<AppStateStatus>(() => {
    return (AppState.currentState as AppStateStatus) || 'active';
  });

  // 监听前后台状态，退到后台自动停用相机
  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      setAppState(nextState);
    });
    return () => sub.remove();
  }, []);

  // 拍照
  const handleTakePhoto = async () => {
    if (!cameraRef.current || takingPhoto) return;
    try {
      setTakingPhoto(true);
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
      });
      if (photo?.uri) {
        setPhotoUri(photo.uri);
      }
    } catch (err: any) {
      Alert.alert('Error', 'Failed to take photo: ' + err.message);
    } finally {
      setTakingPhoto(false);
    }
  };

  // 重拍
  const handleRetake = () => {
    setPhotoUri(null);
  };

  // 保存/确认使用照片
  const handleUsePhoto = () => {
    Alert.alert('Success', 'Photo captured successfully!', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  // 切换前后摄像头
  const toggleFacing = () => {
    setFacing(prev => (prev === 'back' ? 'front' : 'back'));
  };

  // 切换闪光灯
  const toggleFlash = () => {
    setFlash(prev => (prev === 'off' ? 'on' : 'off'));
  };

  // 权限未获得时展示权限门禁
  if (access !== 'granted') {
    return (
      <CameraPermissionGate
        access={access}
        onRequest={request}
        onOpenSettings={openSettings}
        onClose={() => navigation.goBack()}
      />
    );
  }

  // 拍摄完成后的照片预览界面
  if (photoUri) {
    return (
      <View style={styles.container}>
        <Image source={{ uri: photoUri }} style={StyleSheet.absoluteFill} />

        {/* 顶部操作 */}
        <View style={[styles.previewTopBar, { paddingTop: insets.top + 10 }]}>
          <Pressable style={styles.iconCircle} onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* 底部按钮：重拍 / 使用 */}
        <View style={[styles.previewBottomBar, { paddingBottom: insets.bottom + 20 }]}>
          <Pressable style={styles.retakeButton} onPress={handleRetake}>
            <Ionicons name="refresh" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>Retake</Text>
          </Pressable>

          <Pressable style={styles.usePhotoButton} onPress={handleUsePhoto}>
            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>Use Photo</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // 相机取景中界面
  const isCameraActive = isFocused && appState === 'active';

  return (
    <View style={styles.container}>
      {isCameraActive && (
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          flash={flash}
        />
      )}

      {/* 顶部控制栏 */}
      <View style={[styles.topBar, { paddingTop: insets.top + 10 }]}>
        <Pressable style={styles.iconCircle} onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </Pressable>

        <View style={styles.topRightControls}>
          <Pressable style={styles.iconCircle} onPress={toggleFlash}>
            <Ionicons
              name={flash === 'on' ? 'flash' : 'flash-off'}
              size={22}
              color={flash === 'on' ? '#F59E0B' : '#FFFFFF'}
            />
          </Pressable>
          <Pressable
            style={[styles.iconCircle, { marginLeft: 12 }]}
            onPress={toggleFacing}
          >
            <Ionicons name="camera-reverse-outline" size={22} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* 底部快门区 */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 20 }]}>
        <Pressable
          style={[styles.shutterButtonOuter, takingPhoto && styles.shutterDisabled]}
          onPress={handleTakePhoto}
          disabled={takingPhoto}
        >
          {takingPhoto ? (
            <ActivityIndicator size="small" color="#1981ef" />
          ) : (
            <View style={styles.shutterButtonInner} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 10,
  },
  topRightControls: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterButtonOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  shutterDisabled: {
    opacity: 0.6,
  },
  shutterButtonInner: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFFFFF',
  },
  previewTopBar: {
    position: 'absolute',
    top: 0,
    left: 20,
    zIndex: 10,
  },
  previewBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 30,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingTop: 16,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    gap: 8,
  },
  usePhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1981ef',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 24,
    gap: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
