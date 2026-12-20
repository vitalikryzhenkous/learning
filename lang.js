// Раздел «Языки»: колоды из decks/*.js и свои колоды из браузера.
// Повторение (упрощённый FSRS: стабильность и трудность), звуки (пары на слух), shadowing, список.
(function(){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=i=>document.getElementById(i);
const KEY='lang-v1',DAY=864e5,NOW=()=>Date.now();
let S={c:{},snd:{},sv:{},dir:{},auto:true,custom:[]};
try{Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const decks=()=>[...(window.DECKS||[]),...S.custom.map(d=>({...d,custom:true}))];
const deck=id=>decks().find(d=>d.id===id);
const shuf=a=>{const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}return b};

// ---------- голос: из ядра ----------
const say=async(text,lang,o)=>{const w=await CORE.say(text,lang,o);if(w)note(w)};
let dict=null;CORE.onDict(d=>{dict=d;document.querySelectorAll('.needdict').forEach(e=>e.hidden=!d)});
function note(t){const n=$('lnote');if(n){n.textContent=t;n.hidden=false}}

// ---------- планировщик ----------
const cid=(d,c,dir)=>d.id+'|'+c.w+'|'+dir;
const st=k=>S.c[k];
// интервальное повторение — общая механика ядра (CORE.srs)
function grade(k,r){const s=CORE.srs.grade(S.c[k],r);S.c[k]=s;save();CORE.log('lang');return s}
function preview(k,r){return CORE.srs.fmt(CORE.srs.preview(st(k),r))}
function stats(d){let solid=0,learn=0,fresh=0,due=0;const now=NOW(),dirs=dirsOf(d);
  d.cards.forEach(c=>{const ss=dirs.map(x=>st(cid(d,c,x))).filter(Boolean);if(!ss.length){fresh++;return}
    const minS=Math.min(...ss.map(x=>x.s));if(minS>=7&&ss.length===dirs.length)solid++;else learn++;if(ss.some(x=>x.due<=now))due++});
  return {solid,learn,fresh,due,total:d.cards.length}}
function dirsOf(d){const m=S.dir[d.id]||'f';return m==='mix'?['f','r']:[m]}
function buildSession(d){const now=NOW(),dirs=dirsOf(d),due=[],fresh=[];
  d.cards.forEach(c=>dirs.forEach(x=>{const k=cid(d,c,x),s=st(k);if(!s)fresh.push({c,x,k});else if(s.due<=now)due.push({c,x,k,due:s.due})}));
  due.sort((a,b)=>a.due-b.due);const q=due.slice(0,10);const nNew=Math.max(0,Math.min(5,10-q.length));
  const seen=new Set();shuf(fresh).forEach(f=>{if(q.length<10&&seen.size<nNew&&!seen.has(f.c.w)){seen.add(f.c.w);q.push(f)}});return shuf(q)}

// ---------- экраны ----------
let root=null,timer=0;
function leave(){clearInterval(timer);CORE.hush()}
function route(h){root=$('lbody');CORE.initVoice();leave();
  if(h==='lang'){hub();return 'Языки'}
  const m=h.match(/^deck-([\w-]+?)(?:-(review|sounds|shadow|list))?$/);const d=m&&deck(m[1]);
  if(!d){hub();return 'Языки'}deckView(d,m[2]||'');return d.title}
function hub(){const ds=decks();
  root.innerHTML='<h1>Языки</h1><p class="lead">Короткие сессии по 5 минут: вспомни слово, послушай, повтори вслух. Пропуски ничего не сжигают: карточки просто подождут.</p><p class="lnote" id="lnote" hidden></p>'+
  '<div class="dgrid">'+ds.map(d=>{const s=stats(d);const pct=Math.round(100*s.solid/Math.max(1,s.total));
    return '<a class="dtile" href="#deck-'+esc(d.id)+'" style="--dc:'+esc(d.color||'#0a5cff')+'"><div class="dtop"><span class="flag">'+esc(d.flag||d.id.toUpperCase())+'</span><h2>'+esc(d.title)+'</h2></div><p>'+esc(d.about||'')+'</p>'+
    '<div class="dbar"><span style="width:'+pct+'%"></span></div><div class="dnums"><b>'+s.solid+'</b> закреплено · <b>'+s.learn+'</b> изучаю · <b>'+s.fresh+'</b> новых'+(s.due?' · <b class="due">'+s.due+' пора повторить</b>':'')+'</div>'+(d.custom?'<span class="chip">своя колода</span>':'')+'</a>'}).join('')+'</div>'+
  '<details class="box addd"><summary><b>Добавить свою колоду</b></summary><p class="anal">Вставь JSON: объект колоды или просто список карточек. Поля карточки: w (слово), ru (перевод), ex и exRu (пример и перевод), ipa, lvl, kind, lit, note. Колода сохранится в этом браузере.</p>'+
  '<div class="two" style="margin:10px 0"><label>Название<input id="dn" type="text" placeholder="Deutsch A1" class="inp"></label><label>Язык озвучки<select id="dl" class="inp"><option value="en-GB">английский</option><option value="pl-PL">польский</option><option value="de-DE">немецкий</option><option value="es-ES">испанский</option><option value="fr-FR">французский</option><option value="it-IT">итальянский</option><option value="uk-UA">украинский</option></select></label></div>'+
  '<textarea id="dj" placeholder=\'[{"w":"der Bahnhof","ru":"вокзал","ex":"Wo ist der Bahnhof?","exRu":"Где вокзал?","lvl":"A1"}]\'></textarea><div class="ctl"><button type="button" class="main" id="dadd">Добавить колоду</button><span id="dmsg" class="anal"></span></div>'+
  (S.custom.length?'<p class="anal">Свои колоды: '+S.custom.map(d=>esc(d.title)+' <button type="button" class="pillb" data-del="'+esc(d.id)+'">удалить</button>').join(' ')+'</p>':'')+'</details>';
  $('dadd').addEventListener('click',()=>{const msg=$('dmsg');try{let j=JSON.parse($('dj').value);let cards=Array.isArray(j)?j:j.cards;
      if(!Array.isArray(cards)||!cards.length)throw new Error('нет списка карточек');
      cards=cards.filter(c=>c&&typeof c.w==='string'&&typeof c.ru==='string').map(c=>({w:c.w,ru:c.ru,ex:c.ex||'',exRu:c.exRu||'',ipa:c.ipa||'',lvl:c.lvl||'',kind:c.kind||'',lit:c.lit||'',note:c.note||''}));
      if(!cards.length)throw new Error('у карточек нет полей w и ru');
      const title=($('dn').value||j.title||'Моя колода').slice(0,60),id='u'+Date.now().toString(36);
      const sounds=Array.isArray(j.sounds)?j.sounds.filter(x=>x&&x.name&&(Array.isArray(x.pairs)||Array.isArray(x.words))).map((x,i)=>({id:'s'+i,name:String(x.name),tip:String(x.tip||''),pairs:(x.pairs||[]).filter(p=>Array.isArray(p)&&p.length===2).map(p=>[String(p[0]),String(p[1])]),words:(x.words||[]).map(String)})):[];
      S.custom.push({id,title,short:title,flag:title.slice(0,2).toUpperCase(),lang:$('dl').value||j.lang||'en-GB',color:'#8a5cf6',about:String(j.about||'Своя колода').slice(0,200),cards,sounds});save();hub()}catch(e){msg.textContent='Не получилось: '+e.message}});
  root.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',()=>{S.custom=S.custom.filter(d=>d.id!==b.dataset.del);save();hub()}));
}
function deckView(d,mode){const s=stats(d);
  root.innerHTML='<a class="back" href="#lang">← Все колоды</a><div class="dh2" style="--dc:'+esc(d.color||'#0a5cff')+'"><span class="flag">'+esc(d.flag||'')+'</span><div><h1>'+esc(d.title)+'</h1><p class="anal">'+esc(d.about||'')+'</p></div></div>'+
  '<p class="lnote" id="lnote" hidden></p>'+
  '<div class="dstat"><div><b>'+s.solid+'</b><span>закреплено</span></div><div><b>'+s.learn+'</b><span>изучаю</span></div><div><b>'+s.fresh+'</b><span>новых</span></div><div><b>'+s.due+'</b><span>пора повторить</span></div></div>'+
  '<div class="ltabs">'+[['review','Повторение'],['sounds','Звуки'],['shadow','Повтори за диктором'],['list','Все карточки']].map(([k,t])=>'<a href="#deck-'+esc(d.id)+'-'+k+'" class="'+((mode||'review')===k?'on':'')+'">'+t+'</a>').join('')+'</div><div id="lview"></div>';
  ({review,sounds,shadow,list})[mode||'review'](d,$('lview'))}

function review(d,v){const dm=S.dir[d.id]||'f';
  v.innerHTML='<div class="ctl dirs">Направление: '+[['f',(d.short||'язык')+' → русский'],['r','русский → '+(d.short||'язык')],['mix','вперемешку']].map(([k,t])=>'<button type="button" class="'+(dm===k?'main':'')+'" data-dir="'+k+'">'+esc(t)+'</button>').join('')+
  '<label class="tgl"><input type="checkbox" id="lauto" '+(S.auto?'checked':'')+'> озвучивать сразу</label></div><div id="lsess"></div>';
  v.querySelectorAll('[data-dir]').forEach(b=>b.addEventListener('click',()=>{S.dir[d.id]=b.dataset.dir;save();review(d,v)}));
  $('lauto').addEventListener('change',e=>{S.auto=e.target.checked;save()});
  const q=buildSession(d);const box=$('lsess');
  if(!q.length){box.innerHTML='<div class="box done"><h2>Всё повторено</h2><p>Новых карточек нет, а повторять пока рано. Загляни позже или потренируй звуки.</p></div>';return}
  box.innerHTML='<div class="box start"><h2>'+q.length+' карточек · около 5 минут</h2><p class="anal">Сначала вспомни сам, потом открой ответ и честно оцени. «Снова» вернёт карточку в конец этой же сессии.</p><div class="ctl"><button type="button" class="go" id="lgo">Начать</button></div></div>';
  $('lgo').addEventListener('click',()=>run(d,q,box));}
function run(d,q,box){let i=0,done=0,again=0;const t0=NOW();
  const show=()=>{if(i>=q.length)return fin();const it=q[i],c=it.c,front=it.x==='f'?c.w:c.ru;
    box.innerHTML='<div class="fc"><div class="fcm">'+(i+1)+' из '+q.length+' · '+esc(c.lvl||'')+' '+esc(c.kind||'')+'</div><div class="fcf">'+esc(front)+'</div>'+(it.x==='f'?'<button type="button" class="spk" id="sp1" aria-label="Послушать">🔊</button>':'')+
      '<div id="fcb" hidden></div><div class="ctl" id="fca"><button type="button" class="go" id="fshow">Показать ответ <kbd>Пробел</kbd></button></div></div>';
    if(it.x==='f'){$('sp1').addEventListener('click',()=>say(c.w,d.lang));if(S.auto)say(c.w,d.lang)}
    $('fshow').addEventListener('click',reveal)};
  const reveal=()=>{const it=q[i],c=it.c;if(!$('fcb').hidden)return;$('fcb').hidden=false;
    $('fcb').innerHTML='<div class="fcback"><div class="fcw">'+esc(it.x==='f'?c.ru:c.w)+(it.x==='r'?' <button type="button" class="spk sm" id="sp2" aria-label="Послушать">🔊</button>':'')+'</div>'+(c.ipa?'<div class="ipa">'+esc(c.ipa)+'</div>':'')+
      (c.lit?'<div class="lit"><b>Буквально:</b> '+esc(c.lit)+'</div>':'')+(c.ex?'<div class="fex"><button type="button" class="spk sm" id="sp3" aria-label="Послушать пример">🔊</button><span>'+esc(c.ex)+'</span><em>'+esc(c.exRu||'')+'</em></div>':'')+(c.note?'<div class="fnote">'+esc(c.note)+'</div>':'')+'</div>';
    $('sp2')?.addEventListener('click',()=>say(c.w,d.lang));$('sp3')?.addEventListener('click',()=>say(c.ex,d.lang));if(it.x==='r'&&S.auto)say(c.w,d.lang);
    $('fca').innerHTML=[[1,'Снова','bad'],[2,'Трудно','mid'],[3,'Помню','ok'],[4,'Легко','easy']].map(([r,t,cl])=>'<button type="button" class="rate '+cl+'" data-r="'+r+'"><b>'+t+' <kbd>'+r+'</kbd></b><span>'+preview(it.k,r)+'</span></button>').join('');
    $('fca').querySelectorAll('.rate').forEach(b=>b.addEventListener('click',()=>rate(+b.dataset.r)))};
  const rate=r=>{const it=q[i];grade(it.k,r);done++;if(r===1){again++;q.push(it)}i++;show()};
  const fin=()=>{document.removeEventListener('keydown',kb);const min=Math.max(1,Math.round((NOW()-t0)/60000));
    box.innerHTML='<div class="box done"><h2>Готово: '+done+' ответов за '+min+' мин</h2><p>'+(again?'Повторил в этой же сессии: '+again+'. Это нормально: вспоминание с усилием и даёт память.':'Ни одной ошибки.')+' Следующее повторение каждой карточки уже запланировано.</p><div class="ctl"><a class="sec" href="#deck-'+esc(d.id)+'-sounds">Потренировать звуки</a><a class="sec" href="#lang">К колодам</a></div></div>'};
  const kb=e=>{if(!document.body.contains(box)){document.removeEventListener('keydown',kb);return}if(e.target.closest('input,textarea,select'))return;
    if(e.key===' '&&$('fshow')){e.preventDefault();reveal()}else if(/^[1-4]$/.test(e.key)&&$('fca')?.querySelector('.rate'))rate(+e.key)};
  document.addEventListener('keydown',kb);show()}

function sounds(d,v){const list=d.sounds||[];
  if(!list.length){v.innerHTML='<p class="anal">В этой колоде пока нет звуков.</p>';return}
  v.innerHTML='<p class="anal">Каждый звук: прочитай подсказку, послушай пары, потом пройди 10 раундов «какое слово ты услышал». Слова читают разные голоса и в разном темпе: так слух учится слышать звук, а не диктора.</p><div class="sgrid">'+list.map(u=>{const b=S.snd[d.id+'|'+u.id];
    return '<button type="button" class="stile" data-u="'+esc(u.id)+'"><b>'+esc(u.name)+'</b><span>'+(u.pairs&&u.pairs.length?u.pairs.length+' пар':'')+(u.words&&u.words.length?(u.pairs&&u.pairs.length?' · ':'')+u.words.length+' слов':'')+'</span>'+(b!=null?'<em>лучший результат '+b+'%</em>':'')+'</button>'}).join('')+'</div><div id="sunit"></div>';
  v.querySelectorAll('.stile').forEach(b=>b.addEventListener('click',()=>{v.querySelectorAll('.stile').forEach(x=>x.classList.toggle('on',x===b));unit(d,list.find(u=>u.id===b.dataset.u),$('sunit'));$('sunit').scrollIntoView({behavior:'smooth',block:'start'})}))}
function unit(d,u,box){const pairs=u.pairs||[],words=u.words||[];if(!S.sv[d.id+'|'+u.id]){S.sv[d.id+'|'+u.id]=1;save();CORE.log('lang')}
  box.innerHTML='<div class="box unit"><h2>'+esc(u.name)+'</h2><p class="big">'+esc(u.tip)+'</p>'+
  (pairs.length?'<h3>Пары</h3><div class="pairs">'+pairs.map(p=>'<div class="pair">'+p.map(w=>'<button type="button" class="wbtn" data-w="'+esc(w)+'">🔊 '+esc(w)+'</button>').join('<span>или</span>')+'</div>').join('')+'</div>':'')+
  (words.length?'<h3>Послушай и повтори</h3><div class="pairs">'+words.map(w=>'<div class="pair"><button type="button" class="wbtn" data-w="'+esc(w)+'" data-r="0.7">🐢 '+esc(w)+'</button><button type="button" class="wbtn" data-w="'+esc(w)+'">🔊</button></div>').join('')+'</div>':'')+
  (pairs.length?'<div class="ctl"><button type="button" class="go" id="sgo">Тренировка на слух: 10 раундов</button></div><div id="squiz"></div>':'')+'</div>';
  box.querySelectorAll('.wbtn').forEach(b=>b.addEventListener('click',()=>say(b.dataset.w,d.lang,{rate:+(b.dataset.r||1)})));
  $('sgo')?.addEventListener('click',()=>quiz(d,u,$('squiz')))}
function quiz(d,u,box){let n=0,ok=0,cur=null;const N=10;
  const next=()=>{if(n>=N){const pct=Math.round(100*ok/N),k=d.id+'|'+u.id;S.snd[k]=Math.max(S.snd[k]||0,pct);save();CORE.log('lang');
      box.innerHTML='<div class="pfb '+(pct>=80?'good':'bad')+'"><b>'+ok+' из '+N+'.</b> '+(pct>=80?'Слух различает этот звук. Повтори через пару дней, чтобы закрепить.':'Нормально для начала: исследования показывают рост за несколько коротких сессий. Повтори завтра.')+'</div><div class="ctl"><button type="button" class="main" id="sagain">Ещё 10 раундов</button></div>';
      $('sagain').addEventListener('click',()=>quiz(d,u,box));return}
    const p=u.pairs[Math.floor(Math.random()*u.pairs.length)],w=p[Math.random()<.5?0:1],rate=Math.random()<.3?0.75:1;cur={p,w,rate};n++;
    box.innerHTML='<div class="sq"><div class="fcm">Раунд '+n+' из '+N+'</div><button type="button" class="spk big" id="splay" aria-label="Послушать ещё раз">🔊</button><p>Какое слово прозвучало?</p><div class="yn">'+shuf(p).map(x=>'<button type="button" data-w="'+esc(x)+'">'+esc(x)+'</button>').join('')+'</div><div id="sfb"></div></div>';
    $('splay').addEventListener('click',()=>say(w,d.lang,{rate}));say(w,d.lang,{rate});
    box.querySelectorAll('.yn button').forEach(b=>b.addEventListener('click',()=>{if(box.querySelector('.yn').dataset.done)return;box.querySelector('.yn').dataset.done=1;const right=b.dataset.w===cur.w;if(right)ok++;
      b.classList.add('sel');box.querySelectorAll('.yn button').forEach(x=>x.classList.add(x.dataset.w===cur.w?'right':'wrongx'));
      $('sfb').innerHTML='<p class="why"><b>'+(right?'Верно.':'Это было «'+esc(cur.w)+'».')+'</b> Сравни: '+cur.p.map(x=>'<button type="button" class="wbtn" data-w="'+esc(x)+'">🔊 '+esc(x)+'</button>').join(' ')+'</p><div class="ctl"><button type="button" class="main" id="snext">Дальше</button></div>';
      $('sfb').querySelectorAll('.wbtn').forEach(x=>x.addEventListener('click',()=>say(x.dataset.w,d.lang)));$('snext').addEventListener('click',next);$('snext').focus()}))};
  next()}

function shadow(d,v){const items=d.cards.filter(c=>c.ex||/\s/.test(c.w));let i=Math.floor(Math.random()*items.length);
  const show=()=>{const c=items[i%items.length],text=c.ex||c.w,tr=c.ex?c.exRu:c.ru;
    v.innerHTML='<p class="anal">Повтор за диктором (shadowing): сначала послушай медленно, потом в обычном темпе и повтори вслух сразу за голосом, копируя мелодию фразы. Это тренирует интонацию и беглость.</p>'+
    '<div class="fc"><div class="fcf sm">'+esc(text)+'</div><div class="fnote">'+esc(tr||'')+'</div><div class="ctl" style="justify-content:center"><button type="button" class="main" data-r="0.7">🐢 Медленно</button><button type="button" class="main" data-r="1">🔊 Обычно</button>'+
    '<button type="button" class="needdict" id="dmic" '+(dict?'':'hidden')+'>🎙 Сказать и проверить</button></div><div id="dres" aria-live="polite"></div><div class="ctl" style="justify-content:center"><button type="button" class="sec" id="snx">Следующая фраза →</button></div></div>';
    v.querySelectorAll('[data-r]').forEach(b=>b.addEventListener('click',()=>say(text,d.lang,{rate:+b.dataset.r})));
    $('snx').addEventListener('click',()=>{i++;show()});
    $('dmic')?.addEventListener('click',()=>listen(text,$('dres'),$('dmic')))};
  show()}
function norm(s){return s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l').replace(/[^\p{L}\p{N}\s]/gu,'').replace(/\s+/g,' ').trim()}
function listen(target,out,btn){if(!dict)return;let heard='';
  const off=[dict.onFinal(({text})=>{heard+=' '+text}),dict.onPartial(({text})=>{out.innerHTML='<p class="anal">Слышу: '+esc(text)+'</p>'})];
  btn.textContent='⏹ Остановить';btn.onclick=async()=>{try{await dict.stop()}catch(e){}};
  dict.onState(({state})=>{if(state==='idle'){btn.textContent='🎙 Сказать и проверить';btn.onclick=null;off.forEach(f=>typeof f==='function'&&f());
    const a=norm(target).split(' '),b=new Set(norm(heard).split(' '));const hit=a.filter(w=>b.has(w)).length,pct=Math.round(100*hit/Math.max(1,a.length));CORE.log('lang');
    out.innerHTML='<div class="pfb '+(pct>=70?'good':'bad')+'"><b>Распознано '+pct+'% слов.</b> «'+esc(heard.trim()||'—')+'». Это проверка «тебя поняли», а не оценка акцента.</div>';
    btn.addEventListener('click',()=>listen(target,out,btn),{once:true})}});
  dict.start().catch(e=>{out.innerHTML='<p class="anal">Микрофон недоступен: '+esc(e&&e.code||'нет доступа')+'.</p>'})}

function list(d,v){v.innerHTML='<div class="lfil"><input type="search" id="lq" class="inp" placeholder="Поиск по слову или переводу"><select id="lk" class="inp"><option value="">все типы</option>'+[...new Set(d.cards.map(c=>c.kind).filter(Boolean))].map(k=>'<option>'+esc(k)+'</option>').join('')+'</select></div><div id="ll"></div>';
  const draw=()=>{const q=($('lq').value||'').toLowerCase(),k=$('lk').value,dirs=dirsOf(d);
    $('ll').innerHTML='<table class="ltab"><thead><tr><th></th><th>Слово</th><th>Перевод</th><th>Уровень</th><th>Состояние</th></tr></thead><tbody>'+d.cards.filter(c=>(!k||c.kind===k)&&(!q||(c.w+' '+c.ru).toLowerCase().includes(q))).map((c,j)=>{const ss=dirs.map(x=>st(cid(d,c,x))).filter(Boolean);
      const lab=!ss.length?'<span class="tag n">новая</span>':Math.min(...ss.map(x=>x.s))>=7?'<span class="tag s">закреплено</span>':'<span class="tag l">изучаю</span>';
      return '<tr><td><button type="button" class="spk sm" data-w="'+esc(c.w)+'" aria-label="Послушать">🔊</button></td><td><b>'+esc(c.w)+'</b>'+(c.ipa?'<div class="ipa">'+esc(c.ipa)+'</div>':'')+'</td><td>'+esc(c.ru)+'</td><td>'+esc(c.lvl||'')+'</td><td>'+lab+'</td></tr>'}).join('')+'</tbody></table>';
    $('ll').querySelectorAll('[data-w]').forEach(b=>b.addEventListener('click',()=>say(b.dataset.w,d.lang)))};
  $('lq').addEventListener('input',draw);$('lk').addEventListener('change',draw);draw()}

const PL={'слово':'слова','коллокация':'коллокации','фразовый глагол':'фразовые глаголы','идиома':'идиомы','фраза':'фразы','ложный друг':'ложные друзья'};
function cardLv(d,c){const ss=dirsOf(d).map(x=>st(cid(d,c,x))).filter(Boolean);if(!ss.length)return 0;const m=Math.min(...ss.map(x=>x.s));return m>=30?4:m>=7?3:m>=1?2:1}
function soundLv(d,u){const k=d.id+'|'+u.id,b=S.snd[k];if(b!=null)return b>=95?4:b>=80?3:2;return S.sv[k]?1:0}
CORE.register({id:'lang',title:'Языки',color:'#b4553a',home:'#lang',
  about:'Английский B2–C1 и польский A1–A2: слова, идиомы, звуки на слух, повтор за диктором.',
  lv:['Новое','Видел','Учу','Помню','Закреплено'],
  get sub(){return [['Все колоды','#lang',h=>h==='lang'],...decks().map(d=>[d.short||d.title,'#deck-'+d.id,h=>h==='deck-'+d.id||h.startsWith('deck-'+d.id+'-')])]},
  match:h=>h==='lang'||/^deck-/.test(h),
  show:h=>{$('lang').hidden=false;return route(h)},
  hide:leave,
  skills:()=>decks().flatMap(d=>[...d.cards.map(c=>({id:d.id+'|'+c.w,n:c.w,g:(d.short||d.title)+': '+(PL[c.kind]||c.kind||'карточки'),lv:cardLv(d,c)})),
    ...(d.sounds||[]).map(u=>({id:d.id+'|s|'+u.id,n:u.name,g:(d.short||d.title)+': звуки',lv:soundLv(d,u)}))]),
  next:()=>{const ds=decks().map(d=>({d,s:stats(d)}));const due=ds.filter(x=>x.s.due).sort((a,b)=>b.s.due-a.s.due)[0];
    if(due)return {t:{ru:'Повторить карточки: '+(due.d.short||due.d.title)+' ('+Math.min(10,due.s.due)+')',en:'Review cards: '+due.d.title+' ('+Math.min(10,due.s.due)+')',uk:'Повторити картки: '+due.d.title+' ('+Math.min(10,due.s.due)+')'},why:{ru:'Самое время: память как раз начинает отпускать эти слова, вспоминание сейчас закрепит их дольше всего.',en:'Right on time: memory is starting to let go of these words; recalling now locks them in longest.',uk:'Саме час: памʼять якраз починає відпускати ці слова, згадування зараз закріпить їх найдовше.'},href:'#deck-'+due.d.id+'-review',urgent:true};
    const fresh=ds.filter(x=>x.s.fresh).sort((a,b)=>(a.s.solid+a.s.learn)-(b.s.solid+b.s.learn))[0];
    if(fresh)return {t:{ru:'Пять новых карточек: '+(fresh.d.short||fresh.d.title),en:'Five new cards: '+fresh.d.title,uk:'Пʼять нових карток: '+fresh.d.title},why:{ru:'Пять минут: вспомнить, послушать, оценить. Повторения система запланирует сама.',en:'Five minutes: recall, listen, rate. Reviews get scheduled for you.',uk:'Пʼять хвилин: згадати, послухати, оцінити. Повторення система запланує сама.'},href:'#deck-'+fresh.d.id+'-review'};
    return null}
});
})();
