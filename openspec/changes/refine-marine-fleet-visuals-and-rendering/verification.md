# 七船渲染验收记录

## 输入与测量边界

- 对照使用 ACT v1.2.4（`1e4494daf2f8eb05e8c0ada3111fae95684dcea7`）和纯代码船 v2.3.0。候选应用使用 v1.3.0，具体应用提交、线上结果和图片以 [v1.3.0 发布回执](https://github.com/yong-wei/act/releases/tag/v1.3.0) 为准。
- 新船包来自 [3DModels pure-code-ships/v2.4.2](https://github.com/yong-wei/3DModels/releases/tag/pure-code-ships/v2.4.2)，源提交 `a6eeaba6d62477cc74f748ee5885b2ecc56c2d7d`。运行时 zip 的 SHA-256 为 `4e2dbdb1b947a6702a64b0afefb89e2dd92d90527e3b8b7979ddbedb94aa03f7`。校验器还固定解包后的 SHA256SUMS 摘要，逐文件比对。
- 通过正式入口用匿名上下文运行。仅在浏览器内完成第一步开始所需的预测，不提交、不写入课程成绩。动力定位八轴激励另按第三步真实实验进度在本地检查。首页动态开关只在测试上下文模拟启用。
- 本机为 Apple M5 Max，Chrome 159.0.8154.113，Three.js r184。单船使用 1280 × 720，正式页面视口为 1280 × 720、DPR 1，实际绘制缓冲为 1208 × 631。固定高档、默认天气、1 倍速、战术视角，关闭参考网格。限速试验对浏览器主线程设置 4 倍 CPU 节流。
- 画布初始化、完整船体挂载和挂载后两次浏览器动画帧分开计时。第三项是图像可见时间的近似值，含网络、解析、初始化和装配。传输为此时 DevTools 已完成请求的编码字节总数。
- 校内每个后端每船运行 3 轮，变换顺序，逐船取中位数，再对七船取中位数。绘制调用和三角形按七船等权均值汇总。云端各 1 轮、校内限速各 1 轮，单列。每次动态采样在开始与结束检查波场步数递增和前台运行状态。舍去最初 4 批，保留 146 批。
- WebGL 使用 EXT_disjoint_timer_query_webgl2，从第一条绘制指令到该批同步绘制结束计时，丢弃时钟不连续和未返回的查询。WebGPU 从第一条绘制指令到队列确认完成测量墙钟时间，含提交和排队。帧间隔受刷新率约束，不能将 GPU 成本的降幅直接换算成帧率提升。
- 单船测试单独测量代码已就绪后的工厂构建与 ACT 装配，记录首次构建和后续三次的中位数。三机位均用固定光照、静止姿态、默认载况，在相同角度和距离比较。浏览器只使用程序化船体和纹理。旧 GLB 优化工具的独立 CI 不参与七船课堂渲染。

## 复现

在应用工作树根目录安装依赖后执行。单船对照在 `--source` 指向另一份已核对的 ACT 签出时读取其实现。页面测量使用空白浏览器会话，运行真实仿真，确认目标版本已就绪。冷加载单测可省略 ACTIVE、FIXED、DRAW_PROBE 并将末参数改为 4。

```sh
rtk npm run models:validate
rtk proxy node scripts/simulations/benchmark-marine-models.mjs --api webgl --out .logs/marine-models-webgl
rtk proxy node scripts/simulations/benchmark-marine-models.mjs --api webgpu --out .logs/marine-models-webgpu
fleet=container,destroyer,lng,cruise,drilling,icebreaker,dredger
order="$fleet,icebreaker,dredger,drilling,lng,container,destroyer,cruise,cruise,lng,destroyer,dredger,icebreaker,drilling,container"
rtk proxy env EXPECTED_VERSION=1.3.0 ACTIVE=1 FIXED=high FRAMES=75 DRAW_PROBE=1 DRAW_FRAMES=150 \
  node scripts/simulations/benchmark-marine-pages.mjs https://act.just.edu.cn .logs/marine-live-gl webgl "$order" 1
rtk proxy env EXPECTED_VERSION=1.3.0 ACTIVE=1 FIXED=high FRAMES=75 DRAW_PROBE=1 DRAW_FRAMES=150 \
  node scripts/simulations/benchmark-marine-pages.mjs https://act.just.edu.cn .logs/marine-live-gpu webgpu "$order" 1
```

## 发现与处理

- 旧版云端 WebGPU 的 981 一轮报告挂载成功，实际没有船体节点，截图为黑屏且只有 17 次绘制。此样本单列为失败，不参与成本对比。校内 42 轮正常。候选版开发过程中也在泰莎轮观察到同类失败。
- 在 WebGPU 正式设备的请求完成前改变视口，泰莎轮和 981 均可复现迟到的初始化覆盖场景。现在按画布合并同一请求，释放或失败时撤销缓存。性能脚本同时核实实时场景中的船模标识。
- 竖屏镜头原先可能为了避开底部提示而移入水下。取景现在结合面板、提示、任务条和投影边界，垂直避让使用俯仰，检查七船开场各机位与单侧面板收放。
- 关闭白沫源后，已存在的历史仍要漂移和消散。原硬件采样下 10 秒水平漂移到 7.03 m，目标 6.5 m。密度以全精度累积，按浮点过滤能力选择采样方式，细小自然漂移使用显式插值。512² 下两组双缓冲较原来增加 8 MiB，需结合绘制成本与总量判断。
- 保留独立压力积分的误差门限，按已发布视觉系数 0.18 和艏部偏移 0.46 L 校核。海面远场从整板改为空心环后，覆盖测试采用实际近远场网格，并逐像素检查孔洞。以上改动均不调整船体动力学、控制步长或评分。
- 切换天气曾导致渲染目标从 17 个增至 52 个。调整资源归属后，预热三个额外环境后保持 20 个。此项为固定场景的渲染资源计数，不代表系统显存峰值。
- 近景复现过 055 的黑色衬影盖住白色舷号，以及魔都号水下球鼻艏出现在船艏前方倒影中。上游 v2.4.2 修正了两舷字面，宿主在镜面相机视锥中剔除水下部分。贴水机位同时检查 055、魔都号和 981，两个后端都保留了水上结构倒影，水下重影消失。旧候选 c6713b3357 未部署。
- 图像来自运行中的程序化场景。对照图用于检查造型、材质、反射和构图，不能用作实船测绘或工程精度证明。未在独立的低配 GPU、实体手机或多机房并发课堂上压测。

## 发布前实测

- 生产类型图通过，覆盖 Web 3159 文件、Worker 514 文件。另行核验 32 个测试与夹具文件的类型。全仓 lint 和应用生产构建通过，构建仍有既有的内容追踪范围与中间件弃用提示。
- 首轮 47 组单测共 457 项通过。切换到 v2.4.2 后补充镜面裁剪和早期船体、布局测试。六条旧断言依赖已移除的采样钩子、时钟赋值或过时的横摇和冰况来源。按现用共享海面、实况姿态和固定时钟核验后，另复现雪龙 2 号第 12 步在无冰状态仍显示 65% 装饰浮冰的问题。修正实况优先级，明确关冰和零厚度为零，仅无工况的预览使用课步默认值。扩展回归覆盖 49 组共 504 项，其中 47 组首次通过，修正涉及的 2 组和冰况联动、破冰船课程测试均已通过。
- 船包与反射修正后的生产构建本地启动，浏览器回归共 88 项通过，覆盖纯代码请求、海面、装配、镜头、动画、WebGL 和 WebGPU。
- 实时冰况的修正晚于 88 项浏览器回归，另由冰况边界和课堂联动测试覆盖。正式页面按最终版本独立测量。
- 对每艘船延迟 1.24 秒返回 WebGPU 设备，期间三次调整视口。七船均只创建一个设备，完整船体节点、可运行状态和实际绘帧同时成立。
- 首个候选的 CI 编译成功后在类型检查阶段收到退出码 143，没有 TypeScript 错误或资源耗尽诊断。CI 在最终构建前按正式镜像的知识目录规则精简输入，前面的测试和 lint 保留全量签出。隔离签出实测，排除的 121,533 个路径全部匹配发布忽略规则，容器构建输入契约通过。不能据此断定终止原因。
- 两端应用部署、运行时外置和数据边界的 5 组脚本测试通过。正式部署结果独立核对，不以模拟部署代替。
