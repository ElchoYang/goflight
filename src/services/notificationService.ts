import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { registerDevice, getDeviceId } from './deviceService';
import { apiFetch } from './apiClient';

// 1. 设置应用在前台时如何展示通知
Notifications.setNotificationHandler({
  handleNotification: async () => {
    return {
      shouldShowBanner: true, // 前台横幅
      shouldShowList: true, // 通知中心列表
      shouldPlaySound: true, // 播放声音
      shouldSetBadge: true, // 角标
    };
  },
});

// 2. 申请权限并获取 Expo Push Token
export async function registerForPushNotificationsAsync() {
  let token;

  // Android 通知渠道配置
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  // 检查权限
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.warn('Notification permission not granted!');
    return null;
  }

  // 如果需要远程推送 token（本地通知不需要获取 token 也能发）
  // 模拟器没有 APNs，拿不到 token 会抛错（缺 aps-environment 权限），这里降级处理，避免红屏
  try {
    const res = await Notifications.getExpoPushTokenAsync({
      projectId: 'b74e5230-145c-465c-8cf2-9e05ee91e1e1',
    });

    token = res?.data ?? null;
    console.log('res:', res);
    console.log('token:', token);
    if (token) {
      await AsyncStorage.setItem('token', token);
      // 拿到 token 立刻上报后端：从此"发推送"是服务端的活，客户端只负责登记地址
      await syncDeviceToken(token);
    }
  } catch (error) {
    console.warn(
      '[push] 获取远程推送 token 失败（模拟器或未配置 APNs 时属正常）:',
      error,
    );
    token = null;
  }

  return token;
}

// 3. 示例：发送/调度一个本地通知
export async function scheduleFlightNotification(
  title: string,
  body: string,
  data?: any,
) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
    },
    // Android 的渠道要放在 trigger 里：{ channelId } 表示"立即投递到该渠道"。
    // 不指定会落到 expo 的 fallback 渠道（importance 只有 4），自己在 register 里建的 "default" 渠道（MAX）就不会生效。
    trigger: { channelId: 'default' }, // 想延时发送就改用 { type: 'timeInterval', seconds: 5, channelId: 'default' }
  });
}

/**
 * 上报 token 到 goFlightAPI（失败不阻断 App 启动，只打日志）。
 * 失败常见原因：后端没起、Android 明文 HTTP 被拦、apiKey 与后端不一致。
 */
export async function syncDeviceToken(token?: string | null) {
  const pushToken = token ?? (await AsyncStorage.getItem('token'));
  if (!pushToken) {
    console.warn('[api] 没有 push token，跳过上报');
    return null;
  }
  try {
    const saved = await registerDevice(pushToken, '1.0.0');
    console.log('[api] 设备已上报:', saved.deviceId, saved.pushToken);
    return saved;
  } catch (error) {
    console.warn('[api] 设备上报失败:', (error as Error)?.message ?? error);
    return null;
  }
}

export async function PushNotification() {
  const token = await AsyncStorage.getItem('token');
  console.log('stored token in PushNotification:', token);

  if (!token) {
    console.warn(
      '[push] 还没拿到 token，先调用 registerForPushNotificationsAsync 申请',
    );
    return;
  }

  // 现在不自己打 Expo 了：改由后端 /api/push/test 发。
  // 好处是 token 不出服务端、离线用户也能补发、发送行为可审计（详见 goFlightAPI/docs/push-api.md）。
  const deviceId = await getDeviceId();
  const result = await apiFetch<{ targets: number; tickets: any[] }>(
    '/api/push/test',
    {
      method: 'POST',
      body: JSON.stringify({
        deviceId,
        title: 'Test - sent from a device!',
        body: 'This is a test!',
        data: { screen: 'MyTrips' },
      }),
    },
  );
  console.log('[push] 服务端发送结果:', JSON.stringify(result));
}
