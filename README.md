# PROXIMITY / 近场几何实验

一个可运行的浏览器端几何节点等价实验。程序化实例网格在鼠标或触控点接近时，实时发生排斥、聚合或涡旋形变，并可直接调整作用半径、强度、衰减和波动。

> **English summary:** A GPU-instanced WebGL proximity field with repulsion, attraction, and vortex interactions.

灵感来源：[抖音视频 7635569309017161594](https://www.douyin.com/video/7635569309017161594)。Geometry Nodes 思路、Three.js、GSAP、React 和字体的来源与许可边界见 [ATTRIBUTION.md](./ATTRIBUTION.md)。

## 实现说明

本项目**没有使用 Blender，也没有生成 GLB**。它把 Geometry Nodes 中“Geometry Proximity → falloff → displacement”的思路翻译为浏览器中的 GPU 顶点着色器，因此没有 Blender 源文件或 GLB 导出步骤。

- Three.js `InstancedBufferGeometry`：场域中的所有柱体共享一套几何与材质。
- GLSL 顶点着色器：每个实例在 GPU 内计算到指针的距离、衰减、位移与高度。
- 单次场域绘制：实例网格本身为 1 次 draw call；辅助地面网格另占 1 次。
- GSAP：首屏进入动画、指针缓动和滚动文字揭示。
- React：参数面板、模式、质量档位、暂停和重置状态。

相关官方资料：[Three.js InstancedBufferGeometry](https://threejs.org/docs/pages/InstancedBufferGeometry.html) · [Three.js Timer](https://threejs.org/docs/pages/Timer.html) · [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)

## 运行

需要 Node.js 20.19+；本项目在 Node.js 22 下验证。

```bash
npm install
npm run dev
```

终端会显示本地访问地址。生产构建与预览：

```bash
npm run build
npm run preview
```

若已有 `package-lock.json`，推荐用 `npm ci` 获得完全一致的依赖版本。

## 交互

- 在场域中移动鼠标；触屏设备可拖动触控点。
- `排斥`：实例远离接近点并抬升。
- `聚合`：实例向接近点收拢，并叠加局部波动。
- `涡旋`：实例绕接近点旋转并形成高度扰动。
- 四个滑杆分别控制作用半径、形变强度、边缘衰减和场域波动。
- `节能 / 均衡 / 精细` 切换实例密度；右侧指标显示实时 FPS、实例数和总绘制次数。
- 暂停按钮冻结时域动画；重置按钮恢复默认场参数。

## 质量与移动端降级

| 档位 | 网格 | 实例数 | 用途 |
| --- | ---: | ---: | --- |
| 节能 | 40 × 24 | 960 | 触控设备、窄屏、低功耗 |
| 均衡 | 66 × 40 | 2,640 | 桌面默认 |
| 精细 | 82 × 50 | 4,100 | 高性能桌面 |

移动端或粗指针设备会默认进入节能档，并同时执行以下降级：

- 像素比上限降到 1.25；
- 关闭 WebGL 抗锯齿；
- 自动减少实例数；
- 保留三种形变模式、触控交互和完整参数面板；
- 系统开启“减少动态效果”时，自动降低场域运动幅度；
- WebGL 无法创建时显示静态场域回退，不让页面空白。

## 验证

已完成以下验证：

```bash
npm run check
npm run build
```

- ESLint：通过。
- Vite 生产构建：通过。
- 桌面窗口约 1265 × 713：首屏标题、GPU 场、完整控制台和实时指标均可见。
- 形变模式：点击后 `aria-pressed` 状态正确切换。
- 质量切换：均衡档 2,640 实例，节能档实时降到 960 实例。
- 移动视口 390 × 844：自动进入节能档，画布与控制台保持单列可用。
- 浏览器运行日志：无应用错误。

实际帧率取决于浏览器、显卡、窗口大小与是否处于远程调试环境；右侧指标用于现场判断并切换合适档位。

## 许可证

项目原创代码采用 [MIT License](./LICENSE)。npm 依赖保留各自许可证；特别是 GSAP 不因本仓库的 MIT License 而被重新许可，详情见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
