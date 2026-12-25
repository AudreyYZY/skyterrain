# SkyTerrain 项目状态与路线图

> 审计日期：2026-12-25
>
> 最后更新：2026-12-25（GitHub `main`、本地 worktree、CI、Vercel 与线上深链验证完成）
>
> 本文是项目持续更新台账。每次代码、内容、部署或架构变化都必须更新“最后更新”和对应状态，不要依赖聊天记录保存项目记忆。

## 一、当前结论

项目已经具备规模化的地形、城市、航线内容、双语讲解、Cesium 地图、TTS 和 CI 质量防线。第一阶段的资源 URL、浏览器历史恢复、统一内容仓库、只读 API 和 Supabase schema 已提交并快进同步到 GitHub `main`；主要本地目录和两个 linked worktree 也已更新到同一主线内容。GitHub CI run #280 与 Vercel 部署均成功，线上首页、城市/地形/航线深链和内容 API 已返回 HTTP 200。

本地实现解决了“点击资源但 URL 不变”的核心交互缺陷，也建立了后端迁移所需的边界；它并不等于生产数据库已经上线。当前 UI 的地图对象仍以静态注册表为运行时来源，Supabase 项目、环境变量、数据导入、生产切换、编辑审核后台和远程 TTS 缓存仍待完成。

## 二、仓库和部署快照

| 项目 | 状态 |
| --- | --- |
| 主要本地目录 | `flight-geography-explorer` 已从失效的 `feat/terrain-chile` 切回 `main`，跟踪 `origin/main` |
| linked worktree | `skyterrain-local-worktree` 的 `local/resource-routing-backend-foundation` 与 `fge-b8` 的 `local/fge-b8-main-sync` 均跟踪 `origin/main`，内容与主目录一致 |
| GitHub 主线 | [`main`](https://github.com/AudreyYZY/skyterrain) 已包含城市批次 #326–#328，以及 `e01d2cc`、`b5e2000`、`dd67b81` 三个架构提交和本次同步台账 |
| 线上 | [skyterrain.cc](https://www.skyterrain.cc) 已完成 Vercel 部署；首页、城市/地形/航线深链及内容 API 实测 HTTP 200 |
| 当前本地校验内容量 | 1,402 个地形、978 个城市、53 个国家概览、303 条航线 |
| 远程变更纪律 | 2026-12-25 用户明确授权本次 GitHub 快进与本地同步；未来仍需明确授权才能推送、合并或发布 |

## 三、已解决或已落地

### 已进入 GitHub `main` 并完成线上基础验证

- 已建立四类 canonical 资源路径：`/travel/city/<id>`、`/travel/country/<id>`、`/study/terrain/<id>`、`/route/<id>`。
- 城市、国家概览、地形和航线现在可直接打开、刷新、分享，并通过浏览器前进/后退恢复面板；无效 ID 显示资源级 404。
- URL 恢复与用户点击已经分离：深链、刷新及历史恢复不会自动移动 Cesium 相机、播放语音或启动航线；航线的“已选择”和“正在飞行”也是两个独立状态。
- 异步城市/地形恢复带有过期请求取消；用户改选资源、模式、大洲或次区域后，旧请求不会重新覆盖当前面板。
- 已增加统一 `ContentRepository`，默认兼容现有静态注册表，并提供可通过 `CONTENT_REPOSITORY=supabase` 切换的 PostgREST 实现。
- 已增加只读内容 API，支持 `city`、`country`、`terrain`、`route` 及 `zh-CN`/`en-US` locale；非法类型、资源不存在和后端不可用分别返回明确状态。
- 已增加 Supabase/Postgres schema、RLS 发布读取策略和静态仓库完整性检查；这只是可部署基础，尚未创建或接入生产 Supabase。
- 已增加资源路由 E2E；新测试 4/4、原有 smoke 4/4 均通过。

### GitHub 主线既有成果

- 纳米比亚完整旅行/地形/导航工作已合并：[PR #318](https://github.com/AudreyYZY/skyterrain/pull/318)。
- 南非地形、城市和航线多批工作已合并：[PR #319](https://github.com/AudreyYZY/skyterrain/pull/319)、[#320](https://github.com/AudreyYZY/skyterrain/pull/320)、[#321](https://github.com/AudreyYZY/skyterrain/pull/321)、[#322](https://github.com/AudreyYZY/skyterrain/pull/322)、[#323](https://github.com/AudreyYZY/skyterrain/pull/323)、[#324](https://github.com/AudreyYZY/skyterrain/pull/324)。
- 内容拆分、ExplorerApp 模块化、航线旁白/镜头同步和浏览器测试已落地：[PR #303](https://github.com/AudreyYZY/skyterrain/pull/303)。
- TTS 磁盘缓存、语音可靠性和高亮核心修复已落地：[PR #96](https://github.com/AudreyYZY/skyterrain/pull/96)、[#100](https://github.com/AudreyYZY/skyterrain/pull/100)、[#309](https://github.com/AudreyYZY/skyterrain/pull/309)。
- CI/build 基础门禁已落地：[PR #134](https://github.com/AudreyYZY/skyterrain/pull/134)。
- Issue [#310](https://github.com/AudreyYZY/skyterrain/issues/310) 的代码问题已由 `c51b63f` 解决（报告支持 `--only-new`/`--base`/`--ids`），但 Issue 仍应清理关闭。

## 四、2026-12-25 已并入主线的内容批次

1. [PR #326](https://github.com/AudreyYZY/skyterrain/pull/326)：中国批次 12，新增 8 城市；
2. [PR #327](https://github.com/AudreyYZY/skyterrain/pull/327)：中国批次 13，新增 3 城市，基于 #326；
3. [PR #328](https://github.com/AudreyYZY/skyterrain/pull/328)：中国批次 14，新增 6 城市，基于 #327。

三者此前 CI/预览部署成功；本轮将包含全部 17 个批次提交的线性历史快进到 `main` 后，GitHub 已自动把三个 PR 标记为 merged。当前校验城市数为 978。[PR #325](https://github.com/AudreyYZY/skyterrain/pull/325) 仍只记录远程 TTS 缓存缺口，并未完成对象存储部署。

## 五、未解决问题台账

### 架构和产品问题

- 移动端专项视觉回归仍未单独执行；当前自动化覆盖桌面深链、历史恢复、404、API 与既有交互。
- `ContentRepository`、只读 API 和数据库 schema 已进入 GitHub `main`，但生产 Supabase 尚未创建/配置，数据库尚无导入数据，UI 地图层也尚未从 API/数据库读取。
- 尚无 CMS、草稿/审核/发布后台、编辑权限、迁移 parity 报告、feature flag 生产演练和回滚验证。
- TTS 仍依赖本地磁盘缓存和可选远程读取；远程缓存尚未配置，长英文段可能触发约 13 秒超时（Issue [#311](https://github.com/AudreyYZY/skyterrain/issues/311)）。

### 本轮完整门禁发现的技术债

- `npm run check` 整体通过，但新工作区没有远程 TTS 缓存，因此本地缓存覆盖为 0，高亮同步检查没有可检查的缓存分段；生产前仍须完成远程缓存与覆盖率验证。
- claims 检查保持在现有 ratchet 内，但仍有 1 项马尼拉人口基线差异，以及 278 项距离陈述缺少测量依据。
- `claims-stale-exempt.json` 有 27 项已经到 2026-12 复查时间；蚌埠 `identity` 和 `howItWorks` 两项豁免已经不再需要，应在事实复核批次中清理。
- lint 成功但保留 4 个既有 warning：`lib/sentences.ts` 两处未使用参数、`scripts/check-airports.ts` 一处未使用常量、`scripts/gen-verification-status.ts` 一处未使用常量。
- 现有数据门禁记录 5/303 条 `verified-wrong` 航线按设计隐藏；需继续跟踪资料修正，不能把“检查通过”理解为事实问题已消失。

### 数据和事实问题

- [#315](https://github.com/AudreyYZY/skyterrain/issues/315)：智利线上名称/事实错误待修。
- [#173](https://github.com/AudreyYZY/skyterrain/issues/173)：维也纳—格拉茨航班预定停运日期已过，必须重新核验。
- [#298](https://github.com/AudreyYZY/skyterrain/issues/298)：隆城机场状态到了复查时间。
- [#153](https://github.com/AudreyYZY/skyterrain/issues/153)、[#154](https://github.com/AudreyYZY/skyterrain/issues/154)、[#155](https://github.com/AudreyYZY/skyterrain/issues/155)、[#172](https://github.com/AudreyYZY/skyterrain/issues/172)、[#186](https://github.com/AudreyYZY/skyterrain/issues/186)：部分航班号或航线资料未核实/疑似错误。
- [#290](https://github.com/AudreyYZY/skyterrain/issues/290)：智利湖泊中文名称待核验；[#294](https://github.com/AudreyYZY/skyterrain/issues/294)：牡丹江机场状态待核验。
- [#143](https://github.com/AudreyYZY/skyterrain/issues/143)、[#146](https://github.com/AudreyYZY/skyterrain/issues/146)、[#147](https://github.com/AudreyYZY/skyterrain/issues/147)：航线和现实世界名称/状态需要持续外部核验，静态检查无法完全覆盖。
- [#148](https://github.com/AudreyYZY/skyterrain/issues/148)：文档计数容易过期，应改成自动生成或 CI 断言。

## 六、分阶段路线图

### P0：恢复可持续协作（立即）

- 以本工作区或从最新 `main` 建立的新工作区为唯一开发基线。
- #326 → #327 → #328 已进入 `main`；继续以 978 城市作为后续批次基线。
- 关闭已解决的 #310。
- 优先修复 #315；复查 #173、#298，再处理 #294、#290 和航班资料问题。
- 给每项修改登记负责人、分支、测试和部署状态。

### P1：资源级 URL（已提交、部署并完成基础验证）

建立稳定的 canonical URL：

```text
/travel/city/<slug>
/travel/country/<slug>
/study/terrain/<slug>
/route/<slug>
```

已用 Next App Router 动态路由和共享 explorer layout 实现，resolver 统一校验 `type/id`，无效 ID 返回 404。直接打开、刷新、前进/后退和无副作用恢复已由 E2E 覆盖；移动端专项视觉回归仍应在部署前补做。

### P2：统一数据访问层（基础接口已提交 `main`）

已增加 `ContentRepository`，静态实现可解析全部现有资源，并暴露统一只读 API。下一步是让更多 UI 消费仓库/API，而不是直接读取国家注册表；补齐来源、核验状态、更新时间、版本等统一字段及 API/页面 parity 测试。

### P3：混合迁移到 Postgres（schema/adaptor 已提交，真实迁移未开始）

本地已提供 Supabase schema、RLS 与 PostgREST adaptor。仍需创建 Supabase 项目、配置密钥、编写可重复导入脚本，并优先迁移易过期字段：航班/机场状态、来源和核验记录、更新时间、城市 POI；之后再迁移正文。必须保留静态回退，并在 feature flag 切换前完成 ID/计数/关键字段 parity 和回滚演练。

### P4：对象存储与内容运营

用 Cloudflare R2 保存 TTS 音频/JSON，数据库只保存键、校验值和覆盖率元数据；当前 6.9GB 缓存适合放入 R2，不应写入 Postgres。补齐上传清单、checksum、不可变 key、CORS/CDN 和生产覆盖率检查。之后再增加编辑、审核、发布、版本历史和来源审计界面。

## 七、当前交接状态

- 本台账、工程规范、资源路由、仓库/API 与数据库基础均已提交并推送到 GitHub `main`；主要本地目录和两个 linked worktree 已同步到相同主线内容。
- 任何后续修改必须遵守 [`engineering-change-standard.md`](engineering-change-standard.md)。
- 本轮验证结果：`npm run check:resource-routes`、`npm run check:content-repository`、`npm run typecheck`、`npm run lint`、`npm run build`、`npm run check` 全部退出码 0；新资源路由 E2E 4/4、既有 smoke E2E 4/4 通过。
- GitHub CI run #280 全部通过，Vercel 部署成功；线上 `/`、城市、地形、航线深链和内容 API 均实测 HTTP 200。
- 新工作区首次执行浏览器测试前要运行 `npm run copy-cesium`（`public/cesium` 是忽略的生成资产）；缺失该目录会造成测试启动失败，不代表业务代码回归。
- 下一步建议：创建 Supabase、实现导入/parity/feature flag，并完成远程 TTS 缓存、移动端视觉回归与到期事实复核。
- 每次接手都先运行 `git status --short --branch`，确认工作区、分支、HEAD 和未提交文件，再阅读本台账和 `docs/content-pipeline.md`。
