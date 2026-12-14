# 京城狂飙 · 制作与素材来源

## 三维模型与天空

[Tevy 模型](https://tevy.dev/models)和[天空全景图](https://tevy.dev/skies)均按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。

- `assets/models/` 包含 Casual Walker、Dog Walker、Hiker、Yellow Taxi、Family Sedan、SUV、Estate Car 和 City Bicycle。游戏版保留原几何、骨架与动画，将贴图缩小并转为内嵌 JPEG。京字外套、配饰、钥匙和糖葫芦由[角色代码](src/actors.js)绘制。
- `assets/skies/` 使用 Altocumulus Sunset、Golden Hour、Dusk 和 Moonlit Night 四张原始全景图。

## 角色配音

`assets/audio/` 中的 20 句台词由 [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) 合成。制作时使用 [CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) 的预设音色和 [VoiceDesign](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign) 的文字描述生成角色声音，未克隆真人声音。两款模型均按 Apache 2.0 发布。游戏仅播放本地 MP3，不包含模型权重。

## 软件

[Three.js 0.180.0](https://github.com/mrdoob/three.js/tree/r180) 负责渲染和模型加载，随附的 [meshoptimizer 0.22](https://github.com/zeux/meshoptimizer/tree/v0.22) 解码模型几何数据。[esbuild 0.25.12](https://github.com/evanw/esbuild/tree/v0.25.12) 仅用于构建。三者的 MIT 许可和版权声明见 [THIRD_PARTY.txt](THIRD_PARTY.txt)。
