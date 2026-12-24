// Модуль «FDE»: маршрут к первому дню в роли, темы с попыткой и проверкой, каркас поставки, Creatio как первая практика, сквозной кейс, калькулятор, шаблоны.
// Данные: fde-data.js (темы и источники), fde-kit.js (каркас, платформы, кейс, практика, шаблоны), fde-cr.js (Creatio), fde-plan.js (план на 13 недель). Стили общие с mgr.css, свои в fde.css.
(function(){
const {esc,$,shuf,RM,DAY}=CORE;const {AT,AT2,SRC,B,T,GATES,PQ,PL,CASE,LABS,KIT,CR,LANE,PRE,PLAN,FORK,DEP,MAP}=window.FDE;
// ref: свой справочник по Creatio, адрес хранится только в браузере. from/start: рамка маршрута. t темы, lab отметки шагов, best лучший проход кейса, plan отметки плана, team калькулятор команды, wh таблица «где хорошо»
const ST=CORE.store('fde-v1',{t:{},lab:{},g:{},start:'',from:0,ref:'',calc:null,cs:null,own:{},plan:{},team:null,wh:[]});const S=ST.S,save=ST.save;
const COL='#2c6e75';
const byT=Object.fromEntries(T.map(t=>[t.id,t]));
const DO=[...CR.STEPS.map(l=>({...l,cr:1})),...LABS],byL=Object.fromEntries(DO.map(l=>[l.id,l]));
const LVN=['Новое','Знакомо','Пробую','Проверено','Объясню'];
const st=id=>S.t[id]||(S.t[id]={});
const told=id=>CORE.tell.told('fde',id);
function lvOf(id){if(told(id))return 4;const c=S.t[id];if(!c)return 0;return c.chk&&c.try?3:c.try?2:c.seen?1:0}
const labN=l=>l.d.filter((_,i)=>S.lab[l.id]?.[i]).length;
const lvL=l=>{const n=labN(l);return n===l.d.length?3:n?2:0};
CORE.tell.src('fde',id=>{const t=byT[id];return t&&{n:t.n,href:'#fde-t-'+id,parts:['Суть','Почему так','Где не сработает'],refs:[['Пояснение',t.ex],['Пример',t.story]]}});

const ext=(t,u)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener">'+esc(t)+'</a>';
const src=a=>'<details class="mgd"><summary>На чём основано</summary><ul class="mgsrc">'+a.map(k=>{const s=SRC[k];return '<li>'+ext(s[1],s[2])+'<span>'+esc(s[3])+'</span></li>'}).join('')+'</ul></details>';
const chip=t=>'<a class="mgk" href="#fde-t-'+t.id+'">'+CORE.sig(lvOf(t.id))+'<span>'+esc(t.n)+'</span></a>';
const labA=l=>{const n=labN(l);return '<a class="mgk sim" href="#fde-do-'+l.id+'"><i aria-hidden="true"></i><span>'+esc(l.n)+(n?', '+n+' из '+l.d.length:'')+'</span></a>'};
const links=a=>(a||[]).length?'<div class="mgks">'+a.map(([n,h])=>'<a class="mgk sim" href="'+h+'"><span>'+esc(n)+' →</span></a>').join('')+'</div>':'';
const copyBtn=(t,n)=>'<button type="button" class="sec fdcp" data-fdcp="'+esc(t)+'">'+esc(n||'Скопировать')+'</button>';
document.addEventListener('click',e=>{const b=e.target.closest('[data-fdcp]');if(!b)return;const was=b.dataset.was||(b.dataset.was=b.textContent);
 (navigator.clipboard?.writeText(b.dataset.fdcp)||Promise.reject()).then(()=>b.textContent='Скопировано',()=>b.textContent='Не вышло, выдели текст').then(()=>setTimeout(()=>{if(b.isConnected)b.textContent=was},1600))});
const see=el=>el&&el.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});
const MON=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const day=d=>{d=new Date(d);return d.getDate()+' '+MON[d.getMonth()]};

// ---------- маршрут ----------
// Темы и практика блока чередуются: пояснение, потом руками.
const ROUTE=B.map((_,b)=>{const a=T.filter(t=>t.b===b).map(t=>['t',t]),d=DO.filter(l=>l.b===b).map(l=>['d',l]),out=[],k=Math.ceil(a.length/(d.length||1));
 a.forEach((x,i)=>{out.push(x);if((i+1)%k===0&&d.length)out.push(d.shift())});return out.concat(d)});
const size=b=>ROUTE[b].reduce((n,[k,x])=>n+(k==='t'?1:x.d.length),0)+(b===4?2:0);
const TOTAL=B.reduce((n,_,b)=>n+size(b),0);
function dates(){if(!S.start)return null;const end=new Date(S.start+'T00:00').getTime(),from=S.from;if(!(end>from+3*DAY))return null;let c=0;return B.map((_,b)=>{c+=size(b);return from+(end-from-DAY)*c/TOTAL})}
const fin=(k,x)=>k==='t'?lvOf(x.id)>=2:lvL(x)===3;
// Неделя в роли: 0 до первого дня, дальше 1, 2, 3… Этап плана для этой недели.
const t0=()=>new Date(S.start+'T00:00').getTime();
const week=()=>S.start&&Date.now()>=t0()?Math.floor(Math.round((new Date().setHours(0,0,0,0)-t0())/DAY)/7)+1:0;
const phase=()=>{const w=week();return !w?0:Math.max(1,PLAN.findIndex(p=>w<=p.w[1])<0?PLAN.length-1:PLAN.findIndex(p=>w<=p.w[1]))};
const pk=(i,j)=>i+'-'+j;
const mgrSim=id=>{try{return !!JSON.parse(localStorage.getItem('mgr-v1')||'{}').sim?.[id]}catch(e){return false}};
const preOk=([k,id])=>k==='t'?lvOf(id)>=2:k==='d'?lvL(byL[id])===3:mgrSim(id);
const preHref=([k,id])=>k==='t'?'#fde-t-'+id:k==='d'?'#fde-do-'+id:'#mgr-s-'+id;
// Сначала незакрытое из прошлых этапов: к следующему идут по признаку «готово», а не по дате.
function planStep(){for(let i=1;i<=phase();i++){const j=PLAN[i].s.findIndex((_,j)=>!S.plan[pk(i,j)]);if(j>=0)return [i,j]}return null}
function step(){const now=Date.now(),u=!!S.start;
 const due=T.find(t=>S.t[t.id]?.srs?.due<=now);
 if(due)return {t:{ru:'Повторить вслух: «'+due.n+'»',en:'Repeat aloud: one FDE topic',uk:'Повторити вголос: «'+due.n+'»'},why:{ru:'Прошло время, самое полезное вспомнить сейчас.',en:'Time has passed; recalling now helps most.',uk:'Минув час, найкорисніше згадати зараз.'},href:'#fde-t-'+due.id,urgent:u};
 const ps=planStep();
 if(ps){const [i,j]=ps,x=PLAN[i].s[j];return {t:{ru:'План: '+PLAN[i].n.toLowerCase(),en:'Your 13-week plan: one step',uk:'План: один крок'},why:{ru:x[1]+'.',en:'The next step at work, with the reason why now.',uk:'Наступний крок на роботі та чому саме зараз.'},href:'#fde-plan-'+i,urgent:u}}
 for(let b=0;b<B.length;b++)for(const [k,x] of ROUTE[b])if(!fin(k,x))
  return k==='t'?{t:{ru:'Тема: «'+x.n+'»',en:'One FDE topic: read, then say it aloud',uk:'Тема: «'+x.n+'»'},why:{ru:x.why,en:'An explanation, an example, then your own attempt.',uk:'Пояснення, приклад, потім власна спроба.'},href:'#fde-t-'+x.id,urgent:u}
   :{t:{ru:'Руками: «'+x.n+'»',en:'Hands-on: one 15-minute step',uk:'Руками: «'+x.n+'»'},why:{ru:x.d[x.d.findIndex((_,i)=>!S.lab[x.id]?.[i])]+'.',en:'The next small step of a practical task.',uk:'Наступний маленький крок практики.'},href:'#fde-do-'+x.id,urgent:u};
 if(!S.cs)return {t:{ru:'Пройти сквозной кейс',en:'Play the end-to-end client case',uk:'Пройти наскрізний кейс'},why:{ru:'Восемь решений от первой встречи до отчёта.',en:'Eight decisions from the first meeting to the report.',uk:'Вісім рішень від першої зустрічі до звіту.'},href:'#fde-case',urgent:u};
 return null}
function home(root){const n=step(),D=dates(),ph=matchMedia('(max-width:760px)').matches,cur=B.findIndex((_,b)=>ROUTE[b].some(([k,x])=>!fin(k,x))),at=cur<0?4:cur;
 root.innerHTML='<h1>FDE и агентная разработка</h1><p class="lead">Найти у клиента процесс, собрать агента, ввести новую практику в команду и показать результат цифрой. Основа не зависит от платформы, первая практика на Creatio.</p>'+
 (n?'<div class="one mgone" style="--mc:'+COL+'"><span class="ok0">Сейчас: один шаг</span><h2>'+esc(n.t.ru)+'</h2><p>'+esc(n.why.ru)+'</p><a class="go1" href="'+n.href+'">Начать</a></div>':'')+
 '<p class="fdst"><label for="fdstart">Первый день в роли</label><input type="date" class="inp" id="fdstart" value="'+esc(S.start)+'"><span class="mgmeta" id="fdstn">'+(week()?'Идёт неделя '+week()+'. Теперь ведёт <a href="#fde-plan">план</a>, а темы помогают по ходу.':D?'Маршрут разложен до этой даты. Хватит примерно '+perDay()+' по 15 минут в день.':'Поставь дату, и маршрут разложится по дням. Она хранится только в этом браузере.')+'</span></p>'+
 '<a class="mglv2" href="#fde-plan"><b>План на 13 недель</b><span>Центр AI, правила, телеметрия, продвижение и культура в одном календаре: что за чем идёт и зачем.</span></a>'+
 '<ol class="mgpath">'+B.map((b,i)=>'<li><span class="mgn">'+(i+1)+'</span><details'+(!ph||i===at?' open':'')+'><summary><h2>'+esc(b.n)+'</h2>'+(D&&!week()?'<em>до '+day(D[i])+'</em>':'')+'</summary><p>'+esc(b.d)+'</p><div class="mgks">'+T.filter(t=>t.b===i).map(chip).join('')+'</div>'+
  '<h3 class="fdh">Руками</h3><div class="mgks">'+DO.filter(l=>l.b===i).map(labA).join('')+(i===4?'<a class="mgk sim" href="#fde-case"><i aria-hidden="true"></i><span>Сквозной кейс</span></a><a class="mgk sim" href="#fde-calc"><i aria-hidden="true"></i><span>Калькулятор эффекта</span></a><a class="mgk sim" href="#fde-where"><i aria-hidden="true"></i><span>Где хорошо, а где нет</span></a>':'')+'</div>'+
  '<p class="mgz">На выходе: '+esc(b.out[0].toLowerCase()+b.out.slice(1))+'.</p></details></li>').join('')+'</ol>'+
 '<h2 class="hh">Что говорят исследования</h2><div class="mgwhy">'+[
  ['Коллеги рядом','Первая проба агента сильнее всего связана с тем, пользуются ли им коллеги. Одна компания, 2026 год.','ms'],
  ['PR +36%, готового +14%','Открытых PR заметно больше, закрытых задач чуть больше, и это на грани случайности. Проверка идёт на 56% дольше. 655 компаний, без рецензии.','harv'],
  ['Время: от +19% до −18%','Два замера METR на задачу, 2025 и 2026 год. Второй допускает и нулевой эффект. Поэтому нужен свой замер «до».','metr'],
  ['20–50 случаев','Столько хватает, чтобы начать проверять агента. Берут их из настоящих сбоев.','evals']].map(([t,d,k])=>'<div><h3>'+t+'</h3><p>'+d+'</p>'+ext(SRC[k][1],SRC[k][2])+'</div>').join('')+'</div>'+
 '<p class="mglim"><b>Где соседние разделы.</b> Разговоры с первыми лицами и центр AI живут в <a href="#mgr">«Руководителе»</a>, задачи на код и технические кейсы в <a href="#aiv">«AI-интервью»</a>. Отсюда на них ведут ссылки, повторять не нужно. <a href="#fde-src">Все источники этого раздела</a>.</p>';
 $('fdstart').addEventListener('change',e=>{S.start=e.target.value;S.from=new Date().setHours(0,0,0,0);save();home(root);$('fdstart').focus()})}
function perDay(){const left=B.reduce((n,_,b)=>n+ROUTE[b].reduce((m,[k,x])=>m+(k==='t'?(lvOf(x.id)>=2?0:1):x.d.length-labN(x)),0),0)+(S.cs?0:2),d=Math.max(1,Math.round((new Date(S.start+'T00:00')-Date.now())/DAY)),v=Math.max(1,Math.ceil(left/d));
 return v+(v%10===1&&v%100!==11?' подхода':' подходов')}

// ---------- тема ----------
function topic(root,t){const c=st(t.id);if(!c.seen){c.seen=1;save()}const list=T.filter(x=>x.b===t.b),nx=T[T.indexOf(t)+1];
 root.innerHTML='<a class="back" href="#fde">← Маршрут</a><div class="mgc"><span class="mglv">'+esc(B[t.b].n)+'</span><h1>'+esc(t.n)+'</h1><p class="gist">'+esc(t.why)+'</p>'+
 '<section><h2>Пояснение</h2><ol class="mgr">'+t.ex.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></section>'+
 '<section class="fdstory"><h2>Как это выглядит в деле</h2><p>'+esc(t.story)+'</p></section>'+
 '<section class="mgtry"><h2>Твоя попытка вслух</h2><p class="mgs">'+esc(t.try.s)+'</p><div class="mgin"><textarea id="fdt" rows="3" aria-label="Твой ответ" placeholder="Скажи вслух. Записывать не обязательно, текст не сохраняется."></textarea></div><div class="ctl"><button type="button" class="go" id="fdcmp">Сравнить с образцом</button></div><div id="fdres"></div></section>'+
 '<div id="fdtell">'+(lvOf(t.id)>=3||CORE.tell.has('fde',t.id)?CORE.tell.html('fde',t.id,false):'')+'</div>'+
 '<section><h2>Дальше</h2><div class="mgks"><a class="mgk" href="#fde-check-'+t.id+'"><span>Проверить на новой ситуации</span></a>'+(nx?'<a class="mgk" href="#fde-t-'+nx.id+'"><span>'+esc(nx.n)+' →</span></a>':'')+'</div>'+(t.go?'<h3 class="fdh">Связано</h3>'+links(t.go):'')+'</section>'+(t.lim?'<p class="mglim"><b>Что не доказано или не проверено.</b> '+esc(t.lim)+'</p>':'')+src(t.src)+'</div>';
 $('fdcmp').addEventListener('click',()=>{$('fdcmp').parentNode.remove();
  $('fdres').innerHTML='<div class="mgans"><h3>Один из хороших ответов</h3><p class="mgq">'+esc(t.try.a)+'</p></div><h3 id="fdkq">Что из этого было у тебя?</h3><div class="mgchk" role="group" aria-labelledby="fdkq">'+t.try.k.map((x,i)=>'<button type="button" class="tg" data-i="'+i+'" aria-pressed="false">'+esc(x)+'</button>').join('')+'</div><div class="ctl"><button type="button" class="go" id="fdsv">Записать попытку</button></div><div id="fdsd" aria-live="polite"></div>';
  const R=$('fdres');R.querySelector('.mgchk').addEventListener('click',e=>{const b=e.target.closest('.tg');if(b&&$('fdsv'))b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')});
  $('fdsv').addEventListener('click',()=>{const n=R.querySelectorAll('.tg[aria-pressed=true]').length,all=t.try.k.length,miss=[...R.querySelectorAll('.tg[aria-pressed=false]')].map(b=>b.textContent);
   c.try=(c.try||0)+1;c.srs=CORE.srs.grade(c.srs,n===all?3:n*2>=all?2:1);save();CORE.log('fde');$('fdsv').parentNode.remove();
   $('fdsd').innerHTML='<p>'+(miss.length?'В следующий раз добавь одно: <b>'+esc(miss[0][0].toLowerCase()+miss[0].slice(1))+'</b>.':'Всё на месте.')+' <span class="anal">Тема вернётся '+(c.srs.s<.04?'в этой сессии':'через '+CORE.srs.fmt(c.srs.s))+'.</span></p><div class="ctl"><a class="go1" style="--mc:'+COL+'" href="#fde-check-'+t.id+'">Проверить на новой ситуации</a><button type="button" class="sec" id="fdag">Сказать ещё раз</button></div>';
   if(lvOf(t.id)>=3)$('fdtell').innerHTML=CORE.tell.html('fde',t.id,false);
   $('fdag').addEventListener('click',()=>{topic(root,t);root.querySelector('.mgtry').scrollIntoView({block:'start'})})})})}

// ---------- проверка ----------
function check(root,id){let A;if(id)A=[byT[id]];else{const pr=t=>{const c=S.t[t.id]||{};return c.try&&!c.chk?0:c.try?1:2};A=shuf(shuf(T).sort((a,b)=>pr(a)-pr(b)||(pr(a)===2?a.b-b.b:0)).slice(0,5))}
 const R=[];let i=0;
 const ask=()=>{const t=A[i],O=shuf(t.chk.o);
  root.innerHTML='<a class="back" href="'+(id?'#fde-t-'+id:'#fde')+'">← '+(id?esc(byT[id].n):'Маршрут')+'</a><div class="mgc"><h1>'+(id?'Новая ситуация':'Проверка')+'</h1>'+(i===0?'<p class="lead">'+(id?'Сначала скажи свой ответ вслух, потом выбери.':'Пять ситуаций из разных тем. Сначала ответь вслух, потом выбери. Разбор в конце.')+'</p>':'')+(id?'':'<p class="anal">Ситуация '+(i+1)+' из '+A.length+'</p>')+'<p class="mgs big" id="fdqh">'+esc(t.chk.s)+'</p><div class="mgo" role="group" aria-labelledby="fdqh">'+O.map((o,j)=>'<button type="button" data-j="'+j+'">'+esc(o[0])+'</button>').join('')+'</div></div>';
  root.querySelector('.mgo').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;R.push([t,O[+b.dataset.j]]);i++;if(i<A.length){ask();scrollTo(0,0)}else done()})};
 const done=()=>{R.forEach(([t,o])=>{const c=st(t.id);c.seen=1;if(o[1]===2)c.chk=(c.chk||0)+1;c.srs=CORE.srs.grade(c.srs,o[1]===2?3:o[1]===1?2:1)});save();CORE.log('fde');const g=R.filter(r=>r[1][1]===2).length;
  root.innerHTML='<a class="back" href="#fde">← Маршрут</a><div class="mgc"><h1>'+(id?(g?'Точно':'Есть вариант сильнее'):g+' из '+R.length+' точно')+'</h1>'+
  R.map(([t,o])=>{const b=t.chk.o[0];return '<article class="mgfb '+(o[1]===2?'ok':o[1]===1?'mid':'no')+'"><h3>'+esc(t.n)+': '+(o[1]===2?'точно':o[1]===1?'рабочий вариант':'станет хуже')+'</h3>'+(id?'':'<p class="anal">'+esc(t.chk.s)+'</p>')+'<p><b>Твой выбор:</b> '+esc(o[0])+'. '+esc(o[2])+'</p>'+(o!==b?'<p><b>Сильнее так:</b> '+esc(b[0])+'. '+esc(b[2])+'</p>':'')+'<a href="#fde-t-'+t.id+'">К теме</a></article>'}).join('')+
  (id&&lvOf(id)>=3?CORE.tell.html('fde',id,false):'')+'<div class="ctl"><a class="sec" href="#fde-check" id="fdc2">Пять ситуаций</a><a class="sec" href="#fde">Маршрут</a></div></div>';
  $('fdc2').addEventListener('click',e=>{if(!id){e.preventDefault();check(root);scrollTo(0,0)}});scrollTo(0,0)};
 ask()}

// ---------- схемы: узлы, пунктирные дуги, бегущая точка ----------
let anim=0;
function draw(id,W,H,N,E,label){const P=Object.fromEntries(N.map(n=>[n.id,n]));
 const w=n=>n.w||Math.max(...n.t.map(x=>x.length))*8+28,h=n=>n.t.length>1?52:38;
 const path=e=>{const a=P[e[0]],b=P[e[1]],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,k=e[2]??.14;return 'M'+a.x+','+a.y+' Q'+(mx-(b.y-a.y)*k)+','+(my+(b.x-a.x)*k)+' '+b.x+','+b.y};
 return '<div class="mgpic fdpic"><svg id="'+id+'" viewBox="0 0 '+W+' '+H+'" role="'+(N.some(n=>n.h)?'group':'img')+'" aria-label="'+esc(label)+'">'+E.map(e=>'<path class="arc'+(e[3]?' back':'')+'" d="'+path(e)+'"/>').join('')+'<circle class="dot" r="6" cx="-20" cy="-20"/>'+
 N.map(n=>{const g='<rect x="'+(n.x-w(n)/2)+'" y="'+(n.y-h(n)/2)+'" width="'+w(n)+'" height="'+h(n)+'" rx="13"/>'+n.t.map((x,i)=>'<text x="'+n.x+'" y="'+(n.y+5+(n.t.length>1?(i?11:-9):0))+'"'+(i?' class="t2"':'')+'>'+esc(x)+'</text>').join('');
  return n.h?'<a href="'+n.h+'" class="mnd'+(n.on?' now':'')+(n.hub?' hub':'')+'"'+(n.on&&!n.quiet?' aria-current="step"':'')+(n.al?' aria-label="'+esc(n.al)+'"':'')+'>'+g+'</a>':'<g class="mnd'+(n.hub?' hub':'')+'">'+g+'</g>'}).join('')+'</svg></div>'}
function run(id){stop();const s=$(id);if(!s||RM)return;const A=[...s.querySelectorAll('.arc:not(.back)')],d=s.querySelector('.dot');let i=0,t0=0;
 const f=t=>{if(!s.isConnected)return;if(!t0)t0=t;const k=Math.min(1,(t-t0)/1500),p=A[i],q=p.getPointAtLength(p.getTotalLength()*(k<.5?2*k*k:1-2*(1-k)*(1-k)));d.setAttribute('cx',q.x);d.setAttribute('cy',q.y);if(k===1){i=(i+1)%A.length;t0=0}anim=requestAnimationFrame(f)};anim=requestAnimationFrame(f)}
function stop(){cancelAnimationFrame(anim);anim=0}

// ---------- каркас поставки ----------
function gate(root,i){const g=GATES[i],ph=matchMedia('(max-width:760px)').matches;S.g[i]=1;save();
 const N=GATES.map((x,j)=>ph?{x:j%2?245:98,y:34+j*62}:{x:80+j*(ph?0:113.4),y:j%2?150:62}).map((p,j)=>({...p,id:j,t:[(j+1)+'. '+GATES[j].n],h:'#fde-g-'+(j+1),on:j===i}));
 const E=GATES.slice(1).map((_,j)=>[j,j+1,j%2?-.16:.16]).concat(ph?[]:[[3,2,.55,1],[4,3,.55,1]]);
 root.innerHTML='<h1>Каркас поставки</h1><p class="lead">Семь ворот от просьбы отдела до решения спонсора. На каждых один вопрос, один документ и условие, при котором дальше не идём.</p>'+draw('fdg',ph?343:840,ph?440:212,N,E,'Семь ворот поставки по порядку')+
 '<div class="mgst"><div class="mgsth"><h2>'+(i+1)+'. '+esc(g.n)+'</h2></div><p class="gist">'+esc(g.q)+'</p><dl class="fdgate"><div><dt>На руках</dt><dd>'+esc(g.m)+'</dd></div><div><dt>Решает</dt><dd>'+esc(g.w)+'</dd></div><div class="ok"><dt>Идём дальше, если</dt><dd>'+esc(g.y)+'</dd></div><div class="no"><dt>Стоп, если</dt><dd>'+esc(g.x)+'</dd></div><div><dt>На Creatio</dt><dd>'+esc(g.cr)+'</dd></div></dl>'+
 '<h3 class="fdh">Темы этих ворот</h3><div class="mgks">'+g.t.map(k=>chip(byT[k])).join('')+'</div>'+
 '<div class="ctl">'+(i<6?'<a class="go1" style="--mc:'+COL+'" href="#fde-g-'+(i+2)+'">Дальше: '+esc(GATES[i+1].n)+'</a>':'<a class="go1" style="--mc:'+COL+'" href="#fde-case">Пройти это на кейсе</a>')+(i?'<a class="sec" href="#fde-g-'+i+'">Назад: '+esc(GATES[i-1].n)+'</a>':'')+'</div></div>'+
 '<p class="mglim"><b>Откуда каркас.</b> Он собран здесь из источников раздела, это не чужой стандарт. На работе сначала узнай, какой каркас уже есть, и предлагай только то, чего в нём не хватает.</p>';
 run('fdg')}

// ---------- план на 13 недель ----------
const wk=p=>p.w[1]===0?'до первого дня':p.w[0]===p.w[1]?'неделя '+p.w[0]:'недели '+p.w[0]+'–'+p.w[1];
const since=p=>S.start&&p.w[0]?', с '+day(t0()+(p.w[0]-1)*7*DAY+DAY/2):'';
function plan(root,i){const ph=matchMedia('(max-width:760px)').matches,p=PLAN[i],L=Object.keys(LANE);
 const X=ph?{r:58,n:171,p:284}:[0,185,340,495,650,785],Y=ph?[0,92,164,236,308,380]:{r:52,n:132,p:212};
 const N=L.map(l=>ph?{id:l,t:[LANE[l]],x:X[l],y:26,hub:1,w:100}:{id:l,t:[LANE[l]],x:58,y:Y[l],hub:1,w:96})
  .concat(MAP.N.map(([id,f,l,a,b])=>({id,t:[a,b],x:ph?X[l]:X[f],y:ph?Y[f]:Y[l],w:ph?108:128,h:'#fde-plan-'+f,on:f===i,quiet:1,al:a+' '+b+', '+wk(PLAN[f])})),[{id:'end',t:['Решение','неделя 13'],x:ph?171:X[5],y:ph?Y[5]:Y.n,w:ph?108:100,h:'#fde-plan-5',on:i===5,quiet:1}]);
 const by=k=>p.s.map((x,j)=>[x,j]).filter(([x])=>x[0]===k);
 const li=([x,j])=>'<div class="fdps"><label><input type="checkbox" data-j="'+j+'"'+(S.plan[pk(i,j)]?' checked':'')+'><span>'+esc(x[1])+'<em>Зачем сейчас: '+esc(x[2][0].toLowerCase()+x[2].slice(1))+'.</em></span></label>'+(x[3]||x[4]?'<p>'+(x[3]?'<a href="'+x[3][1]+'">'+esc(x[3][0])+' →</a>':'')+(x[4]?'<b>Проверь с юристом</b>':'')+'</p>':'')+'</div>';
 root.innerHTML='<h1>План на 13 недель</h1><p class="lead">Центр AI, правила, телеметрия, продвижение и культура в одном календаре. Одна команда проверяет всё сразу, вторую учит первая.</p>'+
 draw('fdp',ph?343:850,ph?412:262,N,MAP.E,'Три линии плана: правила, цифры, люди. Они сходятся в первой команде и в решении на неделе 13.')+
 '<div class="mgtabs" role="group" aria-label="Этапы плана">'+PLAN.map((x,j)=>'<a href="#fde-plan-'+j+'" class="'+(j===i?'on':'')+'"'+(j===i?' aria-current="step"':'')+'><span>'+esc(x.n)+'<small>'+wk(x)+'</small></span></a>').join('')+'</div>'+
 '<div class="mgst" id="fdph"><div class="mgsth"><h2>'+esc(p.n)+'</h2><span class="anal">'+wk(p)+since(p)+'</span></div><p class="gist">'+esc(p.goal)+'</p>'+
 (i?L.filter(l=>by(l).length).map(l=>'<section class="fdlane"><h3>'+LANE[l]+'</h3><div>'+by(l).map(li).join('')+'</div></section>').join('')
  :'<ul class="fdpre">'+PRE.map(x=>{const ok=preOk(x);return '<li><a class="mgk'+(ok?' done':'')+'" href="'+preHref(x)+'"><span>'+esc(x[2])+'</span>'+(ok?'<em>сделано</em>':'')+'</a></li>'}).join('')+'</ul>')+
 (i===5?'<h3 class="fdh">Какой центр получился</h3><dl class="fdq">'+FORK.map(([a,b])=>'<div><dt>'+esc(a)+'</dt><dd>'+esc(b)+'</dd></div>').join('')+'</dl><p>Дальше вторая платформа. Правила, реестр и лист метрик остаются прежними, меняются только <a href="#fde-pl-own">ответы на восемь вопросов</a>. Если пришлось переписывать правила, значит, они были привязаны к первой.</p>':'')+
 '<dl class="fdgate two"><div class="ok"><dt>Готово, если</dt>'+p.ok.map(x=>'<dd>'+esc(x)+'</dd>').join('')+'</div><div class="no"><dt>'+(i?'Стоп, если':'Если не успеваешь')+'</dt>'+p.no.map(x=>'<dd>'+esc(x)+'</dd>').join('')+'</div></dl>'+
 '<div class="ctl">'+(i<5?'<a class="go1" style="--mc:'+COL+'" href="#fde-plan-'+(i+1)+'">Дальше: '+esc(PLAN[i+1].n)+'</a>':'<a class="go1" style="--mc:'+COL+'" href="#fde-kit-rep">Шаблон отчёта</a>')+(i?'<a class="sec" href="#fde-plan-'+(i-1)+'">Назад: '+esc(PLAN[i-1].n)+'</a>':'')+'</div></div>'+
 '<h2 class="hh">Что за чем и зачем</h2><ul class="fddep">'+DEP.map(([a,b,c])=>'<li><b>'+esc(a)+'</b><i aria-label="раньше, чем">→</i><b>'+esc(b)+'</b><span>'+esc(c)+'</span></li>').join('')+'</ul>'+
 '<p class="mglim"><b>Насколько это надёжно.</b> Порядок собран из исследований и опыта компаний, прямой проверки такого плана нет. Сроки, 60%, «на четверть» и «в полтора раза» предложены здесь: согласуй свои. К следующему этапу иди по признаку «готово», а не по дате. Пункты с пометкой юриста не являются консультацией.</p>';
 root.querySelectorAll('.fdps input').forEach(b=>b.addEventListener('change',()=>{const k=pk(i,b.dataset.j);if(b.checked){S.plan[k]=1;CORE.log('fde')}else delete S.plan[k];save()}));
 run('fdp')}

// ---------- Creatio ----------
const refA=(n,h)=>'<a class="mgk sim" href="https://claude.ai/artifact/'+esc(S.ref)+'#'+esc(h)+'" target="_blank" rel="noopener"><span>'+esc(n)+' ↗</span></a>';
function creatio(root){const ph=matchMedia('(max-width:760px)').matches;
 const N=ph?[{id:'me',t:['Ты'],x:60,y:34,hub:1},{id:'ac',t:['Academy'],x:262,y:34},{id:'ag',t:['Агент-разработчик','с AI toolkit'],x:110,y:124},{id:'cl',t:['clio'],x:285,y:178},{id:'dev',t:['Среда разработки'],x:110,y:240},{id:'st',t:['AI Studio'],x:285,y:300},{id:'pr',t:['Продакшен'],x:80,y:350},{id:'us',t:['Люди и клиенты'],x:252,y:404}]
  :[{id:'me',t:['Ты'],x:60,y:120,hub:1},{id:'ac',t:['Academy'],x:110,y:36},{id:'ag',t:['Агент-разработчик','с AI toolkit'],x:235,y:120},{id:'cl',t:['clio'],x:390,y:60},{id:'dev',t:['Среда разработки'],x:530,y:120},{id:'st',t:['AI Studio'],x:530,y:226},{id:'pr',t:['Продакшен'],x:720,y:60},{id:'us',t:['Люди и клиенты'],x:745,y:200}];
 const E=[['me','ag',.2],['ag','cl',.2],['cl','dev',.2],['dev','pr',-.2],['dev','st',.1],['st','us',.2],['pr','us',.2],['ac','me',.2]];
 root.innerHTML='<h1>Creatio: первая практика</h1><p class="lead">Общий каркас проходит проверку на настоящей платформе. Девять заданий, каждое из шагов по 15 минут.</p>'+draw('fdc',ph?343:840,ph?436:268,N,E,'Ты даёшь задачу агенту с набором для разработки. Через clio он меняет среду разработки. Изменения едут в продакшен. Агенты из AI Studio работают с людьми и клиентами.')+
 '<dl class="fdtools">'+CR.TOOLS.map(([n,d,u])=>'<div><dt>'+ext(n,u)+'</dt><dd>'+esc(d)+'</dd></div>').join('')+'</dl>'+
 '<ol class="fdlist">'+CR.STEPS.map((l,i)=>{const n=labN(l);return '<li><a href="#fde-do-'+l.id+'"><b>'+esc(l.n)+'</b><span>'+esc(l.why)+'</span><em>'+(n===l.d.length?'Сделано':n?n+' из '+l.d.length+' шагов':l.d.length+(l.d.length<5?' шага':' шагов'))+'</em></a></li>'}).join('')+'</ol>'+
 '<section class="fdref"><h2>Твой справочник по Creatio</h2>'+(S.ref?'<p>Подключён. В заданиях есть ссылки прямо в нужную вкладку: справочник отвечает «как сделать», здесь ты делаешь и объясняешь.</p>'+'<div class="mgks">'+[['Карта','arch'],['Пресейл и демо','presale'],['Повторение терминов','review'],['FDE','fde']].map(x=>refA(...x)).join('')+'</div><button type="button" class="sec" id="fdrx">Отключить</button>'
  :'<p>Вставь ссылку на свой артефакт со справочником, и в заданиях появятся переходы к его гайдам. Адрес останется только в этом браузере.</p><div class="fdrow"><input class="inp" id="fdri" aria-label="Ссылка на справочник" placeholder="https://claude.ai/artifact/…"><button type="button" class="sec" id="fdrs">Подключить</button></div><p class="mgmeta" id="fdrn" aria-live="polite"></p>')+'</section>'+
 '<h2 class="hh">Следующая платформа</h2><p>Восемь одинаковых вопросов к любой платформе. Ответы на них дают разговор на равных с её архитектором уже в первый день.</p><div class="mgks">'+PL.map(p=>'<a class="mgk" href="#fde-pl-'+p.id+'"><span>'+esc(p.n)+'</span></a>').join('')+'<a class="mgk sim" href="#fde-pl-own"><span>Своя</span></a></div>'+src(['ctk','cgh','clo','crn','cst','cev','ctc','cag','cdl']);
 if(S.ref)$('fdrx').addEventListener('click',()=>{S.ref='';save();creatio(root)});
 else{const go=()=>{if(setRef($('fdri').value)){creatio(root);see(root.querySelector('.fdref'))}else $('fdrn').textContent='Нужна ссылка вида https://claude.ai/artifact/…'};$('fdrs').addEventListener('click',go);$('fdri').addEventListener('keydown',e=>{if(e.key==='Enter')go()})}
 run('fdc')}
function setRef(v){const m=String(v).trim().match(/^(?:https:\/\/claude\.ai\/(?:code\/)?artifact\/)?([A-Za-z0-9-]{16,40})(?:[/?#].*)?$/);if(!m)return false;S.ref=m[1];save();return true}

// ---------- практика руками ----------
function lab(root,l){const mk=S.lab[l.id]||(S.lab[l.id]={}),back=l.cr?['#fde-cr','Creatio']:['#fde','Маршрут'],A=l.cr?CR.STEPS:LABS,nx=A[A.findIndex(x=>x.id===l.id)+1];
 root.innerHTML='<a class="back" href="'+back[0]+'">← '+back[1]+'</a><div class="mgc"><span class="mglv">Руками, '+l.d.length+' × 15 минут</span><h1>'+esc(l.n)+'</h1><p class="gist">'+esc(l.why)+'</p>'+
 '<section class="mggo"><h2>Шаги</h2>'+l.d.map((x,i)=>'<label><input type="checkbox" data-i="'+i+'"'+(mk[i]?' checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</section>'+
 (l.cmd?'<section><h2>Что вставить</h2>'+l.cmd.map(([n,c,e])=>'<div class="fdcmd"><div class="fdch"><b>'+esc(n)+'</b>'+copyBtn(c)+'</div><pre'+(c.length>200?' class="wr"':'')+'><code>'+esc(c)+'</code></pre><p class="anal">Ожидается: '+esc(e)+'</p></div>').join('')+'</section>':'')+
 (l.say?'<section class="mgtry"><h2>Объясни вслух</h2><p class="mgs">'+esc(l.say)+'</p></section>':'')+
 (l.done?'<p class="mglim"><b>Готово, если:</b> '+esc(l.done[0].toLowerCase()+l.done.slice(1))+'</p>':'')+
 (l.ref&&S.ref?'<h3 class="fdh">В твоём справочнике</h3><div class="mgks">'+l.ref.map(x=>refA(...x)).join('')+'</div>':'')+
 (l.ext||l.go||l.kit?'<h3 class="fdh">Открыть рядом</h3><ul class="fdext">'+(Array.isArray(l.ext?.[0])?l.ext:l.ext?[l.ext]:[]).map(x=>'<li>'+ext(...x)+'</li>').join('')+(l.go?'<li><a href="'+l.go[1]+'">'+esc(l.go[0])+'</a></li>':'')+(l.kit?'<li><a href="#fde-kit-'+l.kit[1]+'">Шаблон: '+esc(l.kit[0])+'</a></li>':'')+'</ul>':'')+
 '<div class="ctl">'+(nx?'<a class="sec" href="#fde-do-'+nx.id+'">Следующее: '+esc(nx.n)+'</a>':'')+'</div></div>';
 root.querySelectorAll('.mggo input').forEach(b=>b.addEventListener('change',()=>{mk[b.dataset.i]=b.checked?1:0;save();if(b.checked)CORE.log('fde')}))}

// ---------- платформы ----------
function plat(root,id){const p=PL.find(x=>x.id===id),own=!p;
 root.innerHTML='<a class="back" href="#fde-cr">← Creatio</a><h1>Восемь вопросов к платформе</h1><div class="mgks fdpl">'+PL.map(x=>'<a class="mgk'+(x.id===id?' on':'')+'"'+(x.id===id?' aria-current="page"':'')+' href="#fde-pl-'+x.id+'"><span>'+esc(x.n)+'</span></a>').join('')+'<a class="mgk'+(own?' on':'')+'"'+(own?' aria-current="page"':'')+' href="#fde-pl-own"><span>Своя</span></a></div>'+
 '<p class="gist">'+esc(own?'Заполни по документации новой платформы. Пустое поле и есть твой вопрос её архитектору. Хранится только в этом браузере.':p.lead)+'</p>'+
 '<dl class="fdq">'+PQ.map((x,i)=>'<div><dt'+(own?' id="fdo'+i+'"':'')+'>'+esc(x)+'</dt><dd>'+(own?'<textarea rows="2" data-o="'+i+'" aria-labelledby="fdo'+i+'">'+esc(S.own[i]||'')+'</textarea>':esc(p.a[i]))+'</dd></div>').join('')+'</dl>'+
 (own?'<div class="ctl"><button type="button" class="go" id="fdoc">Скопировать</button><span class="mgmeta" id="fdon" aria-live="polite"></span></div>':'<p class="anal">По документации на '+AT+'. На живой среде не проверялось.</p>'+src(p.src));
 if(own){root.querySelectorAll('[data-o]').forEach(t=>t.addEventListener('input',()=>{S.own[t.dataset.o]=t.value;save()}));
  $('fdoc').addEventListener('click',()=>(navigator.clipboard?.writeText('# Платформа\n\n'+PQ.map((q,i)=>'## '+q+'\n'+((S.own[i]||'').trim()||'Спросить у архитектора')).join('\n\n')+'\n')||Promise.reject()).then(()=>{$('fdon').textContent='Скопировано.';CORE.log('fde')},()=>$('fdon').textContent='Браузер не дал скопировать.'))}}

// ---------- сквозной кейс ----------
function kase(root){let i=0;const log=[];
 root.innerHTML='<div class="mgc"><h1>Сквозной кейс</h1><p class="lead">Один клиент, восемь решений: от просьбы «нужен агент» до отчёта директору. История вымышленная. Сначала ответь вслух, потом выбери.</p>'+(S.cs?'<p class="anal">Лучший проход: '+S.cs.best+' сильных решений из '+CASE.length+'.</p>':'')+'<div id="fdlog"></div><div id="fdturn"></div></div>';
 const turn=()=>{const c=CASE[i],O=shuf(c.o);$('fdturn').innerHTML='<p class="anal">Решение '+(i+1)+' из '+CASE.length+'</p><h2>'+esc(c.n)+'</h2><p class="mgs" id="fdcs">'+esc(c.s)+'</p><div class="mgo" role="group" aria-labelledby="fdcs">'+O.map((o,j)=>'<button type="button" data-j="'+j+'">'+esc(o[0])+'</button>').join('')+'</div>';if(i)see($('fdturn'));
  $('fdturn').querySelector('.mgo').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=O[+b.dataset.j];log.push(o[1]);
   $('fdturn').innerHTML='<h2>'+esc(c.n)+'</h2><p class="mgmine"><b>Твоё решение:</b> '+esc(o[0])+'</p><div class="mgfb '+(o[1]===2?'ok':o[1]?'mid':'no')+'"><h3>Что было дальше</h3><p>'+esc(o[2])+'</p>'+(o[1]<2?'<p><b>Сильнее так:</b> '+esc(c.o[0][0])+'. '+esc(c.o[0][2])+'</p>':'')+'</div><div class="ctl"><button type="button" class="go" id="fdnx">'+(i+1<CASE.length?'Дальше':'Итог')+'</button><a class="sec" href="#fde-t-'+c.t+'">Тема: '+esc(byT[c.t].n)+'</a></div>';see($('fdturn'));
   $('fdnx').addEventListener('click',()=>{$('fdlog').insertAdjacentHTML('beforeend','<p class="fddoc"><b>'+esc(c.n)+'</b><span>'+esc(c.doc)+'</span></p>');i++;i<CASE.length?turn():end()})})};
 const end=()=>{const g=log.filter(x=>x===2).length,w=CASE.filter((_,j)=>log[j]<2);S.cs={best:Math.max(S.cs?.best||0,g),n:(S.cs?.n||0)+1,at:Date.now()};save();CORE.log('fde');
  $('fdturn').innerHTML='<h2>Проект дошёл до решения</h2><p>Сильных решений '+g+' из '+CASE.length+'. Выше история в документах: так выглядит чистый путь проекта, если на каждом шаге выбрать сильный вариант.</p>'+(w.length?'<h3 class="fdh">Повторить</h3><div class="mgks">'+[...new Set(w.map(c=>c.t))].map(k=>chip(byT[k])).join('')+'</div>':'')+
  '<section class="mgtry"><h2>Теперь сам</h2><p class="mgs">Расскажи этот проект директору за минуту: вывод, цифра до и после, цена, что не вышло, просьба.</p><details class="mgd"><summary>Сравнить с образцом</summary><p class="mgq">'+esc(byT.report.try.a)+'</p></details></section><div class="ctl"><button type="button" class="go" id="fdre">Пройти ещё раз</button><a class="sec" href="#mgr-s-cfo">Защитить цифры перед финансовым директором</a></div>';see($('fdturn'));
  $('fdre').addEventListener('click',()=>{kase(root);scrollTo(0,0)})};
 turn()}

// ---------- калькулятор эффекта ----------
const NUM=[['Агент в процессе','fde-calc'],['Команда с агентом','fde-calc-team'],['Где хорошо, а где нет','fde-where']];
const numTabs=h=>'<nav class="mgks fdpl" aria-label="Расчёты">'+NUM.map(([n,x])=>'<a class="mgk'+(x===h?' on':'')+'"'+(x===h?' aria-current="page"':'')+' href="#'+x+'"><span>'+n+'</span></a>').join('')+'</nav>';
const CF=[['n','Случаев в месяц',900,'шт.'],['t0','Работа на случай до агента',18,'мин'],['r','Проверка черновика',4,'мин'],['p','Черновики без правок',76,'%'],['f','Исправить неудачный черновик',20,'мин'],['h','Час работы',30,'в деньгах'],['c','Модель на один случай',.1,'в деньгах'],['m','Поддержка в месяц',900,'в деньгах'],['b','Запуск, один раз',12000,'в деньгах']];
function eff(v){const saved=v.t0-v.r-(1-v.p/100)*v.f,hours=v.n*saved/60,val=hours*v.h,cost=v.n*v.c+v.m,net=val-cost;
 const need=v.n*v.h&&v.f?100*(1-(v.t0-v.r-cost*60/(v.n*v.h))/v.f):NaN;return {saved,hours,val,cost,net,pay:net>0?v.b/net:Infinity,need}}
const nf=(x,d=0)=>(Object.is(Math.round(x),-0)?0:x).toLocaleString('ru-RU',{maximumFractionDigits:d}).replace('-','−');
function calc(root){const V=S.calc||(S.calc=Object.fromEntries(CF.map(f=>[f[0],f[2]])));
 root.innerHTML=numTabs('fde-calc')+'<h1>Калькулятор эффекта</h1><p class="lead">Считает пользу вместе с проверкой, ошибками и поддержкой. Цифры в полях из вымышленного кейса, поставь свои. Валюта любая, одна на все поля.</p><div class="fdcalc"><form id="fdf">'+CF.map(([k,n,,u])=>'<label for="fdv-'+k+'"><span>'+esc(n)+'</span><input class="inp" id="fdv-'+k+'" type="number" inputmode="decimal" min="0" step="any" data-k="'+k+'" value="'+V[k]+'"><em>'+u+'</em></label>').join('')+'</form><div id="fdout" aria-live="polite"></div></div>'+
 '<p class="mglim"><b>Чего здесь нет.</b> Скорость для клиента, риск и настроение команды калькулятор не считает. Назови их отдельно, не превращая в деньги.</p><div class="ctl"><a class="sec" href="#fde-t-cost">Тема: цена одного случая</a><button type="button" class="sec" id="fdz">Вернуть пример</button></div>';
 const out=()=>{const a=eff(V),b=eff({...V,p:Math.max(0,V.p-15),n:V.n*.7});
  const pay=x=>x.net<=0?'не окупится':x.pay<1?'меньше месяца':nf(x.pay,1)+' мес.';
  const row=(n,f)=>'<tr><th scope="row">'+n+'</th><td>'+f(a)+'</td><td>'+f(b)+'</td></tr>';
  const say=a.net<=0?a.val<=0?'По этим цифрам агент не экономит время: проверка и правки съедают всё сбережённое.':'По этим цифрам проект не окупается: польза '+nf(a.val)+' в месяц, расход '+nf(a.cost)+'.':'Агент освобождает около '+nf(a.hours)+' часов в месяц. За вычетом расходов это '+nf(a.net)+' в месяц, если часы действительно пойдут в дело. Осторожная оценка: '+nf(b.net)+'.';
  const need=!isFinite(a.need)?'':a.need>100?'Даже без единой ошибки проект не окупит ежемесячные расходы. Смотри на время проверки и объём.':a.need<=0?'Ежемесячные расходы окупаются при любой доле без правок. Проверь, не завышено ли время «до».':'Порог остановки: если без правок проходит меньше '+Math.ceil(a.need)+'%, агент стоит дороже, чем помогает.';
  $('fdout').innerHTML='<table><thead><tr><td></td><th scope="col">По твоим цифрам</th><th scope="col">Осторожно</th></tr></thead><tbody>'+row('Сбережено на случае',x=>nf(x.saved,1)+' мин')+row('Часов в месяц',x=>nf(x.hours))+row('Польза в месяц',x=>nf(x.val))+row('Расход в месяц',x=>nf(x.cost))+row('<b>Остаётся</b>',x=>'<b>'+nf(x.net)+'</b>')+row('Запуск окупится за',pay)+'</tbody></table><p class="anal">«Осторожно»: без правок на 15 пунктов меньше, случаев на 30% меньше.</p>'+(need?'<p class="mgset">'+need+'</p>':'')+'<h3>Фраза для отчёта</h3><p class="mgq">'+esc(say)+'</p>'+copyBtn(say)};
 $('fdf').addEventListener('input',e=>{const k=e.target.dataset.k,x=parseFloat(e.target.value);V[k]=isFinite(x)&&x>=0?(k==='p'?Math.min(100,x):x):0;save();out()});
 $('fdf').addEventListener('change',()=>CORE.log('fde'));$('fdf').addEventListener('submit',e=>e.preventDefault());
 $('fdz').addEventListener('click',()=>{S.calc=null;save();calc(root)});out()}

// Команда разработки: чистые часы = сбережено − проверка − переделка. Цена изменения включает часы проверки и переделки.
const TF=[['n','Людей в команде',10,'чел.'],['s','Сбережено на человека в месяц',16,'ч'],['r','Больше проверки, на человека',5,'ч'],['w','Переделка за агентом, на человека',2,'ч'],['q','Доля часов, ушедших в ценную работу',50,'%'],['h','Час работы',50,'в деньгах'],['l','Лицензия и токены на человека',200,'в деньгах'],['m','Поддержка и среда в месяц',400,'в деньгах'],['e','Обучение и спад на старте, на человека',20,'ч один раз'],['a','Принятых изменений в месяц без возврата',40,'шт.']];
function teamEff(v){const net=v.s-v.r-v.w,val=v.n*Math.max(0,net)*v.q/100*v.h-(net<0?v.n*-net*v.h:0),cost=v.n*v.l+v.m,left=val-cost,one=v.n*v.e*v.h;
 return {net,val,cost,left,one,pay:left>0?one/left:Infinity,unit:v.a?(cost+v.n*(v.r+v.w)*v.h)/v.a:NaN,needQ:net>0&&v.n*v.h?100*cost/(v.n*net*v.h):NaN}}
function calcTeam(root){const V=S.team||(S.team=Object.fromEntries(TF.map(f=>[f[0],f[2]])));
 root.innerHTML=numTabs('fde-calc-team')+'<h1>Команда с агентом</h1><p class="lead">Окупается ли агент-разработчик, решает не цена модели, а проверка и то, куда ушло время. Цифры в полях вымышлены, поставь свои.</p><div class="fdcalc"><form id="fdf">'+TF.map(([k,n,,u])=>'<label for="fdv-'+k+'"><span>'+esc(n)+'</span><input class="inp" id="fdv-'+k+'" type="number" inputmode="decimal" min="0" step="any" data-k="'+k+'" value="'+V[k]+'"><em>'+u+'</em></label>').join('')+'</form><div id="fdout" aria-live="polite"></div></div>'+
 '<p class="mglim"><b>Как читать.</b> Это освобождённое время, переведённое в деньги, а не сокращение затрат. Затраты сократились, только когда видна строка бюджета: не продлён подрядчик или отключена лицензия. При оплате работы по часам экономия может даже уменьшить выручку.</p><div class="ctl"><a class="sec" href="#fde-t-cost">Тема: цена одного случая</a><button type="button" class="sec" id="fdz">Вернуть пример</button></div>';
 const out=()=>{const a=teamEff(V),b=teamEff({...V,q:100}),row=(n,f)=>'<tr><th scope="row">'+n+'</th><td>'+f(a)+'</td><td>'+f(b)+'</td></tr>',pay=x=>x.left<=0?'не окупится':x.pay<1?'меньше месяца':nf(x.pay,1)+' мес.';
  const say=a.net<=0?'По этим цифрам агент не сберегает время команде: проверка и переделка съедают всё.':a.left<=0?'Команда освобождает '+nf(a.net,1)+' ч на человека в месяц, но в ценную работу уходит только '+nf(V.q)+'% из них. Польза '+nf(a.val)+', расход '+nf(a.cost)+': пока не окупается.':'Команда освобождает '+nf(a.net,1)+' ч на человека в месяц, после расходов остаётся '+nf(a.left)+' в месяц. Это освобождённое время, а не сокращение затрат.';
  const need=!isFinite(a.needQ)?'':a.needQ>100?'Даже если все часы уйдут в дело, расходы не покроются. Начни с проверки и переделки.':'Порог: расходы покрываются, если в ценную работу уходит не меньше '+Math.ceil(a.needQ)+'% освободившихся часов.';
  $('fdout').innerHTML='<table><thead><tr><td></td><th scope="col">По твоим цифрам</th><th scope="col">Если в дело уйдут все часы</th></tr></thead><tbody>'+row('Чистых часов на человека',x=>nf(x.net,1))+row('Польза в месяц',x=>nf(x.val))+row('Расход в месяц',x=>nf(x.cost))+row('<b>Остаётся</b>',x=>'<b>'+nf(x.left)+'</b>')+row('Старт, один раз',x=>nf(x.one))+row('Старт окупится за',pay)+'</tbody></table>'+(isFinite(a.unit)?'<p class="anal">Одно принятое изменение стоит '+nf(a.unit)+' вместе с проверкой и переделкой.</p>':'')+(need?'<p class="mgset">'+need+'</p>':'')+'<h3>Фраза для отчёта</h3><p class="mgq">'+esc(say)+'</p>'+copyBtn(say)};
 $('fdf').addEventListener('input',e=>{const k=e.target.dataset.k,x=parseFloat(e.target.value);V[k]=isFinite(x)&&x>=0?(k==='q'?Math.min(100,x):x):0;save();out()});
 $('fdf').addEventListener('change',()=>CORE.log('fde'));$('fdf').addEventListener('submit',e=>e.preventDefault());
 $('fdz').addEventListener('click',()=>{S.team=null;save();calcTeam(root)});out()}

// ---------- где хорошо, а где нет ----------
// Строка: tm команда, w тип работы, f поток, q качество, c цена. f, q, c: 1 лучше, 0 так же, -1 хуже, '' мало данных
const WORK=['Новая функция','Правка старого','Ошибка','Тесты','Настройка без кода','Документы'];
const WF=[['f','Поток',['быстрее','так же','медленнее']],['q','Качество',['лучше','не хуже','хуже']],['c','Цена изменения',['ниже','такая же','выше']]];
const WEX=[{tm:'Претензии',w:3,f:1,q:0,c:0},{tm:'Претензии',w:1,f:1,q:-1,c:-1},{tm:'Претензии',w:0,f:0,q:0,c:-1},{tm:'Возвраты',w:5,f:'',q:'',c:''}];
function verdict({f,q,c}){if([f,q,c].includes(''))return ['none','Мало данных','Решение не принимай. Запиши, чего не хватает и когда посмотришь снова.'];
 if(f>0&&q>=0&&c>=0)return ['ok','Расширять','Прочитай 10 изменений, чтобы понять, почему здесь получилось.'];
 if(f>0&&q<0)return ['mid','Чинить','Меньше изменение, больше тестов и проверки.'];
 if(f===0&&q>=0&&c<0)return ['mid','Искать затор','Чаще всего это проверка, требования или среда.'];
 if(f<0&&q<0&&c<0)return ['no','Остановить','На этом типе работ. Расскажи команде, что узнали.'];
 return ['mid','Разобрать вручную','Знаки расходятся. Прочитай 10–20 изменений и поговори с командой.']}
function where(root){const ex=!S.wh.length,R=ex?WEX.map(x=>({...x})):S.wh;
 const sel=(r,i,[k,n,O])=>'<label><span>'+n+'</span><select class="inp" data-i="'+i+'" data-k="'+k+'">'+[['','мало данных'],['1',O[0]],['0',O[1]],['-1',O[2]]].map(([v,t])=>'<option value="'+v+'"'+(String(r[k])===v?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 const vd=r=>{const [c,a,b]=verdict(r);return '<div class="mgfb '+(c==='none'?'':c)+'"><h3>'+a+'</h3><p>'+b+'</p></div>'};
 root.innerHTML=numTabs('fde-where')+'<h1>Где хорошо, а где нет</h1><p class="lead">Одна строка на пару «команда и тип работы». Сравнивай с замером «до» и порогами, которые записали до пилота.</p>'+(ex?'<p class="anal">Сейчас здесь вымышленный пример. Измени любую строку, и таблица станет твоей.</p>':'')+
 '<ol class="fdwh">'+R.map((r,i)=>'<li><div class="fdwr"><label><span>Команда</span><input class="inp" data-i="'+i+'" data-k="tm" value="'+esc(r.tm)+'"></label><label><span>Тип работы</span><select class="inp" data-i="'+i+'" data-k="w">'+WORK.map((w,j)=>'<option value="'+j+'"'+(j===r.w?' selected':'')+'>'+w+'</option>').join('')+'</select></label>'+WF.map(f=>sel(r,i,f)).join('')+'</div><div class="fdwv" id="fdw'+i+'" aria-live="polite">'+vd(r)+'</div><button type="button" class="sec" data-del="'+i+'" aria-label="Убрать строку '+(i+1)+'">Убрать</button></li>').join('')+'</ol>'+
 '<div class="ctl"><button type="button" class="go" id="fdwa">Добавить строку</button><button type="button" class="sec" id="fdwc">Скопировать для отчёта</button><span class="mgmeta" id="fdwn" aria-live="polite"></span></div>'+
 '<p class="mglim"><b>Границы.</b> Строка про команду, не про человека: меньше пяти человек не показывай. Одна команда за месяц докажет только крупный эффект. Таблица хранится в этом браузере, но настоящие названия клиентов сюда лучше не писать.</p><div class="ctl"><a class="sec" href="#fde-t-where">Тема: где хорошо, а где нет</a><a class="sec" href="#fde-t-queue">Тема: затор в проверке</a></div>';
 const own=()=>{if(S.wh!==R)S.wh=R;save()};
 const L=root.querySelector('.fdwh');
 L.addEventListener('input',e=>{const {i,k}=e.target.dataset;if(k==null)return;const v=e.target.value;R[i][k]=k==='tm'?v:v===''?'':+v;own();if(k!=='tm')$('fdw'+i).innerHTML=vd(R[i])});
 L.addEventListener('change',()=>CORE.log('fde'));
 L.addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(!b)return;R.splice(+b.dataset.del,1);own();where(root);$('fdwa').focus()});
 $('fdwa').addEventListener('click',()=>{R.push({tm:R.at(-1)?.tm||'',w:0,f:'',q:'',c:''});own();where(root);root.querySelector('.fdwh li:last-child .inp').focus()});
 $('fdwc').addEventListener('click',()=>{const t='# Где хорошо, а где нет\n\n'+R.map(r=>'- '+(r.tm||'Команда')+', '+WORK[r.w].toLowerCase()+': '+WF.map(([k,n,O])=>n.toLowerCase()+' '+(r[k]===''?'мало данных':O[1-r[k]])).join(', ')+'. Решение: '+verdict(r)[1].toLowerCase()+'.').join('\n')+'\n';
  (navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>$('fdwn').textContent='Скопировано.',()=>$('fdwn').textContent='Браузер не дал скопировать.')})}

// ---------- шаблоны и источники ----------
const KG=[['client','С клиентом'],['rules','Правила'],['people','Люди'],['nums','Цифры']];
function kit(root,id){const one=k=>'<details class="fdkit" id="fdk-'+k.id+'"'+((id?k.id===id:k===KIT[0])?' open':'')+'><summary><h3>'+esc(k.n)+'</h3><span>'+esc(k.d)+'</span></summary><pre class="wr">'+esc(k.x)+'</pre>'+copyBtn(k.x)+'</details>';
 root.innerHTML='<h1>Шаблоны</h1><p class="lead">Страницы, с которыми можно прийти на работу. Скопируй и заполни под свой случай. Все сразу не нужны: в <a href="#fde-plan">плане</a> видно, какая когда пригодится.</p>'+KG.map(([g,n])=>'<h2 class="hh">'+n+'</h2>'+KIT.filter(k=>k.g===g).map(one).join('')).join('')+'<p class="mglim"><b>Набор растёт с поля.</b> После каждого проекта поправь один шаблон. <a href="#fde-t-reuse">Как возвращать сделанное в набор</a>.</p>';
 if(id)setTimeout(()=>$('fdk-'+id)?.scrollIntoView({block:'start'}),0)}
function sources(root){const G=[['r','Исследования','Проверено на многих людях или задачах, с оговорками в описании.'],['p','Опыт практиков и компаний','Проверено делом, но без сравнения с теми, кто делал иначе.'],['v','Документация и материалы поставщиков','Точны про свой продукт и меняются каждый месяц.']];
 root.innerHTML='<h1>На чём основано</h1><p class="lead">Источники прочитаны '+AT+' и '+AT2+'. Клиент, цифры и фразы в примерах придуманы для тренировки.</p>'+G.map(([k,n,d])=>'<h2 class="hh">'+n+'</h2><p>'+d+'</p><ul class="mgsrc big">'+Object.values(SRC).filter(s=>s[0]===k).map(s=>'<li>'+ext(s[1],s[2])+'<span>'+esc(s[3])+'</span></li>').join('')+'</ul>').join('')}

function show(h){stop();$('fde').hidden=false;const root=$('fdebody');root.className='wrap mg fd';let m;
 if((m=h.match(/^fde-ref-([A-Za-z0-9-]{16,40})$/))){setRef(m[1]);history.replaceState(null,'','#fde-cr');h='fde-cr'}
 if((m=h.match(/^fde-t-(\w+)$/))&&byT[m[1]]){topic(root,byT[m[1]]);return byT[m[1]].n}
 if((m=h.match(/^fde-do-(\w+)$/))&&byL[m[1]]){lab(root,byL[m[1]]);return byL[m[1]].n}
 if((m=h.match(/^fde-check(?:-(\w+))?$/))){check(root,byT[m[1]]?m[1]:null);return 'Проверка'}
 if((m=h.match(/^fde-g-([1-7])$/))){gate(root,+m[1]-1);return 'Каркас поставки'}
 if((m=h.match(/^fde-plan(?:-([0-5]))?$/))){plan(root,m[1]?+m[1]:phase());if(m[1])setTimeout(()=>root.querySelector('.mgtabs')?.scrollIntoView({block:'start'}),0);return 'План на 13 недель'}
 if((m=h.match(/^fde-kit-(\w+)$/))&&KIT.some(k=>k.id===m[1])){kit(root,m[1]);return 'Шаблоны'}
 if((m=h.match(/^fde-pl-(\w+)$/))){plat(root,m[1]);return 'Вопросы к платформе'}
 const V={'fde-cr':[creatio,'Creatio'],'fde-case':[kase,'Сквозной кейс'],'fde-calc':[calc,'Калькулятор эффекта'],'fde-calc-team':[calcTeam,'Команда с агентом'],'fde-where':[where,'Где хорошо, а где нет'],'fde-kit':[kit,'Шаблоны'],'fde-src':[sources,'На чём основано']}[h];
 if(V){V[0](root);return V[1]}
 home(root);return 'FDE'}
CORE.register({id:'fde',title:'FDE',color:COL,home:'#fde',short:'FDE',
 about:'Найти процесс, собрать агента, внедрить практику, показать результат. План на 13 недель, первая практика на Creatio.',
 lv:LVN,sub:[['Маршрут','#fde',h=>h==='fde'||h.startsWith('fde-t-')||(h.startsWith('fde-do-')&&!byL[h.slice(7)]?.cr)],['План','#fde-plan',h=>/^fde-plan(-|$)/.test(h)],['Creatio','#fde-cr',h=>h==='fde-cr'||h.startsWith('fde-pl-')||!!(h.startsWith('fde-do-')&&byL[h.slice(7)]?.cr)],['Каркас','#fde-g-1',h=>h.startsWith('fde-g-')],['Кейс','#fde-case',h=>h==='fde-case'],['Проверка','#fde-check',h=>h.startsWith('fde-check')],['Цифры','#fde-calc',h=>h.startsWith('fde-calc')||h==='fde-where'],['Шаблоны','#fde-kit',h=>h.startsWith('fde-kit')]],
 match:h=>h==='fde'||h.startsWith('fde-'),show,hide:()=>{stop();$('fde').hidden=true},
 skills:()=>[...T.map(t=>({id:'fde-'+t.id,n:t.n,g:B[t.b].n,lv:lvOf(t.id)})),...DO.map(l=>({id:'fde-do-'+l.id,n:l.n,g:l.cr?'Creatio руками':'Агенты руками',lv:lvL(l)}))],
 next:step});
})();
