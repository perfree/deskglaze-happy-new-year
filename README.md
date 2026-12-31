# 新年快乐 · Happy New Year

让 DeskGlaze 的 Dock 接住旧年份，弹出新的一年。左键点一次顶栏的 🎆，自动播放整场跨年动画。

![新年快乐插件在模拟桌面上的跨年效果](preview.jpg)

## 现在就试

直接打开 [preview.html](preview.html) 即可播放。浏览器在模拟桌面上执行同目录的 `main.js`，可以试三种烟花、切换语言和重播。保留目录结构。预览中的湖景和应用图标只用于演示，插件在你的桌面上叠加特效，不更换壁纸。

## 安装

需要支持插件 API 11 的 [DeskGlaze](https://github.com/perfree/deskglaze)。在插件商店搜索「新年快乐」，或者[下载插件安装包](https://github.com/perfree/deskglaze-happy-new-year/releases/latest)，将 ZIP 解压至 `%APPDATA%\DeskGlaze\plugins\happy-new-year\`，确保 `plugin.ini` 在该目录第一层。在「设置 → 插件中心 → 已安装」里点击「重新载入」并启用。

- **播放完整跨年动画**　左键点击顶栏的 🎆。倒数三秒后，年份落下再弹起，八种语言的祝福随烟花依次出现，最后两轮烟花秀收尾。全程约 21 秒，第一句跟随 DeskGlaze 的界面语言。1 月重播刚到来的新年，其他月份预演下一个新年。
- **单放一朵**　右键菜单保留单发烟花。关闭自动跨年也可随时手动播放。
- **停止**　从右键菜单提前结束。播放完整跨年动画、单放一朵和停止都可以在 DeskGlaze 绑定快捷键。
- **自动跨年**　默认开启。每年 12 月 31 日当地时间 23:59:50 开始倒数，零点切换年份。插件需要处于运行状态。同一年自动触发一次，错过后可手动重播。

简体中文、繁體中文、English、日本語、한국어、Français、Deutsch 和 Español 的祝福随插件提供。旧版主程序只传入中英文时，仍会自动播放八种语言的祝福。

## 显示和声音

在插件设置中可选绚丽烟花、金色流星或爱心烟花，调整音量、关闭图标弹跳、减弱动态效果。**默认静音，画面有亮度变化。** 只有主屏显示动画，特效允许鼠标穿透，点击画面会操作下方的应用。全屏或勿扰时不启动，锁屏、睡眠和屏幕布局切换会结束播放。

日历是临时绘制的装饰，不会改写图标。Dock 隐藏时从屏幕边缘发射。实际图标回弹依赖主程序的动画设置。画布最大为居中的 3840 × 3200 逻辑像素。

插件离线运行，仅申请 `layer` 和 `sound` 权限。音效为本地合成的爆裂声，不读取窗口内容。只保存已自动庆祝的年份。

## 开发和打包

Node.js 22.15+。测试默认读取同级 `perfree-dock` 中的宿主源码，也可设置 `DESKGLAZE_SOURCE`。插件运行时无需 Node.js。

```powershell
python ..\perfree-dock\tools\plugin.py check .
node tests/run.mjs
node tests/host.mjs
node tools/package.mjs v1.1.0
```

- `tests/run.mjs` 使用宿主 JS 绑定和模拟时钟检验自动倒数、年位进位、手动触发、方向、连点、多语言和清理。
- `tests/host.mjs` 使用 `target/debug/deskglaze.exe --plugin-host` 验证真实 QuickJS 的消息流，可另传 exe 路径。临时数据、静音、不打开桌面。
- `tools/assets.mjs` 生成数字、光点图集、商店图标和本地音效。`tools/preview.mjs` 从离线演示截取商店预览并验证按钮。这两项开发工具额外需要 Chrome 和 Playwright，可通过 `PLAYWRIGHT_PATH` 指定模块路径。素材已经包含在项目中，打包无需重新生成。
- `dist/` 中的 ZIP 只有运行文件和许可证。商店图标、预览图和 SHA256SUMS 作为独立附件。

MIT © perfree
