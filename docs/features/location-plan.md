# 定位功能方案（Location）

> 状态：方案稿，尚未开工。范围限定为**前台定位**，用途是“自动识别出发城市 / 推荐最近机场”。

## 一、目标与边界

### 做什么

- 首页 `FROM` 卡片加一个“使用我的位置”按钮，点击后才请求前台定位权限。
- 拿到经纬度后反查城市名（拿不到就降级显示经纬度），再在本地机场表里算最近的机场，自动填入 `FROM`。
- 结果行显示“距 SZX 28.4 km”和定位精度，让用户知道这个值靠不靠谱。
- 失败可解释：拒绝权限、系统定位关闭、超时、精度过低。

### 不做什么（本期）

- 后台定位、持续轨迹、地理围栏：权限、耗电、上架审核成本都高，demo 不需要。
- 服务端“附近航班”查询：后端目前没有机场和航班的地理数据，属于另一个需求。
- 地图选点 / 地图展示：后续接 `react-native-maps` 再单独做。

## 二、交互设计

首页搜索卡片，`FROM` 区域改成：

```
FROM                                  📍 使用我的位置
深圳 · 宝安国际机场 (SZX)
距你 28.4 km · 精度 ±120 m
```

- 初始状态显示写死的 `Shenzhen (SZX)`，按钮文案“📍 使用我的位置”。
- 点击后按钮变“定位中…”，禁止重复点击。
- 成功后显示城市、机场、距离；用户仍可手动改回其他城市。
- 权限被拒：按钮变为“已拒绝 · 去设置”，点击 `Linking.openSettings()`。
- 系统定位关闭：提示“请先打开系统定位服务”。
- 超时 / 反查失败：仍填入最近机场（只按经纬度算），城市名显示“未知位置”。

不在 App 启动时自动申请权限，避免一进首页就弹窗。

## 三、技术选型

| 方案 | 接入方式 | 优点 | 缺点 | 适配当前工程 |
|---|---|---|---|---|
| `expo-location` | `npx expo install expo-location` | 权限、取点、监听、反查地理编码一套齐全；工程已接 Expo Modules 58，改动最小 | 学不到原生细节；依赖 Expo 生态 | ✅ 最省事 |
| `@react-native-community/geolocation` | npm 安装 + 自动链接 | 轻量，接近裸 RN | 没有反查地理编码；API 少；维护活跃度一般 | ⚠️ 只适合纯取点 |
| 自写 TurboModule（Fused / CoreLocation） | codegen + Kotlin/Swift | 完全可控，能真正练新架构、权限回调和线程模型 | 工作量大，要处理生命周期、错误码、事件 | ✅ 最贴合“深入学习原生”的项目目标 |

**推荐：两阶段走同一条链路。**

1. 先用 `expo-location` 把产品链路跑通（半天），保证有可演示的定位入口。
2. 再用自研 TurboModule 替换底层实现（2~3 天），JS 侧接口不变，只换 `locationService` 的实现。

这样既有能跑的功能，又能完整走一遍 codegen → 原生 → JS。

## 四、阶段 1：expo-location 打通链路

### 4.1 安装

```bash
cd /Users/king/Project/goflight
npx expo install expo-location
cd ios && pod install && cd ..
```

`expo-location` 当前未安装；`expo` 58 已在依赖里，`Podfile` 已 `use_expo_modules!`。

### 4.2 新增 / 修改的文件

| 文件 | 动作 | 内容 |
|---|---|---|
| `src/data/airports.ts` | 新增 | 20 个常用机场：三字码、城市、机场名、纬度、经度 |
| `src/utils/geo.ts` | 新增 | `haversineKm`、`findNearestAirports`（纯函数，可单测） |
| `src/services/locationService.ts` | 新增 | 权限申请、取点、超时与降级、反查城市、错误码 |
| `src/hooks/useCurrentLocation.ts` | 新增 | 状态机：`idle / requesting / success / error` |
| `src/screens/HomeScreen.tsx` | 修改 | `FROM` 卡片加定位按钮、结果行、错误引导 |
| `src/screens/ProfileScreen.tsx` | 修改（可选） | `__DEV__` 区加“打印当前位置”按钮，方便真机自测 |
| `android/app/src/main/AndroidManifest.xml` | 修改 | 增加 `ACCESS_COARSE_LOCATION`、`ACCESS_FINE_LOCATION` |
| `ios/goFlight/Info.plist` | 修改 | `NSLocationWhenInUseUsageDescription` 现在是**空字符串**，必须填文案 |
| `__tests__/geo.test.ts` | 新增 | 距离计算、最近机场排序、边界值 |

### 4.3 数据结构

```ts
// src/data/airports.ts
export interface Airport {
  code: string; // IATA，如 SZX
  city: string; // 深圳
  name: string; // 宝安国际机场
  latitude: number;
  longitude: number;
}
```

先覆盖珠三角 + 常见出境目的地：SZX、HKG、CAN、MFM、TPE、NRT、HND、KIX、ICN、GMP、BKK、SIN、KUL、MNL、SGN、DPS、SYD、LHR、CDG、JFK。后续接后端时这张表可以整体替换成接口数据。

### 4.4 距离算法

球面距离用 haversine，地球半径取 6371 km：

\[
d = 2R \cdot \arcsin\sqrt{\sin^2\frac{\Delta\varphi}{2} + \cos\varphi_1\cos\varphi_2\sin^2\frac{\Delta\lambda}{2}}
\]

排序取最近的 1~3 个机场。单独放 `src/utils/geo.ts`，不依赖 React Native，Jest 直接跑。

### 4.5 Service 接口

```ts
export type LocationFailure =
  | 'permission-denied'   // 拒绝了，但还能再问
  | 'permission-blocked'  // 勾了“不再询问”，只能去设置
  | 'services-disabled'   // 系统定位总开关关着
  | 'timeout'             // 10 秒没拿到点
  | 'unknown';

export interface Coords {
  latitude: number;
  longitude: number;
  accuracy: number | null; // 米
}

export async function requestLocation(): Promise<Coords>;
export async function resolveCity(coords: Coords): Promise<string | null>;
```

要点：

- 先 `hasServicesEnabledAsync()`，再 `requestForegroundPermissionsAsync()`，顺序错了错误码会混淆。
- 用 `Accuracy.Balanced`，不要一上来 `High`；国内室内场景 High 也未必更快。
- 先取 `getLastKnownPositionAsync({ maxAge: 60_000 })` 做快速兜底，再等新点；新点超时就用旧点。
- `reverseGeocodeAsync` 可能返回空数组（模拟器无 Google 服务、离线），必须 try/catch 并返回 `null`，不能让整个定位失败。

### 4.6 状态机

```ts
type LocationState =
  | { status: 'idle' }
  | { status: 'requesting' }
  | { status: 'success'; coords: Coords; city: string | null; airport: Airport; distanceKm: number }
  | { status: 'error'; failure: LocationFailure };
```

Hook 只负责“取点 + 算最近机场”，不直接改首页表单。首页拿到结果后自己 `setFromCity`，这样以后换页面复用不影响。

### 4.7 权限配置

Android（`AndroidManifest.xml` 目前只有 `INTERNET`）：

```xml
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

- Android 12+ 用户可以选择“大致位置”，只给 `COARSE` 时精度可能到公里级，文案要提示。
- 不要加 `ACCESS_BACKGROUND_LOCATION`，本期没有后台场景。

iOS（`Info.plist` 已有 key，但值是空的）：

```xml
<key>NSLocationWhenInUseUsageDescription</key>
<string>goFlight 使用你的位置来推荐最近的出发机场。</string>
```

空文案在真机上弹窗会没有说明，上架也会被拒。

### 4.8 验证清单

| 场景 | 操作 | 预期 |
|---|---|---|
| Android 定位 | 模拟器 Extended controls → Location，或 `adb emu geo fix 114.0579 22.5431` | 填入深圳宝安（SZX），距离约 28 km |
| iOS 定位 | Simulator → Features → Location → Custom（22.5431, 114.0579） | 同上；首次弹权限框有文案 |
| 拒绝一次 | 权限弹窗点“不允许” | 显示“已拒绝”，按钮可再次申请或去设置 |
| 永久拒绝 | 设置里关掉定位权限后回到 App | 显示“去设置”，点击跳系统设置 |
| 系统定位关闭 | 关掉手机定位总开关 | 提示“请先打开系统定位服务”，不弹权限框 |
| 无网络 / 反查失败 | 断网或模拟器无 Geocoder | 仍填最近机场，城市显示“未知位置” |
| 低精度 | 只给大致位置 | 结果行提示“精度较低”，不阻断流程 |
| 单测 | `npm test` | `geo.test.ts` 通过 |

原生依赖变了，验证前要重新 `npm run android` / `npm run ios`，Metro 热更新不生效。

## 五、阶段 2：自研 TurboModule（原生练手）

目标：用同一套 JS 接口替换 `expo-location`，理解新架构下 codegen、权限回调、事件和线程模型。

### 5.1 Spec

`src/specs/NativeGeoLocation.ts`：

```ts
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  getPermissionStatus(): Promise<'granted' | 'denied' | 'blocked' | 'undetermined'>;
  requestPermission(): Promise<'granted' | 'denied' | 'blocked'>;
  getCurrentPosition(options: {
    highAccuracy: boolean;
    timeoutMs: number;
  }): Promise<{
    latitude: number;
    longitude: number;
    accuracy: number;
    timestamp: number;
  }>;
  startWatching(): void;
  stopWatching(): void;
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeGeoLocation');
```

### 5.2 codegen 配置

`package.json` 增加：

```json
"codegenConfig": {
  "name": "GeoLocationSpec",
  "type": "modules",
  "jsSrcsDir": "src/specs",
  "android": {
    "javaPackageName": "com.goFlight.geolocation"
  }
}
```

包名必须和 Kotlin 的 `package` 一致。注意当前工程的 namespace 是 `com.goFlight`（大写 F），源码在 `java/com/goFlight/`，新模块就放 `java/com/goFlight/geolocation/`。

### 5.3 Android

| 文件 | 内容 |
|---|---|
| `GeoLocationModule.kt` | 实现 `NativeGeoLocationSpec`；FusedLocationProviderClient 取点；`ActivityCompat.requestPermissions` 申请权限；回调里 resolve / reject |
| `GeoLocationPackage.kt` | `BaseReactPackage`，`getModule` 返回单例，`getReactModuleInfoProvider` 填模块信息 |
| `MainApplication.kt` | `PackageList(this).packages.apply { add(GeoLocationPackage()) }` |
| `android/app/build.gradle` | 加 `com.google.android.gms:play-services-location` |

实现要点：

- 权限回调要用 `PermissionAwareActivity` / `BaseActivityEventListener`，不要在 Module 构造时拿 Activity。
- `getCurrentPosition` 要带超时，超时 reject `E_LOCATION_TIMEOUT`；不要无限挂起 Promise。
- 监听用 `LocationCallback`，`stopWatching` 和 `invalidate()` 里都必须 `removeLocationUpdates`，否则页面销毁后泄漏。
- 模拟器无 Google 服务时降级用 `LocationManager`，避免 demo 在纯 AOSP 镜像上直接不可用。

### 5.4 iOS

| 文件 | 内容 |
|---|---|
| `GeoLocation.mm`（或 Swift + ObjC++ 桥） | 实现 codegen 生成的 `NativeGeoLocationSpec`；`RCT_EXPORT_MODULE(NativeGeoLocation)` |
| `Info.plist` | 沿用阶段 1 的用途文案 |

实现要点：

- `CLLocationManager` 必须在主线程创建；delegate 回调线程不保证是主线程，resolve 前切回主队列。
- `requestPermission` 要区分 “not determined / denied / restricted”，`blocked` 对应 `denied` 且用户无法再次触发系统弹窗。
- 单次取点用 `requestLocation`，它的回调可能多次触发，拿到第一个有效点后要 `stopUpdatingLocation` 并保证 resolver 只 resolve 一次。
- `startWatching` 记得设置 `distanceFilter`，否则 1 米一次事件会把 JS 线程打满。

### 5.5 JS 侧切换

`locationService.ts` 内部保留两种实现：

```ts
const provider = TurboModuleRegistry.get('NativeGeoLocation')
  ? nativeProvider
  : expoProvider;
```

上层 Hook 和页面完全不用改，方便对比两套实现的错误码和行为差异。

## 六、风险与坑

1. **包名三处不一致**（`namespace com.goFlight` / `applicationId com.king.demo` / 源码目录 `com/goFlight`）。阶段 1 不受影响，阶段 2 的 codegen 包名必须精确匹配，否则生成的 spec 找不到实现类。建议动手前先把包名收敛。
2. **Info.plist 的定位用途文案是空的**，这是当前工程里已经存在的隐患，阶段 1 必须顺手补上。
3. **模拟器没有真实 GPS**：Android 必须 `adb emu geo fix` 或 Extended controls 手动设点；iOS 模拟器默认可能给 Apple Park，记得改成深圳坐标再验证距离算法。
4. **`reverseGeocodeAsync` 可能静默失败**（模拟器无 Google 服务、国内网络）。城市名只做增强，不作为成功条件。
5. **定位不要放启动流程**：启动即弹权限在 Android 13+ 体验和合规上都差，也容易和通知权限弹窗打架。
6. **原生依赖变更必须重编**：装 `expo-location`、改 Manifest/Info.plist、加 Kotlin/Swift 文件后，`npm run android/ios` 重装，Metro 热更加载不到。
7. **精度别硬追**：`Accuracy.High` 在室内反而更慢更耗电；Balanced + 旧点兜底足够 demo 用。

## 七、工期与验收

| 阶段 | 内容 | 预估 |
|---|---|---|
| 1 | expo-location + 机场表 + 首页入口 + 单测 | 0.5 天 |
| 2 | TurboModule（Android + iOS） | 2~3 天 |
| 3（可选） | 结果页显示“距你 xx km”、机场选择列表 | 0.5 天 |

阶段 1 验收标准：

- 点击按钮 3 秒内填入最近机场，显示距离与精度。
- 拒绝 / 永久拒绝 / 定位关闭 / 超时四种状态都有明确文案和下一步操作。
- `npm test` 通过，`geo.test.ts` 覆盖至少 3 组已知距离。
- Android 与 iOS 模拟器各跑通一次。

阶段 2 验收标准：

- `NativeGeoLocation` 在两端都能取点、申请权限、停止监听。
- 用 `stopWatching` 后 `adb logcat` / Xcode 控制台不再持续回调。
- 断网、拒绝权限、超时三类错误码与阶段 1 行为一致。
