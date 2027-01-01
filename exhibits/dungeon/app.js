const root = document.querySelector("#app");

const roomDefs = {
  empty: { name: "空地", tag: "可放置", effect: "点击房间工具后放置", color: "muted" },
  entry: { name: "入口", tag: "起点", effect: "访客从这里进入", color: "purple" },
  toll: { name: "收银室", tag: "金币", effect: "每名访客留下金币", color: "gold" },
  trap: { name: "捕兽房", tag: "伤害 / 恐惧", effect: "造成伤害并留下恐惧", color: "red" },
  flesh: { name: "血肉窖", tag: "血肉", effect: "把访客残渣炼成血肉", color: "flesh" },
  fear: { name: "谣言室", tag: "恐惧", effect: "让地牢更饥饿", color: "purple" },
  maze: { name: "黑市", tag: "秘闻", effect: "交换没人敢记录的秘密", color: "green" },
  library: { name: "档案室", tag: "秘闻 / 声望", effect: "把事故写成优秀案例", color: "paper" },
  shrine: { name: "小神龛", tag: "恐惧 / 血肉", effect: "把恐惧变成地牢燃料", color: "red" },
  heart: { name: "地牢之心", tag: "核心", effect: "被摧毁即失败", color: "red" }
};

const roomTools = ["empty", "toll", "trap", "flesh", "fear", "maze", "library", "shrine"];

const roomIconFiles = {
  entry: "./assets/room-entry.svg", toll: "./assets/room-toll.svg", trap: "./assets/room-trap.svg",
  flesh: "./assets/room-flesh.svg", fear: "./assets/room-fear.svg", maze: "./assets/room-maze.svg",
  library: "./assets/room-library.svg", shrine: "./assets/room-shrine.svg", heart: "./assets/room-heart.svg"
};
const visitorIconFiles = ["./assets/visitor-tax.svg", "./assets/visitor-audit.svg", "./assets/visitor-hunter.svg"];

const cardDefs = [
  { id: "tax", title: "加收门票", tag: "金币", cost: 2, desc: "本次敌袭额外获得 12 金币。", effect: "gold", unlockDay: 1 },
  { id: "route", title: "强制绕路", tag: "路线", cost: 3, desc: "每经过一个房间额外获得 3 金币。", effect: "route", unlockDay: 1 },
  { id: "blood", title: "血肉献祭", tag: "血肉", cost: 1, desc: "消耗 2 血肉，获得 18 金币并增加 5 恐惧。", effect: "blood", unlockDay: 1 },
  { id: "audit", title: "伪造报表", tag: "秩序", cost: 4, desc: "降低 12 恐惧，并获得 4 声望。", effect: "fear", unlockDay: 2 },
  { id: "whisper", title: "听地牢说话", tag: "秘闻", cost: 2, desc: "获得 5 秘闻，但增加 4 恐惧。", effect: "mystery", unlockDay: 2 },
  { id: "lockdown", title: "封锁出口", tag: "控制", cost: 5, desc: "本回合房间效果提高 50%。", effect: "lock", unlockDay: 3 },
  { id: "shield", title: "给核心买保险", tag: "秩序", cost: 6, desc: "本回合核心免受一次伤害。", effect: "shield", unlockDay: 4 }
];

const visitors = [
  { name: "税务勇者", tag: "喜欢金币", hp: 24, color: "gold", desc: "他会检查每个房间是否开发票。" },
  { name: "审计员", tag: "讨厌混乱", hp: 34, color: "purple", desc: "他沿着最像正规流程的路线前进。" },
  { name: "猎魔人", tag: "核心猎手", hp: 48, color: "red", desc: "他只关心地牢之心在哪里。" }
];

const dailyContracts = [
  { day: 1, title: "消防通道检查", goal: "让税务勇者踩中至少 2 个房间", reward: "金币 +12", boost: "收银室收益翻倍" },
  { day: 2, title: "许可证抽查", goal: "阻止审计员抵达地牢之心", reward: "秘闻 +3", boost: "捕兽房伤害提高" },
  { day: 3, title: "血肉配额", goal: "用血肉窖制造一次完整连锁", reward: "血肉 +4", boost: "血肉窖奖励翻倍" },
  { day: 4, title: "恐惧扩散", goal: "让猎魔人至少触发 3 个房间", reward: "声望 +5", boost: "谣言室与小神龛强化" },
  { day: 5, title: "最终审计", goal: "在合同到期前击退最终审计官", reward: "完成经营周", boost: "所有陷阱伤害提高 50%" }
];

const tutorialSteps = [
  "先选一个房间工具，再点击棋盘放进去。",
  "看绿色路线：敌人只会走这条路。",
  "选择最多 3 张法令卡，最后点击“开始敌袭”。"
];

const storyLines = [
  "员工建议给陷阱贴上‘消防通道’标志。英雄最喜欢这种地方。",
  "审计员要求查看许可证。你把许可证藏进了收银室的抽屉。",
  "地牢第一次把房间叫成了‘部门’。它开始期待每月报表。",
  "有人说你在喂养一座房子。更可怕的是，房子同意了。",
  "最终审计官来了。他没有带剑，只带了一份你从未见过的合同。"
];

const state = {
  day: 1,
  gold: 35,
  fear: 0,
  flesh: 4,
  mystery: 2,
  prestige: 0,
  score: 0,
  selectedCards: new Set(["tax"]),
  selectedTool: "toll",
  rooms: Array(16).fill("empty"),
  visitorIndex: 0,
  log: [],
  ended: false,
  won: false,
  phase: "plan",
  pulse: false
};

state.rooms[0] = "entry";
state.rooms[15] = "heart";
state.rooms[1] = "toll";
state.rooms[5] = "trap";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const roomName = (id) => roomDefs[id]?.name ?? "空地";
const currentVisitor = () => visitors[state.visitorIndex % visitors.length];

function log(message, tone = "") {
  state.log.unshift({ message, tone });
  state.log = state.log.slice(0, 16);
}

function getRoute() {
  const route = [0];
  let current = 0;
  const occupied = state.rooms
    .map((room, index) => ({ room, index }))
    .filter(({ room, index }) => room !== "empty" && index !== 0 && index !== 15)
    .map(({ index }) => index);

  while (current !== 15 && route.length < 10) {
    const row = Math.floor(current / 4);
    const col = current % 4;
    const candidates = [];
    for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr < 0 || nr > 3 || nc < 0 || nc > 3) continue;
      const next = nr * 4 + nc;
      if (next === 15 || occupied.includes(next)) candidates.push(next);
    }
    if (!candidates.length) break;
    candidates.sort((a, b) => {
      const ar = Math.floor(a / 4), ac = a % 4;
      const br = Math.floor(b / 4), bc = b % 4;
      return (Math.abs(ar - 3) + Math.abs(ac - 3)) - (Math.abs(br - 3) + Math.abs(bc - 3));
    });
    current = candidates[0];
    if (!route.includes(current)) route.push(current);
    else break;
  }
  if (!route.includes(15)) route.push(15);
  return route;
}

function comboMultiplier() {
  const counts = {};
  for (const id of state.selectedCards) {
    const tag = cardDefs.find((card) => card.id === id).tag;
    counts[tag] = (counts[tag] ?? 0) + 1;
  }
  const pairs = Object.values(counts).reduce((sum, count) => sum + Math.floor(count / 2), 0);
  return clamp(1 + pairs * 0.3 + state.selectedCards.size * 0.05, 1, 3);
}

function dayBoost(room) {
  if (state.day === 1 && room === "toll") return 2;
  if (state.day === 2 && room === "trap") return 1.5;
  if (state.day === 3 && room === "flesh") return 2;
  if (state.day === 4 && (room === "fear" || room === "shrine")) return 1.5;
  if (state.day === 5) return 1.5;
  return 1;
}

function estimateOutcome() {
  const route = getRoute();
  const multiplier = comboMultiplier();
  let damage = 0;
  let gold = 0;
  for (const index of route) {
    const room = state.rooms[index];
    const boost = dayBoost(room);
    if (room === "toll") gold += Math.round(5 * multiplier * boost);
    if (room === "trap") { damage += Math.round(8 * multiplier * boost); gold += Math.round(5 * multiplier * boost); }
    if (room === "flesh") damage += Math.round(3 * boost);
    if (room === "fear") damage += Math.round(2 * boost);
    if (room === "shrine") damage += Math.round(4 * boost);
    if (room === "library") gold += 2;
    if (room === "maze") gold += 1;
  }
  return { damage, gold, multiplier };
}

function floatText(text, tone = "good") {
  const node = document.createElement("div");
  node.className = `float-text ${tone}`;
  node.textContent = text;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1300);
}

function simulate() {
  if (state.ended || state.phase !== "plan") return;
  const selected = cardDefs.filter((card) => state.selectedCards.has(card.id));
  const cost = selected.reduce((sum, card) => sum + card.cost, 0);
  if (cost > state.gold) {
    log(`费用缺口 ${cost - state.gold} 金币。地牢会计拒绝签字。`, "bad");
    return;
  }

  state.pulse = true;
  state.gold -= cost;
  const route = getRoute();
  const multiplier = comboMultiplier();
  const visitor = currentVisitor();
  let damage = 0;
  let goldGain = 0;
  let fearGain = 0;
  let fleshGain = 0;
  let mysteryGain = 0;
  let prestigeGain = 0;
  let roomCount = 0;

  for (const index of route) {
    const room = state.rooms[index];
    if (room !== "empty") roomCount++;
    const boost = dayBoost(room);
    if (room === "toll") goldGain += Math.round(5 * multiplier * boost);
    if (room === "trap") { damage += Math.round(8 * multiplier * boost); goldGain += Math.round(5 * multiplier * boost); fearGain += 2; }
    if (room === "flesh") { damage += Math.round(3 * boost); fleshGain += 2; }
    if (room === "fear") { damage += Math.round(2 * boost); fearGain += 5; }
    if (room === "maze") mysteryGain += 3;
    if (room === "library") { mysteryGain += 2; prestigeGain += 2; }
    if (room === "shrine") { damage += Math.round(4 * boost); fearGain += 4; fleshGain += 1; }
    if (room === "heart") break;
  }

  for (const card of selected) {
    if (card.effect === "gold") goldGain += 12;
    if (card.effect === "route") goldGain += route.length * 3;
    if (card.effect === "blood") {
      if (state.flesh >= 2) {
        state.flesh -= 2; goldGain += 18; fearGain += 5; damage += 4;
      } else log("血肉不足，献祭卡只留下了一张空报表。", "bad");
    }
    if (card.effect === "fear") { fearGain -= 12; prestigeGain += 4; }
    if (card.effect === "mystery") { mysteryGain += 5; fearGain += 4; }
    if (card.effect === "lock") { damage += Math.round(roomCount * 3); }
    if (card.effect === "shield") prestigeGain += 2;
  }

  const defeated = damage >= visitor.hp;
  if (defeated) {
    goldGain += 8;
    state.score += Math.round(100 * multiplier + damage);
    log(`击败${visitor.name}：造成 ${damage} 点陷阱伤害，组合倍率 ×${multiplier.toFixed(2)}。`, "good");
    floatText(`+${goldGain} 金币`, "good");
  } else {
    const coreDamage = visitor.hp - damage;
    state.fear += Math.min(18, Math.ceil(coreDamage / 3));
    log(`${visitor.name} 扛过陷阱，直奔地牢之心。核心承伤 ${coreDamage}。`, "bad");
    floatText(`核心 -${coreDamage}`, "bad");
  }

  state.gold = clamp(state.gold + goldGain, 0, 999);
  state.fear = clamp(state.fear + fearGain, 0, 100);
  state.flesh = clamp(state.flesh + fleshGain, 0, 20);
  state.mystery = clamp(state.mystery + mysteryGain, 0, 99);
  state.prestige = clamp(state.prestige + prestigeGain, 0, 100);
  log(storyLines[state.day - 1] ?? "地牢把今天称为‘正常经营’。", "story");

  state.pulse = false;
  if (state.fear >= 100) {
    state.ended = true;
    state.won = false;
    log("恐惧达到 100。房间开始互相投诉，地牢之心把你写进了下一顿菜单。", "bad");
  } else if (state.day >= 5) {
    state.ended = true;
    state.won = true;
    log("最终审计官签字承认：这座地牢‘暂时合规’。", "good");
  } else {
    state.day += 1;
    state.visitorIndex += 1;
    state.selectedCards = new Set(["tax"]);
    state.phase = "plan";
  }
  render();
}

function toggleCard(id) {
  if (state.ended) return;
  const card = cardDefs.find((item) => item.id === id);
  if (!card || card.unlockDay > state.day) return;
  if (state.selectedCards.has(id)) state.selectedCards.delete(id);
  else if (state.selectedCards.size < 3) state.selectedCards.add(id);
  render();
}

function selectTool(id) {
  state.selectedTool = id;
  render();
}

function placeRoom(index) {
  if (state.ended || state.phase !== "plan") return;
  if (index === 0 || index === 15) return;
  state.rooms[index] = state.selectedTool;
  log(state.selectedTool === "empty" ? "清空了一格。地牢表示理解。" : `放置了${roomName(state.selectedTool)}。`);
  render();
}

function renderResources() {
  const items = [
    ["金币", state.gold], ["恐惧", state.fear], ["血肉", state.flesh],
    ["秘闻", state.mystery], ["声望", state.prestige], ["得分", state.score]
  ];
  return `<div class="resources">${items.map(([label, value]) => `
    <div class="resource"><strong>${value}</strong><small>${label}</small></div>
  `).join("")}</div>`;
}

function renderTools() {
  return `<div class="tools">${roomTools.map((id) => `
    <button class="tool ${state.selectedTool === id ? "selected" : ""}" data-tool="${id}">
      <span>${roomDefs[id].name}</span><small>${roomDefs[id].tag}</small>
    </button>
  `).join("")}</div>`;
}

function renderBoard() {
  const route = getRoute();
  return `<div class="board ${state.pulse ? "pulse" : ""}">${state.rooms.map((room, index) => `
    <button class="cell ${room} ${route.includes(index) ? "route" : ""}" data-cell="${index}" title="${roomDefs[room].effect}">
      ${route.includes(index) ? `<span class="route-dot">●</span>` : ""}
      <span class="room-name">${roomName(room)}</span>
      <span class="room-tag">${roomDefs[room].tag}</span>
    </button>
  `).join("")}</div>`;
}

function renderCards() {
  return `<div class="cards">${cardDefs.map((card) => {
    const selected = state.selectedCards.has(card.id);
    const locked = card.unlockDay > state.day;
    const disabled = locked || card.cost > state.gold;
    return `<button class="card ${selected ? "selected" : ""} ${disabled ? "disabled" : ""}" data-card="${card.id}" ${locked ? "disabled" : ""}>
      <span class="card-cost">${locked ? `第${card.unlockDay}天解锁` : `${card.cost} 金币`}</span>
      <div class="card-title">${card.title}</div>
      <div class="card-tag">${card.tag}</div>
      <div class="card-desc">${card.desc}</div>
    </button>`;
  }).join("")}</div>`;
}

function renderVisitor() {
  const visitor = currentVisitor();
  const route = getRoute();
  const estimate = estimateOutcome();
  const contract = dailyContracts[state.day - 1];
  return `<div class="visitor-card ${visitor.color}">
    <div class="visitor-top"><img class="visitor-art" src="${visitorIconFiles[state.visitorIndex % visitorIconFiles.length]}" alt="" /><div class="visitor-head"><strong>${visitor.name}</strong><span>${visitor.tag}</span></div></div>
    <div class="visitor-desc">${visitor.desc}</div>
    <div class="visitor-stats">生命 ${visitor.hp} · 路线 ${route.length} 格 · 第 ${state.day}/5 天</div>\n    <div class="contract"><b>今日合同：${contract.title}</b><span>${contract.goal}</span><em>${contract.boost}</em></div>\n    <div class="estimate">预计：伤害 ${estimate.damage} · 金币 +${estimate.gold} · 组合 ×${estimate.multiplier.toFixed(2)}</div>
    <div class="route-label">绿框 = 它会走的路线</div>
  </div>`;
}

function renderEnd() {
  if (!state.ended) return "";
  return `<div class="end-screen"><div class="end-card">
    <h2>${state.won ? "经营周完成" : "地牢失控"}</h2>
    <p>${state.won ? "你活过了五天审计，至少在合同上是这样。" : "恐惧溢出，地下城把你优化掉了。"}</p>
    <p>最终得分：${state.score} · 金币 ${state.gold} / 恐惧 ${state.fear} / 声望 ${state.prestige}</p>
    <button class="primary" data-action="restart">重新开始</button>
  </div></div>`;
}

function render() {
  const totalCost = cardDefs.filter((card) => state.selectedCards.has(card.id)).reduce((sum, card) => sum + card.cost, 0);
  root.innerHTML = `
    <div class="topbar">
      <div>
        <h1>地牢主理人</h1>
        <div class="subtitle">目标：撑过 5 天敌袭 · 让陷阱替你收钱</div>
      </div>
      ${renderResources()}
    </div>
    <div class="mission">玩法三步：<b>1 布防</b> → <b>2 组合 3 张法令卡</b> → <b>3 开始敌袭</b>。绿色路线是敌人必经之路。</div>\n    ${state.log.length === 0 ? `<div class="tutorial">${tutorialSteps.map((step, index) => `<span>${index + 1}. ${step}</span>`).join("")}</div>` : ""}
    <div class="layout">
      <section class="panel">
        <h2>① 地牢布防</h2>
        <div class="notice">先选房间工具，再点击棋盘放置。不要让访客直奔红色的地牢之心。</div>
        ${renderTools()}
        ${renderBoard()}
        <div class="legend">点击格子放置当前房间 · 入口和地牢之心不可移动 · 路线越长，连锁越有机会。</div>
        <h3>经营日志</h3>
        <div class="log">${state.log.map((entry) => `<div class="${entry.tone}">${entry.message}</div>`).join("") || "<div>地牢正在等你做点不体面的决定。</div>"}</div>
      </section>
      <aside class="panel">
        <h2>② 法令卡组合</h2>
        <div class="notice">已选 ${state.selectedCards.size}/3 张，费用 ${totalCost} 金币。同标签两张起触发连锁加成。</div>
        ${renderCards()}
        <h3>③ 敌袭预告</h3>
        ${renderVisitor()}
        <div class="actions">
          <button data-action="clear">清空组合</button>
          <button class="primary" data-action="simulate" ${state.ended ? "disabled" : ""}>开始敌袭</button>
        </div>
        <h3>今日提示</h3>
        <div class="legend">${storyLines[state.day - 1] ?? "这天没有提示。地牢显然在隐瞒什么。"}</div>
      </aside>
    </div>
    ${renderEnd()}
  `;

  root.querySelectorAll("[data-cell]").forEach((button) => button.addEventListener("click", () => placeRoom(Number(button.dataset.cell))));
  root.querySelectorAll("[data-tool]").forEach((button) => button.addEventListener("click", () => selectTool(button.dataset.tool)));
  root.querySelectorAll("[data-card]").forEach((button) => button.addEventListener("click", () => toggleCard(button.dataset.card)));
  root.querySelector('[data-action="simulate"]')?.addEventListener("click", simulate);
  root.querySelector('[data-action="clear"]')?.addEventListener("click", () => { state.selectedCards.clear(); render(); });
  root.querySelector('[data-action="restart"]')?.addEventListener("click", () => window.location.reload());
}

render();



