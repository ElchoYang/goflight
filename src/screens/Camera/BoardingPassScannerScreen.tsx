import React, { useRef, useState, useEffect } from 'react';
import { StyleSheet, View, AppState, AppStateStatus } from 'react-native';
import { CameraView, BarcodeScanningResult, CameraType } from 'expo-camera';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../navigation/types';
import { useCameraAccess } from '../../hooks/useCameraAccess';
import { parseBoardingPass } from '../../services/boardingPassParser';
import { CameraPermissionGate } from '../../components/Camera/CameraPermissionGate';
import { ScanOverlay } from '../../components/Camera/ScanOverlay';

type NavigationProp = NativeStackNavigationProp<
  RootStackParamList,
  'BoardingPassScanner'
>;

export default function BoardingPassScannerScreen() {
  const navigation = useNavigation<NavigationProp>();
  const isFocused = useIsFocused();
  const { access, request, openSettings } = useCameraAccess();

  const [torch, setTorch] = useState(false);
  const [facing, setFacing] = useState<CameraType>('back');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppStateStatus>(() => {
    return (AppState.currentState as AppStateStatus) || 'active';
  });

  const lockedRef = useRef(false);

  // 监听前后台状态，切后台时停掉 Camera
  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      setAppState(nextState);
    });
    return () => sub.remove();
  }, []);

  const handleBarcodeScanned = (result: BarcodeScanningResult) => {
    if (lockedRef.current) return;
    lockedRef.current = true;

    const parsed = parseBoardingPass(result.data);

    if (parsed.success && parsed.flightId) {
      // 扫码成功，跳转到航班详情页
      navigation.replace('FlightDetail', { id: parsed.flightId });
    } else {
      // 未识别或无匹配航班，给出轻提示并于 1.5s 后解除锁定
      setErrorMessage(parsed.error || 'Unrecognized barcode format');
      setTimeout(() => {
        setErrorMessage(null);
        lockedRef.current = false;
      }, 1500);
    }
  };

  const handleClose = () => {
    navigation.goBack();
  };

  const toggleTorch = () => {
    setTorch(prev => !prev);
  };

  const toggleFacing = () => {
    setFacing(prev => (prev === 'back' ? 'front' : 'back'));
  };

  // 权限未获得或正在请求
  if (access !== 'granted') {
    return (
      <CameraPermissionGate
        access={access}
        onRequest={request}
        onOpenSettings={openSettings}
        onClose={handleClose}
      />
    );
  }

  // 只有当页面获得焦点、App 在前台且权限通过时才挂载 CameraView，避免抢占原生相机资源
  const shouldMountCamera = isFocused && appState === 'active';

  return (
    <View style={styles.container}>
      {shouldMountCamera && (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing={facing}
          enableTorch={torch}
          barcodeScannerSettings={{
            barcodeTypes: ['qr', 'pdf417', 'code128', 'aztec'],
          }}
          onBarcodeScanned={lockedRef.current ? undefined : handleBarcodeScanned}
        />
      )}

      <ScanOverlay
        torch={torch}
        facing={facing}
        errorMessage={errorMessage}
        onToggleTorch={toggleTorch}
        onToggleFacing={toggleFacing}
        onClose={handleClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
