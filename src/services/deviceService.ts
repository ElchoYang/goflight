import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { apiFetch } from './apiClient';

const DEVICE_ID_KEY = 'goflight.deviceId';

/**
 * 安装实例 ID：客户端自己生成并持久化，服务端用它做幂等更新。
 * 重装 App 会变（AsyncStorage 被清），这正是我们想要的语义。
 */
export async function getDeviceId(): Promise<string> {
  const saved = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (saved) return saved;

  const generated = `${Platform.OS}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
  await AsyncStorage.setItem(DEVICE_ID_KEY, generated);
  console.log('[api] 生成 deviceId:', generated);
  return generated;
}

export interface DeviceRegistration {
  id: number;
  deviceId: string;
  pushToken: string;
  platform: string;
  enabled: boolean;
}

/**
 * 把 Expo push token 上报给后端（POST /api/devices，幂等）。
 * 注意这里的 token 是 ExponentPushToken[...]，不是 FCM/APNs 的 deviceToken。
 */
export async function registerDevice(
  pushToken: string,
  appVersion?: string,
): Promise<DeviceRegistration> {
  const deviceId = await getDeviceId();
  return apiFetch<DeviceRegistration>('/api/devices', {
    method: 'POST',
    body: JSON.stringify({
      deviceId,
      pushToken,
      platform: Platform.OS.toUpperCase(),
      appVersion,
    }),
  });
}
