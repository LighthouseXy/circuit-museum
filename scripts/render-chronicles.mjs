import { credit, esc, external, path, photo, year } from './render-shared.mjs';

const introductions = {
  phones: ['手机的拨号与文字输入', '诺基亚 3310 的数字键兼用于拨号和输入短信。初代 iPhone 在触摸屏上分别显示拨号盘和文字键盘。'],
  computers: ['计算机的键盘与显示器', 'IBM PC 5150 外接键盘和显示器。Osborne 1 把屏幕装在机箱内，键盘收起后可扣在机箱正面。'],
  reading: ['掌上电脑与电子阅读器', 'PalmPilot 的屏幕下方有专门的手写区。初代 Kindle 配有实体键盘，可在阅读时输入批注。'],
  players: ['收音机与音乐播放器', 'Radiola III 用旋钮调谐电台。CDP-101 用按键选择光盘上的曲目，初代 iPod 则用滚轮浏览曲目列表。'],
  headphones: ['耳机的连接与供电', 'Koss SP/3 通过耳机线连接唱机。初代 AirPods 的左右耳机各有一块电池，放回充电盒后充电。'],
  gaming: ['游戏机的屏幕与控制器', '红白机通过电视显示画面。Game Boy 自带屏幕，Nintendo DS 增加了触摸屏，Switch 的两只手柄可以拆下。'],
  watches: ['电子手表的显示与操作', 'Pulsar P1 需要按键点亮数字。F-91W 的液晶屏持续显示时间，初代 Apple Watch 还能显示手机通知。'],
  bands: ['运动手环的活动记录', 'Fitbit Flex 用五颗指示灯显示活动目标的完成进度。初代小米手环配有三颗指示灯，详细记录在手机上查看。'],
  imaging: ['摄影器材的记录介质', '佳能 AE-1 使用胶片，尼康 COOLSCAN LS-10 将胶片扫描为数字图像。卡西欧 QV-10 可在机背屏幕上回看照片。'],
  display: ['电视与投影的成像方式', '索尼 KV-1310 用彩色显像管显示画面。爱普生 VPJ-700 使用红、绿、蓝三片液晶板成像，再把画面投到幕布上。'],
  immersive: ['头戴设备的空间定位', '初代 VIVE 借助外部基站追踪位置，运算由电脑完成。初代 Oculus Quest 把追踪相机和处理器装在头显内。'],
  'input-printing': ['纸面打印与文档扫描', 'EP-101 是计算器用的打印组件，负责打印数字和符号。ScanSnap 则把纸质文档扫描成电脑文件。'],
  music: ['多轨录音与电子乐器', '144 Portastudio 用盒式磁带分轨录音。TR-808 用按键编排节奏，DX7 用调频合成产生音色。'],
  home: ['家用电器的自动控制', '东芝 ER-4 利用外锅水分蒸发后的温度变化切断电源。松下 EC-36 的内锅直接接触加热板，由恒温器控制加热。'],
  communications: ['固定电话与通信终端', 'Model 500 的拨号盘装在电话底座上。Ericofon 将拨号盘和听筒合为一体，Picturephone Mod II 配有黑白显示屏。'],
  navigation: ['手持、航空与车载导航设备', 'NAV 1000 是用电池供电的手持定位仪。GPS 155 TSO 安装在飞机仪表板上，TomTom GO 用触摸屏显示道路地图。']
};

function detailUrl(line, node) {
  return `/exhibits/${node.exhibitSlug}/?from=chronicles&amp;type=${line.id}&amp;node=${node.id}`;
}

function feature(line, product) {
  const node = line.nodes.find(n => n.exhibitSlug === product.slug);
  return `<figure class="chronicle-feature" data-chronicle-feature>
    <a href="${detailUrl(line, node)}" data-chronicle-detail>
      ${product.image
        ? `<span class="image-stage">${photo(product, { eager: line.id === 'phones' })}</span>`
        : `<span class="archive-stage">${esc(product.brand)} · 展品档案</span>`}
      <h3><span class="digits">${year(product)}</span> ${esc(product.name)}<span aria-hidden="true"> →</span></h3>
      ${product.image ? '' : `<p>${esc(product.readerTakeaway || product.summary)}</p>`}
    </a>
    ${product.image ? `<figcaption><details class="disclosure photo-credits"><summary>照片署名</summary>${credit(product)}</details></figcaption>` : ''}
  </figure>`;
}

function renderLine(line, { bySlug, sources, updated }) {
  const nodes = new Map(line.nodes.map(n => [n.id, n]));
  const background = line.nodes.filter(n => n.kind === 'background');
  const featured = bySlug.get(line.featuredSlug);
  const [title, intro] = introductions[line.id] || [line.title, line.introduction];

  function renderNode(node) {
    const product = bySlug.get(node.exhibitSlug);
    const refs = node.sourceIds.map(id => {
      const s = sources.get(id);
      return external(s.url, `${esc(s.publisher)} · ${esc(s.title)} ↗`);
    });
    const title = `<span class="digits">${year(node)}</span><strong>${esc(node.title)}</strong>`;
    return `<article class="chronicle-node" id="${node.id}" data-node-id="${node.id}" data-year="${node.year}">
      ${product ? `<a class="node-entry" href="${detailUrl(line, node)}" data-chronicle-detail>
        ${title}
        ${product.image ? `<span class="image-stage">${photo(product, { decorative: true })}</span>` : ''}
        <span aria-hidden="true">→</span>
      </a>` : `<div class="node-entry">${title}</div>`}
      <details class="node-notes disclosure">
        <summary>${product ? '时间与出处' : '背景与出处'}</summary>
        <p class="date-basis">${esc(node.dateLabel)}</p>
        <p>${esc(node.summary)}</p><p>${esc(node.change)}</p>
        <div class="node-sources" aria-label="节点来源">${refs.join('')}</div>
        ${product?.image ? credit(product) : ''}
      </details>
    </article>`;
  }

  function renderStage(stage) {
    const list = stage.nodeIds.map(id => nodes.get(id));
    const milestones = list.filter(n => n.dateKind !== 'award');
    const awards = list.filter(n => n.dateKind === 'award');
    const { start, end } = stage.yearRange || {};
    const years = start === end ? start || '待补' : `${start} – ${end}`;
    return `<details class="chronicle-stage" id="${stage.id}" data-stage-id="${stage.id}">
      <summary><span class="digits">${years}</span><span>${esc(stage.title)}</span></summary>
      <div class="stage-copy">
        <p>${esc(stage.need)}${esc(stage.turn)}</p>
        <a href="#${stage.id}" class="stage-share" aria-label="定位到${esc(stage.title)}">阶段链接 ↗</a>
      </div>
      ${milestones.map(renderNode).join('')}
      ${awards.length ? `<details class="award-group disclosure">
        <summary>按获奖年份收录 · ${awards.length} 件</summary>
        ${awards.map(renderNode).join('')}
      </details>` : ''}
    </details>`;
  }

  return `<section class="chronicle" id="chronicle-${line.id}" data-chronicle="${line.id}" aria-label="${esc(line.label)}编年史">
    <div class="chronicle-heading">
      <h2>${esc(title)}</h2>
      <p>${esc(intro)}</p>
      <a class="text-link" href="/exhibits/?line=${line.id}">浏览${esc(line.label)}馆藏 →</a>
    </div>
    ${feature(line, featured)}
    <div class="chapters">
      ${line.stages.map(renderStage).join('')}
      ${background.length ? `<details class="historical-context disclosure">
        <summary>历史背景与原型</summary>${background.map(renderNode).join('')}
      </details>` : ''}
      <p class="chronicle-end">更新于 ${esc(updated)}</p>
    </div>
  </section>`;
}

export function renderChronicles({ chronicles, bySlug }) {
  const sources = new Map(chronicles.sources.map(s => [s.id, s]));
  const updated = chronicles.contentUpdatedOn || chronicles.checkedThrough;
  return `<header class="titlebar chronicles-title">
    <h1>产品编年史</h1>
    <select aria-label="产品编年史品类" id="chronicle-type" hidden>
      <option value="" disabled>选择品类</option>
      ${chronicles.categories.map(c => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}
    </select>
  </header>
  <noscript><nav class="line-index">${chronicles.categories.map(c =>
    `<a href="#chronicle-${c.id}">${esc(c.label)}</a>`).join('')}</nav></noscript>
  <div id="chronicle-empty" class="empty-state" hidden>
    <h2>暂未收录这个品类</h2><a class="text-link" href="/chronicles/?type=phones">阅读手机编年史 →</a>
  </div>
  <span id="chronicle-announcement" role="status" class="sr-only"></span>
  ${chronicles.categories.map(c => renderLine(c, { bySlug, sources, updated })).join('')}`;
}
