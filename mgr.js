// Модуль «Руководитель»: путь из пяти ступеней, практика вслух, симуляции с голосом, проверка, маркеры, центр AI.
// Порядок для человека: сначала правило и пример, потом попытка вслух, потом симуляция и проверка, потом настоящий разговор.
(function(){
const {esc,$,shuf,RM,DAY}=CORE;const {AT,SRC,LEV,K,HEAT,SIMS,COE,DOM,CH}=window.MGR;
const ST=CORE.store('mgr-v1',{k:{},sim:{},coe:{},ch:{},snd:true,lang:'ru'});const S=ST.S,save=ST.save;
const COL='#5f6a2b',ART='https://claude.ai/artifact/T13rNcaDxu6Lhwc5f9v4sQ';
const byK=Object.fromEntries(K.map(k=>[k.id,k])),byS=Object.fromEntries(SIMS.map(s=>[s.id,s]));
const LVN=['Новое','Знакомо','Пробую вслух','Проверено','Применяю'];
const st=id=>S.k[id]||(S.k[id]={});
function lvOf(id){const c=S.k[id];if(!c)return 0;return c.life?4:c.chk&&c.try?3:c.try?2:c.seen?1:0}
function lvC(i){const c=S.coe[i];if(!c)return 0;if(c.go&&COE[i].go.every((_,j)=>c.go[j]))return 4;return S.sim[COE[i].sim]?.best===0?3:S.sim[COE[i].sim]?2:1}
const q=t=>'<p class="mgq">'+esc(t)+'</p>';
const src=a=>'<details class="mgd"><summary>На чём основано</summary><ul class="mgsrc">'+a.map(k=>{const s=SRC[k];return '<li><a href="'+esc(s[2])+'" target="_blank" rel="noopener">'+esc(s[1])+'</a><span>'+esc(s[3])+'</span></li>'}).join('')+'</ul></details>';
const sayBtn=(t,v,n)=>'<button type="button" class="mgsay" data-say="'+esc(t)+'" data-v="'+esc(v||'')+'">'+SPK+'<span>'+esc(n||'Послушать')+'</span></button>';
const SPK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const MICI='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const LG={ru:['ru-RU','Russian','по-русски'],en:['en-US','English','in English'],pl:['pl-PL','Polish','po polsku']};

// ---------- микрофон: распознавание браузера на сайте, диктовка Claude внутри Claude ----------
// Звук никуда не сохраняется: на странице остаётся только текст, и тот до ухода с экрана.
const SR=window.claude?null:(window.SpeechRecognition||window.webkitSpeechRecognition);
let dict=null,rec=null,cur=null;
CORE.onDict(d=>{if(!d)return;dict=d;
  d.onPartial(({text})=>cur&&cur.part(text));d.onFinal(({text})=>cur&&cur.fin(text));d.onState(({state})=>cur&&(state==='listening'?cur.on():cur.off()));
  document.querySelectorAll('.mgmic[hidden]').forEach(b=>b.hidden=false)});
const FILL=['как бы','типа','короче','это самое','в общем','ну','вот','значит','собственно'];
function speechNote(text,sec){const w=text.toLowerCase().replace(/[^\p{L}\s-]/gu,' ').split(/\s+/).filter(Boolean);if(w.length<3)return '';
  const t=' '+w.join(' ')+' ',f=FILL.map(x=>[x,t.split(' '+x+' ').length-1]).filter(x=>x[1]>0);
  return w.length+' слов'+(sec>2?' за '+Math.round(sec)+' с':'')+(f.length?'. Слова-паузы: '+f.map(([x,n])=>'«'+x+'»'+(n>1?' ×'+n:'')).join(', '):'. Без слов-пауз')+'.'}
function stopMic(){try{rec&&rec.abort()}catch(e){}rec=null;if(cur&&dict){try{dict.stop()?.catch?.(()=>{})}catch(e){}}cur=null}
function micHtml(id,ph){return '<div class="mgin"><textarea id="'+id+'" rows="3" placeholder="'+esc(ph)+'"></textarea><div class="mginr"><button type="button" class="mgmic" id="'+id+'m" '+(SR||dict?'':'hidden')+' aria-pressed="false">'+MICI+'<span>Сказать голосом</span></button><span class="mgmeta" id="'+id+'n" aria-live="polite"></span></div></div>'}
function wireMic(id,lang){const ta=$(id),b=$(id+'m'),n=$(id+'n');let base='',t0=0,sec=0;const lbl=s=>b.querySelector('span').textContent=s;
  const me={part:t=>{ta.value=(base+' '+t).trim()},fin:t=>{base=(base+' '+t).trim();ta.value=base},
    on:()=>{if(t0)return;t0=Date.now();b.setAttribute('aria-pressed','true');lbl('Готово');n.textContent='Слушаю'},
    off:()=>{if(t0)sec+=(Date.now()-t0)/1000;t0=0;b.setAttribute('aria-pressed','false');lbl('Сказать ещё');n.textContent=speechNote(ta.value,sec)||'';if(cur===me)cur=null}};
  const fail=m=>{b.hidden=true;n.textContent=m;if(cur===me)cur=null};
  b.addEventListener('click',()=>{CORE.hush();
    if(cur===me){if(dict)Promise.resolve(dict.stop()).catch(()=>{});else try{rec.stop()}catch(e){}return}
    stopMic();base=ta.value.trim();cur=me;
    if(dict){Promise.resolve(dict.start()).catch(e=>{if(e&&e.code==='dismissed'){cur=null;return}fail('Голосовой ввод выключен. Можно печатать.')});return}
    if(!SR)return fail('Здесь нет голосового ввода. Скажи вслух или нажми микрофон на клавиатуре.');
    const r=rec=new SR();r.lang=LG[lang||'ru'][0];r.continuous=true;r.interimResults=true;let done=0;
    r.onstart=me.on;r.onresult=e=>{let p='';for(let i=done;i<e.results.length;i++){if(e.results[i].isFinal){me.fin(e.results[i][0].transcript);done=i+1}else p+=e.results[i][0].transcript}if(p)me.part(p)};
    r.onerror=e=>{if(e.error==='no-speech'||e.error==='aborted')return;fail(e.error==='network'?'Распознавание не ответило. Скажи вслух и продолжай.':'Браузер не дал микрофон. Скажи вслух или нажми микрофон на клавиатуре.')};
    r.onend=()=>{if(cur===me||t0)me.off();if(rec===r)rec=null};
    try{r.start()}catch(e){fail('Браузер не дал микрофон. Скажи вслух и продолжай.')}});
  return ()=>ta.value.trim()}
function speak(t,v,lang){return CORE.say(t,LG[lang||'ru'][0],v?{voice:v}:{}).catch(()=>{})}
document.addEventListener('click',e=>{const b=e.target.closest('.mgsay');if(!b)return;speak(b.dataset.say,b.dataset.v,b.dataset.lang).then(w=>{if(w&&b.isConnected&&!b.nextElementSibling?.classList.contains('mgmeta'))b.insertAdjacentHTML('afterend','<span class="mgmeta">'+esc(w)+'</span>')})});

// ---------- следующий шаг ----------
function step(){const now=Date.now();
  const pl=K.find(k=>{const c=S.k[k.id];return c&&c.plan&&!c.life&&c.planDue<=now});
  if(pl)return {t:{ru:'Как прошло: «'+pl.n+'»',en:'How did it go in real life?',uk:'Як минуло: «'+pl.n+'»'},why:{ru:'В твоём плане был настоящий разговор. Отметь, что вышло.',en:'You planned a real conversation. Note how it went.',uk:'У твоєму плані була справжня розмова. Познач, що вийшло.'},href:'#mgr-k-'+pl.id};
  const due=K.find(k=>S.k[k.id]?.srs?.due<=now);
  if(due)return {t:{ru:'Повторить вслух: «'+due.n+'»',en:'Repeat aloud: one leadership skill',uk:'Повторити вголос: «'+due.n+'»'},why:{ru:'Прошло время, самое полезное вспомнить сейчас.',en:'Time has passed; recalling now helps most.',uk:'Минув час, найкорисніше згадати зараз.'},href:'#mgr-k-'+due.id};
  for(let l=1;l<=5;l++){const k=K.find(k=>k.l===l&&!S.k[k.id]?.try);
    if(k)return {t:{ru:'Новый навык: «'+k.n+'»',en:'A new leadership skill, aloud',uk:'Нова навичка: «'+k.n+'»'},why:{ru:k.why,en:'Rule, example, then your own attempt.',uk:'Правило, приклад, потім власна спроба.'},href:'#mgr-k-'+k.id};
    const s=SIMS.find(s=>s.l===l&&s.coe==null&&!S.sim[s.id]);
    if(s)return {t:{ru:'Симуляция: «'+s.n+'»',en:'A conversation simulation',uk:'Симуляція: «'+s.n+'»'},why:{ru:'Навыки этой ступени в одном разговоре.',en:'This level\'s skills in one conversation.',uk:'Навички цього щабля в одній розмові.'},href:'#mgr-s-'+s.id}}
  const s=SIMS.find(s=>!S.sim[s.id]);return s?{t:{ru:'Симуляция: «'+s.n+'»',en:'A conversation simulation',uk:'Симуляція: «'+s.n+'»'},why:{ru:s.goal,en:'One conversation, three turns.',uk:'Одна розмова, три репліки.'},href:'#mgr-s-'+s.id}:null}

// ---------- путь ----------
const chip=k=>'<a class="mgk" href="#mgr-k-'+k.id+'">'+CORE.sig(lvOf(k.id))+'<span>'+esc(k.n)+'</span></a>';
const simA=s=>'<a class="mgk sim" href="#mgr-s-'+s.id+'"><i aria-hidden="true"></i><span>'+esc(s.n)+'</span></a>';
// На телефоне открыта только текущая ступень: меньше прокрутки, один фокус.
function home(root){const n=step(),ph=matchMedia('(max-width:760px)').matches,li=K.find(k=>lvOf(k.id)<2)?.l,at=li?li-1:5;
 const done=i=>{const A=K.filter(k=>k.l===i+1),d=A.filter(k=>lvOf(k.id)>=2).length;return d?', '+d+' из '+A.length:''};
 root.innerHTML='<h1>Руководитель</h1><p class="lead">От первого разговора один на один до центра экспертизы по AI. Сначала правило и попытка вслух, потом симуляция, потом настоящий разговор.</p>'+
 (n?'<div class="one mgone" style="--mc:'+COL+'"><span class="ok0">Сейчас: один шаг</span><h2>'+esc(n.t.ru)+'</h2><p>'+esc(n.why.ru)+'</p><a class="go1" href="'+n.href+'">Начать</a></div>':'')+
 '<ol class="mgpath">'+LEV.map((l,i)=>'<li><span class="mgn">'+(i+1)+'</span><details'+(!ph||i===at?' open':'')+'><summary><h2>'+esc(l.t)+'</h2><em>'+esc(l.n)+done(i)+'</em></summary><p>'+esc(l.d)+'</p><div class="mgks">'+K.filter(k=>k.l===i+1).map(chip).join('')+'</div>'+
   '<div class="mgks">'+SIMS.filter(s=>s.l===i+1&&s.coe==null).map(simA).join('')+'</div>'+
   '<p class="mgz">'+esc(l.z||'Дальше эти навыки собираются в одном большом деле.')+'</p></details></li>').join('')+
 '<li class="big"><span class="mgn">AI</span><details'+(!ph||at===5?' open':'')+'><summary><h2>Центр экспертизы по агентному AI</h2></summary><p>Шесть этапов: от подписи спонсора до портфеля, который живёт без тебя.</p><div class="mgks">'+COE.map((c,i)=>'<a class="mgk" href="#mgr-c-'+(i+1)+'">'+CORE.sig(lvC(i))+'<span>'+esc(c.n)+'</span></a>').join('')+'</div></details></li></ol>'+
 '<h2 class="hh">Почему тренировка устроена так</h2><div class="mgwhy">'+[
  ['Правило и два примера','Плохой и хороший рядом. Так навык легче переносится на новые ситуации.','bmt'],
  ['Попытка вслух и разбор','С разбором навык растёт. Одна практика без разбора его не дала.','care'],
  ['Симуляция спора','После репетиций люди в настоящем споре давили на 67% реже. Участников было 40.','reh'],
  ['План «если, то»','Намерение с конкретной ситуацией чаще становится делом.','ifthen']].map(([t,d,k])=>'<div><h3>'+t+'</h3><p>'+d+'</p><a href="'+SRC[k][2]+'" target="_blank" rel="noopener">'+esc(SRC[k][1])+'</a></div>').join('')+'</div>'+
 '<p class="mglim"><b>Чего тренажёр не заменит.</b> Занятия в одиночку слабее, чем с живым тренером. Раз в неделю разыграй одну сцену с коллегой и попроси назвать одну вещь, которую стоит изменить.</p>'+
 '<details class="mgd"><summary>План на четыре недели, по 15 минут в день</summary><ol class="mgweeks">'+[['Разговор и люди','восемь навыков, две симуляции, одна настоящая встреча один на один'],['Конфликты','четыре навыка, две симуляции, одна договорённость о правилах с соседней командой'],['Первые лица','четыре навыка, три симуляции, один настоящий рассказ об успехе'],['Система и центр AI','четыре навыка, три симуляции, устав центра на страницу']].map(([a,b])=>'<li><b>'+a+'</b>: '+b+'.</li>').join('')+'</ol><p class="anal">Это ориентир, а не срок. За месяц появляется основа, мастерство приходит с настоящими разговорами. Пропуск ничего не ломает.</p></details>'}

// ---------- навык: правило, пример, попытка ----------
function card(root,k){const c=st(k.id);if(!c.seen){c.seen=1;save()}
 const sims=SIMS.filter(s=>s.sk.includes(k.id));
 root.innerHTML='<a class="back" href="#mgr">← Путь</a><div class="mgc"><span class="mglv">'+esc(LEV[k.l-1].t)+'</span><h1>'+esc(k.n)+'</h1><p class="gist">'+esc(k.why)+'</p>'+
 '<div id="mglife"></div>'+
 '<section><h2>Правило</h2><ol class="mgr">'+k.r.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></section>'+
 '<section><h2>Рядом: плохо и хорошо</h2><div class="mgbg"><div class="no"><b>Плохо</b>'+q(k.bad[0])+'<p>'+esc(k.bad[1])+'</p>'+sayBtn(k.bad[0],'glassy')+'</div><div class="ok"><b>Хорошо</b>'+q(k.good[0])+'<p>'+esc(k.good[1])+'</p>'+sayBtn(k.good[0],'buttery')+'</div></div></section>'+
 '<section class="mgtry"><h2>Твоя попытка вслух</h2><p class="mgs">'+esc(k.try.s)+'</p>'+micHtml('mgt','Скажи вслух. Записывать не обязательно.')+'<div class="ctl"><button type="button" class="go" id="mgcmp">Сравнить с образцом</button></div><div id="mgres"></div></section>'+
 '<section><h2>Маркеры</h2><div class="mgmk"><div class="ok"><h3>Получается, если</h3><ul>'+k.ok.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div><div class="no"><h3>Съезжает, если</h3><ul>'+k.no.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div></div></section>'+
 '<section id="mgplan"></section>'+
 '<section><h2>Дальше</h2><div class="mgks"><a class="mgk" href="#mgr-check-'+k.id+'"><span>Проверить на новой ситуации</span></a>'+sims.map(simA).join('')+'</div></section>'+src(k.src)+'</div>';
 const val=wireMic('mgt');
 $('mgcmp').addEventListener('click',()=>{stopMic();$('mgcmp').parentNode.remove();
  $('mgres').innerHTML='<div class="mgans"><h3>Один из хороших ответов</h3>'+q(k.try.a)+sayBtn(k.try.a,'buttery')+'</div><h3 id="mgkq">Что из этого было у тебя?</h3><div class="mgchk" role="group" aria-labelledby="mgkq">'+k.try.k.map((x,i)=>'<button type="button" class="tg" data-i="'+i+'" aria-pressed="false">'+esc(x)+'</button>').join('')+'</div><div class="ctl"><button type="button" class="go" id="mgsv">Записать попытку</button></div><div id="mgsd" aria-live="polite"></div>';
  $('mgres').querySelector('.mgchk').addEventListener('click',e=>{const b=e.target.closest('.tg');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')});
  $('mgsv').addEventListener('click',()=>{const n=$('mgres').querySelectorAll('.tg[aria-pressed=true]').length,t=k.try.k.length,r=n===t?3:n*2>=t?2:1,miss=[...$('mgres').querySelectorAll('.tg[aria-pressed=false]')].map(b=>b.textContent);
   c.try=(c.try||0)+1;c.srs=CORE.srs.grade(c.srs,r);save();CORE.log('mgr');$('mgsv').parentNode.remove();
   $('mgsd').innerHTML='<p>'+(miss.length?'В следующий раз добавь одно: <b>'+esc(miss[0].toLowerCase())+'</b>. Можно сказать ещё раз прямо сейчас.':'Всё на месте. Теперь то же самое в настоящем разговоре.')+' <span class="anal">Вернётся '+(c.srs.s<.04?'в этой сессии':'через '+CORE.srs.fmt(c.srs.s))+'.</span></p><div class="ctl"><button type="button" class="sec" id="mgag">Сказать ещё раз</button><a class="sec" href="#mgplan" id="mgtp">Взять в жизнь</a></div>';
   $('mgag').addEventListener('click',()=>{card(root,k);root.querySelector('.mgtry').scrollIntoView({block:'start'})});
   $('mgtp').addEventListener('click',e=>{e.preventDefault();$('mgplan').scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})})})});
 plan(k)}
function plan(k){const c=st(k.id),el=$('mgplan'),lf=$('mglife');lf.innerHTML='';
 if(c.plan&&!c.life){const due=c.planDue<=Date.now();
  lf.innerHTML='<div class="mgpl"><p><b>Твой план.</b> Если '+esc(c.plan[0])+', то '+esc(c.plan[1])+'.</p>'+(due||c.ask?'<p>Как прошло?</p><div class="yn"><button type="button" data-r="y">Случилось, помогло</button><button type="button" data-r="n">Случилось, не вышло</button><button type="button" data-r="w">Ещё не было</button></div>':'<button type="button" class="sec" data-r="q">Уже случилось</button>')+'</div>';
  lf.querySelectorAll('[data-r]').forEach(b=>b.addEventListener('click',()=>{const r=b.dataset.r;
   if(r==='q'){c.ask=1;plan(k);return}
   if(r==='y'){c.life=Date.now();c.ask=0;save();CORE.log('mgr');lf.innerHTML='<div class="mgpl"><p><b>Навык работает в жизни.</b> Вспомни, какая твоя фраза помогла больше всего, и скажи её вслух ещё раз.</p></div>'}
   if(r==='n'){c.ask=0;c.planDue=Date.now()+3*DAY;save();CORE.log('mgr');lf.innerHTML='<div class="mgpl"><p><b>Это тоже практика.</b> Скажи вслух, как прозвучала бы та же фраза сейчас. План остаётся, спрошу через три дня.</p></div>'}
   if(r==='w'){c.ask=0;c.planDue=Date.now()+3*DAY;save();plan(k)}}))}
 el.innerHTML='<h2>Возьми в жизнь</h2>'+(c.life?'<p>Уже получалось в настоящем разговоре. Можно взять новую ситуацию.</p>':'<p>Поставь свою ситуацию вместо общей. Через день спрошу, как прошло.</p>')+
  '<div class="mgif"><label for="mgif1">Если</label><input class="inp" id="mgif1" value="'+esc(c.plan?.[0]||k.plan[0])+'"><label for="mgif2">то</label><input class="inp" id="mgif2" value="'+esc(c.plan?.[1]||k.plan[1])+'"></div><div class="ctl"><button type="button" class="sec" id="mgps">'+(c.plan&&!c.life?'Обновить план':'Взять в план')+'</button><span class="mgmeta" id="mgpn" aria-live="polite"></span></div>';
 $('mgps').addEventListener('click',()=>{const a=$('mgif1').value.trim(),b=$('mgif2').value.trim();if(!a||!b){$('mgpn').textContent='Нужны обе части.';return}
  c.plan=[a,b];c.planDue=Date.now()+DAY;c.life=0;c.ask=0;save();CORE.log('mgr');plan(k);$('mgpn').textContent='Есть. Спрошу завтра.'})}

// ---------- симуляции ----------
const CT=['разрыв','настороженность','слушает','доверие'];
const ct=v=>'<span class="mgct" data-v="'+v+'"><i></i><i></i><i></i><i></i>Контакт: <b>'+CT[v]+'</b></span>';
const RES=['получилось','частично','разговор сорвался'];
function sims(root){
 const row=s=>{const r=S.sim[s.id];return '<a class="mgsc" href="#mgr-s-'+s.id+'"><b>'+esc(s.n)+'</b><span>'+esc(s.who)+', '+esc(s.role)+'</span><p>'+esc(s.set)+'</p>'+(r?'<em>Лучший исход: '+RES[r.best]+'</em>':'')+'</a>'};
 root.innerHTML='<h1>Симуляции</h1><p class="lead">Собеседник говорит голосом. Ты отвечаешь вслух, потом выбираешь вариант ближе к своему ответу и видишь реакцию.</p>'+
 '<a class="mglv2" href="#mgr-live"><b>Живой голосовой разговор с Claude</b><span>Без вариантов: говоришь свободно, Claude играет роль и в конце разбирает разговор. Можно принести свою ситуацию.</span></a>'+
 '<h2 class="hh">Люди и конфликты</h2><div class="mgsl">'+SIMS.filter(s=>s.l<4).map(row).join('')+'</div><h2 class="hh">Первые лица</h2><div class="mgsl">'+SIMS.filter(s=>s.l===4).map(row).join('')+'</div><h2 class="hh">Центр AI</h2><div class="mgsl">'+SIMS.filter(s=>s.coe!=null).map(row).join('')+'</div>'}
function sim(root,s){let i=0,con=s.st,sum=0;const log=[];
 root.innerHTML='<a class="back" href="#mgr-sim">← Симуляции</a><div class="mgc"><h1>'+esc(s.n)+'</h1><div class="mgset"><p><b>'+esc(s.who)+'</b>, '+esc(s.role)+'. '+esc(s.set)+'</p><p><b>Твоя цель:</b> '+esc(s.goal)+'</p></div>'+
 '<div class="ctl" id="mgst"><button type="button" class="go" data-s="1">Начать со звуком</button><button type="button" data-s="0">Без звука</button></div><div id="mgtalk" class="mgtalk"></div><div id="mgturn"></div></div>';
 $('mgst').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.snd=b.dataset.s==='1';save();$('mgst').remove();turn()});
 const talk=()=>$('mgtalk');
 const bub=(t,me)=>{talk().insertAdjacentHTML('beforeend','<div class="mgb'+(me?' me':'')+'">'+(me?'':'<span>'+esc(s.who)+'</span>')+'<p>'+esc(t)+'</p>'+(me?'':sayBtn(t,s.v,'Ещё раз'))+'</div>');if(!me&&S.snd)speak(t,s.v)};
 const see=el=>el&&el.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'});
 function turn(){const t=s.t[i];bub(t.say);const last=talk().lastElementChild;
  $('mgturn').innerHTML='<div class="mgstep">'+ct(con)+'<span class="anal">Реплика '+(i+1)+' из '+s.t.length+'</span></div><h2>Твой ответ</h2>'+micHtml('mgu','Скажи вслух или запиши главное…')+'<div class="ctl"><button type="button" class="go" id="mgo">Показать варианты</button></div>';
  const val=wireMic('mgu');if(i)see(last);
  $('mgo').addEventListener('click',()=>{const mine=val();stopMic();CORE.hush();
   const O=shuf(t.o);$('mgturn').innerHTML='<div class="mgstep">'+ct(con)+'</div>'+(mine?'<p class="mgmine"><b>Твой ответ:</b> '+esc(mine)+'</p>':'')+'<h2 id="mgoh">Что ближе к твоему ответу?</h2><div class="mgo" role="group" aria-labelledby="mgoh">'+O.map((o,j)=>'<button type="button" data-j="'+j+'">'+esc(o[0])+'</button>').join('')+'</div>';
   $('mgturn').querySelector('.mgo').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const o=O[+b.dataset.j];
    con=Math.max(0,Math.min(3,con+o[1]));sum+=o[1];log.push(o);bub(o[0],true);bub(o[2]);
    const best=t.o.find(x=>x[1]===1);
    $('mgturn').innerHTML='<div class="mgstep">'+ct(con)+'</div><div class="mgfb '+(o[1]>0?'ok':o[1]<0?'no':'mid')+'"><h3>'+(o[1]>0?'Сближает':o[1]<0?'Отдаляет':'Терпимо, но не сдвигает')+'</h3><p>'+esc(o[3])+'</p>'+(o!==best?'<p><b>Сильнее так:</b> '+esc(best[0])+'</p>':'')+'</div><div class="ctl"><button type="button" class="go" id="mgn">'+(i+1<s.t.length?'Дальше':'Чем кончилось')+'</button></div>';
    see(talk().children[talk().children.length-2]);
    $('mgn').addEventListener('click',()=>{i++;i<s.t.length?turn():end()})})})}
 function end(){CORE.hush();const r=sum>=2?0:sum>=0?1:2,E=s.end[r],p=S.sim[s.id];S.sim[s.id]={best:p?Math.min(p.best,r):r,n:(p?.n||0)+1,at:Date.now()};
  if(s.coe!=null)S.coe[s.coe]=S.coe[s.coe]||{};save();CORE.log('mgr');
  $('mgturn').innerHTML='<div class="mgend"><span class="ok0">Чем кончилось</span><h2>'+esc(E[0])+'</h2><p>'+esc(E[1])+'</p>'+ct(con)+'</div><h3>Навыки этого разговора</h3><div class="mgks">'+s.sk.map(k=>chip(byK[k])).join('')+'</div><div class="ctl"><button type="button" class="go" id="mgre">Пройти ещё раз</button><a class="sec" href="#mgr-live-'+s.id+'">То же вживую с Claude</a>'+(s.coe!=null?'<a class="sec" href="#mgr-c-'+(s.coe+1)+'">К этапу «'+esc(COE[s.coe].n)+'»</a>':'')+'</div>';
  $('mgre').addEventListener('click',()=>{sim(root,s);scrollTo(0,0)});see($('mgturn'))}
}

// ---------- живой разговор ----------
function prompt(s,own,lang,inapp){const L1=LG[lang][1];
 return 'You play a role so I can practise a work conversation. Speak '+L1+', 1-3 short sentences per turn. '+(s?'Your role: '+s.p+' I lead an engineering or AI team and must handle this talk.':'My situation: "'+own+'". Play the other person realistically and invent a believable hidden concern.')+
 ' Rules: stay in role, do not coach me, do not give in easily, react to how I speak. You start with the first line.'+(inapp?'':' After my 7th reply, or when I say '+(lang==='ru'?'"стоп"':'"stop"')+', leave the role and review: two things that worked, quoting my words; one phrase to change and a better version; one thing to try next time. Be honest and kind.')}
let sample=null,sampleAsked=null;
function getSample(){if(!window.claude?.use)return Promise.resolve(null);return sampleAsked||(sampleAsked=window.claude.use('sample').then(x=>sample=x).catch(()=>null))}
function live(root,s){
 root.innerHTML='<a class="back" href="#mgr-'+(s?'s-'+s.id:'sim')+'">← '+(s?esc(s.n):'Симуляции')+'</a><div class="mgc"><h1>'+(s?'Вживую: '+esc(s.n[0].toLowerCase()+s.n.slice(1)):'Живой разговор')+'</h1>'+
 (s?'<div class="mgset"><p><b>'+esc(s.who)+'</b>, '+esc(s.role)+'. '+esc(s.set)+'</p><p><b>Твоя цель:</b> '+esc(s.goal)+'</p></div>'
   :'<p class="lead">Claude играет собеседника и не поддаётся. В конце разбирает разговор по твоим словам.</p><h2 id="mgwl">Твоя ситуация</h2><p>Кто перед тобой, что случилось, чего ты хочешь. Без имён, названий и секретов.</p><textarea id="mgown" rows="4" maxlength="400" aria-labelledby="mgwl" placeholder="Например: коллега из соседнего отдела третий раз срывает срок, а мне нужны его данные к пятнице"></textarea>')+
 '<div class="mglg"><span id="mglgl">Язык разговора</span><div class="yn" role="group" aria-labelledby="mglgl">'+Object.keys(LG).map(k=>'<button type="button" data-g="'+k+'" class="'+(S.lang===k?'sel':'')+'" aria-pressed="'+(S.lang===k)+'">'+LG[k][2]+'</button>').join('')+'</div></div>'+
 '<div id="mgl"></div>'+(s?'':'<h2 class="hh">Или готовая сцена</h2><div class="mgks">'+SIMS.map(x=>'<a class="mgk sim" href="#mgr-live-'+x.id+'"><i aria-hidden="true"></i><span>'+esc(x.n)+'</span></a>').join('')+'</div>')+'</div>';
 root.querySelector('.mglg').addEventListener('click',e=>{const b=e.target.closest('[data-g]');if(!b)return;S.lang=b.dataset.g;save();root.querySelectorAll('[data-g]').forEach(x=>{x.classList.toggle('sel',x===b);x.setAttribute('aria-pressed',x===b)})});
 const own=()=>{const v=$('mgown')?.value.trim();if(!s&&(!v||v.length<15)){$('mgln').textContent='Опиши ситуацию хотя бы одной фразой.';$('mgown').focus();return null}return v||''};
 const inside=!!window.claude?.use;
 $('mgl').innerHTML=(inside?'<div class="ctl"><button type="button" class="go" id="mgls" disabled>Начать здесь</button></div><p class="mgmeta" id="mglw">Проверяю, доступен ли Claude на этой странице.</p>':'')+
  '<div class="mgopen"><h2>'+(inside?'Или голосом в приложении Claude':'Голосом в приложении Claude')+'</h2><ol><li>Нажми кнопку. Роль откроется в новом чате, она же скопируется.</li><li>Отправь сообщение и включи голосовой режим: значок звуковой волны у поля ввода.</li><li>Говори. Скажи «стоп», когда захочешь разбор.</li></ol><div class="ctl"><a class="'+(inside?'sec':'go1')+'" style="--mc:'+COL+'" id="mgop" href="https://claude.ai/new" target="_blank" rel="noopener">Открыть роль в Claude</a><button type="button" class="sec" id="mgcp">Только скопировать</button></div><p class="mgmeta" id="mgln" aria-live="polite"></p><p class="anal">Нужен вход в Claude. Инструкция для роли на английском, чтобы ссылка была короткой. Говорить Claude будет на выбранном языке. Русский и польский в голосовом режиме пока в бете.</p></div>'+
  (inside?'':'<p class="anal">Если открыть <a href="'+ART+'#mgr-live'+(s?'-'+s.id:'')+'" target="_blank" rel="noopener">этот тренажёр внутри Claude</a>, разговор и разбор идут прямо на странице. Доступ есть только у владельца.</p>');
 const copy=t=>navigator.clipboard?.writeText(t).then(()=>true,()=>false)||Promise.resolve(false);
 $('mgop').addEventListener('click',e=>{const o=own();if(o===null){e.preventDefault();return}const t=prompt(s,o,S.lang);e.currentTarget.href='https://claude.ai/new?q='+encodeURIComponent(t);copy(t).then(ok=>{$('mgln').textContent=ok?'Роль скопирована. Если поле в Claude пустое, вставь её туда.':''});CORE.log('mgr')});
 $('mgcp').addEventListener('click',()=>{const o=own();if(o===null)return;copy(prompt(s,o,S.lang)).then(ok=>$('mgln').textContent=ok?'Скопировано.':'Браузер не дал скопировать. Используй первую кнопку.')});
 if(inside)getSample().then(x=>{if(!$('mgls'))return;if(!x){$('mgls').parentNode.remove();$('mglw').textContent='Разговор на странице здесь недоступен. Работает вариант ниже.';return}
  $('mglw').textContent='Claude отвечает на этой странице и считается в твой обычный лимит.';$('mgls').disabled=false;$('mgls').addEventListener('click',()=>{const o=own();if(o===null)return;chat(root,s,o)})})}
const ERR={rate_limited:'Слишком часто. Подожди минуту и отправь ещё раз.',not_granted:'Claude на этой странице не разрешён. Открой роль в приложении Claude.'};
function chat(root,s,own){const lang=S.lang,M=[{role:'user',content:prompt(s,own,lang,true)}],who=s?s.who:'Собеседник',v=s?s.v:'buttery';let busy=false,ac=null,mine=0;
 root.innerHTML='<a class="back" href="#mgr-live'+(s?'-'+s.id:'')+'">← Закончить</a><div class="mgc"><h1>'+(s?esc(s.n):'Живой разговор')+'</h1><p class="anal">'+esc(s?s.goal:own)+'</p><label class="tgl"><input type="checkbox" id="mgsn" '+(S.snd?'checked':'')+'> Собеседник говорит голосом</label><div class="mgtalk" id="mgtalk"></div><div id="mgturn">'+micHtml('mgu','Твой ответ…')+'<div class="ctl"><button type="button" class="go" id="mgsend">Ответить</button><button type="button" id="mgfin" disabled>Закончить и разобрать</button></div><p class="mgmeta" id="mger" aria-live="polite"></p></div></div>';
 const val=wireMic('mgu',lang),talk=$('mgtalk');
 $('mgsn').addEventListener('change',e=>{S.snd=e.target.checked;save();if(!S.snd)CORE.hush()});
 const add=(t,me)=>{const d=document.createElement('div');d.className='mgb'+(me?' me':'');if(!me){const n=document.createElement('span');n.textContent=who;d.append(n)}const p=document.createElement('p');p.textContent=t;d.append(p);talk.append(d);d.scrollIntoView({block:'nearest'});return p};
 const setBusy=b=>{busy=b;if($('mgsend')){$('mgsend').disabled=b;$('mgfin').disabled=b||mine<2}};
 async function reply(){setBusy(true);$('mger').textContent='';const p=add('…');ac=new AbortController();
  try{const r=await sample(M,{cache:false,signal:ac.signal,onText:({text})=>{if(p.isConnected)p.textContent=text}});if(!p.isConnected)return;p.textContent=r.text;M.push({role:'assistant',content:r.text});if(S.snd)speak(r.text,v,lang);setBusy(false);return true}
  catch(e){if(!p.isConnected)return;p.parentNode.remove();$('mger').textContent=ERR[e?.code]||'Ответ не пришёл. Нажми «Ответить» ещё раз.';setBusy(false);return false}}
 async function send(){if(busy)return;const t=val();stopMic();CORE.hush();
  if(M[M.length-1].role==='user'){if(M.length===1){await reply();return}if(!t){await reply();return}}
  if(!t){$('mger').textContent='Скажи или напиши ответ.';return}
  if(M[M.length-1].role==='user')M[M.length-1].content+='\n'+t;else M.push({role:'user',content:t});mine++;add(t,true);$('mgu').value='';$('mgun').textContent='';CORE.log('mgr');await reply()}
 $('mgsend').addEventListener('click',send);
 $('mgu').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey))send()});
 $('mgfin').addEventListener('click',async()=>{if(busy)return;stopMic();CORE.hush();setBusy(true);$('mger').textContent='Разбираю разговор.';
  const T=M.slice(1).map(m=>(m.role==='user'?'Я: ':who+': ')+m.content).join('\n'),mk=(s?s.sk:['hear','fact','deal']).map(k=>byK[k]);
  try{const j=await sample.json('Ты опытный тренер руководителей. Разбери мои реплики («Я») в учебном разговоре. Честно и по-доброму, без общих слов, простым русским языком, на «ты», без родовых окончаний прошедшего времени про меня. Цитируй мои слова точно.\nЦель: '+(s?s.goal:own)+'\nМаркеры: '+mk.map(k=>k.n+' ('+k.r.join(' ')+')').join('; ')+'\nРазговор:\n'+T+'\n\nВерни JSON: {"worked":[{"quote":"","why":""}],"change":{"quote":"","better":"","why":""},"markers":[{"name":"","ok":true,"note":""}],"next":""}. worked: одна или две записи, если есть за что; пустой список, если не за что. markers: по одному на каждый маркер, note до 12 слов. next: одно действие до 15 слов.',{cache:false});
   if($('mgturn'))review(j)}catch(e){if($('mger')){$('mger').textContent=ERR[e?.code]||'Разбор не получился. Попробуй ещё раз.';setBusy(false)}}});
 function review(j){const a=x=>Array.isArray(x)?x:[],ch=j&&j.change||{};
  $('mgturn').innerHTML='<h2>Разбор</h2>'+(a(j?.worked).length?'<div class="mgfb ok"><h3>Сработало</h3>'+a(j.worked).slice(0,3).map(w=>q(String(w.quote||''))+'<p>'+esc(w.why)+'</p>').join('')+'</div>':'')+
   (ch.quote||ch.better?'<div class="mgfb mid"><h3>Одну фразу поменять</h3>'+(ch.quote?q(String(ch.quote)):'')+'<p><b>Сильнее так:</b> '+esc(ch.better)+'</p><p>'+esc(ch.why)+'</p></div>':'')+
   (a(j?.markers).length?'<ul class="mgmr">'+a(j.markers).slice(0,6).map(m=>'<li class="'+(m.ok===true?'y':'n')+'"><b>'+esc(m.name)+'</b><span>'+(m.ok===true?'есть':'пока нет')+(m.note?'. '+esc(m.note):'')+'</span></li>').join('')+'</ul>':'')+
   (j?.next?'<p><b>В следующий раз:</b> '+esc(j.next)+'</p>':'')+'<p class="anal">Разбор делает модель, она может ошибаться. Спорный вывод проверь на живом человеке.</p><div class="ctl"><button type="button" class="go" id="mgre">Ещё раз</button><a class="sec" href="#mgr-sim">К симуляциям</a></div>';
  $('mgre').addEventListener('click',()=>chat(root,s,own));$('mgturn').scrollIntoView({block:'start'})}
 abort=()=>{try{ac&&ac.abort()}catch(e){}};reply()}
let abort=()=>{};

// ---------- проверка ----------
function check(root,id){let A;
 if(id)A=[byK[id]];else{const pr=k=>{const c=S.k[k.id]||{};return c.try&&!c.chk?0:c.try?1:2};A=shuf(K).sort((a,b)=>pr(a)-pr(b)||(pr(a)===2?a.l-b.l:0)).slice(0,5);A=shuf(A)}
 const R=[];let i=0;
 const ask=()=>{const k=A[i],O=shuf(k.chk.o);
  root.innerHTML='<a class="back" href="'+(id?'#mgr-k-'+id:'#mgr')+'">← '+(id?esc(byK[id].n):'Путь')+'</a><div class="mgc"><h1>'+(id?'Новая ситуация':'Проверка')+'</h1>'+(i===0?'<p class="lead">'+(id?'Сначала скажи свой ответ вслух, потом выбери.':'Пять новых ситуаций без подсказок. Сначала ответь вслух, потом выбери. Разбор в конце.')+'</p>':'')+(id?'':'<p class="anal">Ситуация '+(i+1)+' из '+A.length+'</p>')+'<p class="mgs big" id="mgqh">'+esc(k.chk.s)+'</p>'+sayBtn(k.chk.s,'','Прочитать вслух')+'<div class="mgo" role="group" aria-labelledby="mgqh">'+O.map((o,j)=>'<button type="button" data-j="'+j+'">'+esc(o[0])+'</button>').join('')+'</div></div>';
  root.querySelector('.mgo').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;CORE.hush();R.push([k,O[+b.dataset.j]]);i++;if(i<A.length){ask();scrollTo(0,0)}else done()})};
 const done=()=>{R.forEach(([k,o])=>{const c=st(k.id);c.seen=1;if(o[1]===2)c.chk=(c.chk||0)+1;c.srs=CORE.srs.grade(c.srs,o[1]===2?3:o[1]===1?2:1)});save();CORE.log('mgr');
  const g=R.filter(r=>r[1][1]===2).length;
  root.innerHTML='<a class="back" href="#mgr">← Путь</a><div class="mgc"><h1>'+(id?(g?'Точно':'Есть вариант сильнее'):g+' из '+R.length+' точно')+'</h1>'+(id?'':'<p class="lead">'+(g===R.length?'Пора в настоящий разговор.':'Навыки с промахом вернутся раньше остальных.')+'</p>')+
  R.map(([k,o])=>{const b=k.chk.o[0];return '<article class="mgfb '+(o[1]===2?'ok':o[1]===1?'mid':'no')+'"><h3>'+esc(k.n)+': '+(o[1]===2?'точно':o[1]===1?'рабочий вариант':'станет хуже')+'</h3><p class="anal">'+esc(k.chk.s)+'</p><p><b>Твой выбор:</b> '+esc(o[0])+'</p><p>'+esc(o[2])+'</p>'+(o!==b?'<p><b>Сильнее так:</b> '+esc(b[0])+' <span class="anal">'+esc(b[2])+'</span></p>':'')+'<a href="#mgr-k-'+k.id+'">К навыку</a></article>'}).join('')+
  '<div class="ctl"><a class="sec" href="#mgr-check" id="mgc2">Пять ситуаций</a><a class="sec" href="#mgr-sim">Симуляции</a></div></div>';
  $('mgc2').addEventListener('click',e=>{if(!id){e.preventDefault();check(root);scrollTo(0,0)}});scrollTo(0,0)};
 ask()}

// ---------- маркеры ----------
function marks(root){
 root.innerHTML='<h1>Маркеры</h1><p class="lead">По ним видно, что происходит, раньше, чем станет поздно.</p>'+
 '<h2 class="hh">Как растёт конфликт</h2><p>Чем ниже ступень, тем дешевле вмешаться. Личные споры и споры о порядке вредят сильнее, чем спор о деле.</p><ol class="mgheat">'+HEAT.map((h,i)=>'<li style="--i:'+i+'"><b>'+esc(h.n)+'</b><p>'+esc(h.s)+'</p><p class="mv"><b>Твой ход:</b> '+esc(h.m)+'</p><a href="#mgr-k-'+h.go+'">'+esc(byK[h.go].n)+'</a></li>').join('')+'</ol>'+
 '<h2 class="hh">Как понять, что управление работает</h2>'+LEV.map((l,i)=>'<section class="mgms"><h3>'+esc(l.t)+'</h3><div class="mgmk"><div class="ok"><h4>Получается</h4><ul>'+K.filter(k=>k.l===i+1).map(k=>'<li><a href="#mgr-k-'+k.id+'">'+esc(k.ok[0])+'</a></li>').join('')+'</ul></div><div class="no"><h4>Пора вмешаться</h4><ul>'+K.filter(k=>k.l===i+1).map(k=>'<li><a href="#mgr-k-'+k.id+'">'+esc(k.no[0])+'</a></li>').join('')+'</ul></div></div></section>').join('')+src(['conf','safe','listen','oxy'])}

// ---------- центр AI ----------
const TEAMS=['Поддержка','Финансы','Продажи','Склад'];
function pic(i){const ph=matchMedia('(max-width:760px)').matches,W=ph?340:760,H=ph?400:370;
 const P=ph?{sp:[170,26],hub:[170,132],t0:[62,222],t1:[278,222],t2:[62,318],t3:[278,318],pl:[170,372]}:{sp:[380,28],hub:[380,150],t0:[112,96],t1:[648,96],t2:[112,268],t3:[648,268],pl:[380,336]};
 const N=[['sp','Спонсор',0],['hub',i>=5?'Центр: совет':'Центр',0],['t0',TEAMS[0],1],['pl','Готовый путь',3],['t1',TEAMS[1],4],['t2',TEAMS[2],4],['t3',TEAMS[3],5]];
 const E=[['sp','hub',0],['hub','t0',1],['hub','pl',3],['hub','t1',4],['hub','t2',4],['t0','t2',4,1],['hub','t3',5],['t1','t3',5,1],['pl','t2',5],['pl','t3',5]];
 const w=t=>t.length*(ph?7.4:8.2)+26;
 const path=(a,b,side)=>{const [x1,y1]=P[a],[x2,y2]=P[b],mx=(x1+x2)/2,my=(y1+y2)/2; // side: дуга между отделами выгибается наружу
  const cx=side?mx+(mx<W/2?-1:1)*(ph?34:60):Math.abs(x2-x1)<4?mx+14:mx,cy=side||Math.abs(x2-x1)<4?my:my+(y2<y1?-1:1)*-Math.abs(x2-x1)*.1;
  return 'M'+x1+','+y1+' Q'+cx+','+cy+' '+x2+','+y2};
 const vis=s=>s<=i,now=s=>s===i;
 const hw=w(N[1][1]);
 return '<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Схема этапа «'+esc(COE[i].n)+'»: '+N.filter(n=>vis(n[2])).map(n=>n[1].toLowerCase()).join(', ')+', '+(i>=2?'правила по риску':'минимум правил')+' вокруг центра'+'">'+
  E.map((e,j)=>{const d=path(e[0],e[1],e[3]);return '<path id="mge'+j+'" d="'+d+'" class="arc'+(vis(e[2])?'':' off')+(now(e[2])?' now':'')+'"/>'+(now(e[2])&&!RM?'<circle r="5" cx="0" cy="0" class="dot" opacity="0"><set attributeName="opacity" to="1" begin="'+(j%3)*.5+'s"/><animateMotion dur="2.8s" begin="'+(j%3)*.5+'s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .4 1" path="'+d+'"/></circle>':'')}).join('')+
  '<rect class="ring'+(now(0)||now(2)?' now':'')+'" x="'+(P.hub[0]-hw/2-16)+'" y="'+(P.hub[1]-36)+'" width="'+(hw+32)+'" height="72" rx="22"/>'+('<text class="rl" x="'+P.hub[0]+'" y="'+(P.hub[1]+52)+'">'+(i>=2?'правила по риску':'минимум правил')+'</text>')+
  N.map(([k,t,s])=>{const [x,y]=P[k],ww=w(t);return '<g class="mnd'+(vis(s)?'':' off')+(now(s)?' now':'')+(k==='hub'?' hub':'')+'"><rect x="'+(x-ww/2)+'" y="'+(y-19)+'" width="'+ww+'" height="38" rx="11"/><text x="'+x+'" y="'+(y+5)+'">'+esc(t)+'</text></g>'}).join('')+'</svg>'}
function coe(root,i){const c=COE[i],o=S.coe[i]=S.coe[i]||{};o.go=o.go||{};save();
 root.innerHTML='<h1>Центр экспертизы по агентному AI</h1><p class="lead">С нуля и в любой отрасли. Центр растёт вслед за результатом: сначала минимум правил и один процесс, потом готовый путь, потом сеть.</p>'+
 '<div class="mgtabs" role="group" aria-label="Этапы">'+COE.map((x,j)=>'<a href="#mgr-c-'+(j+1)+'" class="'+(j===i?'on':'')+'"'+(j===i?' aria-current="step"':'')+'><em>'+(j+1)+'</em>'+esc(x.n)+'</a>').join('')+'</div>'+
 '<div class="mgpic">'+pic(i)+'</div>'+
 '<div class="mgst"><div class="mgsth"><h2>'+(i+1)+'. '+esc(c.n)+'</h2><span class="anal">'+esc(c.t)+'</span></div><p class="gist">'+esc(c.goal)+'</p>'+
 '<div class="mgcol"><div><h3>Что делать</h3><ol class="mgr">'+c.do.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol><p><b>На руках остаётся:</b> '+esc(c.make)+'</p></div><div><h3>Когда идти дальше</h3><div class="mggo">'+c.go.map((x,j)=>'<label><input type="checkbox" data-j="'+j+'" '+(o.go[j]?'checked':'')+'><span>'+esc(x)+'</span></label>').join('')+'</div><div class="mgtrap"><b>Ловушка: '+esc(c.trap[0])+'</b><p>'+esc(c.trap[1])+'</p></div>'+(c.note?'<p class="anal">'+esc(c.note)+'</p>':'')+'</div></div>'+
 '<div class="ctl"><a class="go1" style="--mc:'+COL+'" href="#mgr-s-'+c.sim+'">Симуляция: '+esc(byS[c.sim].n)+'</a>'+(i<5?'<a class="sec" href="#mgr-c-'+(i+2)+'">Этап '+(i+2)+': '+esc(COE[i+1].n)+'</a>':'')+'</div>'+(c.more?'<div class="mgks">'+c.more.map(([n,h])=>'<a class="mgk sim" href="'+h+'"><span>'+esc(n)+' →</span></a>').join('')+'</div>':'')+src(c.src)+'</div>'+
 '<h2 class="hh">Почему начинать с одного процесса</h2><div class="mgwhy">'+[['37%','компаний видят хоть какое-то влияние AI на прибыль, хотя 80% людей говорят, что работать стало легче.','mckop'],['3 из 4','сильных компаний перестроили сам процесс. У остальных так сделала четверть.','mck'],['Больше 40%','агентных проектов закроют к концу 2027 года из-за цены, неясной пользы и слабого контроля. Это прогноз.','gart']].map(([a,b,k])=>'<div><h3 class="num">'+a+'</h3><p>'+b+'</p><a href="'+SRC[k][2]+'" target="_blank" rel="noopener">'+esc(SRC[k][1])+'</a></div>').join('')+'</div>'+
 '<h2 class="hh">Что меняется от отрасли</h2><p>Этапы те же. Другими будут первый процесс, опасное место и люди за столом. Это примеры для разговора, проверь их у себя.</p><div class="mgdom">'+DOM.map(d=>'<div><h3>'+esc(d.n)+'</h3><dl><dt>Начать с</dt><dd>'+esc(d.a)+'</dd><dt>Только с человеком</dt><dd>'+esc(d.r)+'</dd><dt>Позвать сразу</dt><dd>'+esc(d.w)+'</dd></dl></div>').join('')+'</div>'+
 '<h2 class="hh" id="mgchh">Устав центра на одну страницу</h2><p>Ответь на одиннадцать вопросов, и получится документ, который можно отнести спонсору. Хранится только в этом браузере.</p><div class="mgch">'+CH.map(x=>'<div><label for="mgch-'+x.k+'">'+esc(x.n)+'</label><span id="mgchd-'+x.k+'">'+esc(x.h)+'</span><textarea id="mgch-'+x.k+'" aria-describedby="mgchd-'+x.k+'" rows="2" data-c="'+x.k+'" placeholder="Пример: '+esc(x.e)+'">'+esc(S.ch[x.k]||'')+'</textarea></div>').join('')+'</div><div class="ctl"><button type="button" class="go" id="mgcc">Скопировать устав</button><span class="mgmeta" id="mgcn" aria-live="polite"></span></div>'+
 '<div class="mgtry" id="mgpitch"><h2>Расскажи устав за минуту</h2><p>Представь спонсора. Первая фраза: что предлагаешь и что от него нужно.</p>'+micHtml('mgp','Скажи вслух…')+'</div>';
 root.querySelectorAll('.mggo input').forEach(b=>b.addEventListener('change',()=>{o.go[b.dataset.j]=b.checked?1:0;save();CORE.log('mgr')}));
 root.querySelectorAll('[data-c]').forEach(t=>t.addEventListener('input',()=>{S.ch[t.dataset.c]=t.value;save()}));
 $('mgcc').addEventListener('click',()=>{const F=CH.filter(x=>(S.ch[x.k]||'').trim());if(!F.length){$('mgcn').textContent='Заполни хотя бы одно поле.';return}
  const t='# Устав центра экспертизы по агентному AI\n\n'+F.map(x=>'## '+x.n+'\n'+S.ch[x.k].trim()).join('\n\n')+'\n';
  (navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>{$('mgcn').textContent='Скопировано'+(F.length<CH.length?'. Пустых полей: '+(CH.length-F.length):'')+'.';CORE.log('mgr')},()=>$('mgcn').textContent='Браузер не дал скопировать.')});
 wireMic('mgp')}

// ---------- источники ----------
function sources(root){const T=[['r','Исследования','Проверено на многих людях. Метаанализы сильнее одиночных работ.'],['p','Опыт практиков и компаний','Проверено делом, но без сравнения с теми, кто делал иначе.'],['v','Материалы поставщиков','Полезные планы, но автор что-то продаёт.']];
 root.innerHTML='<h1>На чём основано</h1><p class="lead">Источники проверены '+AT+'. Примеры фраз, сцены и цифры в них придуманы для тренировки.</p>'+T.map(([k,n,d])=>'<h2 class="hh">'+n+'</h2><p>'+d+'</p><ul class="mgsrc big">'+Object.values(SRC).filter(s=>s[0]===k).map(s=>'<li><a href="'+esc(s[2])+'" target="_blank" rel="noopener">'+esc(s[1])+'</a><span>'+esc(s[3])+'</span></li>').join('')+'</ul>').join('')}

function show(h){$('mgr').hidden=false;const root=$('mgrbody');root.className='wrap mg';let m;
 if(m=h.match(/^mgr-k-(\w+)$/))if(byK[m[1]]){card(root,byK[m[1]]);return byK[m[1]].n}
 if(m=h.match(/^mgr-s-(\w+)$/))if(byS[m[1]]){sim(root,byS[m[1]]);return byS[m[1]].n}
 if(m=h.match(/^mgr-live(?:-(\w+))?$/)){live(root,byS[m[1]]);return 'Живой разговор'}
 if(m=h.match(/^mgr-check(?:-(\w+))?$/)){check(root,byK[m[1]]?m[1]:null);return 'Проверка'}
 if(m=h.match(/^mgr-c-([1-6])$/)){coe(root,+m[1]-1);return 'Центр AI'}
 if(h==='mgr-sim'){sims(root);return 'Симуляции'}if(h==='mgr-marks'){marks(root);return 'Маркеры'}if(h==='mgr-src'){sources(root);return 'На чём основано'}
 home(root);return 'Руководитель'}
CORE.register({id:'mgr',title:'Руководитель',color:COL,home:'#mgr',short:'Лидер',
 about:'Разговоры, конфликты, первые лица и центр экспертизы по AI: практика вслух, симуляции с голосом, проверка.',
 lv:LVN,sub:[['Путь','#mgr',h=>h==='mgr'||h.startsWith('mgr-k-')],['Симуляции','#mgr-sim',h=>h==='mgr-sim'||h.startsWith('mgr-s-')||h.startsWith('mgr-live')],['Проверка','#mgr-check',h=>h.startsWith('mgr-check')],['Маркеры','#mgr-marks',h=>h==='mgr-marks'],['Центр AI','#mgr-c-1',h=>h.startsWith('mgr-c-')],['На чём основано','#mgr-src',h=>h==='mgr-src']],
 match:h=>h==='mgr'||h.startsWith('mgr-'),show,hide:()=>{stopMic();abort();abort=()=>{};$('mgr').hidden=true},
 skills:()=>[...K.map(k=>({id:'mgr-'+k.id,n:k.n,g:LEV[k.l-1].t,lv:lvOf(k.id)})),...COE.map((c,i)=>({id:'mgr-c'+i,n:c.n,g:'Центр AI',lv:lvC(i)}))],
 next:step});
})();
