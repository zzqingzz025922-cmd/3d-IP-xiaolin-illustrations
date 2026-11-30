# 小林 · 3D 黏土插画素材

> 用小林 IP，把文章里的判断、流程和情绪，变成一张能看懂的 3D 黏土配图。

**默认提包造型 · 透明 PNG · 3D 黏土柔光 · 可换装 · 支持局部编辑**

这是一个供 Codex 使用的 Skill，包含角色设定、参考图片、构图方法、生图 prompt 和验收规则。它指导具有图像生成能力的环境完成配图，生成与编辑依赖环境提供的内置 `image_gen` 工具。

<img src="xiaolin-clay-illustrations%203/clay-character-illustrations/assets/examples/13-default-transparent.png" alt="小林默认透明 PNG：白衬衫、深色针织马甲、黑裙、白袜黑鞋，手提黑色小包" width="420">

上图为默认提包造型的透明 PNG 示例。生成请求只写“小林 IP”时，就采用这种完整穿搭和全身站姿，不额外添加主题或道具。

“黑色套装”按用户参考图保留白衬衫、深蓝近黑针织马甲、黑裙、乳白罗纹袜、黑色系带鞋和小手包，不是把所有服装涂成黑色。

## 小林走动组件（网页）

仓库另提供可独立嵌入个人网站的 **[小林走动组件](components/xiaolin-walker/README.md)**。它与插画生成 Skill 分开使用，不需要生图或视频服务密钥。

- 透明背景，包含站立、走路和小跑素材。
- 支持动作、速度、左右朝向、暂停和恢复。
- 可以独立运行，也可以由作品滑块的实际速度驱动；不包含作品筛选器或完整作品展页面。
- 图集已修复祖先元素缩放时露出相邻帧的问题，适用于缩放后的页面布局。

在仓库根目录启动本机预览：

```sh
python3 -m http.server 8772 --bind 127.0.0.1
```

然后打开 `http://127.0.0.1:8772/components/xiaolin-walker/preview.html`。组件目录、接入代码和接口说明见 [使用文档](components/xiaolin-walker/README.md)。此组件目录无需安装为 Codex Skill。

## 可以用来做什么

| 任务 | 产出 |
|---|---|
| 文章、帖子、博客配图 | 选择值得视觉化的段落，生成正文插图 |
| 抽象观点与情绪表达 | 用角色动作和物件表达信息过载、灵感枯竭、信任建立等概念 |
| 配图规划 | 给出位置、核心意思、小林动作、必要物件和可选短标注 |
| 角色换装 | 替换服装，尽量保持五官、比例、表情和构图 |
| 局部修改 | 调整指定内容，如颜色、道具或服装，并明确其他保留项 |

默认生成带真实 Alpha 通道的透明 PNG，采用柔和光照的 3D 黏土潮玩风格。单独角色素材默认 2:3 竖版、完整保留马尾、包和双脚；有主题的正文配图可用 16:9 横版，一图一意。明确指定服装、动作、比例、白底或其他场景时以用户要求为准。

## 快速安装

### 1. 获取仓库

在终端执行：

```bash
git clone https://github.com/zzqingzz025922-cmd/3d-IP-xiaolin-illustrations.git
cd 3d-IP-xiaolin-illustrations
```

### 2. 安装技能（macOS / Linux）

以下命令从仓库根目录执行，使用当前实际上传路径。目录名中的空格已用引号处理。

```bash
xiaolin_skill_source="./xiaolin-clay-illustrations 3/clay-character-illustrations"
xiaolin_skill_target="${CODEX_HOME:-$HOME/.codex}/skills/clay-character-illustrations"

if [ -e "$xiaolin_skill_target" ]; then
  printf '%s\n' '检测到同名技能，未覆盖。请先备份并移出旧目录，再重新安装。'
else
  mkdir -p "$(dirname "$xiaolin_skill_target")"
  cp -R "$xiaolin_skill_source" "$xiaolin_skill_target"
fi
```

需要安装的是内层 `clay-character-illustrations` 文件夹，`SKILL.md` 应直接位于该文件夹内。仓库名称是 `3d-IP-xiaolin-illustrations`，技能调用名称保持为 **`$clay-character-illustrations`**。

也可以在 GitHub 使用 **Code → Download ZIP**，解压后进入仓库根目录，再执行上述安装命令。该方式不需要执行 `git clone` 和随后的 `cd` 命令。仓库根目录另附制作时的 [独立安装包](xiaolin-clay-illustrations-upload.zip?raw=true)，其内部文件夹结构与仓库略有不同，安装时同样选取内层 `clay-character-illustrations`。

无需安装原版小黑 Skill。本仓库不包含独立生图脚本；如果运行环境没有图像工具，可以规划配图和编写 prompt，不能直接产出图片。

## 使用示例

### 只说“小林 IP”：默认角色素材

```text
Use $clay-character-illustrations 生成小林 IP。
```

默认输出参考 02 的全身站姿提包造型和透明底 PNG，不需要重复描述服装。

### 生成一张主题配图

```text
Use $clay-character-illustrations 用小林为“灵感枯竭”生成一张配图。
```

### 指定服装和场景

```text
Use $clay-character-illustrations 用小林表现“信息过载”。
穿白衬衫、深蓝针织马甲和黑裙，正在被一堆信息方块压住。
16:9 横版、透明底 PNG、柔光，颜色与技能内的小林参考图一致。
```

### 先规划，不生成

```text
Use $clay-character-illustrations 先不要生图。
为下面的文章规划 4 张正文配图，说明放置位置、核心意思、
小林在做什么、需要哪些道具，以及是否需要短标注。

【在这里粘贴文章】
```

### 换装，保留画面

附上或明确指定待修改图片，再输入：

```text
Use $clay-character-illustrations 把这张图里的小林换成
白衬衫、深蓝针织马甲和黑裙，保留人物表情、动作、道具、构图和白底。
```

### 调整颜色

```text
Use $clay-character-illustrations 适度提高这张图的明度和饱和度，
保留自然肤色、深色头发层次、人物动作、道具与构图，避免高光过曝。
```

## 小林如何保持可识别

默认识别短语：**齐刘海红圈高马尾女生**。

小林的关键外形包括：大头小身体、圆润脸颊、深棕眼睛、浓密上睫毛、厚齐刘海、近黑深棕头发、粉色眼妆、桃色皮肤、细雀斑和银色圈耳环。高位波浪马尾与红发圈是默认造型；披发和帽子可使用已提供的变体。

| 分级 | 控制什么 | 使用方式 |
|---|---|---|
| P0 核心身份 | 脸型、五官、齐刘海、发色、肤色、面部标记和比例 | 普通换装、换动作时保持 |
| P1 标志造型 | 默认高马尾、红发圈、圈耳环 | 可按用户要求或已认可变体调整 |
| P2 场景变量 | 服装、表情、动作、视线和道具 | 服装按明确要求变更，表情和动作可随主题变化 |
| S 画风 | 材质、光照、色彩与背景 | 独立于角色身份和服装 |

这些分级是本技能的维护规则，不是模型数值权重。角色名称与识别短语用于描述和检索，不能代替图像参考。完整结构见 [关键词与中文标准模板](xiaolin-clay-illustrations%203/clay-character-illustrations/references/ip-keywords.md)。

## 内置的 13 张参考与示例

| 编号 | 图片内容 | 主要作用 |
|---|---|---|
| 01 | 高兴、悲伤、生气、惊讶表情图 | 五官与情绪参考 |
| 02 | 白衬衫、深蓝马甲、黑裙、白袜黑鞋、黑色手包 | 默认身份、穿搭与站姿主参考 |
| 03 | T 恤与短裤造型的正面、侧面、背面 | 按需辅助比例与角度，不覆盖默认穿搭 |
| 04 | 工作主题海报 | 相关动态、材质与道具配色 |
| 05 | 咖啡主题海报 | 暖橙与蓝色关系、立体道具质感 |
| 06 | 健身主题海报 | 青蓝与紫色关系、立体道具质感 |
| 07 | 针织帽、背心、宽松牛仔裤 | 街头造型 |
| 08 | 粉色上衣、格纹衬衫系腰、牛仔长裤 | 休闲造型 |
| 09 | 披发、红色套装与白绳花饰 | 红色造型变体 |
| 10 | 猫耳帽、墨镜、黑白搭配 | 黑白造型变体 |
| 11 | 猫帽、蓝绿条纹套装、猫拖鞋 | 居家造型 |
| 12 | 白底“灵感枯竭”换装成图 | 只参考用户确认的材质、光照与色彩 |
| 13 | 默认造型透明 PNG | 展示完整提包造型及真实透明素材交付 |

默认使用 02 锁定身份、完整穿搭和小包，12 只校准渲染，按需增加表情或服装图，通常每次选择 1–3 张必要参考。海报中的文字、品牌标志、背景、编辑选框和版式不作为默认生成要求。

图片文件及其边界见 [参考图索引](xiaolin-clay-illustrations%203/clay-character-illustrations/references/reference-index.md)。这些图片按用途保存，不需要凑成固定的 8 张，也不需要与原版的 8 张展示样例一一对应。

## 目录结构

```text
3d-IP-xiaolin-illustrations/
├── README.md
├── xiaolin-clay-illustrations-upload.zip
└── xiaolin-clay-illustrations 3/
    ├── README.md
    ├── LICENSE
    └── clay-character-illustrations/
        ├── SKILL.md
        ├── LICENSE
        ├── NOTICE.md
        ├── agents/openai.yaml
        ├── references/          角色、画风、模板、构图和验收规则
        └── assets/
            ├── character/      8 张角色、表情与造型图
            └── examples/       3 张海报参考 + 1 张已确认画风图 + 1 张透明素材示例
```

## 如何替换或补充参考图

所有修改都在技能文件夹内进行，改完后同步到实际安装目录。修改仓库不会自动更新已安装的副本。

| 想改什么 | 更新哪些内容 |
|---|---|
| 角色身份与默认造型 | 02 提包全身图、按需更新 01 表情图与 03 三视图，同步角色定义、关键词、prompt 和验收规则 |
| 某套衣服 | 对应服装图及参考图索引中的描述 |
| 默认画风、明度和饱和度 | 12 画风图、画风定义及相关 prompt、验收规则；13 为透明交付示例 |
| 新增造型或样例 | 保存新图，在参考图索引中注明用途和不应复制的内容 |

保持文件名可减少路径修改；若更换文件名，要同步所有引用。仅把图片放进文件夹不会自动让模型使用它，需要在技能中规定读取并传入图像工具。

主要维护入口：[技能正文](xiaolin-clay-illustrations%203/clay-character-illustrations/SKILL.md)、[角色定义](xiaolin-clay-illustrations%203/clay-character-illustrations/references/character-ip.md)、[画风定义](xiaolin-clay-illustrations%203/clay-character-illustrations/references/style-dna.md)、[生图与编辑模板](xiaolin-clay-illustrations%203/clay-character-illustrations/references/prompt-template.md)、[验收清单](xiaolin-clay-illustrations%203/clay-character-illustrations/references/qa-checklist.md)。

## 透明 PNG 与背景规则

新生成默认开启图像工具的透明背景能力，交付真正带 Alpha 的 PNG。PNG 文件后缀或 RGBA 模式本身不能证明透明，需检查存在透明背景像素且人物主体可见；不把白底、黑底或画入的棋盘格当透明。白衬衫与白袜应保留不透明，不添加地板或大范围投影雾。

用户明确要白底或完整场景时，采用所指定的不透明背景。局部换装、调色等编辑默认保留目标图原有背景与透明度，除非明确要求去底；因此上面的“保留白底”编辑示例仍适用。

## 验证与使用边界

制作过程中已实际生成“灵感枯竭”配图并完成通勤换装，12 是已确认画风的结果。另已实际生成默认提包造型的透明 PNG，检查了真实 Alpha 和完整全身构图。技能文件格式、图片完整性、引用路径与调用配置已检查；透明样图验证了本次去背景与默认穿搭；尚未覆盖所有主题、换装和角度的完整回归。

角色一致性依赖参考图和具体生成结果，复杂姿势、不同角度或连续多张图仍可能出现细节漂移。生成后应检查五官、手指、服装、道具接触、裁切和文字；局部编辑也可能产生细微变化。

## 来源与许可

文字工作流改编自 [Ian 的 ian-xiaohei-illustrations](https://github.com/helloianneo/ian-xiaohei-illustrations)，保留原项目的 [MIT License](xiaolin-clay-illustrations%203/LICENSE) 与 [来源说明](xiaolin-clay-illustrations%203/clay-character-illustrations/NOTICE.md)。

小林名称与原始参考图由用户提供。文本工作流的 MIT License 不自动授予参考图片、其中品牌或其他素材的权利；图片来源与使用说明见 NOTICE。
