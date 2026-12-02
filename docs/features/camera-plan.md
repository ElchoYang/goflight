# 原生相机接入方案（goFlight）

> 目标：在现有 RN CLI 工程里接一个"能用、能上真机、不炸新架构"的相机功能，同时保留一条"自己写原生"的练手路径。
> 当前基线（已核对）：RN **0.88.1** + 新架构开启（`newArchEnabled=true`，Fabric/TurboModules）、Hermes、**expo 58.0.26 + expo-modules-core 已装**（`install-expo-modules` 方式）、Android `minSdk 24 / targetSdk 36 / compileSdk 37`、Kotlin **2.2.0**、iOS `platform :ios, '16.4'`、iOS 侧已是 `ExpoAppDelegate` + `ExpoReactNativeFactory`（Expo 模块在 iOS 能正常注册，`project-analysis.md` 里"iOS 绕过了 Expo factory"那条已经过时）。

---

## 0. 结论先说

**主路线：`expo-camera`（版本 `~58.0.14`，正好是 expo 58 的 bundled 版本）。**

理由：
1. 你的工程**本来就在用 Expo Modules**（`expo-notifications` 已经在跑），再加一个 Expo 模块是最省事、最不容易和 autolinking 打架的路径；
2. 一次装包同时拿到**预览 / 拍照 / 条码扫描（QR、PDF417、Code128…）**，M1 阶段基本不用写原生代码就能出效果；
3. 对等依赖干净：不像 `react-native-vision-camera@5` 那样要求 `react-native-nitro-modules >= 0.37.2` + `react-native-nitro-image`，那两个一进来就得动 codegen，在 RN 0.88.1 + AGP 9 的现状下踩坑概率明显更高；
4. 它能跑，**但不等于学不到原生**——权限三态、CameraX/AVFoundation 的生命周期、前后台切换、多实例抢摄像头，这些坑全是真原生问题。真要"自己写"，放到 M3 用 TurboModule + Fabric 组件单独立项。

---

## 1. 选型对比

| 方案 | 版本（实际可查到的） | 额外原生依赖 | 上手成本 | 风险 | 适合 |
| --- | --- | --- | --- | --- | --- |
| **expo-camera** ✅ 推荐 | `~58.0.14`（expo 58 bundled） | 无（复用 expo-modules-core） | 低 | 低：只要两个权限声明 + pod install | 先把功能跑通，M1/M2 |
| react-native-vision-camera | `5.2.5` | `react-native-nitro-modules>=0.37.2`、`react-native-nitro-image` | 中 | 中高：Nitro + codegen + 新架构，版本面要一起对齐 | 需要帧处理（实时识别/滤镜）再考虑 |
| react-native-camera-kit | — | 无 | 低 | 中：原生 README 老、新架构支持看运气 | 只要"扫一扫"一个动作 |
| 自写 TurboModule + Fabric View | 自建 | 自己写 | 高 | 中：codegen/注册/线程自己踩 | M3 学习目标 |

关键判断：**M1 只需要"看到画面 + 扫到码 / 拍到照"**，vision-camera 的帧处理能力在这个阶段是纯负担。等你要做"实时证件框识别/OCR 叠加"时再迁移，那天 JS 层 API 也只换 `CameraView` 一个组件的 props。

---

## 2. 功能范围（建议切成三档，按天排）

### M1（0.5~1 天）——能跑的最小闭环
- 全屏取景，后置摄像头，扫描框遮罩 + 手电筒开关 + 前后摄切换；
- 扫到码 → 防抖锁定（1.5s 内不重复触发）→ 解析 → 跳转到目标页；
- 相机权限三态处理：未决 / 拒绝但可再问 / 拒绝且需去设置；
- 离开页面卸载 `CameraView`（不卸载会出现"黑屏但相机仍占用"）。

### M2（1 天）——把结果落地
- 拍照 → 预览确认（重拍 / 使用）；
- 拍到的图存 AsyncStorage 记录列表（只存临时 `file://` uri，demo 够用；要长期保存再装 `expo-file-system ~58.0.14` 拷进 Documents）；
- 扫描历史（`src/services/scanHistoryService.ts`），复用现有 `@react-native-async-storage/async-storage` 的写法。

### M3（2~3 天，练新架构，可选）
- 自写 `NativeCameraProbe` TurboModule：`getConstants()` 返回可用摄像头/最大分辨率，`openTorch()` / `closeTorch()` 走 CameraX（Android）+ AVCaptureDevice（iOS）；
- 再写一个 Fabric 组件 `CameraPreviewView`：Android 里把 `PreviewView` 塞进 `ReactViewGroup`，iOS 用 `RCTViewComponentView` 挂 `AVCaptureVideoPreviewLayer`；
- 学习点：`codegenConfig`、`generateCodegenArtifactsFromSchema`、`MainApplication` 里手动 `add(CameraPackage())`、`RCTEventEmitter` 回传"相机就绪"。

---

## 3. 工程改动清单（按顺序执行）

### 步骤 1：装包（必须用 expo install，不能用 npm install 直接钉版本）

```bash
cd /Users/king/Project/goflight
npx expo install expo-camera          # 会装 ~58.0.14，与 expo 58 bundled 版本一致
npx pod-install                        # iOS 走 use_expo_modules!，必须重跑 pod
```

装完要做的两件事（这两步是"改了没生效"的 90% 原因）：
- `npm run start -- --reset-cache`（Metro 缓存里有旧的 native module 映射）；
- Android 侧重新 `npm run android` 走一次 Gradle sync（expo autolinking 是构建期生成的）。

### 步骤 2：Android 权限（`android/app/src/main/AndroidManifest.xml`）

当前只有 `INTERNET`。改成：

```xml
<uses-permission android:name="android.permission.CAMERA" />

<!-- 相机不是必需硬件，否则平板/模拟器装不上 -->
<uses-feature android:name="android.hardware.camera" android:required="false" />
<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />
```

注意：
- `expo-camera` 自己的 manifest 里会 merge 进 `CAMERA` 和 `RECORD_AUDIO`。**只拍照片就别用麦克风**，如果最终产物里有 `RECORD_AUDIO` 且你不录像，用 `tools:node="remove"` 去掉，避免应用商店问"为什么申请录音权限"：
  ```xml
  <manifest xmlns:android="..." xmlns:tools="http://schemas.android.com/tools">
    <uses-permission android:name="android.permission.RECORD_AUDIO" tools:node="remove" />
  ```
- Android 13+ 不需要额外的媒体权限，拍照存 cache 不碰相册就不申请 `READ_MEDIA_IMAGES`。

### 步骤 3：iOS 权限（`ios/goFlight/Info.plist`）

必加（不加直接闪退，不是弹框失败）：

```xml
<key>NSCameraUsageDescription</key>
<string>用于扫描登机牌条码与拍摄行程凭证</string>
```

只有当你要**录像/录音**时才加 `NSMicrophoneUsageDescription`。注意这个工程是 **bare CLI + install-expo-modules，没有跑 expo prebuild**，所以 `app.json` 里的 config plugin 不生效——**权限只能手改原生文件**；以后若有人跑 `npx expo prebuild`，这两处声明会被覆盖，记得同步进 `app.json` 的 `ios.infoPlist` / `android.permissions`。

### 步骤 4：新增文件（贴合现有 `screens / components / hooks / services` 分层）

```
src/screens/Camera/BoardingPassScannerScreen.tsx   # 取景 + 扫描
src/screens/Camera/PhotoCaptureScreen.tsx          # 拍照 + 预览确认
src/components/Camera/CameraPermissionGate.tsx     # 权限三态门禁（含"去设置"）
src/components/Camera/ScanOverlay.tsx              # 遮罩 + 四角框 + 扫描线
src/hooks/useCameraAccess.ts                       # 权限封装（含 AppState 回前台复查）
src/services/boardingPassParser.ts                 # 条码内容 → 航班/座位
src/services/scanHistoryService.ts                 # AsyncStorage 历史
```

### 步骤 5：路由（`src/navigation/AppNavigator.tsx` + `RootStackParamList`）

```ts
export type RootStackParamList = {
  MainTabs: undefined;
  SearchFlight: undefined;
  FlightResults: { searchParams?: any };
  FlightDetail: { flight: Flight };
  BoardingPassScanner: { mode?: 'scan' | 'photo' } | undefined;  // 新增
};
```

`Stack.Screen` 用 `options={{ headerShown: false, presentation: 'fullScreenModal' }}`——相机页要全屏，否则 header 会挤掉取景区。

入口建议放两处（低成本）：
- `HomeScreen` 的"热门目的地"上方加一个 "Scan boarding pass" 卡片；
- `FlightDetailScreen` 的 headerRight 加一个扫码图标（扫到的行程直接回填详情页）。

---

## 4. 关键代码骨架

### 4.1 权限封装（`src/hooks/useCameraAccess.ts`）

```ts
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useCameraPermissions } from 'expo-camera';

export type CameraAccess = 'unknown' | 'granted' | 'denied' | 'blocked';

export function useCameraAccess() {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [access, setAccess] = useState<CameraAccess>('unknown');

  useEffect(() => {
    if (!permission) return;
    if (permission.granted) setAccess('granted');
    else setAccess(permission.canAskAgain ? 'denied' : 'blocked');
  }, [permission]);

  // 从设置页返回 App 时复查一次，否则用户授权后页面仍停在"被拒绝"
  useEffect(() => {
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') getPermission();
    });
    return () => sub.remove();
  }, [getPermission]);

  const request = useCallback(async () => {
    const res = await requestPermission();
    return res.granted;
  }, [requestPermission]);

  return { access, request };
}
```

### 4.2 扫描页核心（节选，`BoardingPassScannerScreen.tsx`）

```tsx
import { useRef, useState } from 'react';
import { Linking, StyleSheet, Text, View, Pressable } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';

const lockedRef = useRef(false);
const [torch, setTorch] = useState(false);
const [facing, setFacing] = useState<'back' | 'front'>('back');
const isFocused = useIsFocused();       // 离开页面就卸载，避免相机被占死

const handleScanned = ({ data, type }: { data: string; type: string }) => {
  if (lockedRef.current) return;
  lockedRef.current = true;
  const parsed = parseBoardingPass(data, type);
  if (parsed) navigation.replace('FlightDetail', { flight: parsed.flight });
  else setTimeout(() => { lockedRef.current = false; }, 1500); // 非登机牌内容，1.5s 后可重扫
};

{access === 'granted' && isFocused && (
  <CameraView
    style={StyleSheet.absoluteFill}
    facing={facing}
    enableTorch={torch}
    barcodeScannerSettings={{ barcodeTypes: ['qr', 'pdf417'] }}   // 不限定类型会全类型常开，耗电且误扫
    onBarcodeScanned={handleScanned}
  />
)}
```

三个必须注意的点：
1. **同一时刻只能挂一个 `CameraView`**。扫码页和拍照页如果都常驻（例如放在同一个 Tab 里），会互相抢摄像头，表现为"其中一个一直黑屏"。用 `isFocused` 或条件渲染控制。
2. `barcodeScannerSettings` 一定要写死类型，默认全类型在低端机上掉帧明显。
3. 扫描结果回调是在原生线程回调到 JS 的，**不要在回调里做重活**（解析 + 跳转已经够了，别再同步读 AsyncStorage）。

### 4.3 条码解析（`src/services/boardingPassParser.ts`）

按内容分三类处理，别指望一个正则通吃：

| 内容形态 | 处理方式 |
| --- | --- |
| `M1...` 开头（IATA BCBP，PDF417 登机牌） | 按 Resolution 792 定长字段切：主段 60 字符 + 可选安全段，取 name / PNR / from-to / seat |
| URL / 自定义 scheme | 直接 `new URL()` 取 query（`?fn=CA1234&seat=12A`），做 demo 联调最方便 |
| JSON | `JSON.parse` 校验 `flightNo` / `seat` 字段 |

**重要**：BCBP 的字段偏移必须拿**真实登机牌样本**验证，不要凭记忆硬编码偏移量。M1 建议先用"URL/JSON"这条可控路径跑通链路，PDF417 放 M2 用真样本对齐——这也符合你"没有可靠来源就别编"的要求。

### 4.4 拍照（`PhotoCaptureScreen.tsx`）

```tsx
const ref = useRef<CameraView>(null);
const shot = await ref.current?.takePictureAsync({
  quality: 0.7,          // 默认全分辨率在 Android 上要 1~2s，0.7 明显更快
  skipProcessing: true,  // 仅 Android：省掉旋转/压缩后处理，换取速度
  exif: false,
});
// shot.uri 形如 file:///.../Camera/xxx.jpg（cache 目录，会被系统清理）
```

`skipProcessing: true` 的代价是照片方向可能不正——如果你后面要上传给人看，就别开它，或者用 `expo-image-manipulator` 统一旋转。

---

## 5. 权限与合规（两平台差异，容易翻车的点）

| 项 | Android | iOS |
| --- | --- | --- |
| 声明 | `AndroidManifest.xml` 的 `CAMERA` + `uses-feature` | `Info.plist` 的 `NSCameraUsageDescription` |
| 运行时申请 | `POST_NOTIFICATIONS` 那种运行时弹框此处同理，`expo-camera` 的 `requestCameraPermissionsAsync()` 会触发 | 系统弹框，**只能弹一次** |
| 二次拒绝 | 可再问（`canAskAgain=true`） | iOS 只能引导去设置（`Linking.openSettings()`） |
| 模拟器 | 可用虚拟摄像头（Extended Controls → Camera → virtualscene / webcam），扫码没意义 | **模拟器无摄像头，必须真机** |
| 后台 | 切后台要停预览（`isFocused` / AppState） | 同左，且 AVCaptureSession 要 stop |

产品侧建议：首次进入不自动弹权限，先给一页说明（"为什么需要相机：扫登机牌"）再点按钮申请。Android 13+ / iOS 都是这个套路体验最好，也符合通知那套已经踩过的经验（`project-analysis.md` 第 ⑤ 条）。

---

## 6. 风险与坑（按概率排序）

1. **双 autolinking 打架**：工程同时有 `@react-native-community/cli` 的 autolinking 和 Expo autolinking（Podfile 里 `EXPO_USE_COMMUNITY_AUTOLINKING` 分支就是为这个留的）。装完包如果 iOS 报 `ExpoCamera not found`，先查 `ios/Podfile.lock` 里有没有 `ExpoCamera`，再 `rm -rf ios/Pods && npx pod-install`。
2. **改了 JS 不生效**：Metro 缓存 + 原生未重编。固定动作：`--reset-cache` + 重新 run-android / Xcode build。
3. **相机页黑屏**：99% 是两个 `CameraView` 同时挂载，或上一次页面没卸载。
4. **iOS 真机才能测扫码**，Android 模拟器只适合验证"权限流 + 页面布局"。
5. **compileSdk 37 / AGP 9 + Kotlin 2.2.0**：expo-camera 58 是按 SDK 58 的 AGP/Kotlin 组合发布的，理论上匹配；如果 Gradle 报 Kotlin metadata 版本不兼容，先确认 `android/build.gradle` 没被别的库改成 1.9。
6. **别现在上 vision-camera 5**：多两个 Nitro 原生依赖，出问题时要同时排查 codegen、Nitro、新架构三层，不适合当"练手第一步"。
7. **权限声明被 prebuild 覆盖**：手改的原生文件在 `npx expo prebuild` 后会丢，写进 `app.json` 备份（见步骤 3）。

---

## 7. 验收清单

功能（Android 真机 + iOS 真机都过一遍）：
- [ ] 首进相机页：未授权 → 显示说明页，点按钮 → 系统弹框 → 授权后画面出现
- [ ] 拒绝后再次进入：显示"去设置"，点进去回来（AppState 复查）画面自动恢复
- [ ] 扫码成功：遮罩锁定、跳转正确、返回后再扫不会被 `lockedRef` 卡死
- [ ] 手电筒开关生效；前后摄切换不黑屏
- [ ] 快速返回两次（连点）不崩、不出现相机被占用
- [ ] 切后台再回前台：预览恢复，不花屏
- [ ] 拍照：`takePictureAsync` 耗时 < 1.5s，预览确认页能正常显示

工程（防回归）：
- [ ] `npx tsc --noEmit` 无新增错误
- [ ] `npm run lint` 通过
- [ ] `ios/Podfile.lock` 里出现 `ExpoCamera`
- [ ] `AndroidManifest` 合并产物里没有 `RECORD_AUDIO`（如不录像）

---

## 8. 工作量与下一步

| 阶段 | 内容 | 预估 |
| --- | --- | --- |
| M0 | 装包 + 两端权限 + 跑通空 `CameraView` | 2~3 小时 |
| M1 | 扫描页 + 遮罩 + 权限门禁 + 路由入口 | 0.5~1 天 |
| M2 | 拍照页 + 历史存储 + BCBP 真样本对齐 | 1 天 |
| M3 | 自写 TurboModule `NativeCameraProbe` + Fabric `CameraPreviewView` | 2~3 天 |

落地顺序建议：**M0 → M1** 先出一个能在真机上"扫到码就跳详情页"的版本，把权限流和生命周期坑踩完；M2/M3 再往上叠。

---

## 附：一条 5 分钟的联调技巧

不想印登机牌也能测扫码：用任意二维码生成器做一张内容为 `goflight://boarding?fn=CA1234&seat=12A` 的 QR，显示在另一台手机/电脑屏幕上，用 Android 模拟器的 webcam 对着拍，或直接截图后 `scanFromURLAsync(uri, ['qr'])` 单测解析逻辑——先把 parser 用纯 JS 单测锁住，再上真机验证相机链路，能省掉大量"到底是相机没扫到还是解析写错了"的排查时间。
