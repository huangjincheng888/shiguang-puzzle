# 拾光拼图桌面版 0.6.1

独立窗口基于 Electron 45.8.2。render.py 从 docs/index.html 复用棋盘、手势、图像处理和存档代码，替换平台相关的界面。主进程只接受预设动作，文件路径由系统对话框提供。预加载桥不提供任意文件访问或网络调用。渲染器使用沙箱、上下文隔离和本地资源白名单。没有后台更新、遥测或本地 HTTP 服务。

关联目录在应用数据目录 ShiguangPuzzle/linked-folder.json 中明文保存，目录清单仅在内存中。每轮不重复，刷新目录或重开应用后重新抽取。访问同一系统用户的其他程序仍可能读取本地数据。不要选择不可信的目录、会被他人同时修改的共享目录或敏感资料的上级目录。读取云盘占位文件可能触发系统下载。解除关联不影响独立存档。整夹导入保留副本和名称，多次导入会重复占空间。超出 64 MiB 的单个文件、点号开头的目录和文件、符号链接以及不支持的图片会被跳过。

## 本地检查与构建

在仓库根目录用 Node 运行 `node --test desktop/test.cjs`。用 `python3 desktop/render.py /tmp/shiguang-app` 生成应用内容，用 Electron 45.8.2 打开这个目录即可试运行。

发行包在 Linux 上使用 Python 3、Node.js、ImageMagick convert、zip、unzip 及 rcodesign 0.29.0 生成。准备独立的空工作目录，将 desktop/build/package*.json 放进去并运行 `npm ci --ignore-scripts`。从 Electron v45.8.2 官方 Release 下载目标对应的 electron-v45.8.2-目标.zip 到工作目录，脚本校验固定 SHA-256。以绝对路径运行仓库的 desktop/build.py，参数选择 win32-x64、darwin-arm64 或 darwin-x64。构建时三个目标共用同一份本地应用内容，不读取用户游戏数据。

Windows 未签名。macOS 只做 ad hoc 签名，无 Developer ID 和公证。发行前应在目标系统上检查启动、文件夹访问和备份恢复。不要为运行应用而关闭系统防护。
