// Ядро тренажёра. Модули подключаются через CORE.register и пользуются общими механиками:
// уровни освоения, журнал практики, «один шаг», интервальное повторение, голос, звук (синтез струны, метроном).
// Контракт модуля: {id, title, color, about, home, lv?, sub?, match(h), show(h)->title, hide(), skills()->[{id,n,g,lv}], next()->{t,why,href}|null}
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=i=>document.getElementById(i);
const shuf=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DAY=864e5,KEY='core-v1';
let S={days:{},last:{},order:[],off:{},want:{},lang:'ru',goals:[],hobbies:[],rhythm:{slots:['m','d','e'],min:10},setup:false};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
function store(key,def){let s=JSON.parse(JSON.stringify(def));try{Object.assign(s,JSON.parse(localStorage.getItem(key)||'{}'))}catch(e){}
  return {S:s,save:()=>{try{localStorage.setItem(key,JSON.stringify(s))}catch(e){}}}}

// ---------- уровни и журнал ----------
const LV=['Не начинал','Слышал','Пробовал','Применил','Объясню'];
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
function log(id,n){const k=dayKey(Date.now());(S.days[k]=S.days[k]||{})[id]=(S.days[k][id]||0)+(n||1);S.last[id]=Date.now();
  const keys=Object.keys(S.days).sort();while(keys.length>150)delete S.days[keys.shift()];save()}

// ---------- голос ----------
const VOICES=['buttery','airy','glassy','rounded'];let tts=null,dict=null,asked=false,vi=0;const dictCbs=[];
function initVoice(){if(asked)return;asked=true;
  try{window.claude?.use?.('tts')?.then(t=>{tts=t}).catch(()=>{})}catch(e){}
  try{window.claude?.use?.('dictation')?.then(d=>{dict=d;dictCbs.forEach(f=>f(d))}).catch(()=>{})}catch(e){}}
function browserSay(text,lang,rate){return new Promise(res=>{const ss=window.speechSynthesis;if(!ss)return res('В этом браузере нет синтеза речи.');ss.cancel();
  const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=rate||1;const v=ss.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith(lang.slice(0,2)));
  let warn=null;if(v.length)u.voice=v[vi%v.length];else warn='На этом устройстве нет голоса для языка '+lang+'. В Windows добавь языковой пакет, в macOS — голос в «Устный контент».';
  u.onend=()=>res(warn);u.onerror=()=>res(warn);ss.speak(u)})}
async function say(text,lang,o){o=o||{};vi++;const rate=o.rate||1;initVoice();
  if(tts){try{await tts.speak(text,{language:lang.slice(0,2),rate,voice:o.voice||VOICES[vi%VOICES.length]});return null}catch(e){if(e&&e.code==='not_granted')tts=null}}
  return browserSay(text,lang,rate)}
function hush(){try{window.speechSynthesis?.cancel()}catch(e){}try{tts?.stop?.()}catch(e){}}
function onDict(f){if(dict)f(dict);else dictCbs.push(f)}

// ---------- интервальное повторение (упрощённый FSRS: стабильность s в днях и трудность d) ----------
const FIRST=[0,0.007,1,3,8];
const srs={
  grade(s,r,now){now=now||Date.now();
    if(!s)s={s:FIRST[r]||0.007,d:r===1?7:r===2?6:r===3?5:3.5,reps:1,lap:0};
    else{s=Object.assign({},s);s.reps++;const late=Math.max(0,(now-(s.last||now))/DAY);
      if(r===1){s.lap++;s.s=Math.max(0.007,s.s*0.3);s.d=Math.min(10,s.d+1.2)}
      else{const f=(r===2?1.2:r===3?2.4:3.4)*(1+(10-s.d)*0.06)*(1+Math.min(late,s.s)/Math.max(s.s,1)*0.2);s.s=Math.max(s.s*f,r===2?0.5:1);s.d=Math.max(1,Math.min(10,s.d+(r===2?0.4:r===4?-0.6:-0.1)))}}
    s.last=now;s.due=now+s.s*DAY;return s},
  preview(s,r){let d;if(!s)d=FIRST[r];else if(r===1)d=Math.max(0.007,s.s*0.3);else d=Math.max(s.s*(r===2?1.2:r===3?2.4:3.4)*(1+(10-s.d)*0.06),r===2?0.5:1);return d},
  fmt(d){if(d<0.04)return 'в этой сессии';if(d<1)return Math.round(d*24)+' ч';if(d<30)return Math.round(d)+' д';return Math.round(d/30)+' мес'}
};

// ---------- звук ----------
let AC=null;const ksCache={};
function ctx(){if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AC=new C()}if(AC.state==='suspended')AC.resume();return AC}
function ksBuffer(f){const k=Math.round(f*10);if(ksCache[k])return ksCache[k];const a=ctx(),sr=a.sampleRate,len=Math.floor(sr*2.4),N=Math.max(2,Math.round(sr/f));
  const b=a.createBuffer(1,len,sr),y=b.getChannelData(0);for(let i=0;i<N;i++)y[i]=Math.random()*2-1;
  const damp=0.4986+Math.min(0.0012,f/400000);for(let i=N;i<len;i++)y[i]=damp*(y[i-N]+y[i-N-1<0?0:i-N-1]);
  let m=0;for(let i=0;i<len;i++)m=Math.max(m,Math.abs(y[i]));for(let i=0;i<len;i++)y[i]/=m||1;ksCache[k]=b;return b}
function pluck(f,when,o){o=o||{};const a=ctx();if(!a)return;const t=when||a.currentTime;const src=a.createBufferSource();src.buffer=ksBuffer(f);
  const g=a.createGain(),lp=a.createBiquadFilter();lp.type='lowpass';lp.frequency.value=o.soft?1800:3600;g.gain.setValueAtTime(o.vol??0.3,t);g.gain.exponentialRampToValueAtTime(0.0008,t+(o.dur||2.2));
  src.connect(lp);lp.connect(g);g.connect(a.destination);src.start(t);src.stop(t+(o.dur||2.2)+0.05)}
function click(when,accent){const a=ctx();if(!a)return;const t=when||a.currentTime,o=a.createOscillator(),g=a.createGain();o.frequency.value=accent?1500:1000;
  g.gain.setValueAtTime(accent?0.25:0.14,t);g.gain.exponentialRampToValueAtTime(0.0005,t+0.05);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+0.06)}
function chuck(when){const a=ctx();if(!a)return;const t=when||a.currentTime,len=Math.floor(a.sampleRate*0.06),b=a.createBuffer(1,len,a.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();f.type='bandpass';f.frequency.value=900;g.gain.value=0.5;
  s.buffer=b;s.connect(f);f.connect(g);g.connect(a.destination);s.start(t)}
function tone(f,dur){const a=ctx();if(!a)return()=>{};const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.value=f;
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.18,t+0.08);g.gain.setValueAtTime(0.18,t+dur-0.3);g.gain.linearRampToValueAtTime(0,t+dur);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+dur+0.02);
  return()=>{try{g.gain.cancelScheduledValues(a.currentTime);g.gain.setTargetAtTime(0,a.currentTime,0.03);o.stop(a.currentTime+0.15)}catch(e){}}}

// ---------- языки интерфейса ----------
const LANGS=[['ru','RU','Русский'],['en','EN','English'],['uk','UK','Українська']];
const DICT={
 'Вперёд':['Forward','Вперед'],'Сдвиг':['The shift','Зсув'],'Что остаётся':['What remains','Що лишається'],'Навыки':['Skills','Навички'],'Тренировка':['Practice','Тренування'],'Попытка':['Attempt','Спроба'],'Принцип':['Principle','Принцип'],'Граница':['Boundary','Межа'],
 'Что изменил ИИ и как теперь учиться: своя попытка до ответа, цена решения, пересказ через два дня.':['What AI changed and how to learn now: your own attempt before the answer, the cost of a solution, a retelling two days later.','Що змінив ШІ і як тепер вчитися: власна спроба до відповіді, ціна рішення, переказ за два дні.'],
 'AI-интервью':['AI interview','AI-інтервʼю'],'AI':['AI','AI'],'Этапы':['Stages','Етапи'],'Вопросы вслух':['Questions aloud','Питання вголос'],'Для AI-ролей':['For AI roles','Для AI-ролей'],
 'Applied AI, Agentic AI, GenAI: этапы отбора, задачи на код, кейсы с разбором и вопросы вслух.':['Applied AI, Agentic AI, GenAI: hiring stages, coding tasks, worked cases and questions aloud.','Applied AI, Agentic AI, GenAI: етапи відбору, задачі на код, кейси з розбором і питання вголос.'],
 'Руководитель':['Leadership','Керівник'],'Лидер':['Lead','Лідер'],'Симуляции':['Simulations','Симуляції'],'Проверка':['Check','Перевірка'],'Маркеры':['Markers','Маркери'],'Центр AI':['AI center','Центр AI'],'На чём основано':['Sources','Джерела'],'Знакомо':['Familiar','Знайомо'],'Пробую вслух':['Trying aloud','Пробую вголос'],'Проверено':['Checked','Перевірено'],'Применяю':['Using it','Застосовую'],
 'Держу разговор':['Holding a conversation','Тримаю розмову'],'Веду людей':['Leading people','Веду людей'],'Гашу конфликты':['Defusing conflict','Гашу конфлікти'],'Держусь с первыми лицами':['Working with executives','Тримаюся з першими особами'],'Меняю систему':['Changing the system','Змінюю систему'],
 'Разговоры, конфликты, первые лица и центр экспертизы по AI: практика вслух, симуляции с голосом, проверка.':['Conversations, conflict, executives and an AI center of excellence: practice aloud, voice simulations, checks.','Розмови, конфлікти, перші особи та центр експертизи з AI: практика вголос, симуляції з голосом, перевірка.'],
 'FDE':['FDE','FDE'],'Creatio':['Creatio','Creatio'],'Маршрут':['Route','Маршрут'],'Каркас':['Framework','Каркас'],'Кейс':['Case','Кейс'],'Калькулятор':['Calculator','Калькулятор'],'Шаблоны':['Templates','Шаблони'],'Пробую':['Trying','Пробую'],
 'Роль':['Role','Роль'],'Клиент':['Client','Клієнт'],'Агентные системы':['Agentic systems','Агентні системи'],'Внедрение':['Adoption','Впровадження'],'Метрики':['Metrics','Метрики'],'Creatio руками':['Creatio hands-on','Creatio руками'],'Агенты руками':['Agents hands-on','Агенти руками'],
 'Роль у клиента: найти процесс, собрать агента, внедрить практику, показать результат. Первая практика на Creatio.':['The client-side role: find the process, build the agent, roll out the practice, show the result. First practice on Creatio.','Роль у клієнта: знайти процес, зібрати агента, впровадити практику, показати результат. Перша практика на Creatio.'],
 'Развитие':['Growth','Розвиток'],'Ещё':['More','Ще'],'Паттерны из жизни':['Patterns from life','Патерни з життя'],'Паттерны':['Patterns','Патерни'],'Модули':['Modules','Модулі'],'Код':['Code','Код'],'Дизайн':['Design','Дизайн'],'Библиотека':['Library','Бібліотека'],'Настройка':['Setup','Налаштування'],
 'Системный дизайн':['System design','Системний дизайн'],'Языки':['Languages','Мови'],'Укулеле':['Ukulele','Укулеле'],
 'Задачи':['Problems','Задачі'],'Как проходить интервью':['How to interview','Як проходити інтервʼю'],'Каталог':['Catalog','Каталог'],'Кейсы':['Cases','Кейси'],'Угадай по коду':['Guess from code','Вгадай за кодом'],
 'Признаки':['Signs','Ознаки'],'Шпаргалка':['Cheat sheet','Шпаргалка'],'Узнай по признаку':['Spot the pattern','Впізнай за ознакою'],
 'Все колоды':['All decks','Усі колоди'],'Английский':['English','Англійська'],'Польский':['Polish','Польська'],'Путь':['Path','Шлях'],'Тюнер':['Tuner','Тюнер'],'Аккорды':['Chords','Акорди'],'Смена за минуту':['One-minute changes','Зміна за хвилину'],
 'Не начинал':['Not started','Не починав'],'Не открывал':['Not opened','Не відкривав'],'Слышал':['Heard','Чув'],'Пробовал':['Tried','Пробував'],'Применил':['Applied','Застосував'],'Объясню':['Can explain','Поясню'],'Решил':['Solved','Розвʼязав'],
 'Новое':['New','Нове'],'Видел':['Seen','Бачив'],'Учу':['Learning','Вчу'],'Помню':['Remember','Памʼятаю'],'Закреплено':['Solid','Закріплено'],'Знаю':['Know','Знаю'],'Играю':['Play','Граю'],'Ровно':['Steady','Рівно'],'Свободно':['Fluent','Вільно'],
 'Задачи интервью по паттернам: уточнить, найти идею, написать код с тестами, оценить сложность, объяснить.':['Interview problems by pattern: clarify, find the idea, code with tests, estimate complexity, explain.','Задачі інтервʼю за патернами: уточнити, знайти ідею, написати код із тестами, оцінити складність, пояснити.'],
 '32 механики за инструментами: ход процесса, код-признаки, кейсы с перетаскиванием, угадай по коду.':['32 mechanics behind the tools: process flow, code tells, drag-and-drop cases, guess from code.','32 механіки за інструментами: хід процесу, код-ознаки, кейси з перетягуванням, вгадай за кодом.'],
 'Английский B2–C1 и польский A1–A2: слова, идиомы, звуки на слух, повтор за диктором.':['English B2–C1 and Polish A1–A2: words, idioms, sounds by ear, shadowing.','Англійська B2–C1 і польська A1–A2: слова, ідіоми, звуки на слух, повтор за диктором.'],
 'Ре минор на GCEA: тюнер, пять уровней от новичка до мастера, аккорды, бои, переборы.':['D minor on GCEA: tuner, five levels from beginner to master, chords, strums, fingerpicking.','Ре мінор на GCEA: тюнер, пʼять рівнів від новачка до майстра, акорди, бої, перебори.']
};
const tr=s=>{if(S.lang==='ru'||s==null)return s;const d=DICT[s];return d?d[S.lang==='en'?0:1]:s};
const L=o=>typeof o==='string'?o:(o[S.lang]||o.ru);
function setLang(l){S.lang=l;save();document.documentElement.lang=l;route()}

// ---------- модули, порядок, включение ----------
const mods=[];
function register(m){mods.push(m)}
function active(){const ord=S.order||[];return mods.filter(m=>!S.off[m.id]).sort((a,b)=>{const i=ord.indexOf(a.id),j=ord.indexOf(b.id);return (i<0?99:i)-(j<0?99:j)})}
function levels(m){const sk=(m.skills&&m.skills())||[];const cnt=[0,0,0,0,0];sk.forEach(s=>cnt[Math.max(0,Math.min(4,s.lv|0))]++);return {sk,cnt}}
function pct(m){const {sk,cnt}=levels(m);return sk.length?Math.round(100*(cnt[3]+cnt[4]*1.0)/sk.length):0}
const ICON={home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>',more:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>'};
const BAR_MAX=4;
function nav(act,h){const A=active();const lbl=(full,short)=>'<span class="lf">'+esc(full)+'</span><span class="ls">'+esc(short||full)+'</span>';
  $('ctitle').textContent=L(TITLE);
  $('cnav').innerHTML='<a href="#" class="hm '+(!act&&!h?'on':'')+'">'+ICON.home+lbl(tr('Развитие'))+'</a>'+A.map((m,i)=>'<a href="'+esc(m.home)+'" class="md'+(i>=BAR_MAX?' ovf':'')+(m===act?' on':'')+'" style="--mc:'+esc(m.color)+'"><i></i>'+lbl(tr(m.title),tr(m.short||m.title))+'</a>').join('')+
  '<a href="#library" class="cx '+(h==='library'?'on':'')+'">'+tr('Библиотека')+'</a><a href="#setup" class="cx '+(h==='setup'?'on':'')+'">'+tr('Настройка')+'</a>'+
  '<button type="button" class="cmb" aria-expanded="false" aria-controls="cmore">'+ICON.more+lbl(tr('Ещё'))+'</button>'+
  '<span class="clang" role="group" aria-label="Language">'+LANGS.map(([k,s,n])=>'<button type="button" data-l="'+k+'" aria-pressed="'+(S.lang===k)+'" title="'+n+'">'+s+'</button>').join('')+'</span>';
  const more=$('cmore');more.innerHTML='<div class="cmp" role="dialog" aria-label="'+esc(tr('Ещё'))+'"><span class="cgrab" aria-hidden="true"></span>'+
    '<b class="ok0 mh">'+tr('Модули')+'</b>'+A.map(m=>'<a href="'+esc(m.home)+'" class="md'+(m===act?' on':'')+'" style="--mc:'+esc(m.color)+'"><i></i>'+esc(tr(m.title))+'</a>').join('')+
    '<a href="#library" class="cx '+(h==='library'?'on':'')+'">'+tr('Библиотека')+'<small>'+L({ru:'подключить или отключить модули',en:'add or remove modules',uk:'підключити чи вимкнути модулі'})+'</small></a>'+
    '<a href="#setup" class="cx '+(h==='setup'?'on':'')+'">'+tr('Настройка')+'<small>'+L({ru:'цели, увлечения, ритм дня',en:'goals, interests, daily rhythm',uk:'цілі, захоплення, ритм дня'})+'</small></a>'+
    '<b class="ok0 lh">'+L({ru:'Язык интерфейса',en:'Interface language',uk:'Мова інтерфейсу'})+'</b><span class="clang big" role="group" aria-label="Language">'+LANGS.map(([k,s,n])=>'<button type="button" data-l="'+k+'" aria-pressed="'+(S.lang===k)+'">'+n+'</button>').join('')+'</span></div>';
  more.hidden=true;
  const mb=$('cnav').querySelector('.cmb');const setMore=o=>{if(o)more.style.setProperty('--mr',Math.max(16,document.documentElement.clientWidth-mb.getBoundingClientRect().right)+'px');more.hidden=!o;mb.setAttribute('aria-expanded',o);document.documentElement.classList.toggle('morev',o)};setMore(false);
  mb.addEventListener('click',()=>setMore(more.hidden));
  more.addEventListener('click',e=>{if(e.target===more||e.target.closest('a'))setMore(false)});
  document.querySelectorAll('#cnav [data-l],#cmore [data-l]').forEach(b=>b.addEventListener('click',()=>setLang(b.dataset.l)));
  fitNav();
  const sub=act&&act.sub?act.sub:null;$('csub').hidden=!sub;
  if(sub){$('csub').innerHTML='<div class="wrap">'+sub.map(([t,href,f])=>'<a href="'+esc(href)+'" class="'+(f(h)?'on':'')+'">'+esc(tr(t))+'</a>').join('')+'</div>';const on=$('csub').querySelector('a.on'),w=$('csub').firstChild;if(on)w.scrollLeft=Math.max(0,on.offsetLeft-w.clientWidth/2+on.offsetWidth/2)}
  const n=$('cnote');if(n){n.hidden=!(act&&S.lang!=='ru');n.textContent=L({ru:'',en:'Lessons inside the modules are in Russian for now. The interface is translated; lesson translation is the next step.',uk:'Уроки всередині модулів поки російською. Інтерфейс перекладено, переклад уроків — наступний крок.'})}}
// Что не помещается в шапку, уходит в «Ещё»: сначала название, потом Библиотека и Настройка, потом модули с конца.
// На телефоне в нижней панели всегда BAR_MAX модулей (сами пункты там прячет CSS).
const PHONE=matchMedia('(max-width:760px)');
function fitNav(){const c=$('cnav'),w=c.parentNode,more=$('cmore');if(!c.firstChild)return;
  const md=[...c.querySelectorAll('.md')],cx=[...c.querySelectorAll('.cx')];let k=md.length;
  const set=(title,n,links)=>{k=n;w.classList.toggle('notitle',!title);w.classList.toggle('hasmore',!links);
    md.forEach((a,i)=>a.classList.toggle('fold',i>=n));cx.forEach(a=>a.classList.toggle('fold',!links))};
  const fits=()=>w.scrollWidth<=w.clientWidth;
  if(PHONE.matches)set(false,BAR_MAX,false);
  else{set(true,k,true);
    if(!fits())set(false,k,true);
    if(!fits())set(true,k,false);
    if(!fits())set(false,k,false);
    while(!fits()&&k>0)set(false,k-1,false)}
  more.querySelectorAll('.md').forEach((a,i)=>a.hidden=i<k);more.querySelector('.mh').hidden=k>=md.length;
  c.querySelector('.cmb').classList.toggle('on',[...c.querySelectorAll('.fold')].some(a=>a.classList.contains('on')))}
function closeMore(){$('cmore').hidden=true;document.documentElement.classList.remove('morev');document.querySelector('#cnav .cmb')?.setAttribute('aria-expanded','false')}
let navW=innerWidth;
addEventListener('resize',()=>{if(innerWidth===navW)return;navW=innerWidth;closeMore();fitNav()});
document.fonts?.addEventListener?.('loadingdone',fitNav);
let cur=null;
function route(){const h=decodeURIComponent(location.hash.slice(1));
  mods.forEach(m=>{try{m.hide&&m.hide()}catch(e){console.error(e)}});hush();stopHub();
  document.querySelectorAll('main>section').forEach(s=>s.hidden=true);
  const m=h&&h!=='setup'&&h!=='library'?mods.find(x=>{try{return x.match(h)}catch(e){return false}}):null;cur=m;nav(m,h);
  if(h==='setup'){$('hub').hidden=false;setup();document.title=tr('Настройка')+' · '+L(TITLE)}
  else if(h==='library'){$('hub').hidden=false;library();document.title=tr('Библиотека')+' · '+L(TITLE)}
  else if(!m){$('hub').hidden=false;hub();document.title=tr('Развитие')+' · '+L(TITLE)}
  else{let t='';try{t=m.show(h)||''}catch(e){console.error(e)}document.title=(t?t+' · ':'')+(t===m.title?'':tr(m.title)+' · ')+L(TITLE)}
  scrollTo(0,0)}
const TITLE={ru:'Тренажёр навыков',en:'Skills trainer',uk:'Тренажер навичок'};
function start(){S.goals=(S.goals||[]).filter(g=>g&&g.id).map(g=>Object.assign({},GOALS.find(x=>x.id===g.id)||{},g));document.documentElement.lang=S.lang;addEventListener('hashchange',route);addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('cmore').hidden)closeMore()});route()}

// ---------- цели, увлечения, ритм ----------
const GOALS=[
 {id:'g-fde',mod:'fde',ru:'Уверенно выйти в роль FDE и агентного разработчика',en:'Start confidently as an FDE and agentic developer',uk:'Упевнено вийти в роль FDE й агентного розробника'},
 {id:'g-mgr',mod:'mgr',ru:'Руководить уверенно и собрать центр AI',en:'Lead with confidence and build an AI center',uk:'Керувати впевнено й зібрати центр AI'},
 {id:'g-int',mod:'lc',ru:'Пройти собеседование: live coding вслух',en:'Pass a live coding interview, thinking aloud',uk:'Пройти співбесіду: live coding уголос'},
 {id:'g-sd',mod:'sd',ru:'Системный дизайн уровня senior',en:'Senior-level system design',uk:'Системний дизайн рівня senior'},
 {id:'g-en',mod:'lang',ru:'Английский C1 на рабочих встречах',en:'English C1 in work meetings',uk:'Англійська C1 на робочих зустрічах'},
 {id:'g-pl',mod:'lang',ru:'Польский A2 для жизни в Польше',en:'Polish A2 for life in Poland',uk:'Польська A2 для життя в Польщі'},
 {id:'g-uke',mod:'uke',ru:'Сыграть песню на укулеле целиком',en:'Play a whole song on the ukulele',uk:'Зіграти пісню на укулеле повністю'},
 {id:'g-react',mod:'react',ru:'React в дополнение к Angular',en:'React alongside Angular',uk:'React на додачу до Angular'},
 {id:'g-py',mod:'python',ru:'Современный Python: uv, pydantic, FastAPI',en:'Modern Python: uv, pydantic, FastAPI',uk:'Сучасний Python: uv, pydantic, FastAPI'},
 {id:'g-ai',mod:'ai',ru:'AI-инженерия: evals, RAG, MCP',en:'AI engineering: evals, RAG, MCP',uk:'AI-інженерія: evals, RAG, MCP'}
];
const HOBBIES=[['uke',{ru:'Музыка и укулеле',en:'Music and ukulele',uk:'Музика й укулеле'}],['lang',{ru:'Языки',en:'Languages',uk:'Мови'}],['sd',{ru:'Системы и архитектура',en:'Systems and architecture',uk:'Системи й архітектура'}],['lc',{ru:'Алгоритмы и задачи',en:'Algorithms and puzzles',uk:'Алгоритми й задачі'}],['ai',{ru:'AI-агенты',en:'AI agents',uk:'AI-агенти'}],['react',{ru:'Фронтенд: Angular и React',en:'Frontend: Angular and React',uk:'Фронтенд: Angular і React'}],['python',{ru:'Python',en:'Python',uk:'Python'}],['pg',{ru:'Базы данных',en:'Databases',uk:'Бази даних'}],['talk',{ru:'Выступать и объяснять',en:'Speaking and explaining',uk:'Виступати й пояснювати'}]];
const SLOTS=[['m',{ru:'Утро: память',en:'Morning: memory',uk:'Ранок: памʼять'},{ru:'карточки и новая идея',en:'cards and one new idea',uk:'картки й нова ідея'}],['d',{ru:'День: стройка',en:'Day: build',uk:'День: будова'},{ru:'задача или мини-проект',en:'a problem or mini-project',uk:'задача або міні-проєкт'}],['e',{ru:'Вечер: голос и руки',en:'Evening: voice and hands',uk:'Вечір: голос і руки'},{ru:'объяснить вслух, укулеле',en:'explain aloud, ukulele',uk:'пояснити вголос, укулеле'}]];
function goalPct(g){const m=mods.find(x=>x.id===g.mod);return m?pct(m):null}
function setup(){const root=$('hubbody');const sel=new Set(S.goals.map(g=>g.id));const hb=new Set(S.hobbies);const rh=S.rhythm;
  const card=(n,t,d)=>'<div class="gstep"><span class="un">'+n+'</span><div><h3>'+t+'</h3><p class="anal">'+d+'</p></div></div>';
  root.innerHTML='<h1>'+L({ru:'Настройка: цели и увлечения',en:'Setup: goals and interests',uk:'Налаштування: цілі й захоплення'})+'</h1><p class="lead">'+L({ru:'Две минуты. Всё можно поменять в любой момент, ничего не сгорает.',en:'Two minutes. Change anything at any time; nothing expires.',uk:'Дві хвилини. Усе можна змінити будь-коли, нічого не згорає.'})+'</p>'+
  '<h2 class="hh">'+L({ru:'Как это устроено',en:'How it works',uk:'Як це влаштовано'})+'</h2><div class="gsteps">'+
   card(1,L({ru:'Ядро',en:'The core',uk:'Ядро'}),L({ru:'Общие механики для всех модулей: ступени освоения, повторение, журнал, голос и звук.',en:'Shared mechanics for every module: mastery steps, spaced repetition, a log, voice and sound.',uk:'Спільні механіки для всіх модулів: щаблі опанування, повторення, журнал, голос і звук.'}))+
   card(2,L({ru:'Модули',en:'Modules',uk:'Модулі'}),L({ru:'Каждый модуль — своё направление. Подключай и отключай их в Библиотеке, меняй порядок на главной.',en:'Each module is one direction. Turn them on and off in the Library, reorder them on the main screen.',uk:'Кожен модуль — окремий напрям. Вмикай і вимикай їх у Бібліотеці, змінюй порядок на головній.'}))+
   card(3,L({ru:'Один шаг',en:'One step',uk:'Один крок'}),L({ru:'Главная всегда предлагает один маленький шаг. Не нужно решать, с чего начать.',en:'The main screen always offers one small step. No need to decide where to start.',uk:'Головна завжди пропонує один маленький крок. Не треба вирішувати, з чого почати.'}))+
   card(4,L({ru:'Без долгов',en:'No debt',uk:'Без боргів'}),L({ru:'Пять минут засчитываются. Пропуск не копится: завтра снова один шаг.',en:'Five minutes count. A missed day does not pile up: tomorrow is one step again.',uk:'Пʼять хвилин зараховуються. Пропуск не накопичується: завтра знову один крок.'}))+'</div>'+
  '<h2 class="hh">'+L({ru:'Цели',en:'Goals',uk:'Цілі'})+'</h2><p class="anal">'+L({ru:'Отметь, к чему идёшь. Прогресс цели считается по навыкам её модуля. Дата необязательна.',en:'Pick what you are working towards. Goal progress comes from its module\'s skills. The date is optional.',uk:'Познач, до чого йдеш. Прогрес цілі рахується за навичками її модуля. Дата необовʼязкова.'})+'</p>'+
  '<div class="glist">'+[...GOALS,...S.goals.filter(g=>g.custom)].map(g=>{const on=sel.has(g.id),cur=S.goals.find(x=>x.id===g.id),m=mods.find(x=>x.id===g.mod);
    return '<label class="gopt'+(on?' on':'')+'" style="--mc:'+esc(m?m.color:'#8a8f98')+'"><input type="checkbox" data-g="'+esc(g.id)+'" '+(on?'checked':'')+'><span><b>'+esc(L(g))+'</b><em>'+esc(m?tr(m.title):(g.custom?L({ru:'своя цель',en:'your own goal',uk:'власна ціль'}):L({ru:'модуль в плане',en:'module planned',uk:'модуль у плані'})))+'</em></span><input type="date" class="inp gdate" data-gd="'+esc(g.id)+'" value="'+esc(cur&&cur.by||'')+'" aria-label="'+L({ru:'Срок',en:'By date',uk:'Термін'})+'"></label>'}).join('')+'</div>'+
  '<div class="gadd"><input id="gnew" class="inp" placeholder="'+L({ru:'Своя цель, например: выступить на митапе',en:'Your own goal, e.g. give a meetup talk',uk:'Власна ціль, наприклад: виступити на мітапі'})+'"><select id="gmod" class="inp">'+mods.map(m=>'<option value="'+m.id+'">'+esc(tr(m.title))+'</option>').join('')+'<option value="">'+L({ru:'без модуля',en:'no module',uk:'без модуля'})+'</option></select><button type="button" class="sec" id="gaddb">'+L({ru:'Добавить',en:'Add',uk:'Додати'})+'</button></div>'+
  '<h2 class="hh">'+L({ru:'Увлечения',en:'Interests',uk:'Захоплення'})+'</h2><p class="anal">'+L({ru:'Что тебе интересно само по себе. Библиотека поднимет подходящие модули наверх.',en:'What you enjoy for its own sake. The Library will put matching modules first.',uk:'Що тобі цікаво саме по собі. Бібліотека підніме відповідні модулі вгору.'})+'</p><div class="hobs">'+HOBBIES.map(([k,n])=>'<button type="button" class="tg" data-h="'+k+'" aria-pressed="'+hb.has(k)+'">'+esc(L(n))+'</button>').join('')+'</div>'+
  '<h2 class="hh">'+L({ru:'Ритм дня',en:'Daily rhythm',uk:'Ритм дня'})+'</h2><p class="anal">'+L({ru:'Когда удобно заниматься. Это ориентир для «одного шага», а не будильник.',en:'When practice suits you. It guides the "one step"; it is not an alarm.',uk:'Коли зручно займатися. Це орієнтир для «одного кроку», а не будильник.'})+'</p><div class="slots">'+SLOTS.map(([k,n,d])=>'<label class="gopt'+(rh.slots.includes(k)?' on':'')+'"><input type="checkbox" data-s="'+k+'" '+(rh.slots.includes(k)?'checked':'')+'><span><b>'+esc(L(n))+'</b><em>'+esc(L(d))+'</em></span></label>').join('')+'</div>'+
  '<div class="ctl"><span class="ctll">'+L({ru:'Обычная сессия:',en:'Usual session:',uk:'Звичайна сесія:'})+'</span>'+[5,10,15].map(x=>'<button type="button" data-min="'+x+'" class="'+(rh.min===x?'main':'')+'">'+x+' '+L({ru:'мин',en:'min',uk:'хв'})+'</button>').join('')+'</div>'+
  '<h2 class="hh">'+L({ru:'Язык интерфейса',en:'Interface language',uk:'Мова інтерфейсу'})+'</h2><div class="ctl">'+LANGS.map(([k,,n])=>'<button type="button" data-l2="'+k+'" class="'+(S.lang===k?'main':'')+'">'+n+'</button>').join('')+'</div>'+
  '<div class="ctl" style="margin-top:24px"><a class="go1" href="#" id="gdone" style="--mc:#34413A">'+L({ru:'Готово, к развитию',en:'Done, to Growth',uk:'Готово, до розвитку'})+'</a></div>';
  const keep=()=>{S.setup=true;save()};
  root.querySelectorAll('[data-g]').forEach(i=>i.addEventListener('change',()=>{const g=[...GOALS,...S.goals].find(x=>x.id===i.dataset.g);if(i.checked){if(!S.goals.find(x=>x.id===g.id))S.goals.push({id:g.id,mod:g.mod,ru:g.ru,en:g.en,uk:g.uk,by:'',custom:g.custom})}else S.goals=S.goals.filter(x=>x.id!==g.id||x.custom&&false);
    if(!i.checked&&g.custom)S.goals=S.goals.filter(x=>x.id!==g.id);i.closest('.gopt').classList.toggle('on',i.checked);keep()}));
  root.querySelectorAll('[data-gd]').forEach(i=>i.addEventListener('change',()=>{const g=S.goals.find(x=>x.id===i.dataset.gd);if(g){g.by=i.value;keep()}else{const b=root.querySelector('[data-g="'+i.dataset.gd+'"]');b.checked=true;b.dispatchEvent(new Event('change'));const g2=S.goals.find(x=>x.id===i.dataset.gd);if(g2){g2.by=i.value;keep()}}}));
  $('gaddb').addEventListener('click',()=>{const v=$('gnew').value.trim();if(!v)return;S.goals.push({id:'c'+Date.now().toString(36),mod:$('gmod').value,ru:v,en:v,uk:v,by:'',custom:true});keep();setup()});
  root.querySelectorAll('[data-h]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.h;S.hobbies=S.hobbies.includes(k)?S.hobbies.filter(x=>x!==k):[...S.hobbies,k];b.setAttribute('aria-pressed',S.hobbies.includes(k));keep()}));
  root.querySelectorAll('[data-s]').forEach(i=>i.addEventListener('change',()=>{const k=i.dataset.s;rh.slots=i.checked?[...new Set([...rh.slots,k])]:rh.slots.filter(x=>x!==k);i.closest('.gopt').classList.toggle('on',i.checked);keep()}));
  root.querySelectorAll('[data-min]').forEach(b=>b.addEventListener('click',()=>{rh.min=+b.dataset.min;keep();root.querySelectorAll('[data-min]').forEach(x=>x.classList.toggle('main',x===b))}));
  root.querySelectorAll('[data-l2]').forEach(b=>b.addEventListener('click',()=>{keep();setLang(b.dataset.l2)}));
  $('gdone').addEventListener('click',keep)}

// ---------- библиотека модулей ----------
const PLANNED=[
 {id:'react',color:'#2b7bb9',n:{ru:'React через Angular',en:'React through Angular',uk:'React через Angular'},d:{ru:'Знакомые идеи Angular и их пары в React: сигналы и хуки, DI и контекст, RxJS и серверное состояние. Карточки соответствий и маленькие компоненты.',en:'Angular ideas you know and their React pairs: signals and hooks, DI and context, RxJS and server state. Mapping cards and small components.',uk:'Знайомі ідеї Angular і їхні пари в React: сигнали й хуки, DI і контекст, RxJS і серверний стан. Картки відповідностей і маленькі компоненти.'},proj:{ru:'пульт узлов на React поверх talos',en:'a node dashboard in React on top of talos',uk:'пульт вузлів на React поверх talos'},mech:['lv','srs','one','log']},
 {id:'python',color:'#3b6e9e',n:{ru:'Современный Python',en:'Modern Python',uk:'Сучасний Python'},d:{ru:'uv, ruff, типы, pydantic, FastAPI, async. Задачи live coding на Python и разбор идиом.',en:'uv, ruff, typing, pydantic, FastAPI, async. Live coding in Python and idiom reviews.',uk:'uv, ruff, типи, pydantic, FastAPI, async. Задачі live coding на Python і розбір ідіом.'},proj:{ru:'LLM-шлюз на atlas',en:'an LLM gateway on atlas',uk:'LLM-шлюз на atlas'},mech:['lv','srs','one','log']},
 {id:'pg',color:'#336791',n:{ru:'Postgres вглубь',en:'Postgres in depth',uk:'Postgres углиб'},d:{ru:'Индексы и планы запросов, транзакции и блокировки, pgvector. Читать EXPLAIN так же легко, как код.',en:'Indexes and query plans, transactions and locks, pgvector. Read EXPLAIN as easily as code.',uk:'Індекси й плани запитів, транзакції й блокування, pgvector. Читати EXPLAIN так само легко, як код.'},proj:{ru:'поиск по agent-wiki на pgvector и MCP',en:'agent-wiki search on pgvector and MCP',uk:'пошук по agent-wiki на pgvector і MCP'},mech:['lv','srs','one','log']},
 {id:'ai',color:'#7a4fb3',n:{ru:'AI-инженерия и LLMOps',en:'AI engineering and LLMOps',uk:'AI-інженерія й LLMOps'},d:{ru:'Контекст, обвязка агента, evals, трассировка, MCP и A2A. Как понять, что агент стал лучше, а не просто другим.',en:'Context, agent harness, evals, tracing, MCP and A2A. How to tell an agent got better, not just different.',uk:'Контекст, обвʼязка агента, evals, трасування, MCP і A2A. Як зрозуміти, що агент став кращим, а не просто іншим.'},proj:{ru:'evals для ревьюеров argo',en:'evals for argo reviewers',uk:'evals для ревʼюерів argo'},mech:['lv','one','log']},
 {id:'talk',color:'#b07a2a',n:{ru:'Интервью и soft skills',en:'Interviews and soft skills',uk:'Інтервʼю і soft skills'},d:{ru:'Истории по STAR, рассказ о проекте за 2 минуты, вопросы интервьюеру. Говоришь вслух, диктовка проверяет, что тебя поняли.',en:'STAR stories, a 2-minute project pitch, questions for the interviewer. You speak aloud; dictation checks you were understood.',uk:'Історії за STAR, розповідь про проєкт за 2 хвилини, питання інтервʼюеру. Говориш уголос, диктування перевіряє, що тебе зрозуміли.'},proj:{ru:'5 историй о своей системе argo',en:'5 stories about your argo system',uk:'5 історій про свою систему argo'},mech:['lv','voice','one','log']},
 {id:'adr',color:'#4a5a6a',n:{ru:'Архитектура своей системы',en:'Your own system\'s architecture',uk:'Архітектура своєї системи'},d:{ru:'ADR, схемы C4, решения и их цена на примере argo: аренда задач, land по классам, promote next→main.',en:'ADRs, C4 diagrams, decisions and their cost, using argo: task leases, land by class, promote next→main.',uk:'ADR, схеми C4, рішення та їхня ціна на прикладі argo: оренда задач, land за класами, promote next→main.'},proj:{ru:'ADR-журнал argo',en:'an argo ADR log',uk:'ADR-журнал argo'},mech:['lv','one','log']}
];
const MECHN={lv:{ru:'ступени',en:'levels',uk:'щаблі'},srs:{ru:'повторение',en:'repetition',uk:'повторення'},one:{ru:'один шаг',en:'one step',uk:'один крок'},log:{ru:'журнал',en:'log',uk:'журнал'},voice:{ru:'голос',en:'voice',uk:'голос'},sound:{ru:'звук',en:'sound',uk:'звук'}};
const INST={fwd:['lv','one','log'],lc:['lv','one','log'],sd:['lv','one','log'],lang:['lv','srs','voice','one','log'],uke:['lv','sound','one','log'],cue:['lv','srs','one','log'],aiv:['lv','srs','one','log'],mgr:['lv','srs','voice','one','log'],fde:['lv','srs','one','log']};
let libTab='all';
function library(){const root=$('hubbody');const hb=new Set(S.hobbies),gm=new Set(S.goals.map(g=>g.mod));
  const rec=id=>hb.has(id)||gm.has(id);
  const inst=mods.map(m=>({id:m.id,color:m.color,inst:true,n:tr(m.title),d:tr(m.about),mech:INST[m.id]||['lv','one','log'],on:!S.off[m.id],m}));
  const plan=PLANNED.map(p=>({...p,n:L(p.n),d:L(p.d),proj:L(p.proj),want:!!S.want[p.id]}));
  let list=[...inst,...plan];if(libTab==='on')list=inst;if(libTab==='plan')list=plan;
  list.sort((a,b)=>(rec(b.id)-rec(a.id)));
  root.innerHTML='<h1>'+tr('Библиотека')+'</h1><p class="lead">'+L({ru:'Модули, которые подключаются к ядру. Подключённые работают сейчас, остальные собраны из твоих целей и карты навыков: перед сборкой каждого будет исследование «что работает».',en:'Modules that plug into the core. Installed ones work now; the rest come from your goals and skills map: each starts with research into what works.',uk:'Модулі, що підключаються до ядра. Підключені працюють зараз, решта зібрані з твоїх цілей і карти навичок: перед збиранням кожного буде дослідження «що працює».'})+'</p>'+
  '<div class="ltabs">'+[['all',{ru:'Все',en:'All',uk:'Усі'}],['on',{ru:'Подключены',en:'Installed',uk:'Підключені'}],['plan',{ru:'В плане',en:'Planned',uk:'У плані'}]].map(([k,t])=>'<a href="#library" data-t="'+k+'" class="'+(libTab===k?'on':'')+'">'+L(t)+'</a>').join('')+'</div>'+
  '<div class="libg">'+list.map(x=>'<div class="lib'+(x.inst?' inst':'')+(x.inst&&!x.on?' offm':'')+'" style="--mc:'+esc(x.color)+'"><div class="libh"><span class="hm1"><i></i>'+(x.inst?(x.on?L({ru:'Модуль',en:'Module',uk:'Модуль'}):L({ru:'Выключен',en:'Turned off',uk:'Вимкнено'})):L({ru:'В плане',en:'Planned',uk:'У плані'}))+'</span>'+(rec(x.id)?'<span class="rec">'+L({ru:'под твои цели',en:'fits your goals',uk:'під твої цілі'})+'</span>':'')+'</div><h3>'+esc(x.n)+'</h3><p>'+esc(x.d)+'</p>'+
    (x.proj?'<p class="lproj"><b>'+L({ru:'Мини-проект',en:'Mini-project',uk:'Міні-проєкт'})+':</b> '+esc(x.proj)+'</p>':'')+
    '<div class="chips">'+x.mech.map(k=>'<span class="chip">'+esc(L(MECHN[k]))+'</span>').join('')+'</div>'+
    (x.inst?'<div class="libf">'+bar(levels(x.m).cnt,x.color,(x.m.lv||LV).slice(1).map(tr))+'<label class="tgl"><input type="checkbox" data-on="'+x.id+'" '+(x.on?'checked':'')+'> '+L({ru:'подключён',en:'installed',uk:'підключено'})+'</label>'+(x.on?'<a class="sec" href="'+esc(x.m.home)+'">'+L({ru:'Открыть',en:'Open',uk:'Відкрити'})+'</a>':'')+'</div>'
      :'<div class="libf"><button type="button" class="sec" data-w="'+x.id+'" aria-pressed="'+x.want+'">'+(x.want?'✓ '+L({ru:'Хочу, в очереди',en:'Wanted, queued',uk:'Хочу, у черзі'}):L({ru:'Хочу этот модуль',en:'I want this module',uk:'Хочу цей модуль'}))+'</button></div>')+'</div>').join('')+'</div>'+
  '<details class="box harch"><summary><b>'+L({ru:'Как подключить свой модуль',en:'How to plug in your own module',uk:'Як підключити свій модуль'})+'</b></summary>'+arch()+'</details>';
  root.querySelectorAll('[data-t]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();libTab=a.dataset.t;library()}));
  root.querySelectorAll('[data-on]').forEach(i=>i.addEventListener('change',()=>{if(!i.checked&&active().length<=1){i.checked=true;return}S.off[i.dataset.on]=i.checked?0:1;save();nav(null,'library');library()}));
  root.querySelectorAll('[data-w]').forEach(b=>b.addEventListener('click',()=>{S.want[b.dataset.w]=S.want[b.dataset.w]?0:1;save();library()}))}

// ---------- главная: карта развития ----------
let hubAnim=0,hubRO=null;
function stopHub(){cancelAnimationFrame(hubAnim);hubAnim=0;if(hubRO){hubRO.disconnect();hubRO=null}}
const SHARED=[[{ru:'Уровни освоения',en:'Mastery levels',uk:'Рівні опанування'},{ru:'четыре ступени у каждого навыка, общие для всех модулей',en:'four steps for every skill, shared by all modules',uk:'чотири щаблі в кожної навички, спільні для всіх модулів'}],[{ru:'Интервальное повторение',en:'Spaced repetition',uk:'Інтервальне повторення'},{ru:'вспоминать тогда, когда начинаешь забывать',en:'recall right when you start to forget',uk:'згадувати тоді, коли починаєш забувати'}],[{ru:'Один шаг',en:'One step',uk:'Один крок'},{ru:'ядро само предлагает следующий маленький шаг',en:'the core suggests the next small step',uk:'ядро саме пропонує наступний маленький крок'}],[{ru:'Журнал практики',en:'Practice log',uk:'Журнал практики'},{ru:'какие дни и чем занимался, без серий и штрафов',en:'which days and what you practised, no streaks or penalties',uk:'які дні й чим займався, без серій і штрафів'}],[{ru:'Голос и звук',en:'Voice and sound',uk:'Голос і звук'},{ru:'озвучка, диктовка, синтез струны и метроном',en:'speech, dictation, string synth and metronome',uk:'озвучення, диктування, синтез струни й метроном'}]];
function sig(v,col){return '<span class="sig" data-lv="'+(v|0)+'"'+(col?' style="--lc:'+esc(col)+'"':'')+' aria-hidden="true"><i></i><i></i><i></i><i></i></span>'}
function ladder(c4,names,col){return '<div class="lad" style="--lc:'+esc(col)+';grid-template-columns:repeat('+c4.length+',minmax(0,1fr))" role="img" aria-label="'+esc(names.map((n,i)=>n+' '+c4[i]).join(', '))+'">'+c4.map((n,i)=>'<div class="lst'+(n?' on':'')+'" data-k="'+(i+1)+'"><b>'+n+'</b><i></i><span>'+esc(names[i])+'</span></div>').join('')+'</div>'}
function bar(cnt,col,names){return ladder(cnt.slice(1),names||LV.slice(1).map(tr),col)}
function pickStep(){const now=Date.now(),goalMods=new Set(S.goals.map(g=>g.mod));const c=active().map(m=>{let n=null;try{n=m.next&&m.next()}catch(e){}return n?{m,n,score:(Number(n.urgent)||0)*1e13+(goalMods.has(m.id)?864e5:0)+(now-(S.last[m.id]||0))}:null}).filter(Boolean);
  c.sort((a,b)=>b.score-a.score);return c}
function hub(){const root=$('hubbody');const A=active();const LL=A.map(m=>({m,...levels(m)}));const steps=pickStep();const one=steps[0];
  const lab=m=>(m.lv||LV).map(tr);const rows=Math.max(1,Math.ceil(A.length/2));
  root.innerHTML=(!S.setup?'<a class="snudge" href="#setup"><b>'+L({ru:'Настрой цели и увлечения за две минуты',en:'Set your goals and interests in two minutes',uk:'Налаштуй цілі й захоплення за дві хвилини'})+'</b><span>'+L({ru:'Тогда «один шаг» будет ближе к тому, что важно тебе. →',en:'Then the "one step" will follow what matters to you. →',uk:'Тоді «один крок» буде ближчим до того, що важливо тобі. →'})+'</span></a>':'')+
  '<div class="htop"><div><h1>'+tr('Развитие')+'</h1><p class="lead">'+L({ru:'Ядро держит общие механики практики. К нему подключены модули: каждый решает свою задачу, но уровни, повторение, журнал и звук у всех общие. Здесь видно, как растёт каждый навык.',en:'The core holds the shared practice mechanics. Modules plug into it: each has its own job, but levels, repetition, the log and sound are shared. Here you see how every skill grows.',uk:'Ядро тримає спільні механіки практики. До нього підключені модулі: кожен має своє завдання, але рівні, повторення, журнал і звук спільні. Тут видно, як росте кожна навичка.'})+'</p></div>'+
  (one?'<div class="one" style="--mc:'+esc(one.m.color)+'"><span class="ok0">'+L({ru:'Сейчас: один шаг',en:'Now: one step',uk:'Зараз: один крок'})+'</span><h2>'+esc(L(one.n.t))+'</h2><p>'+esc(L(one.n.why||''))+'</p><a class="go1" href="'+esc(one.n.href)+'">'+L({ru:'Начать',en:'Start',uk:'Почати'})+'</a>'+
    (steps.length>1?'<div class="alt1">'+L({ru:'или:',en:'or:',uk:'або:'})+' '+steps.slice(1).map(s=>'<a href="'+esc(s.n.href)+'" style="--mc:'+esc(s.m.color)+'"><i></i>'+esc(L(s.n.t))+'</a>').join('')+'</div>':'')+'</div>':'')+'</div>'+
  (S.goals.length?'<h2 class="hh">'+L({ru:'Твои цели',en:'Your goals',uk:'Твої цілі'})+'</h2><div class="goals">'+S.goals.map(g=>{const m=mods.find(x=>x.id===g.mod),p=goalPct(g);
    return '<a class="goal" href="'+(m?esc(m.home):'#library')+'" style="--mc:'+esc(m?m.color:'#8a8f98')+'"><b>'+esc(L(g))+'</b><span>'+(m?esc(tr(m.title)):L({ru:'модуль в плане',en:'module planned',uk:'модуль у плані'}))+(g.by?' · '+L({ru:'к ',en:'by ',uk:'до '})+esc(new Date(g.by).toLocaleDateString(S.lang==='uk'?'uk-UA':S.lang==='en'?'en-GB':'ru-RU',{day:'numeric',month:'long'})):'')+'</span>'+(p==null?'':'<div class="gbar"><i style="width:'+p+'%"></i></div><em>'+p+'%</em>')+'</a>'}).join('')+'<a class="goal add" href="#setup">+ '+L({ru:'цель',en:'goal',uk:'ціль'})+'</a></div>':'')+
  '<div class="hmap" id="hmap" style="grid-template-rows:repeat('+rows+',auto)"><svg id="hsvg" aria-hidden="true"></svg>'+
    '<div class="hcore" id="hcore" style="grid-row:1/'+(rows+1)+'"><span class="ok0">'+L({ru:'Ядро',en:'Core',uk:'Ядро'})+'</span><h2>'+L({ru:'Общие механики',en:'Shared mechanics',uk:'Спільні механіки'})+'</h2><button type="button" class="hcmore" aria-expanded="false" onclick="const c=this.parentNode,o=c.classList.toggle(\'open\');this.setAttribute(\'aria-expanded\',o)">'+L({ru:'Что внутри',en:'What is inside',uk:'Що всередині'})+' · '+SHARED.length+'</button><ul>'+SHARED.map(([t,d])=>'<li><b>'+L(t)+'</b><span>'+L(d)+'</span></li>').join('')+'</ul></div>'+
    LL.map(({m,sk,cnt},i)=>'<div class="hmod" data-m="'+esc(m.id)+'" style="--mc:'+esc(m.color)+';grid-column:'+(i%2?3:1)+';grid-row:'+(Math.floor(i/2)+1)+'"><span class="hm1"><i></i>'+L({ru:'Модуль',en:'Module',uk:'Модуль'})+'</span>'+
      '<button type="button" class="hdrag" aria-label="'+L({ru:'Переместить модуль: перетащи или нажимай стрелки',en:'Move module: drag or use arrow keys',uk:'Перемістити модуль: перетягни або тисни стрілки'})+'" title="'+L({ru:'Перетащи, чтобы поменять место',en:'Drag to reorder',uk:'Перетягни, щоб змінити місце'})+'">⠿</button>'+
      '<h3><a class="hmlink" href="'+esc(m.home)+'">'+esc(tr(m.title))+'</a></h3><p>'+esc(tr(m.about)||'')+'</p>'+bar(cnt,m.color,lab(m).slice(1))+
      '<div class="hcnt"><span>'+L({ru:'не начато: ',en:'not started: ',uk:'не розпочато: '})+'<b>'+cnt[0]+'</b></span><span class="of">'+L({ru:'всего ',en:'total ',uk:'усього '})+sk.length+'</span></div></div>').join('')+'</div>'+
  '<p class="anal hdrhint">'+L({ru:'Модули можно переставлять: потяни за ⠿. Подключить новые или отключить лишние — в ',en:'Reorder modules by dragging ⠿. Add or remove modules in the ',uk:'Модулі можна переставляти: потягни за ⠿. Підключити нові чи вимкнути зайві — у '})+'<a href="#library">'+tr('Библиотека').toLowerCase()+'</a>.</p>'+
  '<h2 class="hh">'+L({ru:'Как растут навыки',en:'How skills grow',uk:'Як ростуть навички'})+'</h2><p class="anal">'+L({ru:'Каждая строка — группа навыков модуля. В столбцах — сколько навыков стоит на каждой ступени, от «слышал» до «могу объяснить». Чем выше ступенька в заголовке, тем глубже освоено.',en:'Each row is a skill group of a module. Columns show how many skills sit on each step, from heard to can explain. The taller the step in the header, the deeper.',uk:'Кожен рядок — група навичок модуля. У стовпцях — скільки навичок стоїть на кожному щаблі, від «чув» до «можу пояснити». Що вищий щабель у заголовку, то глибше опановано.'})+'</p>'+
  '<div class="hgrid">'+LL.map(({m,sk})=>{const g={};sk.forEach(s=>{(g[s.g]=g[s.g]||[0,0,0,0,0])[Math.max(0,Math.min(4,s.lv|0))]++});
    const wide=matchMedia('(min-width:761px)').matches;return '<details class="hg" style="--mc:'+esc(m.color)+'"'+(wide?' open':'')+'><summary><h3><i></i>'+(wide?'<a href="'+esc(m.home)+'">'+esc(tr(m.title))+'</a>':esc(tr(m.title)))+'</h3><span class="hgsum">'+L({ru:'начато ',en:'started ',uk:'розпочато '})+(sk.length-(sk.filter(x=>!(x.lv|0)).length))+' / '+sk.length+'</span></summary><div class="hgb">'+
      '<div class="hrow hhead"><span></span>'+[1,2,3,4].map(k=>'<span role="img" aria-label="'+esc(lab(m)[k])+'" title="'+esc(lab(m)[k])+'">'+sig(k)+'</span>').join('')+'<em>'+L({ru:'всего',en:'total',uk:'усього'})+'</em></div>'+
      Object.entries(g).map(([n,c])=>'<div class="hrow"><span>'+esc(n)+'</span>'+[1,2,3,4].map(k=>'<span class="hc'+(c[k]?' on':'')+'" data-k="'+k+'">'+(c[k]||'·')+'</span>').join('')+'<em>'+c.reduce((a,b)=>a+b,0)+'</em></div>').join('')+'</div></details>'}).join('')+'</div>'+
  '<h2 class="hh">'+L({ru:'Практика за четыре недели',en:'Practice over four weeks',uk:'Практика за чотири тижні'})+'</h2><p class="anal">'+L({ru:'Точка — день, цвет — модуль, которым занимался. Пропуски ничего не сжигают: серий и штрафов нет, важен общий объём.',en:'A dot is a day, its colour the module you practised. Gaps burn nothing: no streaks or penalties, the total is what counts.',uk:'Крапка — день, колір — модуль, яким займався. Пропуски нічого не спалюють: серій і штрафів немає, важливий загальний обсяг.'})+'</p>'+cal()+
  '<details class="box harch"><summary><b>'+L({ru:'Как устроено: ядро и модули',en:'How it is built: core and modules',uk:'Як влаштовано: ядро й модулі'})+'</b></summary>'+arch()+'</details>';
  draw();wireDrag()}
function cal(){const out=[];const loc=S.lang==='uk'?'uk-UA':S.lang==='en'?'en-GB':'ru-RU';const t0=new Date();t0.setHours(12,0,0,0);const dow=(t0.getDay()+6)%7;const start=new Date(t0.getTime()-(21+dow)*DAY);
  let total=0;const A=active();for(let w=0;w<4;w++){for(let d=0;d<7;d++){const t=new Date(start.getTime()+(w*7+d)*DAY),k=dayKey(t),rec=S.days[k]||{},fut=t>t0;
    const ms=A.filter(m=>rec[m.id]);if(ms.length)total++;
    out.push('<div class="cd'+(fut?' fut':'')+(k===dayKey(Date.now())?' now':'')+'" title="'+esc(t.toLocaleDateString(loc,{day:'numeric',month:'long'}))+(ms.length?': '+esc(ms.map(m=>tr(m.title)).join(', ')):'')+'"><span>'+t.getDate()+'</span><div>'+ms.map(m=>'<i style="--mc:'+esc(m.color)+'"></i>').join('')+'</div></div>')}}
  const wd=[...Array(7)].map((_,i)=>new Date(2026,0,5+i).toLocaleDateString(loc,{weekday:'short'}));
  return '<div class="cal"><div class="cdw">'+wd.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div><div class="cdg">'+out.join('')+'</div><div class="clg">'+A.map(m=>'<span style="--mc:'+esc(m.color)+'"><i></i>'+esc(tr(m.title))+'</span>').join('')+'<span class="of">'+L({ru:'дней с практикой: ',en:'days with practice: ',uk:'днів із практикою: '})+total+'</span></div></div>'}
function arch(){return '<div class="two" style="margin-top:12px"><div><h3>'+L({ru:'Ядро даёт',en:'The core gives',uk:'Ядро дає'})+'</h3><ul>'+SHARED.map(([t,d])=>'<li><b>'+L(t)+'</b>: '+L(d)+'.</li>').join('')+'<li><b>'+L({ru:'Маршруты и меню',en:'Routes and menu',uk:'Маршрути й меню'})+'</b>: '+L({ru:'модуль говорит, какие адреса его, ядро показывает нужный экран.',en:'a module says which addresses are its own, the core shows the right screen.',uk:'модуль каже, які адреси його, ядро показує потрібний екран.'})+'</li></ul></div>'+
  '<div><h3>'+L({ru:'Модуль даёт',en:'A module gives',uk:'Модуль дає'})+'</h3><ul><li>'+L({ru:'Свои экраны: show и hide.',en:'Its screens: show and hide.',uk:'Свої екрани: show і hide.'})+'</li><li>'+L({ru:'Список навыков с группой и ступенью 0–4: из него строится карта развития.',en:'A list of skills with group and step 0–4: the growth map is built from it.',uk:'Список навичок із групою та щаблем 0–4: з нього будується карта розвитку.'})+'</li><li>'+L({ru:'Следующий шаг: что полезно сделать сейчас и почему.',en:'The next step: what is useful now and why.',uk:'Наступний крок: що корисно зробити зараз і чому.'})+'</li><li>'+L({ru:'Названия ступеней, если общие не подходят.',en:'Its own step names if the shared ones do not fit.',uk:'Назви щаблів, якщо спільні не підходять.'})+'</li></ul></div></div>'+
  '<pre class="code"><span>CORE.register({</span><span>  id: "uke", title: "Укулеле", color: "#9a6b2f", home: "#uke",</span><span>  lv: ["—", "Знаю", "Играю", "Ровно", "Свободно"],</span><span>  match: h =&gt; h.startsWith("uke"),</span><span>  show: h =&gt; render(h),  hide: () =&gt; stopAudio(),</span><span>  skills: () =&gt; chords.map(c =&gt; ({ id: c.id, n: c.name, g: "Аккорды", lv: level(c) })),</span><span>  next: () =&gt; ({ t: "Смена Dm → F за минуту", why: "лучший результат 18, цель 30", href: "#uke-change" })</span><span>});</span></pre>'}
function draw(){const map=$('hmap'),svg=$('hsvg');if(!map)return;
  const lay=()=>{const r=map.getBoundingClientRect(),core=$('hcore').getBoundingClientRect(),cx=core.left+core.width/2-r.left,cy=core.top+core.height/2-r.top;
    svg.setAttribute('viewBox','0 0 '+r.width+' '+r.height);
    const narrow=r.width<760;
    svg.innerHTML=[...map.querySelectorAll('.hmod')].map((el,i)=>{const b=el.getBoundingClientRect(),mc=el.style.getPropertyValue('--mc');let d;
      if(narrow){const x=b.left-r.left,y=b.top+b.height/2-r.top,sx=core.left-r.left,sy=core.top+core.height/2-r.top;d='M'+x+','+y+' C'+(x-20)+','+y+' '+(sx-20)+','+sy+' '+sx+','+sy}
      else{const left=b.left+b.width/2<cx,x=left?b.right-r.left:b.left-r.left,y=b.top+b.height/2-r.top,sx=left?core.left-r.left:core.right-r.left,sy=Math.max(core.top-r.top+24,Math.min(core.bottom-r.top-24,y)),dx=(sx-x)*0.55;
        d='M'+x+','+y+' C'+(x+dx)+','+y+' '+(sx-dx)+','+sy+' '+sx+','+sy}
      return '<path class="harc" id="ha'+i+'" d="'+d+'" style="--mc:'+mc+'"/>'}).join('')+'<circle id="hdot" r="6" class="hdot" cx="-20" cy="-20"/>'};
  lay();hubRO=new ResizeObserver(lay);hubRO.observe(map);
  if(RM)return;let i=0,t0=0;const D=2600,P=1400,n=map.querySelectorAll('.hmod').length;if(!n)return;
  const step=ts=>{if(!t0)t0=ts;const el=$('ha'+i),dot=$('hdot');if(!el||!dot){hubAnim=requestAnimationFrame(step);return}const e=ts-t0;
    if(e<D){const Lg=el.getTotalLength(),p=el.getPointAtLength(Lg*(e/D));dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);dot.style.fill=el.style.getPropertyValue('--mc');
      map.querySelectorAll('.harc').forEach(a=>a.classList.toggle('now',a===el));map.querySelectorAll('.hmod').forEach((m,j)=>m.classList.toggle('src',j===i));$('hcore').classList.remove('lit')}
    else if(e<D+P){$('hcore').classList.add('lit');dot.setAttribute('cx',-20)}
    else{t0=ts;i=(i+1)%n}
    hubAnim=requestAnimationFrame(step)};
  hubAnim=requestAnimationFrame(step)}
function reorder(id,to){const ids=active().map(m=>m.id);const from=ids.indexOf(id);if(from<0||to<0||to>=ids.length||to===from)return false;ids.splice(from,1);ids.splice(to,0,id);
  S.order=[...ids,...mods.map(m=>m.id).filter(x=>!ids.includes(x))];save();return true}
function wireDrag(){const map=$('hmap');if(!map)return;
  map.querySelectorAll('.hdrag').forEach(h=>{const card=h.closest('.hmod'),id=card.dataset.m;
    h.addEventListener('keydown',e=>{const ids=active().map(m=>m.id),i=ids.indexOf(id);let to=null;
      if(e.key==='ArrowLeft'||e.key==='ArrowUp')to=i-1;else if(e.key==='ArrowRight'||e.key==='ArrowDown')to=i+1;
      if(to!=null){e.preventDefault();if(reorder(id,to)){stopHub();hub();nav(null,'');document.querySelector('.hmod[data-m="'+id+'"] .hdrag')?.focus()}}});
    h.addEventListener('pointerdown',e=>{if(e.button>0)return;e.preventDefault();h.setPointerCapture?.(e.pointerId);
      const ghost=card.cloneNode(true);ghost.classList.add('hghost');ghost.removeAttribute('style');ghost.style.setProperty('--mc',card.style.getPropertyValue('--mc'));ghost.style.width=card.offsetWidth+'px';document.body.appendChild(ghost);card.classList.add('dragging');let over=null;
      const mv=ev=>{if(ev.clientY>innerHeight-70)scrollBy(0,18);else if(ev.clientY<130)scrollBy(0,-18);ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';const el=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.hmod');over=el&&el!==card?el:null;map.querySelectorAll('.hmod').forEach(x=>x.classList.toggle('over',x===over))};
      const up=()=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);h.removeEventListener('pointercancel',up);ghost.remove();card.classList.remove('dragging');
        if(over){const ids=active().map(m=>m.id);if(reorder(id,ids.indexOf(over.dataset.m))){stopHub();hub();nav(null,'');return}}map.querySelectorAll('.hmod').forEach(x=>x.classList.remove('over'))};
      mv(e);h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up);h.addEventListener('pointercancel',up)})})}

window.CORE={ladder,sig,esc,$,shuf,RM,DAY,store,LV,log,say,hush,onDict,initVoice,get dict(){return dict},srs,ctx,pluck,click,chuck,tone,register,start,route,mods,L,tr,get lang(){return S.lang},get current(){return cur}};
})();
