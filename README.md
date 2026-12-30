# Car Sort Playable Ad

《挪车子消消乐》3D 竖屏试玩广告。点击车道上的车辆，让车辆沿箭头方向开进停车位。同色乘客会依次上车，坐满的车辆驶离。运走所有乘客即可通关。

## 在线试玩

[点击打开网页试玩](https://fozhething.github.io/car-sort-playable-ad/)

网页展示只包含单文件构建 `index.html`（位于 `gh-pages` 分支）；`main` 分支为 Cocos 项目源码与构建脚本。

## Playable 改造

- 在现有 Cocos 游戏上加入单关试玩入口、操作引导、结算页和重玩。
- 区分游戏规则与 3D 表现，保留车辆碰撞判定、路线动画和乘客上车过程。
- 将 Web 构建封装为单文件 HTML 和竖屏试玩 ZIP，并提供包体和结构校验。

## 本地运行

需要 **Cocos Creator 3.8.8** 和 **Node.js 24**。克隆仓库后，在仓库根目录运行下面的命令。

```sh
npm ci
npm test
npm run playable:build -- --cocos "C:/ProgramData/cocos/editors/Creator/3.8.8/CocosCreator.exe"
```

如果 Cocos 安装在其他目录，将 `--cocos` 后的值替换为实际可执行文件路径。也可以用 Cocos Creator 打开仓库根目录，预览 `assets/CarColorsGame/CarColors.scene`。

构建完成后，打开 `build/playable/index.html` 即可试玩。也可运行 `npm run playable:preview`，在浏览器访问 `http://127.0.0.1:8123/`。投放预览包位于 `build/playable/playable-douyin.zip`。

## 验证结果

在全新 GitHub 克隆上通过了 **373 项自动测试**，并在竖屏浏览器验证了移车、24 名乘客全部上车、结算和重玩。测试构建的 ZIP 约 **2.21 MiB**。「立即体验」已通过模拟宿主回调验证，正式投放环境的跳转仍待验证。
