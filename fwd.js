// Модуль «Вперёд»: что изменил ИИ («Сдвиг»), что остаётся людям («Что остаётся») и цикл «сначала попытка» («Тренировка»).
// Ответ, цена и название паттерна не попадают на страницу, пока нет своей попытки и уверенности.
(function(){
'use strict';
const {$,esc,DAY}=CORE;const {S,save}=CORE.store('fwd-v1',{c:{},w:null});
const COL='#a8326f',MIN=12,MINR=40,WAIT=2,FRESH=90;

// ---------- факты: у каждого условие, источник и дата проверки ----------
const FACTS=[
 {t:'Проверяемое уходит к ИИ, суждение пока за тобой',from:'писать код',to:'решать, что строить и какой ценой',
  f:'Длина задач, которые агент доводит сам, удваивается примерно за 3,6 месяца. Суждение у моделей пока хуже, чем у экспертов.',
  c:'Задачи в контейнере. Разброс оценки широкий: от 2,1 до 4,9 месяца.',
  src:[['METR, 20.11.2026','https://metr.org/blog/2026-11-20-q4-2026-capability-update/']],at:'2026-12-22',go:['Потренировать суждение','#fwd-train']},
 {t:'Сначала попытка, потом ИИ',from:'спросить и прочитать ответ',to:'попробовать самому, потом ИИ задаёт вопросы',
  f:'ИИ-тьютор, который вёл по шагам, дал прирост знаний больше чем вдвое. Чат по курсу, где 74% запросов были за готовым ответом, дал минус 4 балла. Своя попытка до объяснения помогает понять принцип (+0,36).',
  c:'Гарвард и Мэриленд: по одному курсу. В Мэриленде чатом пользовались около 15% студентов, причина спада не установлена.',
  src:[['Гарвард, 2025','https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/'],['Мэриленд, 2026','https://edworkingpapers.com/sites/default/files/ai26-1598.pdf'],['Sinha, Kapur, 2021','https://ouci.dntb.gov.ua/works/4KnMgZq7']],at:'2026-12-22',go:['Начать со своей попытки','#fwd-train']},
 {t:'Объясни, а не узнай',from:'узнать один ответ из четырёх',to:'объяснить своими словами',
  f:'Объяснение самому себе помогает учиться (+0,55), а вспомненное самому переносится на новые задачи (+0,40).',
  c:'Выбор из вариантов не вреден: один обзор даёт ему +0,36, другой +0,70. Поэтому он остаётся разминкой, но ступень «Объясню» по нему не ставится.',
  src:[['Bisra и др., 2018','https://www.clearinghouse.edu.tum.de/wp-content/uploads/2023/09/CHU-KR-25_ENG_Bisra_2018_Selbsterklaerungen.pdf'],['Pan, Rickard, 2018','https://sc-pan.github.io/pdf/PR_2018.pdf'],['Adesope и др., 2017','https://education.wsu.edu/documents/2018/01/rethinking-use-tests.pdf/']],at:'2026-12-22',go:['Объяснить паттерн','#fwd-train']},
 {t:'Знай, где уверен зря',from:'«вроде понял»',to:'назвать уверенность до ответа и сверить',
  f:'Люди решали задачи вместе с ИИ и думали, что верны 16,5 ответа из 20. На деле 13.',
  c:'246 человек, задачи на логику. Перекос повторился на 452 людях.',
  src:[['Препринт, 2024','https://arxiv.org/html/2409.16708v1'],['Пересказ журнальной версии','https://www.psypost.org/users-of-generative-ai-struggle-to-accurately-assess-their-own-competence/']],at:'2026-12-22',go:['Проверить свою уверенность','#fwd-train']},
 {t:'У факта есть срок',from:'выучил один раз',to:'у каждого факта дата проверки',
  f:'В этом тренажёре 6 из 32 карточек механик устарели в инструментах или коде. Сам паттерн не устарел ни в одной.',
  c:'Проверка 22.12.2026. Семь классических карточек сверены только по списку инструментов.',
  src:[['Что исправлено и почему','https://github.com/vitalikryzhenkous/learning/pull/7']],at:'2026-12-22',go:['Открыть каталог механик','#sd']}
];

// ---------- если ИИ станет лучше во всём ----------
const KEEP=[
 {t:'Выбирать, чего хотеть, и отвечать за это',from:'найти ответ',to:'решить, что стоит делать, и подписаться под этим',
  f:'В 1,5 млн разговоров с Claude серьёзный риск отдать ИИ своё суждение встречался реже, чем в одном из тысячи. Но в личных темах он выше, за год вырос, а сами люди оценивают такие разговоры лучше обычных.',
  c:'Один сервис, неделя в декабре 2025 года. Измерен риск, а не доказанный вред. Исследование сделала Anthropic, создатель Claude.',
  src:[['Who’s in Charge, 2026','https://arxiv.org/abs/2601.19062']],at:'2026-12-22'},
 {t:'Быть человеком для человека',from:'дать правильный текст',to:'быть тем, от кого он пришёл',
  f:'Один и тот же ответ казался людям теплее, если они думали, что его написал человек. Ради такого ответа они были готовы ждать дни и недели. Около 12% профессий американцы не хотят отдавать ИИ из моральных соображений.',
  c:'Девять опытов, больше 6000 человек. Опрос: 2357 человек о 940 профессиях, на словах, а не на деле.',
  src:[['Nature Human Behaviour, 2025','https://www.eurekalert.org/news-releases/1088883'],['Гарвардская школа бизнеса, 2026','https://www.library.hbs.edu/working-knowledge/riley-performance-resistance-2026']],at:'2026-12-22'},
 {t:'Мастерство ради себя',from:'уметь, чтобы обогнать машину',to:'уметь, потому что это твоя жизнь',
  f:'С 2016 года ИИ играет в го лучше людей. Профессионалы играют дальше, и их решения стали сильнее. А для душевного здоровья людям хватало восьми часов оплачиваемой работы в неделю.',
  c:'Го: 5,8 млн ходов за 1950–2021 годы, это наблюдение, причина не доказана. Работа: 71 113 жителей Британии, тоже наблюдение.',
  src:[['Shin и др., 2023','https://arxiv.org/abs/2303.07462'],['Партии го до 2024 года','https://www.cambridge.org/core/services/aop-cambridge-core/content/view/EB5A1737EC53BD5C642CF4C471668A75/S2513843X25100169a_hi.pdf/opening-strategies-in-the-game-of-go-from-feudalism-to-superhuman-ai.pdf'],['Кембридж, 2019','https://www.cam.ac.uk/stories/employment-dosage']],at:'2026-12-22',go:['Сыграть что-то руками','#uke']},
 {t:'Свой взгляд',from:'взять готовую идею',to:'сначала своя, потом сравнить',
  f:'С идеями от ИИ каждый рассказ становился лучше, новизна росла до 8%. Но все рассказы вместе становились похожи друг на друга.',
  c:'293 автора, рассказы из восьми предложений, модель GPT-4. Сильным авторам идеи почти не помогли.',
  src:[['Doshi, Hauser, 2024','https://pmc.ncbi.nlm.nih.gov/articles/PMC11244532']],at:'2026-12-22',go:['Начать со своей попытки','#fwd-train']}
];
const UNKNOWN=[
 {t:'Когда это случится',f:'Один опрос дал два срока. Машины смогут любую задачу лучше и дешевле людей: 2042 год с шансом 50%, уже 2027 с шансом 10%. Полностью автоматизированы все профессии: 2098 год с шансом 50%.',
  c:'1580 исследователей ИИ, декабрь 2024 года, ответил каждый десятый. Авторы сами пишут, что эксперты плохо угадывают сроки.',
  me:'Готовься к направлению, а не к дате.',src:[['AI Impacts, 2026','https://aiimpacts.org/wp-content/uploads/2026/09/ESPAI2024.pdf']],at:'2026-12-22'},
 {t:'Чем зарабатывать',f:'Есть модель мира, где ИИ умеет любую работу. Труд там стоит не больше вычислений, которые его заменят, а доля труда в доходе страны идёт к нулю. Доход получают владельцы вычислений.',
  c:'Это теория, а не прогноз с датой. Сумма зарплат в ней не падает, но каждому это ничего не обещает. Автор входит в экономический совет Anthropic.',
  me:'Навык нужен для жизни и выбора, но доход он может перестать страховать. Есть смысл владеть чем-то своим: продуктом, именем, отношениями.',src:[['Restrepo, 2025','https://www.nber.org/papers/w34423']],at:'2026-12-22'}
];
const GROW=[
 ['Ставить цель','До запуска ИИ одна строка: зачем, что значит «готово», чего не делаем.','#lc','Шаг «Уточни»'],
 ['Судить','Своё решение и уверенность до ответа, потом сверка.','#fwd-train','Тренировка'],
 ['Видеть цену','У каждого решения назвать, чем платишь и когда оно не нужно.','#pat','Паттерны'],
 ['Говорить с людьми','Объяснить живому человеку, а не чату. Вслух.','#lang','Языки'],
 ['Делать ради себя','Одно дело в неделю без ИИ, где важен сам процесс.','#uke','Укулеле']
];
// Кому отдать дело: первые два правила из обзора 106 опытов, третье — о том, что ценно независимо от качества.
const ASK=[['Кто сделает это лучше?',['Я','ИИ']],['Сможешь проверить результат?',['Да','Нет']],['Важно, что это сделал именно ты?',['Да','Нет']]];
function verdict(a){
  if(a[2]===0)return ['Делай сам','Здесь ценно, кто это сделал: рост, отношения, твоя подпись. ИИ позови после своей попытки, пусть задаёт вопросы.'];
  if(a[0]===0)return ['Делайте вместе','Там, где человек сильнее, пара выигрывала у каждого по отдельности (+0,46). Решение остаётся за тобой.'];
  if(a[1]===0)return ['Отдай целиком','Задай цель, признак готового и предел, потом проверь результат. Не правь по ходу: там, где ИИ сильнее, добавка человека в среднем ухудшала итог (−0,54).'];
  return ['Сначала придумай проверку','Отдай маленький кусок, сверь со вторым источником, оставь путь назад. Без проверки ты не отдаёшь работу, а веришь на слово.']}
const WEEK=['Отдал ИИ одно дело целиком и проверил результат','Сделал одно дело сам, хотя ИИ умеет','Принял решение и записал почему, без ИИ','Поговорил вживую о том, что важно'];

// ---------- журнал изменений тренажёра ----------
const LOG=[
 {at:'2026-12-22',n:'Новый раздел «Вперёд»',w:'ИИ берёт на себя готовые ответы. Тренировать стоит попытку, цену решения и объяснение своими словами.'},
 {at:'2026-12-22',n:'Экран «Что остаётся»',w:'Вопрос «что делать, если ИИ лучше во всём» важнее любого списка навыков.',h:'#fwd-stay'},
 {at:'2026-12-22',n:'Главная сначала зовёт на пересказ, у которого подошёл срок',w:'Польза вспоминания заметнее, когда прошёл хотя бы день: 0,69 против 0,41 в тот же день.'},
 {at:'2026-12-22',n:'«Узнай по сцене»: среди ответов всегда есть похожий паттерн',w:'Чередовать полезно именно похожее (+0,42).',h:'#pat-drill'},
 {at:'2026-12-22',n:'Протокол инструментов MCP: новое имя класса, протокол без сессий',w:'Старый импорт удалён, прежний код из карточки не запускается.',h:'#tool-protocol'},
 {at:'2026-12-22',n:'Протокол агентов A2A: имена версии 1.0',w:'Методы и поля визитки агента переименованы.',h:'#a2a'},
 {at:'2026-12-22',n:'Цикл агента: create_agent',w:'Прежняя функция create_react_agent устарела.',h:'#react-loop'},
 {at:'2026-12-22',n:'Супервизор: Microsoft Agent Framework вместо AutoGen',w:'Проект AutoGen в архиве.',h:'#supervisor'},
 {at:'2026-12-22',n:'Трассировка и семантический кэш: пометки у Helicone и GPTCache',w:'Первый только поддерживают, у второго нет выпусков с августа 2024.',h:'#tracing'}
];

// ---------- два паттерна полным циклом ----------
// t и ask видны до попытки, поэтому в них нет названия и подсказки.
const P=[
 {id:'bulkhead',t:'Отчёты уронили оплату',n:'Переборки',
  sit:'Сервис отчётов завис. Через минуту встала и оплата, хотя с ней всё в порядке. Потоки у них общие.',
  ask:'Что изменишь и чем заплатишь?',
  two:[['Корабль','Пробоина затопила один отсек. Судно на плаву.'],['Шахта','В одной лаве пошёл метан. Её отсекли дверями, вторая работает.']],
  g:'Раздели ресурс на отсеки: свой пул потоков и соединений на каждую зависимость. Авария остаётся в одном отсеке.',
  cost:'В одном отсеке ресурс простаивает, пока в другом тесно. Размер отсеков приходится подбирать.',
  trap:'У «Титаника» переборки не доходили до верхней палубы. Общая очередь перед пулами даёт тот же перелив.',
  vs:['Сортировка','Она решает, кого обслужить первым. Переборки следят, чтобы один не утопил всех.','#pat-triage'],
  noq:'Когда переборки только навредят?',
  no:['Сервис маленький, а зависимость одна: делить нечего.','Ресурсов так мало, что после деления не хватит никому.']},
 {id:'token',t:'Письмо ушло дважды',n:'Жетон',
  sit:'Ночной отчёт запускается по расписанию и рассылает письма. Серверов стало два, и клиенты получили письмо дважды. Отчёт считается 10 минут, а сервер иногда перезагружают посреди работы.',
  ask:'Что изменишь и чем заплатишь?',
  two:[['Железная дорога','На однопутный перегон машинист едет только с жезлом. Второго жезла нет.'],['Собрание','Говорит тот, у кого в руках палочка. Остальные ждут, пока её передадут.']],
  g:'Право действовать — это предмет, который в каждый момент держит только один. У жетона есть срок: если держатель пропал, срок истечёт и работу возьмёт другой.',
  cost:'Остальные ждут. Под большой нагрузкой замок сам становится очередью.',
  trap:'Держатель может «уснуть» дольше срока, проснуться и записать поверх нового. Поэтому ресурс принимает только самый свежий номер жетона.',
  vs:['Стюард','У стюарда ресурс трогает всегда один и тот же. Жетон передаётся по кругу.','#pat-steward'],
  noq:'Когда жетон не нужен?',
  no:['Повтор безвреден: операцию можно сделать идемпотентной, и второй запуск ничего не изменит.','Запросов много: все встанут в очередь за одним жетоном.']}
];
const by=Object.fromEntries(P.map(p=>[p.id,p]));
const LVN=['Не начинал','Попытка','Принцип','Граница','Объясню'];
const STEP=['Попытка','Два случая рядом','Принцип','Граница','Claude ломает решение','Пересказ'];
const PARTS=['Решение','Цена','Подвох'],RPARTS=['Принцип','Цена','Когда не нужен'];

// ---------- состояние одного паттерна ----------
// st: текущий шаг, mx: самый дальний открытый шаг, conf: уверенность до ответа, ok: что было в попытке,
// due: когда откроется пересказ, r: пересказ {t,conf,ok,shown}, runs: прошлые пересказы, lv: лучшая ступень.
const fresh=()=>({st:0,mx:0,a:'',b:'',c:'',f:'',conf:0,ok:[0,0,0],cs:0,due:0,r:{t:'',conf:0,ok:[0,0,0],shown:0}});
const st=id=>S.c[id]||(S.c[id]=Object.assign(fresh(),{runs:[],lv:0}));
const peek=id=>S.c[id]||Object.assign(fresh(),{runs:[],lv:0});
const lvOf=id=>peek(id).lv||0;
const up=(x,lv)=>{if(lv>x.lv)x.lv=lv};
const open=x=>x.mx>=2||x.lv>=2;                         // название уже можно показывать
const name=(p,i)=>open(peek(p.id))?p.n:'Случай '+(i+1)+': '+p.t.toLowerCase();
const long=(s,n)=>s.trim().length>=n;
const midnight=(t,d)=>{const x=new Date(t);x.setHours(0,0,0,0);x.setDate(x.getDate()+d);return +x};
const day=t=>new Date(t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
const num=t=>new Date(t).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'numeric'});
const inDay=t=>{const w=new Date(t).getDay();return (w===2?'во ':'в ')+['воскресенье','понедельник','вторник','среду','четверг','пятницу','субботу'][w]+', '+day(t)};
const ripe=x=>x.mx>=5&&x.due&&x.due<=Date.now()&&!x.r.done;

// ---------- экран «Сдвиг» ----------
const stamp=f=>{const re=+new Date(f.at+'T00:00:00')+FRESH*DAY;const old=Date.now()>re;
  return '<p class="fwm'+(old?' old':'')+'">'+(old?'<b>Пора перепроверить.</b> Проверено '+num(f.at+'T00:00:00')+', прошло больше '+FRESH+' дней.':'Проверено '+num(f.at+'T00:00:00')+', перепроверить к '+num(re)+'.')+'</p>'};
const fact=(f,main)=>(f.from?'<p class="fwft"><s>'+esc(f.from)+'</s> <span aria-hidden="true">→</span> <b>'+esc(f.to)+'</b></p>':'')+'<p>'+esc(f.f)+'</p><p class="fwm"><b>Условие.</b> '+esc(f.c)+'</p>'+
  '<p class="fwm"><b>'+(f.src.length>1?'Источники':'Источник')+'.</b> '+f.src.map(s=>'<a href="'+s[1]+'" target="_blank" rel="noopener">'+esc(s[0])+'</a>').join(', ')+'</p>'+stamp(f)+
  (f.me?'<p class="fwcs"><b>Вывод Claude, не факт.</b> '+esc(f.me)+'</p>':'')+
  (f.go?'<div class="ctl"><a class="cuego'+(main?' fwgo':' cuego2')+'" href="'+f.go[1]+'">'+esc(f.go[0])+'</a></div>':'');
const more=a=>a.map(f=>'<details class="fwd"><summary>'+esc(f.t)+'</summary>'+fact(f)+'</details>').join('');
function shift(root){
  root.innerHTML='<h1>Вперёд</h1><p class="lead">Что изменил ИИ и что из этого тренировать. Один сдвиг читается за минуту, дальше практика.</p>'+
   '<div class="fwcol"><article class="fwone"><h2>'+esc(FACTS[0].t)+'</h2>'+fact(FACTS[0],true)+'</article>'+
   '<h2 class="fwh">Ещё четыре сдвига</h2>'+more(FACTS.slice(1))+
   '<p class="fwcs"><b>А если ИИ станет лучше во всём?</b> <a href="#fwd-stay">Что остаётся и что тогда тренировать</a></p>'+
   '<h2 class="fwh">Что изменилось в тренажёре</h2><p class="fwm">Что исправлено и почему это важно. Сами паттерны остались прежними, стареют инструменты.</p>'+
   '<details class="fwd"><summary>'+num(LOG[0].at+'T00:00:00')+': '+LOG.length+' изменений</summary><ul class="fwlog">'+LOG.map(l=>'<li><b>'+(l.h?'<a href="'+l.h+'">'+esc(l.n)+'</a>':esc(l.n))+'</b><span>'+esc(l.w)+'</span></li>').join('')+'</ul></details>'+
   '<p class="fwm">Числа вида +0,36 — размер эффекта: 0,2 мало, 0,5 заметно, 0,8 много. Это средние по обзорам, а не обещание для одного человека.</p></div>'}

// ---------- экран «Что остаётся» ----------
const monday=()=>{const x=new Date();x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return +x};
const pickd=[null,null,null];
function stay(root){
  if(!S.w||S.w.at!==monday())S.w={at:monday(),ok:[0,0,0,0]};
  root.innerHTML='<h1>Что остаётся</h1><p class="lead">Если ИИ станет делать всё лучше людей, соревноваться с ним незачем. Остаётся то, где важно, кто это сделал.</p>'+
   '<div class="fwcol"><article class="fwone"><h2>Что твоё, даже если ИИ лучше</h2><ul class="fwk">'+KEEP.map(k=>'<li><b>'+esc(k.t)+'</b></li>').join('')+'</ul><p class="fwm">Качество ответа ИИ их не заменяет: ценность не в ответе, а в том, кто выбрал, кто рядом и кто вырос. Это вывод из работ ниже, а не закон.</p></article>'+
   '<h2 class="fwh">Почему именно они</h2>'+more(KEEP)+
   '<h2 class="fwh">Кому отдать дело</h2><p class="fwm">Возьми задачу на сегодня и ответь на три вопроса.</p>'+
   ASK.map((q,i)=>'<p class="fwq" id="fwa'+i+'">'+q[0]+'</p><div class="ctl" role="group" aria-labelledby="fwa'+i+'">'+q[1].map((t,k)=>'<button type="button" data-q="'+i+','+k+'" aria-pressed="'+(pickd[i]===k)+'">'+t+'</button>').join('')+'</div>').join('')+
   '<div id="fwv" aria-live="polite"></div>'+
   '<h2 class="fwh">Что развивать</h2><ul class="fwlog fwgr">'+GROW.map(g=>'<li><b>'+g[0]+'</b><span>'+g[1]+'</span><a href="'+g[2]+'">'+g[3]+'</a></li>').join('')+'</ul>'+
   '<h2 class="fwh">Неделя по-новому</h2><p class="fwm">Предложение, а не доказанный метод. Отметки начинаются заново в понедельник.</p>'+
   WEEK.map((w,i)=>'<label class="fww"><input type="checkbox" data-w="'+i+'"'+(S.w.ok[i]?' checked':'')+'><span>'+w+'</span></label>').join('')+
   '<h2 class="fwh">Чего никто не знает</h2>'+more(UNKNOWN)+'</div>';
  const out=()=>{const done=pickd.every(x=>x!==null),v=done&&verdict(pickd);
    root.querySelector('#fwv').innerHTML=done?'<div class="fwone"><h3>'+v[0]+'</h3><p>'+v[1]+'</p><p class="fwm">Цифры из <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC11659167/" target="_blank" rel="noopener">обзора 106 опытов</a> 2020–2023 годов. Модели с тех пор сильнее, поэтому первый вопрос задавай заново.</p></div>':''};
  out();
  root.querySelectorAll('[data-q]').forEach(b=>b.addEventListener('click',()=>{const [i,k]=b.dataset.q.split(',').map(Number);pickd[i]=k;
    root.querySelectorAll('[data-q^="'+i+',"]').forEach(y=>y.setAttribute('aria-pressed',y===b));out()}));
  root.querySelectorAll('[data-w]').forEach(c=>c.addEventListener('change',()=>{S.w.ok[c.dataset.w]=c.checked?1:0;save();if(c.checked)CORE.log('fwd')}))}

// ---------- экран «Тренировка»: список ----------
function status(p){const x=peek(p.id);
  if(ripe(x))return ['Пересказ открыт','Пересказать'];
  if(x.r.done)return ['Пересказано '+day(x.r.at),'Посмотреть'];
  if(x.mx>=5)return ['Пересказ откроется '+inDay(x.due),'Перечитать'];
  if(x.mx||x.a)return ['Шаг '+(x.st+1)+' из 6','Продолжить'];
  return ['Шесть шагов','Начать']}
function train(root){
  root.innerHTML='<h1>Тренировка</h1><p class="lead">Сначала твоя попытка, потом принцип. Название паттерна и ответ скрыты, пока ты не напишешь своё решение.</p><div class="pgrid fwl">'+
   P.map((p,i)=>{const s=status(p),x=peek(p.id);return '<a class="box fwc" href="#fwd-case-'+(i+1)+'"><h2>'+esc(open(x)?p.n:p.t)+'</h2><p>'+esc(p.sit)+'</p><span class="fwlv">'+CORE.sig(x.lv,COL)+' '+LVN[x.lv]+' · '+esc(s[0])+'</span><b class="cuego fwgo">'+s[1]+'</b></a>'}).join('')+'</div>'+
   '<ol class="fwst">'+STEP.map((s,i)=>'<li><b>'+s+'</b> '+['Пишешь решение и уверенность, ответа ещё нет.','Сам ищешь общее у двух случаев из жизни.','Сверяешь: решение, цена, подвох.','Отличаешь от похожего паттерна.','Claude задаёт вопросы, готового ответа не даёт.','Через '+WAIT+' дня, без страницы и без ИИ. Только он даёт «Объясню».'][i]+'</li>').join('')+'</ol>'+
   '<p class="fwm">Тексты хранятся только в этом браузере.</p>'}

// ---------- шаги ----------
const area=(k,v,label,lock,hint)=>'<label class="fwq" for="fwta">'+esc(label)+'</label>'+(hint?'<p class="fwm">'+esc(hint)+'</p>':'')+'<textarea id="fwta" data-k="'+k+'"'+(lock?' readonly':'')+'>'+esc(v)+'</textarea>';
const conf=(v,lock)=>'<p class="fwq" id="fwcl">Насколько уверен?</p><div class="ctl" role="group" aria-labelledby="fwcl">'+[50,70,90].map(c=>'<button type="button" data-conf="'+c+'" aria-pressed="'+(v===c)+'"'+(lock?' disabled':'')+'>'+c+'%</button>').join('')+'</div>';
const checks=(names,ok)=>'<div class="ctl" role="group" aria-labelledby="fwok">'+names.map((n,i)=>'<button type="button" data-ok="'+i+'" aria-pressed="'+!!ok[i]+'">'+n+'</button>').join('')+'</div>';
const prompt=(p,x)=>'Я тренирую паттерн «'+p.n+'».\n\nСитуация: '+p.sit+'\n\nМоё решение: «'+x.a.trim()+'»\nКогда он не нужен, по-моему: «'+x.c.trim()+'»\n\nНе давай готовый ответ. Задай по одному три вопроса и жди моего ответа после каждого: что сломает моё решение, чего оно стоит, когда оно не подходит. Потом измени одно условие ситуации и попроси меня исправить решение. В конце скажи, где я ошибся, одной фразой.';

function ready(x){const s=x.st;
  if(s===0)return long(x.a,MIN)&&!!x.conf;
  if(s===1)return long(x.b,MIN);
  if(s===3)return long(x.c,MIN);
  return true}
const HINT=['Напиши решение хотя бы одной фразой и выбери уверенность.','Напиши общее хотя бы одной фразой.','','Напиши ответ хотя бы одной фразой.'];

function step(p,x){const s=x.st,lock=x.mx>=2;
  if(s===0)return '<p class="fwcs">'+esc(p.sit)+'</p>'+area('a',x.a,p.ask,lock)+conf(x.conf,lock)+(lock?'<p class="fwm">Попытка записана. Её не меняем, чтобы сверка была честной.</p>':'<p class="fwm">Название паттерна появится после шага 2.</p>');
  if(s===1)return p.two.map(t=>'<p class="fwcs"><b>'+esc(t[0])+'.</b> '+esc(t[1])+'</p>').join('')+area('b',x.b,'Что у них общего с твоим решением?',lock);
  if(s===2)return '<p class="fwbig">'+esc(p.g)+'</p><p class="fwcs"><b>Цена.</b> '+esc(p.cost)+'</p><p class="fwcs"><b>Подвох.</b> '+esc(p.trap)+'</p><div class="fwme"><b>Твоя попытка, уверенность '+x.conf+'%</b><p>'+esc(x.a)+'</p></div><p class="fwq" id="fwok">Что из этого было в твоём ответе?</p>'+checks(PARTS,x.ok);
  if(s===3)return '<p class="fwcs"><b>Похожий паттерн: '+esc(p.vs[0].toLowerCase())+'.</b> '+esc(p.vs[1])+'</p>'+area('c',x.c,p.noq,x.cs)+(x.cs?'<div class="fwcs"><b>Сверь.</b><ul>'+p.no.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul></div>':'');
  if(s===4)return '<p>Скопируй задание и поговори с Claude минут десять. Оно запрещает давать решение.</p><pre class="fwpr" id="fwpr" tabindex="0">'+esc(prompt(p,x))+'</pre><div class="ctl"><button type="button" data-a="copy">Скопировать</button><a class="cuego cuego2" href="https://claude.ai/new" target="_blank" rel="noopener">Открыть Claude</a></div>'+area('f',x.f,'Что поправишь в решении? По желанию',0);
  return ''}

// Пересказ: до срока закрыт, в срок показывает только вопрос, принцип открывается после своего текста.
function retell(p,x){const r=x.r;
  if(r.done){const n=r.ok.filter(Boolean).length;return '<p class="fwbig"><b>'+(n===3?'Ступень «Объясню» получена.':'В пересказе '+n+' из 3.')+'</b></p><div class="fwme"><b>Твой пересказ, уверенность '+r.conf+'%</b><p>'+esc(r.t)+'</p></div>'+ref(p)+
    '<p class="fwm">'+(n===3?'Через месяц можно пройти заново и сравнить с этим текстом.':'Перечитай то, чего не хватило, и попробуй ещё раз через '+WAIT+' дня.')+'</p><div class="ctl"><button type="button" class="'+(n===3?'':'go')+'" data-a="'+(n===3?'again':'later')+'">'+(n===3?'Пройти заново':'Повторить через '+WAIT+' дня')+'</button><a class="cuego cuego2" href="#pat-'+p.id+'">Схема паттерна</a></div>'}
  if(!ripe(x))return '<p class="fwbig">Назовёшь принцип, цену и случай, когда паттерн не нужен. Без страницы и без ИИ.</p><p class="fwcs"><b>Откроется '+inDay(x.due)+'.</b> Главная сама напомнит. После пересказа ступень станет «Объясню».</p><p class="fwm">В попытке было '+x.ok.filter(Boolean).length+' из 3, уверенность '+x.conf+'%.</p><div class="ctl"><button type="button" data-st="4">Назад</button><a class="cuego fwgo" href="#fwd-train">К списку</a></div>';
  if(!r.shown)return '<p class="fwbig">Объясни «'+esc(p.n)+'» так, будто коллега слышит об этом впервые.</p>'+area('r',r.t,'Принцип, цена и когда не нужен',0,'Без страницы и без ИИ. Подсказки откроются после твоего текста.')+conf(r.conf)+
    '<div class="ctl"><button type="button" class="go" data-a="show" id="fwnx">Сверить</button></div><p class="fwm" id="fwhint">Три-четыре фразы и уверенность, потом сверка.</p>';
  return '<div class="fwme"><b>Твой пересказ, уверенность '+r.conf+'%</b><p>'+esc(r.t)+'</p></div>'+ref(p)+'<p class="fwq" id="fwok">Что было в твоём тексте?</p>'+checks(RPARTS,r.ok)+'<div class="ctl"><button type="button" class="go" data-a="done">Записать</button></div>'}
const ref=p=>'<p class="fwcs"><b>Принцип.</b> '+esc(p.g)+'</p><p class="fwcs"><b>Цена.</b> '+esc(p.cost)+'</p><div class="fwcs"><b>Когда не нужен.</b><ul>'+p.no.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul></div>';

function run(root,i,focus){const p=P[i],x=st(p.id),s=x.st,rt=s===5;
  const head=s===2?'Принцип: '+p.n.toLowerCase():rt&&!ripe(x)&&!x.r.done?'Пересказ через '+WAIT+' дня':STEP[s];
  root.innerHTML='<p class="pback"><a href="#fwd-train">← Тренировка</a></p><div class="fwcol"><div class="fwpg" aria-hidden="true">'+STEP.map((_,k)=>'<i class="'+(k<=s?'on':'')+'"></i>').join('')+'</div><p class="fwm fwn">Случай '+(i+1)+' · шаг '+(s+1)+' из 6</p><h1 class="fwt" tabindex="-1">'+esc(head)+'</h1>'+
   (rt?retell(p,x):step(p,x)+'<div class="ctl fwnav">'+(s?'<button type="button" data-st="'+(s-1)+'">Назад</button>':'')+'<button type="button" class="go" data-a="next" id="fwnx">'+(s===3&&!x.cs?'Сверить':'Дальше')+'</button></div>'+(HINT[s]?'<p class="fwm" id="fwhint">'+HINT[s]+'</p>':''))+'</div>';
  const nx=root.querySelector('#fwnx'),hint=root.querySelector('#fwhint');
  const sync=()=>{if(!nx)return;const ok=rt?long(x.r.t,MINR)&&!!x.r.conf:ready(x);nx.disabled=!ok;if(hint)hint.hidden=ok};
  sync();
  const go=(f=true)=>{save();run(root,i,f)};
  root.querySelector('.fwcol').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;if(k==='r')x.r.t=e.target.value;else x[k]=e.target.value;save();sync()});
  root.querySelector('.fwcol').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.st){x.st=+d.st;return go()}
    if(d.conf){(rt?x.r:x).conf=+d.conf;root.querySelectorAll('[data-conf]').forEach(y=>y.setAttribute('aria-pressed',y===b));save();return sync()}
    if(d.ok){const ok=rt?x.r.ok:x.ok;ok[+d.ok]=ok[+d.ok]?0:1;b.setAttribute('aria-pressed',!!ok[+d.ok]);return save()}
    if(d.a==='copy'){const t=root.querySelector('#fwpr'),pick=()=>{const g=getSelection();g.selectAllChildren(t);b.textContent='Выделено, скопируй'};
      return navigator.clipboard?navigator.clipboard.writeText(t.textContent).then(()=>{b.textContent='Скопировано'},pick):pick()}
    if(d.a==='next'){if(!ready(x))return;
      if(s===3&&!x.cs){x.cs=1;up(x,3);CORE.log('fwd');return go(false)}
      if(s===0){up(x,1);if(x.mx<1)CORE.log('fwd')}
      if(s===1){up(x,2);if(x.mx<2)CORE.log('fwd')}
      if(s===4&&!x.due)x.due=midnight(Date.now(),WAIT);
      x.st=s+1;x.mx=Math.max(x.mx,x.st);return go()}
    if(d.a==='show'){x.r.shown=1;return go()}
    if(d.a==='done'){const r=x.r;r.done=1;r.at=Date.now();x.runs.push({at:r.at,a:x.conf,ak:x.ok.slice(),conf:r.conf,ok:r.ok.slice(),t:r.t});if(r.ok.every(Boolean))up(x,4);CORE.log('fwd');return go()}
    if(d.a==='later'){x.r=fresh().r;x.due=midnight(Date.now(),WAIT);return go()}
    if(d.a==='again'){Object.assign(x,fresh());return go()}
  });
  if(focus){scrollTo(0,0);root.querySelector('.fwt').focus({preventScroll:true})}
}

function show(h){$('fwd').hidden=false;const root=$('fwdbody');
  const m=/^fwd-case-(\d+)$/.exec(h),i=m?m[1]-1:-1;
  if(P[i]){const x=st(P[i].id);if(ripe(x))x.st=5;run(root,i);return 'Случай '+(i+1)}
  if(h==='fwd-stay'){stay(root);return 'Что остаётся'}
  if(h!=='fwd'){train(root);return 'Тренировка'}
  shift(root);return 'Вперёд'}

CORE.register({id:'fwd',title:'Вперёд',color:COL,home:'#fwd',
  about:'Что изменил ИИ и как теперь учиться: своя попытка до ответа, цена решения, пересказ через два дня.',
  lv:LVN,
  sub:[['Сдвиг','#fwd',h=>h==='fwd'],['Что остаётся','#fwd-stay',h=>h==='fwd-stay'],['Тренировка','#fwd-train',h=>h.startsWith('fwd-')&&h!=='fwd-stay']],
  match:h=>h==='fwd'||h.startsWith('fwd-'),
  show,hide:()=>{$('fwd').hidden=true},
  skills:()=>P.map((p,i)=>({id:'fwd-'+p.id,n:name(p,i),g:'Цикл',lv:lvOf(p.id)})),
  next:()=>{const at=f=>P.findIndex(p=>f(peek(p.id)));const href=i=>'#fwd-case-'+(i+1);
    const d=at(ripe);if(d>=0)return {t:{ru:'Пересказать «'+P[d].n+'» своими словами',en:'Retell case '+(d+1)+' in your own words',uk:'Переказати випадок '+(d+1)+' своїми словами'},why:{ru:'Прошло два дня. Без страницы и без ИИ, пять минут. Только пересказ даёт «Объясню».',en:'Two days have passed. No page, no AI, five minutes. Only this earns "Can explain".',uk:'Минуло два дні. Без сторінки й без ШІ, пʼять хвилин. Лише переказ дає «Поясню».'},href:href(d),urgent:2};
    const c=at(x=>x.mx<5&&(x.mx||x.a));if(c>=0)return {t:{ru:'Продолжить случай '+(c+1)+', шаг '+(peek(P[c].id).st+1)+' из 6',en:'Continue case '+(c+1)+', step '+(peek(P[c].id).st+1)+' of 6',uk:'Продовжити випадок '+(c+1)+', крок '+(peek(P[c].id).st+1)+' із 6'},why:{ru:'Попытка уже записана, осталось дойти до пересказа.',en:'Your attempt is saved; the retelling is still ahead.',uk:'Спробу записано, лишилося дійти до переказу.'},href:href(c),urgent:false};
    const n=at(x=>!x.mx&&!x.a&&!x.lv);if(n>=0)return {t:{ru:P[n].t+': что изменишь?',en:'Case '+(n+1)+': what would you change?',uk:'Випадок '+(n+1)+': що зміниш?'},why:{ru:'Сначала своя попытка, потом принцип.',en:'Your own attempt first, then the principle.',uk:'Спочатку власна спроба, потім принцип.'},href:href(n),urgent:false};
    return null}
});
})();
