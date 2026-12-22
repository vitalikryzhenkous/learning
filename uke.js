// Модуль «Укулеле»: строй GCEA, тональность ре минор. Тюнер, путь из пяти уровней, аккорды, бои и переборы, «смена за минуту».
// Звук — из ядра (CORE.pluck: синтез струны Karplus–Strong, CORE.click: метроном, CORE.chuck: глушение).
(function(){
const {esc,$}=CORE;
const ST=CORE.store('uke-v1',{seen:{},ok:{},lv:{},ch:{},bpm:{},met:true});const S=ST.S,save=ST.save;
const OPEN=[392.00,261.63,329.63,440.00],SN=['G','C','E','A'];// струны 4,3,2,1 слева направо
const NOTES=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','B♭','B'];
const CH={Dm:'2210',F:'2010',C:'0003',Am:'2000',Gm:'0231',A7:'0100',A:'2100',Bb:'3211',C7:'0001',Dm7:'2213',Gm7:'0211',Bbmaj7:'3210',Am7:'0000',Fmaj7:'2413',E7:'1202',Asus4:'2200'};
const NAME=c=>c.replace('Bb','B♭');
const LEVELS=[
 {n:1,name:'Новичок',goal:'Четыре базовых аккорда ре минора и ровный бой вниз на каждую долю.',chords:['Dm','F','C','Am'],pat:['D','_','D','_','D','_','D','_'],acc:[0],prog:['Dm','F','C','Dm'],bpm:60,
  tips:['Большой палец или ноготь указательного: удар вниз по всем четырём струнам, от верхней G к нижней A.','Не дави сильнее нужного: аккорд звучит чисто, когда подушечка стоит у самого лада.','Смену готовь заранее: на четвёртой доле пальцы уже летят к следующему аккорду.']},
 {n:2,name:'Ученик',goal:'Минорная каденция с A7 и «островной» бой — самый узнаваемый ритм укулеле.',chords:['Gm','A7'],pat:['D','_','D','U','_','U','D','U'],acc:[0],prog:['Dm','Gm','A7','Dm'],bpm:70,
  tips:['Рука качается вниз-вверх постоянно, как маятник. На паузах она просто не задевает струны: так ритм не плывёт.','Счёт: «раз, два-и, и-четыре-и». Вверх бьют только 1–2 струны, легче, чем вниз.','A7 — один палец: самый быстрый аккорд, используй его, чтобы отдохнуть.']},
 {n:3,name:'Уверенный',goal:'Андалузская каденция (Dm–C–B♭–A7) и восьмые с акцентом на 2 и 4 — звучит как испанская гитара.',chords:['Bb','C7','A'],pat:['D','U','D','U','D','U','D','U'],acc:[2,6],prog:['Dm','C','Bb','A7'],bpm:76,
  tips:['B♭ — первый баррэ: указательный кладёт две нижние струны на первом ладу. Начни с медленного темпа.','Акцент на 2 и 4: удар сильнее, остальные тише. Ровность важнее громкости.','Если B♭ не звучит, временно играй вместо него Bbmaj7 (3210): он легче.']},
 {n:4,name:'Продвинутый',goal:'Перебор пальцами и септаккорды: мягкий, «джазовый» ре минор.',chords:['Dm7','Gm7','Bbmaj7','Am7'],pick:[4,3,2,1,4,3,2,1],prog:['Dm7','Gm7','Bbmaj7','A7'],bpm:72,
  tips:['Пальцы закреплены: большой — G и C, указательный — E, средний — A. Рука неподвижна, двигаются только пальцы.','Цифры в ячейках — номера струн: 1 — нижняя A, 4 — верхняя G.','Пусть струны звенят: не глуши предыдущую ноту.']},
 {n:5,name:'Мастер',goal:'Бой с глушением (чоп), септаккорды и задержание Asus4 → A7: полноценный аккомпанемент.',chords:['Fmaj7','E7','Asus4'],pat:['D','_','X','U','_','U','X','U'],acc:[0],prog:['Dm','Fmaj7','Gm7','E7','Asus4','A7'],bpm:90,
  tips:['Глушение ✕: ребро ладони падает на струны сразу после удара вниз — получается щелчок вместо звука.','Asus4 → A7: держи A7 и просто добавь палец на втором ладу струны C. Напряжение и разрешение.','Сначала темп 60, потом поднимай на 5 ударов в минуту, когда три раза подряд прошло ровно.']}
];
const PAIRS=[['Dm','F'],['F','C'],['C','Am'],['Am','Dm'],['Dm','Gm'],['Gm','A7'],['A7','Dm'],['C','Bb'],['Bb','A7'],['Dm7','Gm7'],['Gm7','Bbmaj7'],['Bbmaj7','A7'],['Gm7','E7'],['Asus4','A7']];
const LVN=['—','Знаю','Играю','Ровно','Свободно'];
const pk=p=>p.join('-');
function bestFor(c){let b=0;PAIRS.forEach(p=>{if(p.includes(c))b=Math.max(b,(S.ch[pk(p)]||{}).best||0)});return b}
function chordLv(c){const b=bestFor(c);if(b>=60)return 4;if(b>=30)return 3;return S.ok[c]?2:S.seen[c]?1:0}

// ---------- звук ----------
const fr=(s,f)=>OPEN[s]*Math.pow(2,f/12);
function strum(c,t,dir,vol){const f=CH[c];if(!f)return;const a=CORE.ctx();if(!a)return;t=t||a.currentTime;const ord=dir==='U'?[3,2,1,0]:[0,1,2,3];
  ord.forEach((s,i)=>CORE.pluck(fr(s,+f[s]),t+i*(dir==='U'?0.011:0.016),{vol:(vol||0.28)*(dir==='U'?0.7:1),soft:dir==='U'}))}
function arp(c){const a=CORE.ctx();if(!a)return;const f=CH[c];[0,1,2,3].forEach(s=>CORE.pluck(fr(s,+f[s]),a.currentTime+s*0.32,{vol:0.3}))}

// ---------- диаграмма аккорда ----------
function diagram(c,big){const f=CH[c].split('').map(Number),w=big?150:104,h=big?176:124,x0=big?26:18,dx=(w-2*x0)/3,y0=big?34:26,dy=(h-y0-10)/4;
  let s='<svg viewBox="0 0 '+w+' '+(big?h+10:h)+'" class="cdg2" role="img" aria-label="Аккорд '+esc(NAME(c))+': '+f.map((v,i)=>SN[i]+' '+(v?v+' лад':'открытая')).join(', ')+'">';
  s+='<rect x="'+x0+'" y="'+(y0-4)+'" width="'+(3*dx)+'" height="5" rx="2" class="nut"/>';
  for(let i=1;i<=4;i++)s+='<line x1="'+x0+'" x2="'+(x0+3*dx)+'" y1="'+(y0+i*dy)+'" y2="'+(y0+i*dy)+'" class="fret"/>';
  for(let i=0;i<4;i++){const x=x0+i*dx;s+='<line x1="'+x+'" x2="'+x+'" y1="'+y0+'" y2="'+(y0+4*dy)+'" class="str"/>';
    if(f[i]===0)s+='<circle cx="'+x+'" cy="'+(y0-14)+'" r="'+(big?6:4.5)+'" class="open"/>';
    else s+='<circle cx="'+x+'" cy="'+(y0+(f[i]-.5)*dy)+'" r="'+(big?10:7.5)+'" class="dotc"/>'}
  if(big)SN.forEach((n,i)=>{s+='<text x="'+(x0+i*dx)+'" y="'+(h+6)+'" class="sn">'+n+'</text>'});
  return s+'</svg>'}
function chordCard(c,opt){opt=opt||{};return '<div class="chc'+(opt.cls?' '+opt.cls:'')+'" data-c="'+esc(c)+'"><button type="button" class="chb" data-play="'+esc(c)+'" aria-label="Сыграть '+esc(NAME(c))+'"><b>'+esc(NAME(c))+'</b>'+diagram(c,opt.big)+'<span class="fing">'+CH[c].split('').join(' ')+'</span></button>'+
  (opt.ok?'<label class="okc"><input type="checkbox" data-ok="'+esc(c)+'" '+(S.ok[c]?'checked':'')+'> звучит чисто</label>':'')+'</div>'}
function wireChords(root){root.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{const c=b.dataset.play;strum(c);if(!S.seen[c]){S.seen[c]=1;save()}}));
  root.querySelectorAll('[data-ok]').forEach(i=>i.addEventListener('change',()=>{S.ok[i.dataset.ok]=i.checked?1:0;S.seen[i.dataset.ok]=1;save();if(i.checked)CORE.log('uke')}))}

// ---------- экраны ----------
let stop=null,root=null;
function leave(){if(stop){stop();stop=null}}
function show(h){root=$('ukebody');$('uke').hidden=false;
  if(h==='uke-tune'){tuner();return 'Тюнер'}
  if(h==='uke-chords'){library();return 'Аккорды'}
  if(h==='uke-change'||h.startsWith('uke-change-')){changes(h.slice(11));return 'Смена за минуту'}
  const m=h.match(/^uke-lvl-(\d)$/);if(m&&LEVELS[m[1]-1]){level(LEVELS[m[1]-1]);return 'Уровень '+m[1]}
  home();return 'Укулеле'}
function levelState(L){return S.lv[L.n]||0}
function home(){const nx=nextLevel();
  root.innerHTML='<h1>Укулеле в ре миноре</h1><p class="lead">Пять уровней от первых аккордов до боя с глушением и перебора. На каждом уровне: аккорды, ритм, связка и плеер, с которым играешь вместе в своём темпе.</p>'+
  '<div class="unote"><b>Строй GCEA, тональность ре минор.</b> «4 струны, ре минор» я понял как стандартную укулеле (G C E A, верхняя G тонкая) и песни в ре миноре: Dm, Gm, A7, B♭, C, F. Если у тебя другой строй, например D-тюнинг ADF♯B, скажи: перенастрою тюнер и аппликатуры.</div>'+
  '<div class="upath">'+LEVELS.map(L=>{const st=levelState(L);return '<a class="ulv'+(L===nx?' nx':'')+'" href="#uke-lvl-'+L.n+'" data-lv="'+st+'"><span class="un">'+L.n+'</span><div><b>'+L.name+'</b><p>'+esc(L.goal)+'</p><div class="uch">'+L.chords.map(c=>'<span>'+esc(NAME(c))+'</span>').join('')+'<em>'+L.bpm+' уд/мин</em></div>'+
    '<div class="lvl" data-lv="'+st+'" style="--lc:#9a6b2f"><span class="sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>'+(st?LVN[st]:'ещё не начат')+'</span></div></div>'+(L===nx?'<span class="ok0 unx">следующий шаг</span>':'')+'</a>'}).join('')+'</div>'+
  '<div class="two" style="margin-top:20px"><a class="box ulink" href="#uke-tune"><h3>Тюнер</h3><p class="anal">Эталонный звук каждой струны и тюнер по микрофону, если браузер даст к нему доступ.</p></a><a class="box ulink" href="#uke-change"><h3>Смена за минуту</h3><p class="anal">Сколько раз за минуту успеваешь переставить два аккорда. 30 — уверенно, 60 — свободно.</p></a></div>'}
function nextLevel(){return LEVELS.find(L=>levelState(L)<3)||null}

function level(L){const all=[...new Set([...L.chords,...L.prog])];const bpm=S.bpm[L.n]||L.bpm;const cells=L.pick||L.pat;
  root.innerHTML='<a class="back" href="#uke">← Все уровни</a><div class="dh" style="--c:#9a6b2f"><span class="pill">Уровень '+L.n+' из 5</span><h1>'+L.name+'</h1><p class="gist">'+esc(L.goal)+'</p></div>'+
  '<h2 class="hh">Аккорды уровня</h2><p class="anal">Нажми на аккорд, чтобы услышать. Отметь «звучит чисто», когда все четыре струны звенят без дребезга.</p><div class="chgrid">'+all.map(c=>chordCard(c,{ok:true})).join('')+'</div>'+
  '<h2 class="hh">'+(L.pick?'Перебор':'Бой')+' и связка</h2>'+
  '<div class="uplay"><div class="ucur" id="ucur">'+diagram(L.prog[0],true)+'<b id="ucn">'+esc(NAME(L.prog[0]))+'</b></div><div class="umain">'+
    '<div class="upat" id="upat">'+cells.map((x,i)=>'<span data-i="'+i+'" class="'+((L.acc||[]).includes(i)?'acc':'')+'"><small>'+(i%2?'и':(i/2+1))+'</small>'+cellSym(x)+'</span>').join('')+'</div>'+
    '<div class="uprog" id="uprog">'+L.prog.map((c,i)=>'<span data-i="'+i+'">'+esc(NAME(c))+'</span>').join('<i>→</i>')+'</div>'+
    '<div class="ctl"><button type="button" class="go" id="uplay">▶ Играть вместе</button><label class="bpm">Темп <input type="range" id="ubpm" min="40" max="130" step="2" value="'+bpm+'"><b id="ubv">'+bpm+'</b> уд/мин</label><label class="tgl"><input type="checkbox" id="umet" '+(S.met?'checked':'')+'> метроном</label></div>'+
    '<p class="anal">'+(L.pick?'Цифра — номер струны: 1 нижняя A, 4 верхняя G.':'↓ удар вниз, ↑ вверх, ✕ глушение, · рука проходит мимо струн.')+' Каждый аккорд звучит один такт.</p></div></div>'+
  '<div class="box"><h3>Как идёт?</h3><p class="anal">Отметь честно, ступень можно поменять в любой момент. Темп уровня: '+L.bpm+' уд/мин.</p><div class="yn ulvset">'+[[2,'Играю вместе медленно'],[3,'Ровно на темпе уровня'],[4,'Свободно, почти не глядя']].map(([k,t])=>'<button type="button" data-k="'+k+'" class="'+(levelState(L)===k?'sel':'')+'">'+t+'</button>').join('')+'</div></div>'+
  '<div class="box" style="margin-top:16px"><h3>Подсказки</h3><ul>'+L.tips.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul></div>'+
  '<div class="pn">'+(L.n>1?'<a href="#uke-lvl-'+(L.n-1)+'">← Уровень '+(L.n-1)+'</a>':'<span></span>')+(L.n<5?'<a href="#uke-lvl-'+(L.n+1)+'">Уровень '+(L.n+1)+' →</a>':'')+'</div>';
  wireChords(root);
  $('ubpm').addEventListener('input',e=>{$('ubv').textContent=e.target.value;S.bpm[L.n]=+e.target.value;save();if(stop){stop();stop=null;play(L)}});
  $('umet').addEventListener('change',e=>{S.met=e.target.checked;save()});
  $('uplay').addEventListener('click',()=>{if(stop){stop();stop=null;$('uplay').textContent='▶ Играть вместе';return}play(L);if(!S.lv[L.n]){S.lv[L.n]=1;save()}CORE.log('uke')});
  root.querySelectorAll('.ulvset button').forEach(b=>b.addEventListener('click',()=>{S.lv[L.n]=+b.dataset.k;L.prog.forEach(c=>{S.seen[c]=1});save();CORE.log('uke');root.querySelectorAll('.ulvset button').forEach(x=>x.classList.toggle('sel',x===b))}))}
function cellSym(x){return '<b>'+(x==='D'?'↓':x==='U'?'↑':x==='X'?'✕':x==='_'?'·':x)+'</b>'}
function play(L){const a=CORE.ctx();if(!a){$('uplay').insertAdjacentHTML('afterend','<span class="anal">Звук в этом браузере недоступен.</span>');return}
  const bpm=+$('ubpm').value,sd=60/bpm/2,cells=L.pick||L.pat;let step=0,next=a.currentTime+0.15,live=true;const timers=[];
  $('uplay').textContent='⏸ Стоп';
  const ui=(s)=>{if(!live)return;const pos=s%8,bar=Math.floor(s/8)%L.prog.length;
    $('upat').querySelectorAll('span').forEach(x=>x.classList.toggle('on',+x.dataset.i===pos));
    $('uprog').querySelectorAll('span').forEach(x=>x.classList.toggle('on',+x.dataset.i===bar));
    if(pos===0){$('ucur').innerHTML=diagram(L.prog[bar],true)+'<b id="ucn">'+esc(NAME(L.prog[bar]))+'</b>'}};
  const sched=()=>{while(next<a.currentTime+0.14){const s=step,t=next,pos=s%8,c=L.prog[Math.floor(s/8)%L.prog.length],x=cells[pos];
      if(L.pick){const si=4-x;CORE.pluck(fr(si,+CH[c][si]),t,{vol:pos===0?0.34:0.26})}
      else if(x==='D'||x==='U')strum(c,t,x,(L.acc||[]).includes(pos)?0.36:0.24);else if(x==='X')CORE.chuck(t);
      if(S.met&&pos%2===0)CORE.click(t,pos===0);
      timers.push(setTimeout(()=>ui(s),Math.max(0,(t-a.currentTime)*1000)));if(timers.length>64)timers.splice(0,32);
      next+=sd;step++}};
  sched();const iv=setInterval(sched,25);
  stop=()=>{live=false;clearInterval(iv);timers.forEach(clearTimeout);document.querySelectorAll('#upat span,#uprog span').forEach(x=>x.classList.remove('on'));const b=$('uplay');if(b)b.textContent='▶ Играть вместе'}}

function library(){root.innerHTML='<h1>Аккорды</h1><p class="lead">Все аккорды пути, по уровням. Нажми, чтобы услышать; цифры под схемой — лады на струнах G C E A.</p>'+
  LEVELS.map(L=>'<h2 class="hh">Уровень '+L.n+': '+L.name+'</h2><div class="chgrid">'+[...new Set([...L.chords,...L.prog])].filter((c,i,arr)=>L.chords.includes(c)||!LEVELS.slice(0,L.n-1).some(P=>P.chords.includes(c))).map(c=>chordCard(c,{ok:true})).join('')+'</div>').join('')+
  '<div class="ctl"><button type="button" class="sec" id="arpb">Послушать Dm по струнам</button></div>';
  wireChords(root);$('arpb').addEventListener('click',()=>arp('Dm'))}

// ---------- тюнер ----------
let mic=null;
function tuner(){root.innerHTML='<h1>Тюнер</h1><p class="lead">Строй G C E A: верхняя струна G тонкая и звучит выше C. Настраивай от A, затем E, C и G.</p>'+
  '<div class="tgrid">'+[3,2,1,0].map(i=>'<button type="button" class="tstr" data-s="'+i+'"><b>'+SN[i]+'</b><span>'+(4-i)+'-я струна · '+OPEN[i].toFixed(1)+' Гц</span></button>').join('')+'</div>'+
  '<div class="ctl"><label class="tgl"><input type="checkbox" id="tlong"> долгий тон (удобно подтягивать колок под звук)</label><button type="button" class="sec" id="tall">Все струны по кругу</button></div>'+
  '<div class="box tmic"><h3>Тюнер по микрофону</h3><p class="anal">Сыграй открытую струну, стрелка покажет, выше или ниже нужной ноты. Работает, если браузер даст доступ к микрофону в этом окне.</p><div class="ctl"><button type="button" class="main" id="tmic">🎙 Включить микрофон</button></div>'+
  '<div class="gauge" id="gauge" hidden><div class="gnote" id="gnote">—</div><div class="gscale"><i class="gz"></i><i class="gn" id="gn"></i></div><div class="glab"><span>ниже</span><span id="gcent">0 центов</span><span>выше</span></div><p id="ghint" class="anal"></p></div></div>';
  let stopTone=null;
  root.querySelectorAll('.tstr').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.s;if(stopTone){stopTone();stopTone=null}
    root.querySelectorAll('.tstr').forEach(x=>x.classList.toggle('on',x===b));
    if($('tlong').checked)stopTone=CORE.tone(OPEN[i],4);else CORE.pluck(OPEN[i],0,{vol:0.35,dur:2.6})}));
  $('tall').addEventListener('click',()=>{const a=CORE.ctx();if(!a)return;[0,1,2,3].forEach((i,k)=>CORE.pluck(OPEN[i],a.currentTime+k*0.7,{vol:0.32,dur:2}))});
  $('tmic').addEventListener('click',startMic);
  stop=()=>{if(stopTone)stopTone();stopMic()}}
async function startMic(){const btn=$('tmic');if(mic){stopMic();btn.textContent='🎙 Включить микрофон';return}
  try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});const a=CORE.ctx(),src=a.createMediaStreamSource(s),an=a.createAnalyser();an.fftSize=4096;src.connect(an);
    const buf=new Float32Array(an.fftSize);mic={s,raf:0};btn.textContent='⏹ Выключить микрофон';$('gauge').hidden=false;CORE.log('uke');
    const loop=()=>{an.getFloatTimeDomainData(buf);const f=pitch(buf,a.sampleRate);if(f)showPitch(f);mic.raf=requestAnimationFrame(loop)};loop()}
  catch(e){$('ghint')&&($('gauge').hidden=false);const g=$('gauge');g.hidden=false;g.innerHTML='<p class="pfb bad">Микрофон в этом окне недоступен ('+esc(e&&e.name||'нет доступа')+'). Настрой по эталонным звукам выше: сыграй струну и подтягивай колок, пока звук не сольётся с эталоном без «биений».</p>'}}
function stopMic(){if(!mic)return;cancelAnimationFrame(mic.raf);mic.s.getTracks().forEach(t=>t.stop());mic=null}
function pitch(b,sr){let rms=0;for(const v of b)rms+=v*v;rms=Math.sqrt(rms/b.length);if(rms<0.01)return 0;
  const n=b.length,c=new Float32Array(n/2);for(let l=0;l<n/2;l++){let s=0;for(let i=0;i<n/2;i++)s+=b[i]*b[i+l];c[l]=s}
  let d=0;while(d<n/2-1&&c[d]>c[d+1])d++;let mx=-1,pos=-1;for(let i=d;i<n/2;i++)if(c[i]>mx){mx=c[i];pos=i}if(pos<1||pos>=n/2-1)return 0;
  const x1=c[pos-1],x2=c[pos],x3=c[pos+1],a=(x1+x3-2*x2)/2,bb=(x3-x1)/2;const p=a?pos-bb/(2*a):pos;const f=sr/p;return f>150&&f<1200?f:0}
function showPitch(f){const midi=69+12*Math.log2(f/440),near=Math.round(midi),cents=Math.round((midi-near)*100);const name=NOTES[(near%12+12)%12];
  let si=-1,best=1e9;OPEN.forEach((o,i)=>{const d=Math.abs(1200*Math.log2(f/o));if(d<best){best=d;si=i}});
  $('gnote').textContent=name+(best<300?' · струна '+SN[si]:'');$('gn').style.left=(50+Math.max(-50,Math.min(50,cents)))+'%';$('gcent').textContent=(cents>0?'+':'')+cents+' центов';
  $('gauge').classList.toggle('ok',Math.abs(cents)<=5);
  $('ghint').textContent=best<300?(Math.abs(1200*Math.log2(f/OPEN[si]))<=5?'Струна '+SN[si]+' в строе.':(f<OPEN[si]?'Ниже '+SN[si]+': подтяни колок.':'Выше '+SN[si]+': чуть ослабь.')):'Сыграй открытую струну.'}

// ---------- смена за минуту ----------
function changes(sel){const p=PAIRS.find(x=>pk(x)===sel)||PAIRS.find(x=>((S.ch[pk(x)]||{}).best||0)<30)||PAIRS[0];const rec=S.ch[pk(p)]||{best:0,hist:[]};
  root.innerHTML='<h1>Смена за минуту</h1><p class="lead">Упражнение из методики JustinGuitar: минуту переставляешь два аккорда туда-обратно, без удара, и считаешь смены. Минута здесь мерка, а не гонка: важен рост от раза к разу.</p>'+
  '<div class="cpairs">'+PAIRS.map(x=>{const b=(S.ch[pk(x)]||{}).best||0;return '<a href="#uke-change-'+pk(x)+'" class="'+(x===p?'on':'')+'"><b>'+x.map(NAME).join(' ↔ ')+'</b><span>'+(b?'лучшее '+b:'ещё не пробовал')+'</span></a>'}).join('')+'</div>'+
  '<div class="cbox"><div class="cpair">'+chordCard(p[0],{big:true})+'<span class="carr">↔</span>'+chordCard(p[1],{big:true})+'</div>'+
  '<div class="cring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="rfg" pathLength="100" stroke-dasharray="0 100"/></svg><div><b id="ccount">—</b><span id="cstat">минута</span></div></div>'+
  '<div class="ctl" style="justify-content:center"><button type="button" class="go" id="cgo">Начать минуту</button></div>'+
  '<div id="centry" hidden><p class="big" style="text-align:center">Сколько смен получилось?</p><div class="ctl cstep" style="justify-content:center"><button type="button" data-d="-5">−5</button><button type="button" data-d="-1">−1</button><input type="number" id="cn" min="0" max="200" value="'+(rec.best||10)+'" class="inp"><button type="button" data-d="1">+1</button><button type="button" data-d="5">+5</button><button type="button" class="main" id="csave">Сохранить</button></div></div>'+
  '<div id="cres"></div>'+hist(rec)+'</div>';
  wireChords(root);
  let iv=0;$('cgo').addEventListener('click',()=>{const a=CORE.ctx();const t0=Date.now();$('cgo').disabled=true;$('cstat').textContent='идёт минута';if(a)CORE.click(0,true);
    iv=setInterval(()=>{const e=(Date.now()-t0)/1000;$('rfg').setAttribute('stroke-dasharray',Math.min(100,e/60*100)+' 100');
      if(e>=60){clearInterval(iv);if(a){CORE.click(0,true);setTimeout(()=>CORE.click(0,true),180)}$('cstat').textContent='готово';$('cgo').disabled=false;$('cgo').textContent='Ещё минута';$('centry').hidden=false;$('cn').focus()}},200)});
  stop=()=>clearInterval(iv);
  root.querySelectorAll('.cstep [data-d]').forEach(b=>b.addEventListener('click',()=>{$('cn').value=Math.max(0,(+$('cn').value||0)+ +b.dataset.d)}));
  $('csave').addEventListener('click',()=>{const n=Math.max(0,Math.min(200,+$('cn').value||0));const r=S.ch[pk(p)]||{best:0,hist:[]};const was=r.best;r.best=Math.max(r.best,n);r.hist=[...r.hist,{t:Date.now(),n}].slice(-30);S.ch[pk(p)]=r;S.seen[p[0]]=S.seen[p[1]]=1;save();CORE.log('uke');
    $('ccount').textContent=n;$('centry').hidden=true;
    $('cres').innerHTML='<div class="pfb '+(n>=30?'good':'bad')+'">'+(n>was&&was?'Новый лучший результат: '+n+' (было '+was+'). ':'')+(n>=60?'Свободно: эта смена уже в руках.':n>=30?'Уверенно: 30 смен в минуту — порог, после которого аккорды можно играть в песне.':'Хорошее начало. Цель — 30: обычно её достигают за несколько дней по одной минуте.')+'</div>';
    const h=root.querySelector('.chist');if(h)h.outerHTML=hist(r);else root.querySelector('.cbox').insertAdjacentHTML('beforeend',hist(r))})}
function hist(r){if(!r.hist||!r.hist.length)return '';const mx=Math.max(60,...r.hist.map(x=>x.n));
  return '<div class="chist"><h3>Твои минуты</h3><div class="cbars">'+r.hist.map(x=>'<span style="height:'+Math.max(4,x.n/mx*100)+'%" title="'+x.n+' · '+new Date(x.t).toLocaleDateString('ru-RU')+'"><em>'+x.n+'</em></span>').join('')+'<i class="c30" style="bottom:'+(30/mx*100)+'%"><b>30</b></i><i class="c30" style="bottom:'+(60/mx*100)+'%"><b>60</b></i></div></div>'}

CORE.register({id:'uke',title:'Укулеле',color:'#9a6b2f',home:'#uke',
  about:'Ре минор на GCEA: тюнер, пять уровней от новичка до мастера, аккорды, бои, переборы.',
  lv:LVN,
  sub:[['Путь','#uke',h=>h==='uke'||h.startsWith('uke-lvl')],['Тюнер','#uke-tune',h=>h==='uke-tune'],['Аккорды','#uke-chords',h=>h==='uke-chords'],['Смена за минуту','#uke-change',h=>h.startsWith('uke-change')]],
  match:h=>h==='uke'||h.startsWith('uke-'),
  show, hide:leave,
  skills:()=>[...Object.keys(CH).map(c=>({id:c,n:NAME(c),g:'Аккорды',lv:chordLv(c)})),...LEVELS.map(L=>({id:'l'+L.n,n:'Уровень '+L.n,g:'Ритм и связки',lv:levelState(L)}))],
  next:()=>{const L=nextLevel();const weak=PAIRS.filter(p=>L&&[...L.chords,...L.prog].some(c=>p.includes(c))).find(p=>{const b=(S.ch[pk(p)]||{}).best||0;return b>0&&b<30});
    if(weak){const b=S.ch[pk(weak)].best;return {t:{ru:'Смена '+weak.map(NAME).join(' ↔ ')+' за минуту',en:weak.map(NAME).join(' ↔ ')+' one-minute changes',uk:'Зміна '+weak.map(NAME).join(' ↔ ')+' за хвилину'},why:{ru:'Лучший результат '+b+', цель 30. Одна минута в день двигает его быстрее всего.',en:'Best '+b+', goal 30. One minute a day moves it fastest.',uk:'Найкращий результат '+b+', ціль 30. Одна хвилина на день рухає його найшвидше.'},href:'#uke-change-'+pk(weak)}}
    if(L)return {t:{ru:'Укулеле, уровень '+L.n+': '+L.name.toLowerCase(),en:'Ukulele, level '+L.n,uk:'Укулеле, рівень '+L.n},why:{ru:L.goal,en:'Chords, a strum and a progression with the play-along player.',uk:'Акорди, бій і звʼязка з плеєром.'},href:'#uke-lvl-'+L.n};return null}
});
})();
