# Circuit Museum · 赛博电子博物馆

[进入博物馆](https://circuit-museum.lighthousexy.workers.dev/) · [馆藏](https://circuit-museum.lighthousexy.workers.dev/exhibits/) · [产品编年史](https://circuit-museum.lighthousexy.workers.dev/chronicles/) · [English](README.md)

从[索尼随身听](https://circuit-museum.lighthousexy.workers.dev/exhibits/sony-tps-l2/)到 [iPhone 4](https://circuit-museum.lighthousexy.workers.dev/exhibits/iphone-4/)，400 件电子产品串起设计、技术与日常生活的变化。每件展品都可以查看入选理由、时代背景、设计细节、使用体验、局限和资料来源。

## 逛展

- 用中文品牌名或英文型号搜索，例如[任天堂 Switch](https://circuit-museum.lighthousexy.workers.dev/exhibits/?q=%E4%BB%BB%E5%A4%A9%E5%A0%82+Switch) 和 [iPhone 4 苹果](https://circuit-museum.lighthousexy.workers.dev/exhibits/?q=iPhone+4+%E8%8B%B9%E6%9E%9C)。产品类型、年代、阅读线和[设计奖项](https://circuit-museum.lighthousexy.workers.dev/awards/)可以组合筛选。复制网址就能分享当前结果。
- 馆藏覆盖 24 个产品类型，收录 744 条来源记录。编年史有 16 条阅读线、45 个阶段、409 个节点和 729 条来源记录。
- 146 件展品有实物主图，HP-35 另有一张内部照片。其余 254 件展示型号、年代和资料来源，主图待补。5 条视频链接通往原发布页。

## 本地预览

使用 Node.js 22 或更高版本。常规构建使用仓库内的文件和 Node.js 内置模块，可离线运行。

```sh
npm run build
npm run dev
```

打开 <http://127.0.0.1:4173/>。设置 `PORT` 可以更换端口。修改资料、模板、脚本、照片或样式后重新构建。

## 检查与发布

```sh
npm run lint
npm run build
npm test
```

[GitHub Actions](.github/workflows/verify.yml) 在 Node.js 22 和 24 上执行以上检查，并核对生成的馆藏数据与提交版本是否一致。测试会读取 `dist/` 内的页面，检查页面摘要、站点地图和照片署名。

启动本地预览后，用 Playwright 和 Chrome 检查页面。首页检查覆盖实物对照、三条参观路线、藏品问答和详情返回，截图保存在 `output/home-gallery/`。特展、实物标记、照片放大、图录翻页和编年史返回位置的截图保存在 `output/phase-one/`。最后三条命令会写入 `docs/evidence/`，建议在独立副本中运行。

```sh
node tests/home-browser.mjs /path/to/playwright /path/to/chrome
node tests/exhibition-browser.mjs /path/to/playwright /path/to/chrome
node tests/expanded-browser.mjs /path/to/playwright /path/to/chrome
node tests/awards-browser.mjs /path/to/playwright /path/to/chrome
node tests/photos-browser.mjs /path/to/playwright /path/to/chrome docs/evidence/photo-expansion/round4
```

[Wrangler 配置](wrangler.jsonc)会触发构建，将 `dist/` 作为静态资源发布到 Cloudflare Workers。用 `wrangler deploy --dry-run` 检查发布包。拥有部署权限的维护者可运行 `wrangler deploy` 发布。更换公开域名时，同步更新[构建脚本](scripts/build.mjs)、[发布测试](tests/publishing.test.mjs)和博物馆链接。

## 维护馆藏

- 在[特展配置](src/exhibition.json)中维护首页主展品、参观顺序、图录首选和部件讲解。标记坐标以照片左上角为原点，按照片宽高的百分比填写。更换照片后核对标记位置。
- 同一配置里的 `comparison` 指定两件对照展品，`trails` 用编年史类别和展品编号串起三条参观路线，`riddles` 保存题目、线索和答案。更换实物照片后分别检查桌面 `focus` 和窄屏 `compactFocus` 的横纵百分比、猜题的 `zoom` 倍率及局部展示许可。
- 编辑[馆藏资料](docs/collection.json)和[产品编年史](docs/chronicles.json)，沿用展品编号和网址标识。构建会更新[站点数据](src/collection.json)。
- 修订内容时，注明准确型号、原始来源、资料支持的说法、核对日期和证据范围。分别标明策展解读、厂商表述和个人体验。
- 补图前核对准确型号、原始文件、许可和允许的处理方式。在[照片登记表](src/image-overrides.json)中保存作者、来源、许可和转换记录。[最新一批照片](docs/evidence/photo-expansion/round4/imported-photos.json)同时记录原图和发布文件的校验值。图片处理脚本另用 Sharp。
- [媒体登记表](docs/media-register.json)保留早期图片候选和视频入口，视频沿用原发布页链接。

## 许可与历史

[MIT 许可证](LICENSE)适用于[许可范围](LICENSE-SCOPE.md)和[路径清单](docs/licensing/PATH-SCOPE.json)所列的原创软件及技术文档。再分发时须保留版权和许可声明。馆藏数据库、策展内容、第三方软件、图片、视频、截图、字体和硬件沿用各自的权利与条款，详见[第三方权利说明](docs/licensing/THIRD-PARTY-NOTICES.md)与逐图记录。

[开发与维护记录](DEVELOPMENT_HISTORY.md) · [实现记录](docs/implementation.md) · [早期测试](docs/test-results.md) · [2026 年 10 月预览与早期 40 件馆藏记录](https://github.com/LighthouseXy/circuit-museum/blob/6112c97b6852fffc94215fb18e23860a078af3c6/README.zh-CN.md) · [截图来源与署名](docs/screenshots/circuit-museum/ATTRIBUTION.md)
