import { createNavigationContainerRef } from '@react-navigation/native';
import type { AppParamList } from './types';

export const navigationRef = createNavigationContainerRef<AppParamList>();

/** 有 params 的路由必须传 params，没 params 的路由不能乱传 */
type Args<RouteName extends keyof AppParamList> =
  undefined extends AppParamList[RouteName]
    ? [screen: RouteName, params?: AppParamList[RouteName]]
    : [screen: RouteName, params: AppParamList[RouteName]];

/** 应用内部使用：路由名和参数都受约束 */
export function navigate<RouteName extends keyof AppParamList>(
  ...args: Args<RouteName>
) {
  if (!navigationRef.isReady()) {
    return;
  }
  // 唯一一处 cast：把可变参数元组重新展开给重载签名
  (navigationRef.navigate as (...a: unknown[]) => void)(...args);
}

/** 外部输入（通知 payload、深链）使用：不做假类型 */
export function navigateFromExternal(screen: string, params?: unknown) {
  if (!navigationRef.isReady()) {
    return;
  }
  (navigationRef.navigate as any)(screen, params);
}
