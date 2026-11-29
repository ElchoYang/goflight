import { Platform } from 'react-native';

/**
 * 后端地址：
 * - Android 模拟器里 localhost 指的是模拟器自己，宿主机要用 10.0.2.2
 * - iOS 模拟器与 Mac 共享网络，localhost 直接可用
 * - 真机调试改成 Mac 的局域网 IP（同一 WiFi），例如 http://192.168.1.8:8080
 */
export const API_BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:8080' : 'http://localhost:8080';

/**
 * 客户端凭证：用来换 JWT（POST /api/auth/token）。
 * 演示用的固定值，与服务端 application.properties 的 app.auth.api-key 保持一致。
 * 正式项目不要把它硬编码进 App，应该是登录后由后端下发。
 */
export const API_KEY = 'dev-goflight-key';
