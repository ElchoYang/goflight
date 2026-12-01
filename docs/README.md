# goFlight 文档索引

这个目录集中存放 goFlight 项目（RN App + goFlightAPI 后端）的说明、清单和排障记录。根目录的 `README.md` 保留 React Native 脚手架自带的 Getting Started，不重复搬运。

## 文档地图

| 文档 | 内容 | 什么时候看 |
|---|---|---|
| [project-analysis.md](project-analysis.md) | 技术栈、已实现功能、空壳页面、5 个待修问题、原生功能练手路线 | 想了解项目现状、规划下一步练手时 |
| [build/android-build-checklist.md](build/android-build-checklist.md) | Android 构建修复清单：local.properties、ABI、Maven 镜像、生成物清理、gitignore | 换机器、Android 构建失败时 |
| [build/ios-build-checklist.md](build/ios-build-checklist.md) | iOS 构建修复清单：Xcode 切换、CocoaPods、Gatekeeper、target 命名对齐 | 换 Mac、iOS 构建失败时 |
| [push/notification-test-checklist.md](push/notification-test-checklist.md) | 推送测试清单：支持矩阵、通用前置、Android/iOS 分步验证 | 调试通知、验证 pushToken 上报时 |
| [backend/mysql-docker.md](backend/mysql-docker.md) | 本地 MySQL（Docker）的连接参数、常用操作、备份、账号说明 | 起数据库、连不上库、要备份时 |
| [local-services.md](local-services.md) | 四个本地服务的端口对照、状态检查、启停命令、验证与踩坑 | 不知道什么在跑、要关服务、改完代码该重启哪个 |
| [features/location-plan.md](features/location-plan.md) | 定位功能方案：交互、expo-location 与 TurboModule 选型、权限配置、验证清单、风险 | 要加定位、附近机场、准备动原生定位时 |
| [features/bluetooth-plan.md](features/bluetooth-plan.md) | 蓝牙（BLE）方案：扫描/连接/读写/订阅交互、ble-plx 与 TurboModule 选型、双端权限配置、验证清单、风险 | 要接蓝牙、准备写 BLE 原生模块时 |

## 三件套怎么起

按顺序开三个终端。看状态、要停服务、改完代码该重启哪个，见 [local-services.md](local-services.md)。

**1）数据库（Docker，已设为开机自启）**

```bash
docker start goflight-mysql          # 已在运行可跳过
docker exec -it goflight-mysql mysql -h127.0.0.1 -ugoflight_app -p'GoFlight_App_2026' -D goFlight
```

**2）后端（MySQL profile）**

当前机器没有 `mvn`，直接跑已打好的 jar，用环境变量覆盖 jar 里的旧配置：

```bash
cd /Users/king/Project/goFlightAPI
SPRING_PROFILES_ACTIVE=mysql \
SPRING_DATASOURCE_USERNAME=goflight_app \
SPRING_DATASOURCE_PASSWORD='GoFlight_App_2026' \
java -jar target/goFlightWebAPI-1.0-SNAPSHOT.jar
```

- Swagger UI: <http://localhost:8080/swagger-ui/index.html>
- 换 JWT：`POST /api/auth/token`，body `{"apiKey":"dev-goflight-key"}`，再点右上角 Authorize
- 首次启动会自动建表（`ddl-auto=update`），但库 `goFlight` 本身必须已存在

**3）App**

```bash
cd /Users/king/Project/goflight
npm start            # Metro
npm run ios          # 或 npm run android
```

App 启动后会自动申请通知权限、拿 Expo pushToken 并上报 `POST /api/devices`，成功日志是 `[api] 设备已上报`。

## 推送链路一句话

```
App 拿 ExponentPushToken → POST /api/devices 落库 → 服务端 POST /api/push/test
   → exp.host/--/api/v2/push/send → Expo 转发 APNs/FCM → 手机
```

注意 iOS 模拟器没有 APNs，拿不到真 token；端到端验证用 Android 模拟器（带 Google Play 镜像）或 iOS 真机。

## 后端仓库里的文档

推送接口细节不在本目录，在另一个仓库：

- `../goFlightAPI/docs/push-api.md` — 接口约定、回执处理、错误码
- `../goFlightAPI/docs/goFlightAPI.postman_collection.json` — Postman 集合

跨仓库链接在 GitHub 上是失效的（两个独立 git 仓库），需要时直接按路径打开本地文件。

## 维护约定

- 新增文档按主题放进对应子目录（`build/`、`push/`、`backend/`），不要堆回项目根目录
- 文档内的相对链接以 `docs/` 为基准；引用源码时用 `../src/...`
- 加完新文档，顺手在本页「文档地图」补一行
- 有一份旧的重复文件 `src/screens/Flights/goFlight.md` 仍在源码目录里，内容与本文档地图里的分析稿同源，后续可考虑删除或合并
