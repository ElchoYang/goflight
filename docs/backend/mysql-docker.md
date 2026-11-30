# 本地 MySQL（Docker）说明

goFlight 的后端数据库，跑在 Docker Desktop 上。宿主机 3306 端口已映射。

## 连接参数

| 项 | 值 |
| --- | --- |
| Host | 127.0.0.1（容器内互访用 `host.docker.internal`） |
| Port | 3306 |
| Database | `goFlight` |
| 程序账号 | `goflight_app` |
| 程序密码 | `GoFlight_App_2026` |
| root 账号 | `root` / `GoFlight_Root_2026`（仅用于管理，不写进程序） |
| 字符集 | 服务端 `utf8mb4` / `utf8mb4_0900_ai_ci` |
| 镜像版本 | mysql:8.4（LTS） |
| 数据卷 | `goflight_mysql_data` |

`goflight_app` 对 `goFlight` 库有全部权限（含建表、改表），可直接跑迁移脚本；但看不到其他库。

## 重建容器（仅备查，数据卷已存在时无需执行）

```bash
docker run -d \
  --name goflight-mysql \
  --restart unless-stopped \
  -p 3306:3306 \
  -e MYSQL_ROOT_PASSWORD='GoFlight_Root_2026' \
  -e MYSQL_DATABASE='goFlight' \
  -e MYSQL_USER='goflight_app' \
  -e MYSQL_PASSWORD='GoFlight_App_2026' \
  -e TZ=Asia/Shanghai \
  -v goflight_mysql_data:/var/lib/mysql \
  mysql:8.4 \
  --character-set-server=utf8mb4 \
  --collation-server=utf8mb4_0900_ai_ci
```

## 常用操作

```bash
# 启动 / 停止（开机自启已开启，一般不用手动启）
docker start goflight-mysql
docker stop goflight-mysql

# 用程序账号进命令行
docker exec -it goflight-mysql mysql -h127.0.0.1 -u goflight_app -p'GoFlight_App_2026' -D goFlight

# 看日志
docker logs -f goflight-mysql

# 全量备份
docker exec goflight-mysql mysqldump -u goflight_app -p'GoFlight_App_2026' goFlight > goflight_backup.sql
```

## 程序连接示例

Node（mysql2）：

```js
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: '127.0.0.1',
  port: 3306,
  user: 'goflight_app',
  password: 'GoFlight_App_2026',
  database: 'goFlight',
  charset: 'utf8mb4',
  timezone: '+08:00',
  connectionLimit: 10,
});
```

连接串形式：

```
mysql://goflight_app:GoFlight_App_2026@127.0.0.1:3306/goFlight
```

## 从 App 端访问要注意

Host 不能用 `localhost` 顶替，按运行环境区分：

- **Android 模拟器**：`10.0.2.2`（宿主机回环地址），即 `http://10.0.2.2:3000` 这类后端地址
- **iOS 模拟器**：`127.0.0.1` 可直接用
- **真机**：手机与电脑同一 Wi-Fi，填电脑局域网 IP（`ipconfig getifaddr en0`）

另外 App 不应该直连 MySQL，中间加一层后端 API；MySQL 只需对本机或内网开放即可。

## 账号认证说明

MySQL 8.4 默认 `caching_sha2_password`。mysql2、JDBC 8.0+、MySqlConnector 都原生支持，无需降级到 `mysql_native_password`。
