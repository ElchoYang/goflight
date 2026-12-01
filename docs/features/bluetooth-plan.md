# 蓝牙功能方案（BLE）

> 状态：方案稿，尚未开工。范围限定为**前台 BLE 中央设备（Central）**调试台：扫描、连接、看服务、读写、订阅。
> 工程现状：RN 0.88.1 + 新架构（`newArchEnabled=true`）、bare 工程 + `install-expo-modules`、Android `minSdk 24 / targetSdk 36`、iOS 16.4。

## 一、目标与边界

### 做什么

- Profile 页 `__DEV__` 区加一个「Bluetooth Lab」入口，进扫描页。
- 扫描附近 BLE 外设，列表显示名称、`id`（Android MAC / iOS UUID）、RSSI、可连接标记，支持开关扫描和实时刷新 RSSI。
- 点设备进详情页：连接 → 发现服务/特征 → 显示 UUID、属性（read/write/notify/indicate）。
- 对可读特征读值，对可写特征写值（`write` / `writeWithoutResponse`），对可通知特征订阅 `monitor`，值按 hex 显示。
- 底部日志面板：每条 GATT 操作、错误、状态变化都留痕，方便对照 Xcode / logcat。
- 失败可解释：蓝牙关闭、权限拒绝/永久拒绝、连接超时、GATT 133、设备已断开。

### 不做什么（本期）

- 后台扫描 / 锁屏保持连接：iOS 要 `bluetooth-central` + state restoration，Android 要前台服务（14+ 还要 `foregroundServiceType`），demo 不需要。
- 配对/绑定（bonding）：iOS 没有公开 API 主动配对，Android 才有 `createBond`，跨端行为不一致。
- 经典蓝牙（SPP / 串口 / 老式车载、打印机）：`react-native-ble-plx`、`ble-manager` 都只做 BLE，SPP 必须自写原生（见 3.3）。
- iBeacon 测距、Mesh、OTA/DFU、音频（LE Audio）。
- 服务端上报设备数据：后端目前没有蓝牙相关表和接口。

## 二、交互设计

首页 Tab 不变，入口放在 `ProfileScreen` 的 `__DEV__` 区（和推送测试按钮同风格）：

```
Bluetooth Lab  →  BleScanScreen
```

扫描页：

```
[ Bluetooth: On ]                 [ 扫描中… / 开始扫描 ]
────────────────────────────────────────────
nRF Connect            AA:BB:CC:11:22:33   -52 dBm   [可连接]
Heart Rate Sensor      6E400001-…          -71 dBm
────────────────────────────────────────────
已发现 3 台 · 点击连接
```

详情页（自上而下）：

- 头部：设备名、`id`、连接状态、`Connect / Disconnect` 按钮。
- 服务列表：每个 service 的 UUID + 展开的 characteristic 列表，右侧 `Read` / `Write` / `Notify` 按钮按属性置灰。
- 写值输入框：hex 字符串（`01 0A FF`），写前校验偶数位、非法字符。
- 日志面板：`时间 · 类型 · 结果`，最多保留 200 条，可清空。

状态与文案：

- 蓝牙关闭：顶部提示「请打开系统蓝牙」，Android 可 `BleManager.enable()` 拉起系统弹窗，iOS 只能引导去设置。
- 权限被拒：按钮变「已拒绝 · 去设置」，点击 `Linking.openSettings()`。
- 连接失败：日志里给原始错误码（Android 常见 133、iOS 常见 `Peripheral disconncted`），不吞掉。
- 不自动扫描、不自动连接：进页面后由用户手动触发，避免一进来就弹权限。

## 三、技术选型

| 方案 | 接入方式 | 优点 | 缺点 | 适配当前工程 |
|---|---|---|---|---|
| `react-native-ble-plx` 3.5.1 | `npm i` + autolinking + 原生清单 | 生态最大、文档/示例多；scan/connect/读写/notify/MTU 一套齐；3.x 已是 TurboModule，适配新架构 | 上游维护节奏一般（3.5.0 只对到 RN 0.77）；API 基于 RxAndroidBle，堆栈较厚 | ✅ 推荐阶段 1 |
| `react-native-ble-manager` 13.0.2 | 同上 | 轻量，几乎直通系统 API；有 bonding、已连接/已配对列表；新架构支持 | 回调式 API 较零散；读写和通知要自己拼状态 | ⚠️ 备选，更"裸" |
| 自写 TurboModule（CoreBluetooth / BluetoothLeScanner） | codegen + Swift/Kotlin | 能真正练新架构、权限回调、线程模型；无第三方依赖 | 工作量大；GATT 队列、超时、重连都要自己兜 | ✅ 最贴合项目"学原生"目标 |

**推荐：两阶段走同一条 JS 接口。**

1. 阶段 1 用 `react-native-ble-plx` 把「扫描→连接→发现→读写→订阅」跑通，先有能演示的东西。
2. 阶段 2 自写 `NativeGoFlightBle` TurboModule，只替换 `bleService` 的底层实现，页面和 Hook 不动，用来对照两套实现的行为差异。

经典蓝牙（SPP）如果确实是目标场景，上面两个库都做不了，只能直接进阶段 2，用 `BluetoothSocket`（Android）/ `ExternalAccessory`（iOS，需 MFi）实现——先说清楚，不要按 BLE 排期。

## 四、原生配置（两阶段共用）

### 4.1 iOS：`ios/goFlight/Info.plist`

```xml
<key>NSBluetoothAlwaysUsageDescription</key>
<string>goFlight 使用蓝牙连接附近的设备进行调试与数据读取。</string>
```

- iOS 16.4 部署目标下只需要 `NSBluetoothAlwaysUsageDescription`；`NSBluetoothPeripheralUsageDescription` 只对 iOS 12 及更早有效，可不加。
- 本期不做后台，所以**不加** `UIBackgroundModes: bluetooth-central`。加了但没有 restoration 逻辑，反而会在后台被系统静默断连。
- 蓝牙权限没有"请求 API"，第一次 `CBCentralManager` 初始化时系统弹窗，文案就是上面这行。

### 4.2 Android：`android/app/src/main/AndroidManifest.xml`

```xml
<!-- Android 12+ (API 31)，不用于定位时加 neverForLocation，可免定位权限 -->
<uses-permission
    android:name="android.permission.BLUETOOTH_SCAN"
    android:usesPermissionFlags="neverForLocation" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />

<!-- Android 11 及以下 -->
<uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" android:maxSdkVersion="30" />

<uses-feature android:name="android.hardware.bluetooth_le" android:required="false" />
```

要点：

- `targetSdk 36`，所以 Android 12+ 必须**运行时**申请 `BLUETOOTH_SCAN` + `BLUETOOTH_CONNECT`（`PermissionsAndroid`），只写清单不申请，扫描会返回空列表或连接直接抛 `SecurityException`。
- 只申请 `SCAN` 不申请 `CONNECT`：能扫到但连不上，且报错很隐蔽，两个必须一起要。
- `neverForLocation` 一旦声明，就别再指望用蓝牙推断位置；如果以后要做"附近设备推荐"，这个 flag 要去掉并补定位权限。
- `uses-feature required="false"`：不强制要求 BLE 硬件，避免无蓝牙设备在商店被过滤；代码里要做 `isSupported` 判断。

### 4.3 装库与重编（阶段 1）

```bash
cd /Users/king/Project/goflight
npm install react-native-ble-plx@3.5.1
cd ios && pod install && cd ..
npm run android      # 或 npm run ios，原生依赖变了必须重编
```

**不要跑 `npx expo prebuild`**：这个工程的 `ios/`、`android/` 是手工维护的（`google-services.json`、`my-release-key.jks`、`Info.plist` 里的本地改动、`start-pixel6a.bat` 相关配置），prebuild 会按 config 重新生成并覆盖掉这些改动。同理不要用 `react-native-ble-plx` 的 Expo config plugin 配权限，手改清单即可。

### 4.4 新架构注意

- `react-native-ble-plx` 3.x 是 TurboModule，Hermes 下可直接用；装完先 `./gradlew clean`（Android）+ 删 iOS `DerivedData`，避免旧 bridge 产物混进新架构构建。
- 若 3.5.1 在 RN 0.88 上构建失败，按顺序降级：① 升到 3.5.x 最新补丁；② 换 fork `@sfourdrinier/react-native-ble-plx`（明确支持 RN 0.86+，带 config plugin 但 bare 工程可用）；③ 换 `react-native-ble-manager@13`。
- 这个验证放在里程碑 M0，先花半天确认"能编能扫"，再动 UI，避免写完页面发现库不兼容。

## 五、阶段 1：ble-plx 打通链路

### 5.1 新增 / 修改的文件

| 文件 | 动作 | 内容 |
|---|---|---|
| `src/types/ble.ts` | 新增 | `BleDeviceItem`、`BleServiceItem`、`BleCharItem`、`BleLogEntry`、错误码枚举 |
| `src/services/ble/permissions.ts` | 新增 | Android 12+ 动态权限、`isSupported`、蓝牙开关状态 |
| `src/services/ble/bleService.ts` | 新增 | `BleManager` 单例、scan/stop/connect/discover/read/write/monitor 封装、hex↔base64 |
| `src/services/ble/mock.ts` | 新增（可选） | 假数据 provider，模拟器上开发 UI 用 |
| `src/hooks/useBleScanner.ts` | 新增 | 扫描状态机、设备去重与 RSSI 合并、自动停止 |
| `src/hooks/useBleDevice.ts` | 新增 | 连接状态、服务树、读写与订阅方法 |
| `src/screens/Bluetooth/BleScanScreen.tsx` | 新增 | 设备列表 + 扫描开关 + 空态/错误态 |
| `src/screens/Bluetooth/BleDeviceScreen.tsx` | 新增 | 服务/特征树、读写、订阅、日志面板 |
| `src/components/BleLogPanel.tsx` | 新增 | 日志列表，最多 200 条 |
| `src/layouts/...`（现有导航） | 修改 | 注册 `BluetoothScan`、`BluetoothDevice` 两个 stack 路由 |
| `src/screens/ProfileScreen.tsx` | 修改 | `__DEV__` 区加「Bluetooth Lab」按钮 |
| `android/app/src/main/AndroidManifest.xml` | 修改 | 见 4.2 |
| `ios/goFlight/Info.plist` | 修改 | 见 4.1 |
| `__tests__/ble.test.ts` | 新增 | hex↔base64、RSSI 排序、设备去重、写值校验 |

### 5.2 数据结构

```ts
// src/types/ble.ts
export interface BleDeviceItem {
  id: string;            // Android: MAC；iOS: 系统分配的 UUID（重装会变）
  name: string | null;
  rssi: number | null;
  isConnectable: boolean | null;
  serviceUUIDs: string[]; // 广播包里的，可能为空
  lastSeenAt: number;
}

export interface BleCharItem {
  uuid: string;
  isReadable: boolean;
  isWritableWithResponse: boolean;
  isWritableWithoutResponse: boolean;
  isNotifiable: boolean;
  isIndicatable: boolean;
  value: string | null; // hex，如 "0A 1F"
}

export type BleFailure =
  | 'unsupported'        // 设备无 BLE / 模拟器
  | 'bluetooth-off'      // 系统蓝牙关闭
  | 'permission-denied'
  | 'permission-blocked' // 永久拒绝
  | 'scan-failed'
  | 'connect-timeout'
  | 'connect-failed'     // 含 Android GATT 133
  | 'disconnected'
  | 'gatt-failed';       // 读写/发现失败
```

### 5.3 Service 接口

```ts
export async function ensureBleReady(): Promise<BleFailure | null>;
export function startScan(onDevice: (d: BleDeviceItem) => void, serviceUUIDs?: string[]): void;
export function stopScan(): void;
export async function connect(deviceId: string, timeoutMs?: number): Promise<void>;
export async function disconnect(deviceId: string): Promise<void>;
export async function discover(deviceId: string): Promise<BleServiceItem[]>;
export async function readValue(deviceId: string, serviceUUID: string, charUUID: string): Promise<string>;
export async function writeValue(
  deviceId: string, serviceUUID: string, charUUID: string,
  hex: string, withResponse?: boolean,
): Promise<void>;
export function monitorValue(
  deviceId: string, serviceUUID: string, charUUID: string,
  onValue: (hex: string) => void,
): () => void; // 返回取消订阅
```

实现要点：

- `BleManager` **全局一个实例**（模块级单例）。3.x 内部也做了单例复用，但不要在组件里 `new BleManager()`，否则监听器会重复注册、扫描回调翻倍。
- `startScan` 的 `allowDuplicates`：需要 RSSI 实时跳动才开，iOS 上开了会明显费电；"扫一次列表"场景关掉，靠 `scanPeriod` 自动停。
- iOS 传 `serviceUUIDs` 过滤会更快更省电；不传时 iOS 会扫所有广播，列表可能混入大量无名设备。demo 可先不传，列表做"仅显示有名字的"开关。
- `connect` 用 `autoConnect: false`（demo 场景），超时 10s 自己 reject；`autoConnect: true` 在 Android 会长期后台重连，行为和耗电都不好解释。
- 连接成功后**必须** `discoverAllServicesAndCharacteristics`，没发现服务就 read/write 会报 "service not found"。
- 值全部走 base64（ble-plx 的约定）。hex↔base64 用纯 JS 实现（`base64-js` 或自己写 8 行查表），不要引 `Buffer`。
- `writeValue` 前校验：去空格 → 必须偶数长度 → 只允许 `0-9A-Fa-f`；`withoutResponse` 只对声明了该属性的特征可用，否则 Android 静默丢包。
- 订阅用 `monitorCharacteristicForDevice`，返回的 subscription 必须在 `useEffect` cleanup 和 `disconnect` 时都 `remove()`，否则重复进详情页会叠加回调。
- 设备 `id` 跨端语义不同：Android 是物理 MAC（换机稳定），iOS 是系统 UUID（重装/换机变）。任何持久化都要拼 `Platform.OS + id`，或者干脆不持久化。

### 5.4 状态机

```ts
type ScanState =
  | { status: 'idle' }
  | { status: 'scanning'; devices: BleDeviceItem[] }
  | { status: 'error'; failure: BleFailure };

type DeviceState =
  | { status: 'disconnected' }
  | { status: 'connecting' }
  | { status: 'connected'; services: BleServiceItem[] }
  | { status: 'error'; failure: BleFailure; raw?: string };
```

- 扫描去重：以 `id` 为 key 合并，保留最新 RSSI 和 `lastSeenAt`；超过 10s 没再出现的标灰（不立即删，iOS 广播间隔可能几秒）。
- 连接超时、GATT 133、系统断开都写进日志，原始错误码保留，方便查。
- 页面 `useFocusEffect` 里 `stopScan`，离开页面必须停，不然回到列表还在耗电。

### 5.5 验证清单

| 场景 | 操作 | 预期 |
|---|---|---|
| 无外设也能测 | 第二台手机装 nRF Connect → Advertiser 模式，广播自定义服务 `0xFFE0` / 特征 `0xFFE1`（读+写+notify） | 列表出现该设备，连接后能读、写、收 notify |
| 心率带/手环 | 直接扫现成设备 | 能看到 `180D` 服务与 `2A37` 特征，订阅后数值跳动 |
| 蓝牙关闭 | 系统里关蓝牙后进页面 | 顶部提示 + 「去打开」，不 crash |
| 权限拒绝一次 | 首次点扫描时拒绝 | 提示"已拒绝"，可再次申请 |
| 权限永久拒绝 | 设置里关掉"附近设备" | 提示"去设置"，点击跳系统设置 |
| 断开 | 连接后关掉外设电源 | 详情页回到 disconnected，日志记录原因 |
| 重复进入 | 进出详情页 3 次后订阅 | 每次只收到一条 notify（无叠加） |
| iOS 限制 | 模拟器运行 | 明确提示"模拟器不支持蓝牙"，不 crash |
| 单测 | `npm test` | hex/base64 互转、写值校验、RSSI 排序通过 |

真机才有效：iOS 模拟器没有蓝牙栈，Android 模拟器也不支持 BLE。手头 Pixel 6a 可直接用，`start-pixel6a.bat` 里的流程不变，只是装库后要重编一次。

## 六、阶段 2：自研 TurboModule（原生练手）

目标：同一套 JS 接口换成本地实现，完整走一遍 codegen → Kotlin/Swift → JS，理解权限回调、GATT 队列和线程模型。

### 6.1 Spec

`src/specs/NativeGoFlightBle.ts`：

```ts
import type { TurboModule } from 'react-native';
import { TurboModuleRegistry } from 'react-native';

export interface Spec extends TurboModule {
  isSupported(): Promise<boolean>;
  getState(): Promise<'on' | 'off' | 'unauthorized' | 'unsupported'>;
  requestPermissions(): Promise<'granted' | 'denied' | 'blocked'>;
  startScan(serviceUUIDs: string[]): void;
  stopScan(): void;
  connect(deviceId: string, timeoutMs: number): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
  discover(deviceId: string): Promise<string>; // JSON：服务/特征/属性
  read(deviceId: string, serviceUUID: string, charUUID: string): Promise<string>; // base64
  write(deviceId: string, serviceUUID: string, charUUID: string, value: string, withResponse: boolean): Promise<void>;
  startNotify(deviceId: string, serviceUUID: string, charUUID: string): Promise<void>;
  stopNotify(deviceId: string, serviceUUID: string, charUUID: string): Promise<void>;
  // 事件：扫描结果、通知值、连接状态、错误
  readonly onScanResult: (event: { deviceId: string; name: string | null; rssi: number; serviceUUIDs: string[] }) => void;
  readonly onNotify: (event: { deviceId: string; charUUID: string; value: string }) => void;
  readonly onConnectionState: (event: { deviceId: string; state: 'connected' | 'disconnected'; reason?: string }) => void;
}
```

`package.json` 增加 `codegenConfig`，`name: "GoFlightBleSpec"`、`jsSrcsDir: "src/specs"`、`android.javaPackageName: "com.goFlight.ble"`。包名要和 Kotlin `package` 完全一致——当前工程 namespace `com.goFlight`、`applicationId com.king.demo`、源码目录 `com/goFlight` 本来就乱，动 codegen 前先确认清楚，否则生成类找不到实现。

### 6.2 Android

| 文件 | 内容 |
|---|---|
| `ble/BleModule.kt` | 实现生成的 spec；`BluetoothLeScanner` 扫描、`BluetoothGatt` 连接与读写、`BluetoothGattCallback` 回调 |
| `ble/BlePackage.kt` | `BaseReactPackage`，单例 module + `ReactModuleInfo` |
| `MainApplication.kt` | `add(BlePackage())` |
| `AndroidManifest.xml` | 同 4.2 |

要点：

- GATT 同一时间只能有一个未完成操作。必须做一个**串行队列**（`ArrayDeque` + 单飞），否则连续 read/write 会返回 false 或直接 133。
- 扫描结果回调在 Binder 线程，`emitOnScanResult` 前切主线程或直接用 RN 的 event emitter（线程安全由它保证，别自己 `runOnUiThread` 套两层）。
- `connectGatt(context, false, callback, TRANSPORT_LE)`，Android 10+ 明确指定 LE 传输层；`autoConnect` 设 false。
- 权限没给时 `startScan` 必须 reject `E_PERMISSION`，不要静默返回空。
- `invalidate()` / `onCatalystInstanceDestroy` 里关扫描、`gatt.close()`，否则退出 RN 实例后连接泄漏。

### 6.3 iOS

| 文件 | 内容 |
|---|---|
| `GoFlightBle.mm`（+ Swift 实现类） | 实现 `NativeGoFlightBleSpec`，`RCT_EXPORT_MODULE(NativeGoFlightBle)` |
| `CBCentralManager` 管理 | 单例持有，`centralManagerDidUpdateState` 映射 `on/off/unauthorized/unsupported` |

要点：

- `CBCentralManager` 必须主线程创建；delegate 回调在后台队列，回 JS 前切主队列。
- `scanForPeripherals(withServices:options:)` 的 `CBCentralManagerScanOptionAllowDuplicatesKey` 默认是 false——iOS 上不显式设 true，同一设备只会回调一次，RSSI 不会刷新。
- 连接回调可能先 `didConnect` 再 `didFailToConnect`（重连竞态），要按 `peripheral.identifier` 做状态机，避免重复 resolve。
- 读写用 `readValue(for:)` / `writeValue(_:for:type:)`，回调里区分 `error`；notify 用 `setNotifyValue(true, for:)`，数据在 `didUpdateValueFor` 里出。
- 值直接从 `Data` 转 base64（`base64EncodedString()`），JS 侧统一解码，别混用 hex。

### 6.4 JS 侧切换

```ts
const native = TurboModuleRegistry.get<Spec>('NativeGoFlightBle');
const provider = native ? nativeProvider(native) : blePlxProvider;
```

页面、Hook、日志格式完全不动，方便并排对比：同一台外设，两套实现的连接耗时、错误码、notify 频率差异，正好是这个练手项目的价值所在。

## 七、风险与坑

1. **新架构兼容要先验证**：`react-native-ble-plx` 3.5.1 官方最低 RN 0.77，本工程 0.88.1 + TurboModule，不保证零问题。M0 只做"装→编→扫一台设备"，失败就按 4.4 的降级顺序换库，不要带着不确定往下写 UI。
2. **绝对不要跑 `expo prebuild`**：会重写 `ios/`、`android/`，冲掉 `google-services.json`、`.jks`、手动改过的 `Info.plist`/`AndroidManifest.xml`。这个工程是 bare + Expo Modules 混装，靠手工维护原生目录。
3. **模拟器一律不行**：iOS 模拟器没有 CoreBluetooth 栈，Android 模拟器不支持 BLE。UI 开发期可以用 `mock.ts` 假数据，但验收必须真机。
4. **Android 权限两件套缺一不可**：`BLUETOOTH_SCAN` + `BLUETOOTH_CONNECT`，只给一个会出现"能扫不能连"或反过来的玄学问题。
5. **GATT 133 是常态不是 bug**：Android 上连接/发现服务偶发 133，多数是队列乱序或上次连接没 `close()`。队列 + 重试一次 + 明确日志，比反复换库有效。
6. **iOS 的 `id` 不稳定**：系统 UUID 重装/换机会变，别把它当设备唯一标识存起来做业务主键。
7. **不要顺手加后台能力**：`UIBackgroundModes` 或 Android 前台服务一加，就要处理 restoration、通知栏、Android 14 的 `foregroundServiceType` 和商店审核说明，本期直接不做。
8. **写值类型要对**：特征只支持 `writeWithoutResponse` 时用带响应的写，Android 会返回成功但数据没发出去，排查很费时间。
9. **电量与回调风暴**：`allowDuplicates` + 长时间扫描会让列表每秒重建十几次，用 `FlatList` + 节流（500ms 批量 setState），别直接 `setDevices` 每回调一次。
10. **包名混乱会咬到 codegen**：阶段 2 的 `javaPackageName` 必须和 Kotlin 包路径一致，动手前先把三处包名核对一遍（或统一），否则报 `TurboModuleRegistry` 找不到实现。

## 八、工期与验收

| 阶段 | 内容 | 预估 |
|---|---|---|
| M0 | 装库 + 双端编译 + 权限 + 单台设备扫通（技术验证 spike） | 0.5 天 |
| M1 | 类型/Service/Hook + 扫描页（列表、RSSI、状态机、错误态） | 1 天 |
| M2 | 详情页（服务树、读、写、订阅、日志面板） | 1 天 |
| M3 | 单测 + 真机验证清单走一遍 + 文档补测试记录 | 0.5 天 |
| M4（可选） | 自研 TurboModule（Android + iOS），JS 双实现切换 | 3~5 天 |

阶段 1 验收标准：

- Pixel 6a 与 iPhone 真机各扫到 nRF Connect 模拟外设，10 秒内出列表，RSSI 有变化。
- 连接 → 发现 → 读 `0xFFE1` → 写 `01 02` → 外设端能看到 → 订阅收到 notify，全链路一次通过。
- 蓝牙关闭、权限拒绝、永久拒绝、连接超时、外设断电五种异常都有明确文案且不崩。
- 进出详情页 3 次，notify 回调不叠加；离开扫描页后 `adb logcat` 无持续扫描日志。
- `npm test` 通过。

阶段 2 验收标准：

- `NativeGoFlightBle` 双端能扫、连、读、写、订阅，行为与阶段 1 对齐（错误码映射到同一套 `BleFailure`）。
- `disconnect` 后 `adb shell dumpsys bluetooth_manager` 无残留 GATT 客户端，Xcode 控制台无持续回调。
- 包名/codegen 配置写进文档，换机器能一次编过。
