# 小林走动组件

透明背景的原生自定义元素，独立于任何页面与数据列表。通过 HTTP 服务打开 `preview.html` 预览；无需构建、无需依赖。

## 独立接入

将这个组件文件夹复制到你的网站，并将目录命名为 `xiaolin-walker/`：

```html
<script type="module" src="./xiaolin-walker/xiaolin-walker.mjs"></script>
<xiaolin-walker id="xiaolin" role="img" aria-label="小林"></xiaolin-walker>
<script type="module">
  const walker = document.querySelector('#xiaolin');
  walker.addEventListener('ready', () => {
    walker.setMotion({ action:'walk', speed:48, direction:'right', forceActive:true });
  });
</script>
```

默认自动读取组件目录的 `assets/character.json`。该文件为角色配置对象，可用 `load(url)` 重新加载，或通过 `configure(characterSpec, assetBaseURL)` 直接配置；两者返回 `Promise<boolean>`，成功为 `true`，失败或被较新配置取代为 `false`。`assetBaseURL` 必须指向带末尾 `/` 的资源目录。资源路径仅允许位于该目录的同源文件。

`setMotion()` 支持局部更新：`action: 'idle' | 'walk' | 'jog'`、非负 `speed`（显示像素/秒）、`direction: 'left' | 'right'`、`forceActive`（不受启动速度阈值限制）。`stand()` 返回站姿；`pause()` 精确冻结当前帧；`resume()` 恢复。默认站立，不自行开始走动。暂停期间设置动作会保留当前帧，设置站立会显示站姿。

组件默认 `240 × 320px`；窗口不宽于 `640px` 时为 `180 × 240px`。宿主 CSS 可覆盖宽高和位置：

```css
xiaolin-walker { width: 150px; height: 200px; }
```

组件采用 Shadow DOM，背景透明，无按钮和浮层，不会固定在页面某个位置。角色镜像以配置的 `rootX` 为原点。装饰性使用时，在宿主上加 `aria-hidden="true"`；有意义的角色可使用上例的 `role="img"` 与名称。

## 由宿主控制时钟

```html
<xiaolin-walker id="avatar" controlled manual-load></xiaolin-walker>
<script type="module">
  import './xiaolin-walker/xiaolin-walker.mjs';
  const avatar = document.querySelector('#avatar');
  const spec = await fetch('./xiaolin-walker/assets/character.json').then(r => r.json());
  await avatar.configure(spec, new URL('./xiaolin-walker/assets/', location.href));
  // 在宿主确实要推进动作时调用，dt 单位为秒。
  avatar.advanceMotion({ action:'walk', speed:48, direction:'right', forceActive:true }, 1/60);
  // 暂停宿主时钟即可冻结；无须持续传入 idle。
  const state = avatar.getState();
</script>
```

`manual-load` 阻止首次自动加载；`controlled` 阻止内部动画时钟。`advanceMotion(motion, dt)` 保持原 gait 相位算法，`renderMotion()` 仅刷新当前帧并返回状态。`getState()` 返回 `ready`、`walkReady`、`jogReady`、`walkError`、`jogError`、`action`、`activeGait`、`gait: { speed, walking, phase, rate }`、`frame`、`facing`、`animated`、`reducedMotion`、`paused`。返回的 gait 为副本。

监听 `ready`（detail 为状态）和 `loaderror`（detail.message）了解资源结果。走路、小跑图集独立校验；单套失败会使用另一套，双套失败仍可展示站姿。站姿文件失败时整体 `ready=false`。可再次调用 `load()` 或 `configure()` 重试，旧请求会取消，晚到结果不会覆盖新配置。

## 动态效果与限制

独立运行时，离屏、页面隐藏、窗口失焦会冻结，恢复后不补播离开的时间；组件移除会释放请求、监听与 observer，重连可恢复。系统开启“减少动态效果”时强制站姿；关闭后独立模式按最后请求的动作继续，controlled 模式由宿主下一次推进恢复。`animated` 表示当前展示图集帧；冻结图集时仍为 `true`，不代表内部时钟正在运行。

不提供冻结提示覆盖层；可由宿主结合自身暂停状态渲染提示。资源使用原生 `fetch`、`Image.decode`、`AbortSignal.any/timeout`、`ResizeObserver` 和 `IntersectionObserver`，面向现代浏览器。图集与站姿需保持一致画布比例；运行时检查网格、帧率、时间段、步幅、实际图集像素尺寸和资源路径。

## 验证

独立 Chrome 验证 29 项通过，包括站立、走路、慢跑、镜像、精确暂停、移动视口尺寸、资源降级、重复配置与移除重连。作品展已改为调用这个组件；既有作品展 77 项回归通过。

当前素材来自既有走路与小跑图集，无须视频生成服务或密钥。默认显示尺寸保持原版：桌面 240×320，手机 180×240。部分轮廓仍有原素材的轻微色边；真实手机及 Safari 尚未验证。
