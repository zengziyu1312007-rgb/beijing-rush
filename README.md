# 京城狂飙 · 给爷爷送钥匙

**[点这里直接玩第一关](https://zengziyu1312007-rgb.github.io/beijing-rush/)**　｜　[下载单文件离线版](https://github.com/zengziyu1312007-rgb/beijing-rush/releases/download/v1.0.0/beijing-rush.html)

[![京城狂飙，第一关，给爷爷送钥匙。点击接听来电。](preview.jpg)](https://zengziyu1312007-rgb.github.io/beijing-rush/)

“大孙子！我钥匙忘带了，给我送前门儿来！”

说好了在前门儿等着，怎么老爷子又跑天坛去了？穿上红外套，问问卖糖葫芦的师傅，接住大妈的毽子，想办法绕过东三环的晚高峰。追上爷爷之前，兴许还有空在三里屯跳段舞。

这是一个单人第三人称 3D 网页小游戏。第一关包含前门大街、天坛公园、东三环、三里屯和鸟巢五段相连的任务场景。每站有可活动的街道或车道，完成目标后转场。沿路一共藏着 12 枚京钱。最后的选择会影响你能听到的对白。

## 怎么玩

点「接听来电」开始。跟着黄色箭头接近人物，看到「对话」就能问路。对白会自动播放，也可以按键跳过。错过毽子会自动重试，绿色区域会变宽。

| 动作 | 电脑 | 手机 |
| --- | --- | --- |
| 走路、跑步 | WASD 或方向键，按住 Shift 跑 | 拖动左下摇杆，推到底跑起来 |
| 问路、接电话、继续 | E 或回车 | 点右下角对应按钮 |
| 选对话 | ↑ ↓ 选择，回车确认 | 点选项 |
| 接毽子 | 指针进绿区按空格 | 点「接毽子」 |
| 开车 | W 加速，S 刹车，A / D 变向，E 鸣笛，F 下车 | 摇杆方向，右侧油门、刹车和下车按钮 |
| 跟跳 | 按亮起的方向键 | 按亮起的箭头 |
| 暂停、静音 | Esc 或 P 暂停，M 静音 | 点右上角图标 |

使用支持 WebGL 2 的浏览器，打开图形加速。手机可横屏或竖屏玩。游戏不需要登录，最高分保存在本机浏览器。离线游玩时，下载上方的 `beijing-rush.html`，或从源码中取出 `docs/index.html`，在电脑上用浏览器打开。页面内含模型、贴图、配音和音乐逻辑，运行时无需访问外部资源。

## 在本地开发

使用 Node.js 22 或更新版本，在项目根目录运行以下命令。

```sh
npm ci
npm test
npm start
```

在浏览器打开 <http://127.0.0.1:4173>。修改源码后执行 `npm run build`，刷新页面即可。发布时将重新生成的 `docs/index.html` 随源码提交，GitHub Pages 从主分支的 `/docs` 提供页面。

| 文件 | 可以修改的内容 |
| --- | --- |
| [src/level.js](src/level.js) | 地点、目标、得分、接毽判定、驾驶和支线 |
| [src/world.js](src/world.js) | 跟随镜头、人物调度、场景切换与光照 |
| [src/old.js](src/old.js) · [src/traffic.js](src/traffic.js) · [src/night.js](src/night.js) | 老城、三环车流与夜景 |
| [src/actors.js](src/actors.js) | 角色外观、骨骼动作和道具 |
| [src/main.js](src/main.js) · [src/shell.html](src/shell.html) · [src/game.css](src/game.css) | 按键、触屏、字幕、地图和菜单 |
| [src/dialogue.js](src/dialogue.js) · [src/sound.js](src/sound.js) | 台词、音频编号、合成配乐和音效 |
| [tests/level.test.js](tests/level.test.js) | 通关、重试、暂停和计分测试 |

## 许可

原创代码采用 [MIT 许可](LICENSE)。模型、天空、合成语音和依赖的来源见[素材说明](CREDITS.md)和[第三方许可](THIRD_PARTY.txt)。
