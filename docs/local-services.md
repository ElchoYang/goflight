# 本地服务启停手册

本地跑着四件事：MySQL 容器、后端 API、Metro、Android 模拟器。它们都没有挂在可见终端上（API 的父进程是 `launchd`，Metro 挂在 `npm start` 下），关掉终端窗口并不会停服务。这份手册按“怎么看 → 怎么起 → 怎么停 → 怎么验 → 踩过的坑”整理。

## 端口与服务对照

| 端口 | 服务 | 启动方式 | 关掉后什么会坏 |
|---|---|---|---|
| 3306 | MySQL（Docker 容器 `goflight-mysql`，8.4） | `docker start goflight-mysql` | 后端连不上库，接口大面积 500 |
| 8080 | goFlightAPI（Spring Boot jar） | `java -jar target/goFlightWebAPI-1.0-SNAPSHOT.jar` | App 所有请求失败，登录/设备上报全挂 |
| 8081 | Metro（`react-native start`） | `npm start` | App 停留在旧 JS，热更新失效，重载时红屏 |
| 5554 | Android 模拟器 `Medium_Phone_API_37.0` | `emulator -avd ...` 或 Android Studio | App 跟着一起没了，但代码和 Metro 不受影响 |

> 端口才是稳定标识，PID 每次重启都会变，下文一律用端口取 PID，不写死数字。

## 怎么看：一条命令看全

```bash
lsof -nP -iTCP:8080 -iTCP:8081 -iTCP:3306 -sTCP:LISTEN
ps -Ao pid,etime,command | grep -E "react-native start|goFlightWebAPI" | grep -v grep
```

有输出 = 在跑，`etime` 是已运行时长（`23:34:35` 是 23 小时，`02-06:51:00` 是 2 天 6 小时）。完全空表 = 四个都没起。

容器状态单查：

```bash
/Applications/Docker.app/Contents/Resources/bin/docker ps --filter name=goflight-mysql
```

模拟器与 App：

```bash
/Users/king/Library/Android/sdk/platform-tools/adb devices
/Users/king/Library/Android/sdk/platform-tools/adb shell dumpsys activity activities | grep topResumedActivity
```

预期最后一行是 `com.king.demo/com.goFlight.MainActivity`（包名是脚手架留下的 `com.king.demo`，不是 `com.goflight`）。

## 怎么起：按依赖顺序

1）数据库

```bash
docker start goflight-mysql
```

2）后端（当前机器没有 `mvn`，直接跑打好的 jar，用环境变量覆盖 jar 里的旧配置）

```bash
cd /Users/king/Project/goFlightAPI
SPRING_PROFILES_ACTIVE=mysql \
SPRING_DATASOURCE_USERNAME=goflight_app \
SPRING_DATASOURCE_PASSWORD='GoFlight_App_2026' \
java -jar target/goFlightWebAPI-1.0-SNAPSHOT.jar
```

3）Metro + App

```bash
cd /Users/king/Project/goflight
npm start            # 单独占一个终端
npm run android      # 另开终端；iOS 为 npm run ios
```

## 怎么停：全部停 vs 单停

### 全部停（按依赖倒序，App → Metro → 后端 → 库）

```bash
# 1. 只关 App，模拟器保留
/Users/king/Library/Android/sdk/platform-tools/adb shell am force-stop com.king.demo

# 2. 停 Metro
kill $(lsof -ti:8081 -sTCP:LISTEN)

# 3. 停后端（SIGTERM，Spring 走优雅关闭）
kill $(lsof -ti:8080 -sTCP:LISTEN)

# 4. 停 MySQL
/Applications/Docker.app/Contents/Resources/bin/docker stop goflight-mysql

# 可选：连模拟器一起关
/Users/king/Library/Android/sdk/platform-tools/adb emu kill
```

### 单停某一层

| 想停的 | 命令 | 怎么恢复 |
|---|---|---|
| App 界面（模拟器保留） | `adb shell am force-stop com.king.demo` | 模拟器里点图标，或 `adb shell monkey -p com.king.demo 1` |
| Metro | `kill $(lsof -ti:8081 -sTCP:LISTEN)` | 在 `goflight/` 跑 `npm start` |
| 后端 API | `kill $(lsof -ti:8080 -sTCP:LISTEN)` | 在 `goFlightAPI/` 用上面那段带环境变量的 `java -jar` |
| MySQL | `docker stop goflight-mysql` | `docker start goflight-mysql`，数据在 volume 里，不会丢 |
| 整个模拟器 | `adb emu kill` | `emulator -avd Medium_Phone_API_37.0` |

## 怎么验证停干净了

```bash
lsof -nP -iTCP:8080 -iTCP:8081 -iTCP:3306 -sTCP:LISTEN
```

端口表空即干净。`kill` 之后等 3~5 秒再复查，Spring 关闭要收尾；仍不退出才用强杀：

```bash
kill -9 $(lsof -ti:8080 -sTCP:LISTEN)
```

强杀会跳过优雅关闭、连接池来不及释放，只在前一条无效时用。

## 改代码后怎么重启（别踩这里的坑）

| 改了哪部分 | 需要做什么 | 原因 |
|---|---|---|
| `src/`、`App.tsx` 等 JS/TS | 什么都不用做，保存后 Metro 热更新 | Metro 在 8081 上还活着即可 |
| 原生代码、`android/`、`ios/` 配置 | Ctrl+M 重载不够，必须重新 `npm run android` / `npm run ios` | 原生代码不会进 Metro 的热更新包 |
| 后端 Java 代码 | `mvn package` 重新打包 → 停掉旧 jar → 重起 | 跑的是 `target/*.jar`，不重新打包就还是旧代码 |

后端那条最容易漏：**当前跑的是 jar，不是 IDE 里的进程**，改完源码直接重启 jar 等于没改。

## 踩过的坑

1. **停后端后浏览器还能打开 Swagger？** 那是缓存，重新刷新确认。后端活着时 `/`、`/api/health`、`/actuator/health` 都返回 **401**（安全过滤器在拦），不代表服务挂了；判断存活的可靠方式看 `/swagger-ui/index.html` 是否 200。
2. **停 Metro 后 App 红屏 “Unable to load script”**：不是代码坏了，把 Metro 起回来再重载。顺序上先停 Metro 再关 App，可以少一次红屏。
3. **`docker: command not found`**：Docker CLI 没进 PATH，用全路径 `/Applications/Docker.app/Contents/Resources/bin/docker`，或把该目录加进 `~/.zshrc`。
4. **只看端口不够**：容器是 `Up` 但库名/账号不对时，后端照样启动失败。日志里出现 `Communications link failure` 先查 `docker logs goflight-mysql`。
5. **容器不是 compose 起的**（没有 compose 文件、也没有 compose 标签），所以 `docker compose down` 没用，只认 `docker stop` / `docker start`。

## 端口被占时的排查

假如 8080 或 8081 报 `Address already in use`，先看是谁占的再决定：

```bash
lsof -nP -iTCP:8080 -sTCP:LISTEN        # 看 COMMAND 和 PID
ps -p <PID> -o command                  # 确认是不是旧的那个进程
```

是自家旧进程就 `kill` 掉；是别的程序（Docker、其他项目）就换端口，别硬杀。
</content>
