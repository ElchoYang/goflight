import { View, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import {
  scheduleFlightNotification,
  PushNotification,
  syncDeviceToken,
} from '../services/notificationService';
import { getDeviceId } from '../services/deviceService';
import { API_BASE_URL } from '../config/api';
import { SafeAreaView } from 'react-native-safe-area-context';
import NotificationButton from '../components/NotificationButton';

export default function ProfileScreen() {
  const [deviceId, setDeviceId] = useState<string>('');
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    getDeviceId().then(setDeviceId);
    AsyncStorage.getItem('token').then(setToken);
  }, []);

  const sendScheduleNotification = async () => {
    // 例如在点击预订成功后触发：
    await scheduleFlightNotification(
      '✈️ Flight Booking Confirmed!',
      'Your flight from Shenzhen to Tokyo is confirmed.',
      { screen: 'MyTrips' }, // 点击后会自动跳转到 MyTripsScreen
    );
  };

  // 这两个按钮都是开发期自测用的，release 包里不应该存在
  const sendPushNotificationHandler = async () => {
    try {
      await PushNotification();
    } catch (error) {
      console.warn(
        '[push] 调用后端发送失败:',
        (error as Error)?.message ?? error,
      );
    }
  };

  const syncTokenHandler = async () => {
    const saved = await syncDeviceToken();
    if (saved) {
      setDeviceId(saved.deviceId);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.infoSection}>
        <Text style={styles.infoLine}>API: {API_BASE_URL}</Text>
        <Text style={styles.infoLine}>DeviceId: {deviceId || '生成中…'}</Text>
        <Text style={styles.infoLine} numberOfLines={1}>
          PushToken: {token ?? '未获取（iOS 模拟器属正常）'}
        </Text>
      </View>

      <View style={styles.buttonSection}>
        <NotificationButton onPress={sendScheduleNotification}>
          Send Schedule Notification
        </NotificationButton>

        {__DEV__ && (
          <>
            <NotificationButton onPress={syncTokenHandler}>
              Sync Token to API
            </NotificationButton>
            <NotificationButton onPress={sendPushNotificationHandler}>
              Send Push Notification
            </NotificationButton>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  infoSection: {
    marginTop: 8,
    paddingHorizontal: 16,
  },
  infoLine: {
    color: '#888',
    fontSize: 12,
    marginBottom: 2,
  },

  buttonSection: { marginTop: 8, width: '50%', alignSelf: 'center' },
});
