# 来源、借鉴与第三方说明

最后核验：2026-07-16。

## 交互与技术灵感

| 来源 | 借鉴内容 | 仓库中是否包含来源内容 |
|---|---|---|
| [抖音视频 7635569309017161594](https://www.douyin.com/video/7635569309017161594) | 鼠标接近时程序化几何产生排斥、聚合或形变的可观察交互概念 | 否。仓库没有复制视频画面、音频、字幕、3D 资产、页面代码或作者未公开源码 |
| [Vibe Coding 粒子交互 7655977569291963686](https://www.douyin.com/video/7655977569291963686) | 粒子生命体、呼吸与局部接近响应的视觉方向 | 否。仅参考公开演示中的交互方向；生命体 Shader、配色、页面和测试均为独立实现 |
| [Blender Geometry Proximity](https://docs.blender.org/manual/en/latest/modeling/geometry_nodes/geometry/sample/geometry_proximity.html) | “距离 → 衰减 → 位移”的 Geometry Nodes 思路 | 否。仓库没有 Blender 文件、Geometry Nodes 节点组、GLB 或 Blender 源码；这是浏览器 Shader 的独立转译 |

## 主要直接依赖

完整版本与传递依赖见 `package-lock.json`。

| 软件 | 用途 | 许可证 |
|---|---|---|
| [Three.js](https://threejs.org/) | WebGL、实例几何和 Shader 接入 | MIT |
| [React](https://react.dev/) | 界面状态和控制面板 | MIT |
| [GSAP](https://gsap.com/) | 首屏、指针和文字动效 | GSAP Standard License；不受本仓库 MIT 重新许可 |
| [Geist via Fontsource](https://fontsource.org/fonts/geist) | 本地字体包 | OFL-1.1 |
| Vite、ESLint | 构建和静态检查 | MIT |

更多第三方许可提示见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

## 本仓库原创实现

- `InstancedBufferGeometry` 场域组织、实例布局和质量档位；
- GLSL 距离、衰减、排斥、聚合、涡旋、生命体呼吸和高度计算；
- 指针/触控交互、参数面板、性能指标和移动端降级；
- 页面视觉、可访问性状态、WebGL 失败回退和项目文档。

## 明确未包含

- 抖音视频文件、截图、音频、字幕或创作者品牌素材；
- Blender 工程、Geometry Nodes 源文件、第三方 GLB 或模型资产；
- GSAP、Three.js、React 或字体项目的源码副本；依赖由 npm 根据锁文件安装。
