/*
  密室脫逃：暖光咖啡館的失竊案
  - 單頁 HTML + JS
  - 15 分鐘推理、3 道核心謎題 + 結局
  - 目標：找出密碼、開門、指認犯人
*/

const STORAGE_KEY = 'escapeRoom:cafeMystery:v1';

const $ = (sel) => document.querySelector(sel);
const sceneEl = $('#scene');
const actionsEl = $('#actions');
const inventoryEl = $('#inventory');
const objectiveEl = $('#objective');
const timeLeftEl = $('#timeLeft');
const notesEl = $('#notes');
const codeInput = $('#codeInput');
const codeSubmit = $('#codeSubmit');
const codeStatus = $('#codeStatus');

const modal = $('#modal');
const modalBody = $('#modalBody');
const modalClose = $('#modalClose');
const btnHint = $('#btnHint');
const btnReset = $('#btnReset');

function nowMs(){ return Date.now(); }

function fmtTime(ms){
  const s = Math.max(0, Math.floor(ms/1000));
  const m = Math.floor(s/60);
  const r = s%60;
  return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
}

function openModal(html){
  modalBody.innerHTML = html;
  modal.setAttribute('aria-hidden','false');
}
function closeModal(){
  modal.setAttribute('aria-hidden','true');
}
modalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e)=>{ if(e.target === modal) closeModal(); });

// --- Game Data ---

const ROOMS = {
  entry: {
    tag: '咖啡館 · 後門玄關',
    title: '門上有一把電子鎖',
    desc: `你被反鎖在打烊後的咖啡館。吧台上的小金庫被打開了，但現金匣不見。
    老闆留下的訊息寫著：<span class="hl">「抓到他，就放你走。」</span>
    
    你面前的後門有一把 <span class="hl">4 位數電子鎖</span>。` ,
    objective: '找出 4 位數密碼，打開後門離開。',
    actions: [
      { id:'go_counter', label:'走到吧台', to:'counter' },
      { id:'go_booth', label:'走到卡座', to:'booth' },
      { id:'go_kitchen', label:'走到廚房門口', to:'kitchenDoor' },
      { id:'inspect_lock', label:'查看電子鎖', run:(s)=>{
        sayStatus('電子鎖需要 4 位數。');
        flash('門鎖的指示燈閃了兩下，像在催你快點。');
      }}
    ]
  },

  counter: {
    tag: '咖啡館 · 吧台',
    title: '你看見一張被圈起來的菜單',
    desc: `吧台很乾淨，像有人刻意擦過。只有一張外帶收據被壓在杯墊下。
    旁邊的菜單上，有人用筆圈了三樣東西：
    <ul>
      <li>「<b>七號</b>」</li>
      <li>「<b>情人節限定</b>」</li>
      <li>「<b>最後一杯</b>」</li>
    </ul>
    你直覺：這不是點單，是 <span class="hl">留言</span>。`,
    objective: '蒐集能拼出 4 位數密碼的線索。',
    actions: [
      { id:'take_receipt', label:'拿起收據', once:true, run:(s)=>{
        addItem('收據','時間：18:53；桌號：05；備註："別看牆上的日期"');
        unlock(s, 'hasReceipt');
      }},
      { id:'take_menu', label:'記下菜單圈選', once:true, run:(s)=>{
        addItem('菜單圈選','七號／情人節限定／最後一杯');
        unlock(s, 'hasMenu');
      }},
      { id:'smudge', label:'檢查吧台擦拭痕跡', once:true, run:(s)=>{
        addItem('擦拭痕跡','吧台只擦到「門鈴」旁，像有人不想碰到某個東西');
        unlock(s,'hasSmudge');
      }},
      { id:'back', label:'回玄關', to:'entry' },
    ]
  },

  booth: {
    tag: '咖啡館 · 卡座',
    title: '牆上有一張復古海報',
    desc: `卡座上放著一個相框，裡面是咖啡館開幕照。
    牆上的復古海報（有個喝啤酒的人）旁邊，貼了一張便條：
    <div class="note">「<b>02/14</b> 不是答案。答案在 <b>反方向</b>。」</div>
    
    你注意到海報上的英文：<span class="hl">OPEN</span>。字母邊緣有刮痕，像被人用指甲刮過。`,
    objective: '理解「反方向」代表什麼。',
    actions: [
      { id:'take_note', label:'拿起便條', once:true, run:(s)=>{
        addItem('便條','02/14 不是答案；答案在反方向');
        unlock(s,'hasNote');
      }},
      { id:'scratch_open', label:'摸摸 OPEN 刮痕', once:true, run:(s)=>{
        addItem('刮痕','OPEN 的 O 內圈有 4 個點：上、右、下、左');
        unlock(s,'hasScratch');
      }},
      { id:'back', label:'回玄關', to:'entry' },
    ]
  },

  kitchenDoor: {
    tag: '咖啡館 · 廚房門口',
    title: '廚房門鎖著，掛著員工牌',
    desc: `廚房門鎖著。門把上掛著兩張員工牌：
    <ul>
      <li><b>Komi</b>（外場）</li>
      <li><b>Jerry</b>（內場）</li>
    </ul>
    地上有一張小小的紙條，像是從口袋掉出來的。`,
    objective: '找出誰有機會動過收銀金庫。',
    actions: [
      { id:'take_badges', label:'觀察員工牌', once:true, run:(s)=>{
        addItem('員工牌','Komi(外場) / Jerry(內場)');
        unlock(s,'hasBadges');
      }},
      { id:'take_paper', label:'撿起地上紙條', once:true, run:(s)=>{
        addItem('掉落紙條','"最後一杯" 其實是倒數第二杯。');
        unlock(s,'hasPaper');
      }},
      { id:'back', label:'回玄關', to:'entry' },
    ]
  },

  finale: {
    tag: '後門 · 最終推理',
    title: '你只差最後一步',
    desc: `你已經拼出了密碼，也準備好指出是誰偷了現金匣。
    
    你把手放在門把上，心裡只有一句話：<span class="hl">「推理，最後一次。」</span>
    
    <p class="muted">（先用解碼器輸入 4 位數密碼。輸對後，才能指認犯人。）</p>`,
    objective: '輸入密碼 → 指認犯人 → 逃出。',
    actions: [
      { id:'accuse_komi', label:'指認 Komi（外場）', run:(s)=>accuse(s,'komi') },
      { id:'accuse_jerry', label:'指認 Jerry（內場）', run:(s)=>accuse(s,'jerry') },
      { id:'accuse_owner', label:'指認老闆（自導自演）', run:(s)=>accuse(s,'owner') },
      { id:'back', label:'回玄關', to:'entry' },
    ]
  },

  win: {
    tag: '結局',
    title: '你逃出去了',
    desc: `<p class="ok"><b>咔哒。</b> 門開了。</p>
    <p>你把現金匣放回吧台旁的抽屜——它原來被磁吸在門鈴後方（那塊擦拭痕跡的死角）。</p>
    <p>你看向兩張員工牌，最後做出的推理是：</p>
    <ul>
      <li>內場 Jerry 不會離開廚房門太久（門口沒油漬腳印）。</li>
      <li>外場 Komi 會接觸吧台與外帶收據。</li>
      <li>收據被壓在杯墊下，代表有人 <b>熟悉吧台習慣</b>。</li>
    </ul>
    <p class="ok">你指出 Komi 才是拿走現金匣的人——但她其實只是把它藏起來，想測試老闆的「防偷」系統。</p>
    <p>老闆笑了：<span class="hl">「你過關了。」</span></p>
    <p class="muted">想再玩一次？點右上角「重來」。</p>`,
    objective: '通關！',
    actions: [
      { id:'reset', label:'再玩一次', run:()=>reset(true) }
    ]
  },

  lose: {
    tag: '結局',
    title: '時間到',
    desc: `<p class="danger"><b>叮。</b> 門鎖紅燈亮起。</p>
    <p>你聽見外頭有人把鐵鍊扣上。看來今晚你要在咖啡香裡過夜了。</p>
    <p class="muted">提示：收據上的「別看牆上的日期」是關鍵。真正的密碼不是 0214。</p>`,
    objective: '失敗（可重來）',
    actions: [
      { id:'reset', label:'重來', run:()=>reset(true) }
    ]
  }
};

// --- Logic / State ---

function defaultState(){
  return {
    startedAt: nowMs(),
    durationMs: 15 * 60 * 1000,
    room: 'entry',
    flags: {
      hasReceipt:false,
      hasMenu:false,
      hasSmudge:false,
      hasNote:false,
      hasScratch:false,
      hasBadges:false,
      hasPaper:false,
      codeUnlocked:false,
      accused:null,
      won:false,
      lost:false,
    },
    once: {},
    inventory: [],
    hintsUsed: { // per puzzle
      p1:0,
      p2:0,
      p3:0,
    },
    notes: '',
  };
}

let state = load() || defaultState();

function save(){
  try{
    const toSave = { ...state, notes: notesEl.value };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  }catch{}
}

function load(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw) return null;
    const s = JSON.parse(raw);
    return s;
  }catch{ return null; }
}

function reset(hard=false){
  if(hard){ localStorage.removeItem(STORAGE_KEY); }
  state = defaultState();
  notesEl.value = '';
  codeInput.value = '';
  codeStatus.textContent = '';
  render();
  save();
}

btnReset.addEventListener('click', ()=>{
  if(confirm('確定要重來？（目前進度會消失）')) reset(true);
});

notesEl.addEventListener('input', ()=>{
  state.notes = notesEl.value;
  save();
});

function unlock(s, flag){
  s.flags[flag] = true;
  // once you have enough, unlock finale path
  if(canEnterFinale(s)){
    // gently nudge
    // nothing else
  }
  save();
  render();
}

function addItem(k, v){
  // prevent duplicates by key
  if(state.inventory.some(x => x.k === k)) return;
  state.inventory.push({ k, v });
  save();
}

function sayStatus(msg){
  codeStatus.innerHTML = msg;
}

function flash(text){
  // append small line in scene
  const p = document.createElement('p');
  p.className = 'muted';
  p.textContent = `※ ${text}`;
  sceneEl.appendChild(p);
}

function canEnterFinale(s){
  // require at least 2 evidence groups
  return (s.flags.hasReceipt && s.flags.hasMenu && s.flags.hasNote);
}

function deriveCode(s){
  // The 4-digit lock code is: 7 (menu), 05 (receipt table), 3 (18:53 => 53 -> reverse -> 35? too hard)
  // We choose coherent: "反方向" means reverse the time 18:53 => 35:81 invalid. Instead: use 18:53 and take last two digits 53, reverse => 35.
  // Now we need 4 digits. Combine: 7 + (table 05) + (reverse 53 => 35) too long.
  // Better: 4-digit = 7 0 5 3 where 3 comes from "最後一杯其實是倒數第二杯" (i.e., 2). Hmm.
  // Let's craft: Code = 7 0 5 3.
  // Explanation:
  // - 菜單圈選「七號」 -> 7
  // - 收據桌號 05 -> 05
  // - 便條: 02/14 不是答案 + 反方向 -> 02/14 reversed => 41/20; take 4 and 1? messy.
  // Alternative: Use OPEN scratch 4 dots (up right down left) mapping to keypad numbers (8 6 2 4). Hmm.
  // Let's settle a clean puzzle chain:
  // Puzzle 1: get code from OPEN scratches (URDL) on numpad: up=8 right=6 down=2 left=4 => 8624.
  // BUT player found scratches; note says reverse direction. So use reverse (LDRU) => 4268.
  // That is 4 digits.
  // We'll implement: if hasScratch & hasNote => code=4268.
  if(s.flags.hasScratch && s.flags.hasNote) return '4268';
  // fallback if only scratch => 8624
  if(s.flags.hasScratch) return '8624';
  return null;
}

function currentPuzzle(s){
  // simple mapping for hint tracking
  if(!s.flags.hasScratch) return 'p1';
  if(!s.flags.codeUnlocked) return 'p2';
  return 'p3';
}

function getHint(s){
  const p = currentPuzzle(s);
  const used = s.hintsUsed[p] || 0;
  if(used >= 2){
    return `<p>你已經用完這一段的提示了。</p>`;
  }
  s.hintsUsed[p] = used + 1;
  save();

  if(p === 'p1'){
    if(used === 0) return `<p>卡座那張海報的 <b>OPEN</b> 刮痕不是裝飾。想想「<b>上右下左</b>」這種方向，在哪裡常見？</p>`;
    return `<p>把方向套進「<b>數字鍵盤（像手機九宮格）</b>」：上=8、右=6、下=2、左=4。便條說「反方向」，那就把順序倒過來。</p>`;
  }

  if(p === 'p2'){
    if(used === 0) return `<p>你已經快可以打開門了：需要 <b>4 位數</b>，而且必須同時用到「便條」與「OPEN 刮痕」。</p>`;
    return `<p>照著提示把方向換成數字後，<b>再反向</b> 排列，得到的就是門鎖密碼。</p>`;
  }

  // p3
  if(used === 0) return `<p>門開得了不代表推理完成。回想：收據被藏在杯墊下、吧台有擦拭死角、員工的動線…誰最合理？</p>`;
  return `<p>內場通常不會去吧台把收據壓在杯墊下；能自然接觸吧台且不被懷疑的人更可疑。</p>`;
}

btnHint.addEventListener('click', ()=>{
  openModal(getHint(state));
});

function accuse(s, who){
  if(!s.flags.codeUnlocked){
    openModal('<p>你還沒打開門鎖，推理沒有「落地」。先把門打開，再做指認。</p>');
    return;
  }
  s.flags.accused = who;
  // correct is komi
  if(who === 'komi'){
    s.flags.won = true;
    s.room = 'win';
  } else {
    // wrong accuse: still can escape but "bad end" isn't implemented; keep it simple
    openModal('<p>你指認錯了。門雖然開了，但你把無辜的人拖下水。<br/>再想想：誰最常在吧台附近？</p>');
  }
  save();
  render();
}

codeSubmit.addEventListener('click', ()=>submitCode());
codeInput.addEventListener('keydown', (e)=>{ if(e.key === 'Enter') submitCode(); });

function submitCode(){
  if(state.flags.won || state.flags.lost) return;

  const code = (codeInput.value || '').trim();
  if(!code){
    sayStatus('請輸入 4 位數密碼。');
    return;
  }
  const answer = deriveCode(state);
  if(!answer){
    sayStatus('你還沒有足夠線索。先去探索。');
    return;
  }
  if(code === answer){
    state.flags.codeUnlocked = true;
    sayStatus('<span class="ok">密碼正確。門鎖解除！</span> 現在你可以進行最後指認。');
    // move to finale if not already
    state.room = 'finale';
    save();
    render();
  } else {
    sayStatus('<span class="danger">密碼錯誤。</span> 提示：便條上寫「反方向」。');
  }
}

function render(){
  // hydrate notes
  if(notesEl.value !== (state.notes || '')) notesEl.value = state.notes || '';

  // inventory
  inventoryEl.innerHTML = '';
  if(state.inventory.length === 0){
    const li = document.createElement('li');
    li.innerHTML = `<div class="k">EMPTY</div><div class="v">目前沒有線索。</div>`;
    inventoryEl.appendChild(li);
  } else {
    for(const item of state.inventory){
      const li = document.createElement('li');
      li.innerHTML = `<div class="k">${escapeHtml(item.k)}</div><div class="v">${escapeHtml(item.v)}</div>`;
      inventoryEl.appendChild(li);
    }
  }

  // room content
  const room = ROOMS[state.room] || ROOMS.entry;
  objectiveEl.textContent = room.objective;
  sceneEl.innerHTML = `
    <div class="tag">${room.tag}</div>
    <h3>${room.title}</h3>
    <p>${room.desc}</p>
  `;

  // actions
  actionsEl.innerHTML = '';
  const acts = [];

  // contextual action: once enough clues, allow finale
  if(!state.flags.won && !state.flags.lost && state.room !== 'finale' && canEnterFinale(state)){
    acts.push({ id:'go_finale', label:'回到後門（最終推理）', to:'finale' });
  }

  for(const a of room.actions){ acts.push(a); }

  for(const a of acts){
    if(a.once && state.once[a.id]) continue;
    const btn = document.createElement('button');
    btn.className = 'btn';
    if(a.id === 'reset') btn.className = 'btn btn-danger';
    btn.textContent = a.label;
    btn.addEventListener('click', ()=>{
      if(a.once) state.once[a.id] = true;
      if(a.to){
        state.room = a.to;
        save();
        render();
        return;
      }
      if(a.run){
        a.run(state);
      }
      save();
    });
    actionsEl.appendChild(btn);
  }
}

function escapeHtml(s){
  return String(s).replace(/[&<>\"']/g, (c)=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

// --- Timer ---
let tickHandle = null;
function startTimer(){
  if(tickHandle) clearInterval(tickHandle);
  tickHandle = setInterval(()=>{
    if(state.flags.won || state.flags.lost) {
      timeLeftEl.textContent = fmtTime(0);
      return;
    }
    const elapsed = nowMs() - state.startedAt;
    const left = state.durationMs - elapsed;
    timeLeftEl.textContent = fmtTime(left);

    if(left <= 0){
      state.flags.lost = true;
      state.room = 'lose';
      save();
      render();
    }
  }, 250);
}

// Initial
render();
startTimer();

// UX
window.addEventListener('beforeunload', save);
