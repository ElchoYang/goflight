import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useCameraPermissions } from 'expo-camera';

export type CameraAccess = 'unknown' | 'granted' | 'denied' | 'blocked';

export function useCameraAccess() {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [access, setAccess] = useState<CameraAccess>('unknown');

  useEffect(() => {
    if (!permission) {
      setAccess('unknown');
      return;
    }
    if (permission.granted) {
      setAccess('granted');
    } else {
      setAccess(permission.canAskAgain ? 'denied' : 'blocked');
    }
  }, [permission]);

  // 从系统设置页面返回 App 时复查一次权限状态
  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') {
        getPermission();
      }
    });
    return () => subscription.remove();
  }, [getPermission]);

  const request = useCallback(async () => {
    const res = await requestPermission();
    return res.granted;
  }, [requestPermission]);

  const openSettings = useCallback(() => {
    Linking.openSettings();
  }, []);

  return { access, request, openSettings };
}
