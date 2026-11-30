# 推送通知测试清单（Android + iOS）

> 对应问题："在安卓模拟器点 Send Push Notification 没收到通知" + "iOS 为什么收不到 push"。
> 结论先说：Android 侧链路是通的（只是延迟 + 通知堆叠 + Android 16 的通知冷却让人误以为没到）；iOS 侧是**根本拿不到 token**，因为工程没有 `aps-environment` 权限，而模拟器又没有真实 APNs 通道，所以只能用 `simctl push` 模拟。
> 本文件作为"以后加通知功能 / 换机器 / 排查推送不生效"的操作手册，与 `android-build-checklist.md`、`ios-build-checklist.md` 配套。

当前基线：RN 0.88.1 / Expo 58 / Android API 37 模拟器（Medium_Phone，`com.king.demo`）/ iOS 27.2 模拟器（`org.reactjs.native.example.goFlight`）。
Expo 项目 ID：`b74e5230-145c-465c-8cf2-9e05ee91e1e1`。

---

## 0. 支持矩阵（先搞清楚什么能在哪测）

| 场景 | Android 模拟器 | iOS 模拟器 | iOS 真机 |
| --- | --- | --- | --- |
| 本地通知（`scheduleNotificationAsync`） | ✅ 可用 | ✅ 可用 | ✅ 可用 |
| 远程推送（真实 APNs/FCM 到达） | ✅ 可用（走 FCM，有 token） | ❌ 不可用（见第 3 节） | ✅ 可用（需签名 + capability） |
| 远程推送（工具模拟投递） | —（不需要，直接真发） | ✅ `xcrun simctl push` | — |

---

## 1. 通用前置（两边都先过这四项）

- [ ] **通知权限已授予**：Android 13+ 需要运行时权限 `POST_NOTIFICATIONS`，首次启动会弹框，必须点"允许"
- [ ] **token 非空**：`AsyncStorage` 里有 `ExponentPushToken[...]`；为空则远程推送必然失败
- [ ] **渠道已创建**：Android 侧 `default` 渠道（importance=5 / MAX）存在，否则通知会落到 expo 的 fallback 渠道（importance=4）
- [ ] **Metro 连接正常**：JS 日志（`console.log`）只在 Metro 终端 / logcat 里出现；出现 `Fast Refresh disconnected` 就重载 App

Android 快速自检（三条一起跑）：

```bash
export ANDROID_HOME=~/Library/Android/sdk
export PATH=$PATH:$ANDROID_HOME/platform-tools

# ① 权限
adb shell dumpsys package com.king.demo | grep "POST_NOTIFICATIONS: granted"
# 期望：android.permission.POST_NOTIFICATIONS: granted=true

# ② token（App 启动后会打印）
adb logcat -d | grep "ReactNativeJS.*token:"
# 期望：'token:', 'ExponentPushToken[xxxxxxxx]'

# ③ 渠道
adb shell dumpsys notification --noredact | sed -n "/AppSettings: com.king.demo/,+6p" | grep -o "mId='[^']*', mName=[^,]*, mDescription=, mImportance=[0-9]"
# 期望能看到 mId='default' ... mImportance=5
```

---

## 2. Android 测试（模拟器）

### A1 — 本地通知（基准项，必过）

- [ ] 点 **Send Schedule Notification**
- [ ] 顶部出现横幅 `✈️ Flight Booking Confirmed!`
- [ ] 通知栏渠道是 `default`

验证命令：

```bash
adb shell dumpsys notification --noredact | grep "channel=" | grep -o "channel=[a-zA-Z_]*" | sort | uniq -c
# 期望：1 channel=default
```

> 本地通知不依赖网络、不依赖 FCM，是判断"App 有没有通知权限、渠道对不对"的基准。**这一项不过，远程推送不用测。**

### A2 — 远程推送（App 内按钮）

- [ ] 点 **Send Push Notification**
- [ ] Metro / logcat 出现 `[push] 发送结果: {"data":{"status":"ok","id":"..."}}`
- [ ] 等 10–90 秒（模拟器上 FCM 长连接会休眠，延迟是常态）
- [ ] 通知栏出现 `Test - sent from a device!`，渠道是 `default`

```bash
adb logcat -d | grep -E "\[push\]|stored token" | tail -3
```

- `[push] 还没拿到 token…` → token 为空，先看第 1 节 ②
- `[push] 推送被服务器拒绝: {...}` → 服务器侧问题（token 过期 / 项目没配 FCM 凭据）
- 日志 `ok` 但通知栏一直没有 → 继续等（延迟）或看 A4 的排除法

### A3 — 远程推送（curl 直发，排障用）

跳过 App，直接从电脑发，能立刻区分"App 的问题"还是"FCM/Expo 的问题"。

```bash
# 发送
curl -s -X POST https://exp.host/--/api/v2/push/send \
  -H "Content-Type: application/json" \
  -d '{"to":"ExponentPushToken[xxxxxxxx]","title":"CURL TEST","body":"直发测试","channelId":"default"}'

# 查询回执（把 id 换成上面返回的 id）
curl -s -X POST https://exp.host/--/api/v2/push/getReceipts \
  -H "Content-Type: application/json" \
  -d '{"ids":["01a2xxxx-xxxx-xxxx"]}'
```

判定：`status:"ok"` 只代表 **FCM 已受理**，不代表设备收到了；设备端是否到达仍要看通知栏（第 2 节 A2 的第四条）。

### A4 — 后台 / 冷启动场景

- [ ] `adb shell input keyevent KEYCODE_HOME` 退到后台，发一条 → 应进通知栏
- [ ] `adb shell am force-stop com.king.demo` 杀进程，发一条 → FCM 会拉起进程并投递（几秒到几十秒）
- [ ] 点通知本身 → 应跳到 `MyTripsTab`（这是 `data.screen` 的用途，见 `useNotifications` 里的 responseListener）

### A5 — 已知干扰项（不是 bug，别误判）

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 连点几次，只弹一条横幅，其它静默进栏 | 同名/同渠道通知被**自动分组**，堆叠成一个"×N" | 展开通知组看明细 |
| 系统提示 `Notification cooldown is now on` | Android 16 新特性：同应用连续通知只让第一条发声/弹横幅 | 等 30–60 秒再单发一条验证 |
| 点完立刻看不到，过一会儿才出现 | 模拟器 FCM 长连接休眠，重连后批量下发（实测延迟 1–5 分钟） | 以通知栏为准，别以"点完那一秒"为准 |
| 通知栏里是 `expo_notifications_fallback_notification_channel` | 发的时候没带 `channelId` | 见第 4 节代码 |

---

## 3. iOS 测试（模拟器 / 真机）

### I1 — 本地通知（模拟器可用）

- [ ] 点 **Send Schedule Notification** → 顶部横幅出现
- [ ] 点通知 → 跳转 `MyTripsTab`

本地通知走 `UNUserNotificationCenter`，不依赖 APNs，模拟器完全支持。

### I2 — 远程推送：模拟器只能用 `simctl push`

模拟器**没有真实 APNs 投递通道**，`xcrun simctl push` 是把 payload 直接塞给 App 的模拟器专用方式（Apple 官方支持），行为等价于收到一条远程推送。已在本机实测通过。

```bash
cat > /tmp/sim-push.json <<'EOF'
{
  "aps": {
    "alert": { "title": "SIM-PUSH 测试", "body": "模拟器投递的远程推送" },
    "sound": "default"
  },
  "data": { "screen": "MyTripsTab" }
}
EOF

xcrun simctl push booted org.reactjs.native.example.goFlight /tmp/sim-push.json
# 期望：Notification sent to 'org.reactjs.native.example.goFlight'
```

- [ ] 模拟器顶部出现横幅（前台）/ 通知中心出现（后台）
- [ ] 点通知能跳转（`data` 会被 expo-notifications 透传到 `content.data`）

注意事项：
- payload 必须含 `aps`，且不超过 4096 字节
- 报 `Source is not authorized`（UNErrorDomain 2003）= App 还没授予通知权限，先让 App 弹一次授权框并点允许
- 只支持普通 App 远程通知，不支持 VoIP /  complication / File Provider 类型

### I3 — 真机远程推送的前置条件（缺一不可）

- [ ] Apple 开发者账号 + 有效签名证书（免费个人账号不支持 Push）
- [ ] Xcode → target `goFlight` → Signing & Capabilities → `+ Push Notifications`（生成 `aps-environment` 到 entitlements）
- [ ] `PRODUCT_BUNDLE_IDENTIFIER` 与 Apple 后台的 App ID 一致，且该 App ID 勾了 Push Notifications
- [ ] Expo / EAS 项目里配了 iOS 推送凭据：`eas credentials` 上传 **APNs Key (.p8)** 或推送证书，绑定到 `b74e5230-145c-465c-8cf2-9e05ee91e1e1`
- [ ] `getExpoPushTokenAsync` 返回 `ExponentPushToken[...]`（说明 APNs 注册成功）
- [ ] 用真机（模拟器永远拿不到可用于生产的 token）

### 为什么 iOS 侧"点了没反应"——本次的完整因果链

1. `ios/goFlight/` 下**没有任何 `.entitlements` 文件**，工程也没开 Push Notifications capability → 二进制里没有 `aps-environment`。
2. 因此 `Notifications.getExpoPushTokenAsync()` 直接抛错：`Error: 未找到应用程序的 "aps-environment" 的...`（首次运行时页面上那条红色 `Uncaught (in promise)` 就是它）。
3. 抛错后被 `try/catch` 降级为 `null`，`AsyncStorage` 里**没有写入任何 token**（已在模拟器容器里确认：`Application Support/.../RCTAsyncLocalStorage_V1/` 下无 `manifest.json`）。
4. `PushNotification()` 读到 `token = null`，请求体是 `"to": null`，Expo 返回 `VALIDATION_ERROR`；改造前这段是 fire-and-forget，**连日志都不打**，所以表现就是"点了完全没反应"。
5. 改造后：先 `if (!token)` 打一条 warn 直接 return，不会再发无效请求。

补充事实（避免以后白折腾）：Xcode 14 起模拟器理论上能连 APNs 沙盒注册并拿到 token，但 Xcode 26 / iOS 26 之后的模拟器普遍拿不到 token（Apple 开发者论坛有多起反馈，iOS 18.5 模拟器正常、iOS 26 不行）。**所以 iOS 模拟器阶段就用 `simctl push`，真实 APNs 留给真机。**

验证 iOS 端有没有 token（比看日志更快）：

```bash
C=$(xcrun simctl get_app_container booted org.reactjs.native.example.goFlight data)
find "$C/Library/Application Support" -name manifest.json 2>/dev/null
# 有输出 = 存过 token；无输出 = 从来没拿到过（本次就是这种）
```

---

## 4. 本次代码改动（3 处，都在 `src/services/notificationService.ts`）

### C1 — 本地通知指定渠道（Android）

渠道要写在 **trigger** 里，不是 content 里（`NotificationContentInput` 没有 `channelId` 字段，写了会被类型检查拦或静默忽略；实测放在 content 里仍落 fallback）。

```ts
await Notifications.scheduleNotificationAsync({
  content: { title, body, data },
  // { channelId } 形式的 trigger = 立即投递到指定渠道
  trigger: { channelId: 'default' },
  // 要延时 5 秒：{ type: 'timeInterval', seconds: 5, channelId: 'default' }
});
```

### C2 — 远程推送：补齐 token 判空 + 等返回值 + 指定渠道

```ts
export async function PushNotification() {
  const token = await AsyncStorage.getItem('token');
  console.log('stored token in PushNotification:', token);

  if (!token) {
    console.warn('[push] 还没拿到 token，先调用 registerForPushNotificationsAsync 申请');
    return;
  }

  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to: token,
      title: 'Test - sent from a device!',
      body: 'This is a test!',
      channelId: 'default', // 远程推送的 channelId 是消息顶层字段（Expo Push API 约定）
      data: { screen: 'MyTripsTab' },
    }),
  });

  const result = await res.json();
  console.log('[push] 发送结果:', JSON.stringify(result));
  if (result?.data?.status === 'error') {
    console.warn('[push] 推送被服务器拒绝:', result.data);
  }
}
```

### C3 — 为什么远程推送必须写 `channelId`

expo-notifications 在 Android 上收到 FCM 消息后，会按消息里的 `channelId` 找渠道投递：

- 不带 → 落到 `expo_notifications_fallback_notification_channel`（importance=4，声音/振动行为不可控）
- 带上 `default` → 用你自己在 `registerForPushNotificationsAsync` 里建的 MAX 渠道（importance=5、自带振动、`lightColor #FF231F7C`）

本次实测：改造前所有通知都在 fallback 渠道；改造后 `adb shell dumpsys notification` 里出现 `channel=default`。

---

## 5. 排障速查表

| 症状 | 原因 | 修法 |
| --- | --- | --- |
| Android 点按钮毫无反应，无任何日志 | 旧代码 fire-and-forget，token 为 null 时静默失败 | 按 C2 改，先判空再发 |
| Android 日志 `ok`，但通知栏没有 | FCM 长连接休眠，投递延迟 1–5 分钟 | 等；用 A3 的 curl + getReceipts 交叉验证 |
| Android 通知出现在 fallback 渠道 | 没传 `channelId`（或放在 content 而不是 trigger） | 见 C1 / C2 |
| Android 只有第一条有横幅，后面静默 | 通知自动分组 + Android 16 通知冷却 | 展开组查看；隔 30s 单发验证 |
| Android `[push] 推送被服务器拒绝` | token 过期 / 项目缺 FCM 凭据 | 重新取 token；检查 Expo 项目 FCM V1 凭据（与 `google-services.json` 同项目） |
| iOS 点按钮报 `aps-environment` 未找到 | 没开 Push Notifications capability | 真机 + Xcode 加 capability，模拟器改用 simctl push |
| iOS `simctl push` 报 `Source is not authorized` | App 未授予通知权限 | 先跑一次 App 点"允许"，或去设置里打开 |
| iOS 通知不显示但 `simctl push` 成功 | App 在前台且 handler 未设 `shouldShowBanner` | 检查 `Notifications.setNotificationHandler` |
| 两端都收不到，Metro 显示 `Fast Refresh disconnected` | JS 没跑起来（bundle 没加载） | Metro 按 `r` 重载 / 重开 App |

---

## 6. 一键复用命令

```bash
# 变量（按需替换）
TOKEN='ExponentPushToken[xxxxxxxx]'
BUNDLE='org.reactjs.native.example.goFlight'

# Android：看日志
adb logcat -d | grep -E "\[push\]|token:"

# Android：看渠道
adb shell dumpsys notification --noredact | grep "channel=" | grep -o "channel=[a-zA-Z_]*" | sort | uniq -c

# 发一条（带渠道）
curl -s -X POST https://exp.host/--/api/v2/push/send -H "Content-Type: application/json" \
  -d "{\"to\":\"$TOKEN\",\"title\":\"TEST\",\"body\":\"hello\",\"channelId\":\"default\"}"

# iOS 模拟器：模拟远程推送
xcrun simctl push booted "$BUNDLE" /tmp/sim-push.json

# iOS 模拟器：截图（双屏机型 iPhone Duo 需要 --display=3）
xcrun simctl io booted screenshot /tmp/ios.png
```

---

## 7. 本次实测记录（2026-11-28）

- [x] Android 本地通知：横幅 + 渠道 `default`（改造后）
- [x] Android 远程推送：token `ExponentPushToken[SPVa2CK8qu_tMxeyEBH1e5]`，Expo 返回 `ok`，通知落 `default` 渠道
- [x] Android 后台态：`BACKGROUND TEST` 正常入栏（与上一条自动分组为"2"）
- [x] Android 单发一条（冷却期过后）：正常弹横幅
- [x] iOS `simctl push`：`Notification sent to ...` + 模拟器横幅正常
- [x] iOS token：确认未获取（无 AsyncStorage manifest）
- [ ] iOS 真机 APNs：未测（缺开发者账号 / capability）

---

## 8. 改由 goFlightAPI 发推送（本轮已接入）

链路改成：App 只上报 token → 服务端调 Expo 发送。App 里不再直接打 `exp.host`。

### 客户端代码

| 文件 | 作用 |
| --- | --- |
| `src/config/api.ts` | `API_BASE_URL`（Android 模拟器 `http://10.0.2.2:8080`、iOS 模拟器 `http://localhost:8080`）、`API_KEY`（与后端 `app.auth.api-key` 一致） |
| `src/services/apiClient.ts` | 用 API Key 换 JWT 并缓存；`apiFetch()` 自动带 Bearer，401 时重换一次 |
| `src/services/deviceService.ts` | `getDeviceId()` 生成并持久化安装 ID；`registerDevice()` 调 `POST /api/devices` |
| `src/services/notificationService.ts` | 拿到 Expo token 后 `syncDeviceToken()` 自动上报；`PushNotification()` 改为调后端 `/api/push/test` |
| `src/screens/ProfileScreen.tsx` | 顶部显示 API / DeviceId / PushToken；新增 `Sync Token to API`；发送类按钮包在 `__DEV__` |

### 验收顺序（照这个走）

```bash
# 0. 后端起来（默认 dev/H2）
curl -s http://localhost:8080/v3/api-docs > /dev/null && echo "api up"

# 1. 换 JWT
TOKEN=$(curl -s -X POST http://localhost:8080/api/auth/token \
  -H "Content-Type: application/json" -d '{"apiKey":"dev-goflight-key"}' \
  | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")

# 2. 看 App 是否已自动上报（冷启后在 logcat 里应有 [api] 设备已上报）
adb logcat -d | grep -E "\[api\]|\[push\]"
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:8080/api/devices

# 3. 由服务端发一条
curl -s -X POST http://localhost:8080/api/push/test \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"title":"服务端发的","body":"走 API 链路","data":{"screen":"MyTripsTab"}}'

# 4. 查回执（票据 id 从上一步取）
curl -s -X POST http://localhost:8080/api/push/receipts \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"ids":["<ticketId>"]}'
```

判定：

| 现象 | 说明 |
| --- | --- |
| 日志有 `[api] 设备已上报` + 设备列表里有该 deviceId | 客户端→后端通了 |
| 返回 `tickets[0].status=ok` | Expo 已受理 |
| 回执 `status=ok` | Expo 已转给 FCM/APNs |
| 通知栏出现 | 全链路通 |

### 本轮遇到的新现象

- **反复 `am force-stop` + 重启后，FCM 投递会停摆**：ticket 和回执都 `ok`，但通知栏始终无记录（`dumpsys notification` 里 0 条），此时本地通知仍能正常弹（说明渠道/权限没问题）。处理办法：冷启模拟器（`emulator -avd ... -no-snapshot-save` 重开）或重装 App 让 FCM 重新注册，别去改代码。
- Profile 页出现 `Fast Refresh disconnected` 时先重载 App（Metro 连接断了，JS 侧改动不会生效）。
