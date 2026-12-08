import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, Alert } from 'react-native';
import * as Location from 'expo-location';
import {
  findNearestAirport,
  NearestAirportResult,
} from '../data/airports';

export type LocationAccess = 'unknown' | 'granted' | 'denied' | 'blocked';

export function useLocationAccess() {
  const [access, setAccess] = useState<LocationAccess>('unknown');
  const [isLocating, setIsLocating] = useState<boolean>(false);

  const checkPermission = useCallback(async () => {
    try {
      const status = await Location.getForegroundPermissionsAsync();
      if (status.granted) {
        setAccess('granted');
      } else {
        setAccess(status.canAskAgain ? 'denied' : 'blocked');
      }
    } catch {
      setAccess('unknown');
    }
  }, []);

  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  // 从系统设置页面返回 App 时复查一次权限状态
  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') {
        checkPermission();
      }
    });
    return () => subscription.remove();
  }, [checkPermission]);

  const request = useCallback(async () => {
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      const granted = res.granted;
      setAccess(granted ? 'granted' : res.canAskAgain ? 'denied' : 'blocked');
      return granted;
    } catch {
      return false;
    }
  }, []);

  const openSettings = useCallback(() => {
    Linking.openSettings();
  }, []);

  const locateNearestAirport = useCallback(async (): Promise<NearestAirportResult | null> => {
    setIsLocating(true);
    try {
      // 1. 检查设备位置服务是否开启
      const isEnabled = await Location.hasServicesEnabledAsync();
      if (!isEnabled) {
        Alert.alert(
          '定位服务未开启',
          '请在系统设置中打开 GPS 位置信息，以便定位附近机场。',
        );
        return null;
      }

      // 2. 检查并申请权限
      let perm = await Location.getForegroundPermissionsAsync();
      if (!perm.granted) {
        perm = await Location.requestForegroundPermissionsAsync();
      }

      if (!perm.granted) {
        if (!perm.canAskAgain) {
          Alert.alert(
            '定位权限被禁用',
            '无法获取当前位置以推荐最近机场。请在应用设置中开启定位权限。',
            [
              { text: '取消', style: 'cancel' },
              { text: '去设置', onPress: openSettings },
            ],
          );
        } else {
          Alert.alert(
            '需要定位权限',
            '请允许定位权限以自动识别并填充最近的出发机场。',
          );
        }
        return null;
      }

      // 3. 获取当前位置
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const result = findNearestAirport(
        pos.coords.latitude,
        pos.coords.longitude,
      );
      return result;
    } catch (err: any) {
      Alert.alert(
        '定位失败',
        err?.message || '未能获取到当前 GPS 位置，请重试或手动选择机场。',
      );
      return null;
    } finally {
      setIsLocating(false);
    }
  }, [openSettings]);

  return {
    access,
    isLocating,
    request,
    openSettings,
    locateNearestAirport,
  };
}
