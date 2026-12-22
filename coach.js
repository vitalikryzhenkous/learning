/* Тренер перед задачей live coding: идея, рисунок по шагам, псевдокод, где это в системном дизайне.
   Подключается после lc.js; lc.js вызывает LCCOACH.mount(el, task, open). */
(function(){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- генераторы кадров ---------- */
// кадр: {arr, on:[i], ok:[i], dim:[i], ptr:{i:'L'}, side:{t, items, stack}, ln:[номера строк псевдокода], say}
function twoSum(){const a=[2,7,11,15],t=9,F=[],seen=[];
  F.push({arr:a,side:{t:'seen: число → индекс',items:[]},ln:[0],say:'Ищем пару с суммой 9. Заводим пустую таблицу «число → индекс».'});
  for(let i=0;i<a.length;i++){const need=t-a[i],j=seen.findIndex(([x])=>x===need);
    if(j>=0){F.push({arr:a,on:[i],ok:[seen[j][1],i],ptr:{[i]:'i'},side:{t:'seen: число → индекс',items:seen.map(([x,k])=>x+' → '+k),hit:j},ln:[2,3,4],say:'Нужно '+t+' − '+a[i]+' = '+need+'. '+need+' уже в таблице под индексом '+seen[j][1]+'. Ответ ['+seen[j][1]+', '+i+'].'});break}
    F.push({arr:a,on:[i],ptr:{[i]:'i'},side:{t:'seen: число → индекс',items:seen.map(([x,k])=>x+' → '+k)},ln:[2,3],say:'Нужно '+t+' − '+a[i]+' = '+need+'. В таблице его нет.'});
    seen.push([a[i],i]);F.push({arr:a,on:[i],ptr:{[i]:'i'},side:{t:'seen: число → индекс',items:seen.map(([x,k])=>x+' → '+k),hit:seen.length-1},ln:[5],say:'Запоминаем '+a[i]+' → '+i+' и идём дальше. Один проход, без второго цикла.'})}
  return F}
function anagrams(){const w=['eat','tea','tan','ate','nat','bat'],g={},F=[];const show=()=>Object.entries(g).map(([k,v])=>k+': '+v.join(', '));
  F.push({arr:w,side:{t:'groups: ключ → слова',items:[]},ln:[0],say:'Ключ группы — буквы слова по алфавиту. У анаграмм он одинаковый.'});
  w.forEach((x,i)=>{const k=[...x].sort().join('');const isNew=!g[k];(g[k]=g[k]||[]).push(x);
    F.push({arr:w,on:[i],ok:w.slice(0,i).map((_,j)=>j),ptr:{[i]:'w'},side:{t:'groups: ключ → слова',items:show(),hit:Object.keys(g).indexOf(k)},ln:[2,3],say:'«'+x+'» → ключ «'+k+'». '+(isNew?'Новый ключ: заводим группу.':'Такой ключ уже есть: добавляем в группу.')})});
  F.push({arr:w,ok:w.map((_,i)=>i),side:{t:'groups: ключ → слова',items:show()},ln:[4],say:'Отдаём списки из таблицы: '+Object.keys(g).length+' группы.'});return F}
function palin(){const s=[...'wasitacatisaw'],F=[];let L=0,R=s.length-1;const ok=[];
  F.push({arr:s,ptr:{0:'L',[R]:'R'},ln:[0,1],say:'«Was it a cat I saw» → оставили буквы, нижний регистр. L слева, R справа.'});
  while(L<R){F.push({arr:s,on:[L,R],ok:ok.slice(),ptr:{[L]:'L',[R]:'R'},ln:[2,3,4],say:'s[L] = «'+s[L]+'», s[R] = «'+s[R]+'». Совпали — сдвигаем оба внутрь.'});ok.push(L,R);L++;R--}
  F.push({arr:s,ok:ok,on:[L],ptr:{[L]:'L=R'},ln:[5],say:'Указатели встретились, расхождений не было: палиндром. O(n) времени, O(1) памяти.'});return F}
function window_(){const s=[...'abcabcbb'],F=[];let L=0,best=0;const W=new Set();
  F.push({arr:s,ln:[0],side:{t:'окно',items:[]},say:'Окно — подстрока без повторов. Растёт справа (R), сжимается слева (L).'});
  for(let R=0;R<s.length;R++){while(W.has(s[R])){F.push({arr:s,on:[R],ok:range(L,R-1),ptr:{[L]:'L',[R]:'R'},side:{t:'окно',items:[...W],hit:[...W].indexOf(s[R])},ln:[2,3],say:'«'+s[R]+'» уже в окне. Убираем слева «'+s[L]+'» и сдвигаем L.'});W.delete(s[L]);L++}
    W.add(s[R]);best=Math.max(best,R-L+1);F.push({arr:s,ok:range(L,R),ptr:{[L]:'L',[R]:'R'},side:{t:'окно · лучший = '+best,items:[...W]},ln:[4,5],say:'Добавили «'+s[R]+'». Длина окна '+(R-L+1)+', лучший '+best+'.'})}
  F.push({arr:s,ln:[6],side:{t:'ответ',items:[String(best)]},say:'Каждый символ входит и выходит из окна один раз: O(n).'});return F}
function prefix(){const a=[1,2,3],k=3,F=[],cnt={0:1};let sum=0,ans=0;const show=()=>Object.entries(cnt).map(([x,c])=>'сумма '+x+': '+c+' раз');
  F.push({arr:a,side:{t:'счёт префиксов · ответ 0',items:show()},ln:[0],say:'Ищем подмассивы с суммой k = 3. Префикс «до начала массива» равен 0, он уже встречался 1 раз.'});
  a.forEach((x,i)=>{sum+=x;const need=sum-k,add=cnt[need]||0;ans+=add;
    F.push({arr:a,on:[i],ok:range(0,i-1),ptr:{[i]:'x'},side:{t:'счёт префиксов · ответ '+ans,items:show(),hit:Object.keys(cnt).indexOf(String(need))},ln:[2,3],say:'Сумма до сюда '+sum+'. Нужен префикс '+sum+' − '+k+' = '+need+': '+(add?'встречался '+add+' раз, ответ +'+add+'.':'не встречался.')});
    cnt[sum]=(cnt[sum]||0)+1;F.push({arr:a,ok:range(0,i),side:{t:'счёт префиксов · ответ '+ans,items:show(),hit:Object.keys(cnt).indexOf(String(sum))},ln:[4],say:'Запоминаем префикс '+sum+'.'})});
  F.push({arr:a,ok:[0,1,2],side:{t:'ответ',items:[String(ans)]},ln:[5],say:'Подмассивы [1, 2] и [3]. Один проход вместо перебора всех пар.'});return F}
function paren(){const s=[...'([]{})'],F=[],st=[];const P={')':'(',']':'[','}':'{'};
  F.push({arr:s,side:{t:'стек (верх сверху)',items:[],stack:1},ln:[0,1],say:'Открывающие кладём в стек. Закрывающая должна совпасть с верхом.'});
  s.forEach((c,i)=>{if(!P[c]){st.push(c);F.push({arr:s,on:[i],ok:range(0,i-1),ptr:{[i]:'c'},side:{t:'стек (верх сверху)',items:st.slice().reverse(),stack:1,hit:0},ln:[2,3],say:'«'+c+'» открывающая: кладём в стек.'})}
    else{F.push({arr:s,on:[i],ok:range(0,i-1),ptr:{[i]:'c'},side:{t:'стек (верх сверху)',items:st.slice().reverse(),stack:1,hit:0},ln:[4,5],say:'«'+c+'» закрывает «'+P[c]+'», а на верху «'+st[st.length-1]+'». Совпало: снимаем.'});st.pop()}});
  F.push({arr:s,ok:range(0,s.length-1),side:{t:'стек пуст',items:[],stack:1},ln:[6],say:'Стек пуст — все скобки закрыты в правильном порядке.'});return F}
function bsearch(){const a=[1,3,5,6,8,10,12],t=7,F=[];let lo=0,hi=a.length;
  F.push({arr:a,ptr:{0:'lo',[hi-1]:'hi→'},ln:[0],say:'Ищем место для 7. Поиск идёт в полуинтервале [lo, hi).'});
  while(lo<hi){const mid=(lo+hi)>>1,less=a[mid]<t;
    F.push({arr:a,on:[mid],dim:[...range(0,lo-1),...range(hi,a.length-1)],ptr:{[lo]:'lo',[mid]:'mid',...(hi<a.length?{[hi]:'hi'}:{})},ln:less?[1,2,3,4]:[1,2,5],say:'mid = '+mid+', nums[mid] = '+a[mid]+(less?' < 7: ответ правее, lo = '+(mid+1)+'.':' ≥ 7: ответ здесь или левее, hi = '+mid+'.')});
    if(less)lo=mid+1;else hi=mid}
  F.push({arr:a,ok:[lo],dim:range(0,a.length-1).filter(i=>i!==lo),ptr:{[lo]:'ответ'},ln:[6],say:'lo = hi = '+lo+': 7 встаёт перед 8. Три шага вместо семи: O(log n).'});return F}
function islands(){const g=['11000','11000','00100','00011'].map(r=>[...r]),F=[],lab=g.map(r=>r.map(()=>'')),names='ABC';let n=0;
  F.push({grid:g,lab:lab.map(r=>r.slice()),ln:[0],say:'Идём по клеткам слева направо. Суша без метки — новый остров.'});
  for(let r=0;r<g.length;r++)for(let c=0;c<g[0].length;c++){if(g[r][c]!=='1'||lab[r][c])continue;const id=names[n++];const q=[[r,c]];lab[r][c]=id;const order=[];
    while(q.length){const [y,x]=q.shift();order.push(y+','+x);[[1,0],[-1,0],[0,1],[0,-1]].forEach(([dy,dx])=>{const Y=y+dy,X=x+dx;if(g[Y]&&g[Y][X]==='1'&&!lab[Y][X]){lab[Y][X]=id;q.push([Y,X])}})}
    F.push({grid:g,lab:lab.map(r=>r.slice()),on:[r+','+c],ln:[1,2,3],say:'Клетка ('+r+', '+c+') — новая суша. Острова: '+n+'. Запускаем обход в ширину.'});
    F.push({grid:g,lab:lab.map(r=>r.slice()),on:order,ln:[4,5,6],say:'BFS прошёл соседей и пометил весь остров '+id+' ('+order.length+' кл.). Повторно его не посчитаем.'})}
  F.push({grid:g,lab:lab,ln:[7],say:'Итого '+n+' острова. Каждую клетку смотрим один раз: O(строки × столбцы).'});return F}
function topk(){const a=[1,1,1,2,2,3],F=[],c={};
  F.push({arr:a,side:{t:'частота',items:[]},ln:[0],say:'Нужны k = 2 самых частых числа. Сначала считаем частоты.'});
  a.forEach((x,i)=>{c[x]=(c[x]||0)+1});
  F.push({arr:a,ok:range(0,a.length-1),side:{t:'частота',items:Object.entries(c).map(([x,n])=>x+' → '+n)},ln:[0],say:'Один проход с хеш-таблицей.'});
  F.push({arr:a,side:{t:'корзины: сколько раз → числа',items:['3 раза: 1','2 раза: 2','1 раз: 3']},ln:[1],say:'Раскладываем по корзинам частоты. Сортировать не нужно: частота не больше n.'});
  F.push({arr:a,on:[0,1,2],side:{t:'ответ',items:['1'],hit:0},ln:[3,4],say:'Идём с самой полной корзины: берём 1.'});
  F.push({arr:a,on:[3,4],ok:[0,1,2],side:{t:'ответ',items:['1','2'],hit:1},ln:[4,5],say:'Берём 2. В ответе k = 2 числа, останавливаемся. O(n).'});return F}
function intervals(){const iv=[[1,3],[2,6],[8,10],[9,12]],F=[],out=[];const lab=x=>x[0]+'–'+x[1];
  F.push({arr:iv.map(lab),ln:[0],side:{t:'ответ',items:[]},say:'Сортируем по началу (здесь уже отсортировано) и идём слева направо.'});
  out.push(iv[0].slice());F.push({arr:iv.map(lab),on:[0],ptr:{0:'cur'},side:{t:'ответ',items:out.map(lab),hit:0},ln:[1],say:'Первый интервал кладём в ответ.'});
  for(let i=1;i<iv.length;i++){const last=out[out.length-1],[s,e]=iv[i];
    if(s<=last[1]){last[1]=Math.max(last[1],e);F.push({arr:iv.map(lab),on:[i],ptr:{[i]:'cur'},side:{t:'ответ',items:out.map(lab),hit:out.length-1},ln:[2,3,4],say:lab(iv[i])+' начинается до конца последнего: склеиваем в '+lab(last)+'.'})}
    else{out.push([s,e]);F.push({arr:iv.map(lab),on:[i],ptr:{[i]:'cur'},side:{t:'ответ',items:out.map(lab),hit:out.length-1},ln:[5],say:lab(iv[i])+' не пересекается: новый интервал в ответе.'})}}
  F.push({arr:iv.map(lab),ok:[0,1,2,3],side:{t:'ответ',items:out.map(lab)},ln:[6],say:'Сортировка O(n log n) + один проход.'});return F}
function coins(){const C=[1,2,5],A=6,dp=[0,...Array(A).fill('∞')],F=[];
  F.push({arr:dp.slice(),idx:1,ptr:{0:'0'},ln:[0],say:'dp[s] — меньше всего монет для суммы s. dp[0] = 0, остальное пока ∞.'});
  for(let s=1;s<=A;s++){let best=Infinity,from=-1,coin=0;C.forEach(c=>{if(c<=s&&dp[s-c]!=='∞'&&dp[s-c]+1<best){best=dp[s-c]+1;from=s-c;coin=c}});dp[s]=best;
    F.push({arr:dp.slice(),idx:1,on:[s],ok:[from],ptr:{[s]:'s',[from]:'s−'+coin},ln:[1,2,3],say:'dp['+s+'] = dp['+from+'] + 1 = '+best+': лучше всего последней взять монету '+coin+'.'})}
  F.push({arr:dp.slice(),idx:1,ok:[A],ln:[4],say:'Ответ dp[6] = 2 (5 + 1). Время O(amount × монеты).'});return F}
function lru(){const F=[],m=new Map(),cap=2;const items=()=>[...m].map(([k,v])=>k+': '+v);const order=()=>[...m.keys()].map(String);
  const f=(say,ln,hit)=>F.push({arr:order().length?order():['пусто'],ptr:m.size?{0:'старый',[m.size-1]:m.size>1?'свежий':'старый/свежий'}:{},side:{t:'map (порядок = свежесть)',items:items(),hit},ln,say});
  f('Map хранит ключи в порядке добавления: слева самый старый, справа самый свежий.',[0]);
  m.set(1,1);f('put(1, 1): кладём в конец.',[5,6,7],0);
  m.set(2,2);f('put(2, 2): кладём в конец.',[5,6,7],1);
  const v=m.get(1);m.delete(1);m.set(1,v);f('get(1) → 1. Обращение делает ключ свежим: переносим в конец.',[1,3,4],1);
  m.set(3,3);f('put(3, 3): размер стал 3 > 2…',[5,7],2);
  m.delete(m.keys().next().value);f('…удаляем первый, самый старый: ключ 2.',[8],1);
  f('get(2) → −1: его вытеснили. Обе операции O(1).',[1,2]);return F}
function range(a,b){const r=[];for(let i=a;i<=b;i++)r.push(i);return r}

/* ---------- содержание по задачам ---------- */
const HASH_SD={t:'Кэш и поиск по ключу',nodes:['Запрос','Сервис','Кэш · хеш-таблица','База данных'],hi:2,
  text:'«Видели ли мы это раньше?» за O(1) — главный вопрос кэша. Так работают Redis перед базой, ключи идемпотентности в платежах (повтор запроса не спишет деньги дважды) и дедупликация событий в очередях.'};
const C={
 'two-sum':{idea:'Для каждого числа x нам нужно число target − x. Вместо второго цикла по массиву помним уже пройденные числа в таблице и спрашиваем её за O(1).',
  an:'Как гардероб: не обходишь все вешалки, а называешь номерок.',
  ps:['seen = пустая таблица            # число → индекс','для i, x в nums:','    нужно = target − x','    если нужно есть в seen:','        вернуть [seen[нужно], i]','    seen[x] = i'],
  fr:twoSum,sd:HASH_SD},
 'group-anagrams':{idea:'Анаграммы состоят из одних и тех же букв. Если отсортировать буквы, у всех анаграмм получится одинаковый ключ. Дальше — таблица «ключ → список слов».',
  an:'Как раскладывать носки по парам: сначала решаешь, какой признак у пары общий.',
  ps:['groups = таблица ключ → список','для w в words:','    ключ = буквы w по алфавиту','    groups[ключ].добавить(w)','вернуть все списки из groups'],
  fr:anagrams,sd:{t:'Группировка по ключу: партиции',nodes:['Поток событий','Ключ = user_id','Партиция по hash(ключ)','Потребитель партиции'],hi:2,
   text:'Тот же приём «посчитать ключ и сложить в его корзину» делит данные между машинами: Kafka кладёт события одного пользователя в одну партицию, базы шардируют таблицы по hash(ключ), а GROUP BY в SQL группирует так же.'}},
 'palindrome':{idea:'Сравниваем символы с двух концов и двигаемся к центру. Первое расхождение — не палиндром. Дошли до середины — палиндром. Лишняя память не нужна.',
  an:'Как проверять, ровно ли висит картина: смотришь сразу на оба края.',
  ps:['s = только буквы и цифры, нижний регистр','L = 0;  R = длина(s) − 1','пока L < R:','    если s[L] ≠ s[R]: вернуть false','    L += 1;  R −= 1','вернуть true'],
  fr:palin,sd:{t:'Слияние отсортированных данных',nodes:['Сегмент A (отсортирован)','Сегмент B (отсортирован)','Слияние двумя указателями','Новый сегмент'],hi:2,
   text:'Два индекса по отсортированным данным — основа слияния. LSM-деревья (RocksDB, Cassandra) так сливают файлы при компакции, базы так делают merge join, а внешняя сортировка так собирает огромные файлы по частям.'}},
 'longest-substring':{idea:'Держим «окно» — кусок строки без повторов. Правый край всегда идёт вперёд. Если новый символ уже в окне, сдвигаем левый край, пока повтор не уйдёт.',
  an:'Как гусеница: голова ползёт вперёд, хвост подтягивается, когда тесно.',
  ps:['окно = пустое множество;  L = 0;  лучший = 0','для R от 0 до длина(s) − 1:','    пока s[R] в окне:','        убрать s[L] из окна;  L += 1','    добавить s[R] в окно','    лучший = max(лучший, R − L + 1)','вернуть лучший'],
  fr:window_,sd:{t:'Rate limiter со скользящим окном',nodes:['Клиент','API-шлюз','Окно: запросы за 60 с','Сервис'],hi:2,
   text:'Ограничение «не больше 100 запросов в минуту»: новые запросы входят справа, старше минуты выпадают слева. Так работают лимиты в API-шлюзах (Nginx, Envoy) и метрики «за последние 5 минут» в мониторинге.'}},
 'subarray-sum':{idea:'Сумма подмассива i..j = префикс(j) − префикс(i−1). Значит, для текущего префикса нужно знать, сколько раз раньше встречался префикс «текущий − k». Это хеш-таблица счётчиков.',
  an:'Как одометр в машине: путь между двумя городами — разность показаний.',
  ps:['счёт = {0: 1};  сумма = 0;  ответ = 0','для x в nums:','    сумма += x','    ответ += счёт[сумма − k]','    счёт[сумма] += 1','вернуть ответ'],
  fr:prefix,sd:{t:'Предрасчитанные агрегаты',nodes:['События','Накопительные суммы по дням','Запрос «за период»','Дашборд'],hi:1,
   text:'Храним накопленную сумму, а «сколько за период» считаем вычитанием двух чисел, не перебирая события. Так устроены агрегаты в аналитике (материализованные представления в ClickHouse) и счётчики в time-series базах.'}},
 'parentheses':{idea:'Последняя открытая скобка должна закрыться первой. Это ровно порядок стека: кладём открывающие, на закрывающей сверяем с верхом и снимаем.',
  an:'Как матрёшки: закрыть можно только ту, что открыта последней.',
  ps:['пара = { ")": "(", "]": "[", "}": "{" }','стек = []','для c в s:','    если c открывающая: положить c в стек','    иначе если стек пуст или верх ≠ пара[c]: вернуть false','    иначе: снять верх','вернуть стек пуст'],
  fr:paren,sd:{t:'Откат в обратном порядке (сага)',nodes:['1. Резерв товара','2. Оплата','3. Доставка — ошибка','Откат: 2, потом 1'],hi:3,
   text:'Стек — «последним вошёл, первым вышел». Сага в микросервисах откатывает шаги в обратном порядке, трассировка (OpenTelemetry) вкладывает спаны как стек вызовов, а undo в редакторе снимает последнее действие.'}},
 'search-insert':{idea:'Массив отсортирован, поэтому одно сравнение с серединой отбрасывает половину. Держим границы lo и hi и сужаем, пока они не сойдутся на месте ответа.',
  an:'Как искать слово в бумажном словаре: открыл посередине и понял, в какую половину идти.',
  ps:['lo = 0;  hi = длина(nums)','пока lo < hi:','    mid = (lo + hi) // 2','    если nums[mid] < target:','        lo = mid + 1','    иначе: hi = mid','вернуть lo'],
  fr:bsearch,sd:{t:'Индекс в базе данных',nodes:['WHERE id = 7','B-дерево индекса','Страница с данными','Строка'],hi:1,
   text:'Индекс B-дерева — тот же бинарный поиск по отсортированным ключам, только по страницам диска: миллиард строк за 3–4 чтения. Git bisect тем же способом находит коммит, где появился баг.'}},
 'islands':{idea:'Сетка — это граф: клетка связана с соседями. Встретили непосещённую сушу — это новый остров; обходом в ширину помечаем весь остров, чтобы не посчитать его снова.',
  an:'Как пятно краски на ткани: капнул в одну точку — оно растекается по всем соседним нитям.',
  ps:['острова = 0','для каждой клетки (r, c):','    если суша и не посещена:','        острова += 1','        очередь = [(r, c)];  отметить','        пока очередь не пуста:','            взять клетку, соседей-сушу отметить и в очередь','вернуть острова'],
  fr:islands,sd:{t:'Граф зависимостей: кого заденет сбой',nodes:['Упал сервис','Очередь обхода','Соседи по связям','Список затронутых'],hi:1,
   text:'Обход графа отвечает «что связано с этим узлом». Так считают радиус поражения при падении сервиса, порядок сборки зависимостей в монорепо, а краулер поисковика обходит сайты по ссылкам.'}},
 'top-k':{idea:'Сначала считаем частоту каждого числа хеш-таблицей. Потом раскладываем числа по корзинам «сколько раз встретилось» и берём с самой полной, пока не наберём k.',
  an:'Как хит-парад: сначала считаешь голоса, потом читаешь список сверху.',
  ps:['частота = посчитать каждое число','корзины[f] = числа, встреченные f раз','ответ = []','для f от максимума вниз:','    добавить корзины[f] в ответ','    если в ответе k чисел: вернуть ответ'],
  fr:topk,sd:{t:'Тренды и горячие ключи',nodes:['Поток запросов','Счётчики по ключу','Куча на k','«Топ-10 сейчас»'],hi:2,
   text:'«Самые частые запросы», «горячие ключи кэша» и «тренды» считают так: счётчики плюс куча на k элементов, а на огромных потоках — приблизительно (Count-Min Sketch). Планировщики задач берут следующую задачу из кучи по приоритету.'}},
 'merge-intervals':{idea:'После сортировки по началу пересекаться может только соседний интервал с последним в ответе. Если начало ≤ конца последнего — расширяем его, иначе начинаем новый.',
  an:'Как склеивать отрезки скотча на линейке: кладёшь по порядку, перекрывающиеся сливаются.',
  ps:['отсортировать интервалы по началу','ответ = [первый]','для [s, e] в остальных:','    если s ≤ конец последнего в ответе:','        конец последнего = max(конец, e)','    иначе: добавить [s, e] в ответ','вернуть ответ'],
  fr:intervals,sd:{t:'Календарь и бронирования',nodes:['Занятые слоты всех участников','Сортировка по началу','Слияние пересечений','Свободные окна'],hi:2,
   text:'Так календарь ищет общее свободное время, система бронирования проверяет пересечения, а мониторинг склеивает соседние периоды простоя в один инцидент.'}},
 'coin-change':{idea:'Лучший способ набрать сумму s — это лучшая сумма s − монета плюс одна монета. Считаем ответы для всех сумм от 0 вверх, каждый строится из уже готовых.',
  an:'Как лестница: на ступеньку s встаёшь с одной из нижних, на которые уже знаешь дорогу.',
  ps:['dp[0] = 0;  dp[1..amount] = ∞','для s от 1 до amount:','    для монеты c в coins, если c ≤ s:','        dp[s] = min(dp[s], dp[s − c] + 1)','вернуть dp[amount], если не ∞, иначе −1'],
  fr:coins,sd:{t:'Кэш результатов подзадач',nodes:['Запрос на расчёт','Уже считали?','Кэш результатов','Считаем только новое'],hi:2,
   text:'Динамическое программирование — это кэш ответов на подзадачи. В системах тот же приём: мемоизация дорогих вычислений по ключу, инкрементальные сборки (Bazel, Turborepo) пересобирают только изменившееся, маршрутизация строит пути из уже найденных.'}},
 'lru':{idea:'Нужно O(1) и для поиска, и для «кто дольше всех без дела». Хеш-таблица даёт поиск, а порядок хранит свежесть: при обращении ключ уезжает в конец, вытесняем первый.',
  an:'Как полка с книгами: прочитанную ставишь справа, а когда места нет, убираешь крайнюю слева.',
  ps:['map = Map ключ → значение      # помнит порядок','get(key):','    если key нет: вернуть −1','    перенести key в конец','    вернуть значение','put(key, value):','    удалить key, если был','    положить key в конец','    если размер > capacity: удалить первый'],
  fr:lru,sd:{t:'Кэш с вытеснением',nodes:['Клиент','Сервис','LRU-кэш (лимит памяти)','База данных'],hi:2,
   text:'Память кэша конечна, и выкидывать надо то, к чему дольше всего не обращались. Так работают Redis с политикой allkeys-lru, кэш страниц в операционной системе и CDN.'}}
};

/* связанные карточки механик в модуле «Системный дизайн» (адрес #id) */
const GO={'two-sum':['cache-aside','idempotent-consumer'],'group-anagrams':['outbox','idempotent-consumer'],'longest-substring':['rate-limit','retry-breaker'],
 'subarray-sum':['cqrs'],'parentheses':['tracing','checkpoint'],'top-k':['rate-limit'],'coin-change':['cache-aside','semantic-cache','checkpoint'],'lru':['cache-aside','semantic-cache']};

/* ---------- отрисовка ---------- */
function frameHTML(f){let h='';
  if(f.grid){h='<div class="cgrid" style="grid-template-columns:repeat('+f.grid[0].length+',1fr)">'+f.grid.map((r,y)=>r.map((v,x)=>{const k=y+','+x,l=f.lab[y][x];
    return '<span class="cc'+(v==='1'?' land':'')+(l?' g'+l:'')+((f.on||[]).includes(k)?' on':'')+'">'+(l||'')+'</span>'}).join('')).join('')+'</div>'}
  else{h='<div class="ctape" style="grid-template-columns:repeat('+f.arr.length+',minmax(0,1fr))">'+f.arr.map((v,i)=>{const c=(f.on||[]).includes(i)?' on':(f.ok||[]).includes(i)?' ok':(f.dim||[]).includes(i)?' dim':'';
    return '<div class="ct'+c+'"><b>'+esc(v)+'</b><small>'+(f.idx?i:i)+'</small><em>'+esc((f.ptr||{})[i]||'')+'</em></div>'}).join('')+'</div>'}
  if(f.side)h+='<div class="cside'+(f.side.stack?' stk':'')+'"><span>'+esc(f.side.t)+'</span><div>'+(f.side.items.length?f.side.items.map((x,i)=>'<i class="'+(i===f.side.hit?'hit':'')+'">'+esc(x)+'</i>').join(''):'<i class="emp">пусто</i>')+'</div></div>';
  return h}
function sdLinks(id){const P=(window.MECH&&MECH.P)||[],L=(GO[id]||[]).map(m=>P.find(p=>p.id===m)).filter(Boolean);
  return '<p class="anal csdl">'+(L.length?'Карточки механик: '+L.map(p=>'<a href="#'+p.id+'">'+esc(p.n)+'</a>').join(', ')+'. ':'')+'<a href="#sd">Все механики системного дизайна →</a></p>'}
function mount(el,k,open){const c=C[k.id];if(!el||!c){if(el)el.innerHTML='';return}
  const F=c.fr();let i=0,timer=0;
  el.innerHTML='<details class="coach"'+(open?' open':'')+'><summary><span class="ok0">Тренер</span><b>Разбор перед задачей</b><em>идея · рисунок · псевдокод · системный дизайн</em></summary>'+
   '<div class="cbody"><div class="cidea"><h4><span class="cnum">1</span>Идея</h4><p>'+esc(c.idea)+'</p><p class="can">'+esc(c.an)+'</p></div>'+
   '<div class="cviz"><div class="cpic"><h4><span class="cnum">2</span>Рисунок по шагам</h4><div class="cframe" aria-live="polite"></div><p class="csay"></p>'+
     '<div class="ctl cctl"><button type="button" data-a="prev" aria-label="Назад">◀</button><button type="button" class="main" data-a="play">Пуск</button><button type="button" data-a="next" aria-label="Вперёд">▶</button><span class="cn"></span></div></div>'+
     '<div class="cps"><h4><span class="cnum">3</span>Псевдокод</h4><pre class="code pseudo">'+c.ps.map((l,j)=>'<span data-l="'+j+'">'+esc(l)+'</span>').join('')+'</pre><p class="anal">Строки, которые работают на текущем шаге рисунка, подсвечены.</p></div></div>'+
   '<div class="csd"><h4><span class="cnum">4</span>В системном дизайне: '+esc(c.sd.t)+'</h4><div class="sflow">'+c.sd.nodes.map((n,j)=>'<span class="'+(j===c.sd.hi?'hi':'')+'">'+esc(n)+'</span>').join('<i aria-hidden="true"></i>')+'</div><p>'+esc(c.sd.text)+'</p>'+sdLinks(k.id)+'</div>'+
   '<div class="ctl"><button type="button" class="go" data-a="start">Понятно, к задаче</button></div></div></details>';
  const fr=el.querySelector('.cframe'),say=el.querySelector('.csay'),cn=el.querySelector('.cn'),play=el.querySelector('[data-a=play]');
  const show=()=>{const f=F[i];fr.innerHTML=frameHTML(f);say.textContent=f.say;cn.textContent=(i+1)+' / '+F.length;
    el.querySelectorAll('.pseudo span').forEach(s=>s.classList.toggle('m',(f.ln||[]).includes(+s.dataset.l)))};
  const stop=()=>{clearInterval(timer);timer=0;play.textContent='Пуск'};
  el.querySelector('.coach').addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
    if(a==='prev'){stop();i=Math.max(0,i-1);show()}
    if(a==='next'){stop();i=Math.min(F.length-1,i+1);show()}
    if(a==='play'){if(timer)return stop();if(i>=F.length-1)i=0;else i++;show();play.textContent='Пауза';timer=setInterval(()=>{if(i>=F.length-1)return stop();i++;show()},RM?3200:2400)}
    if(a==='start'){stop();el.querySelector('.coach').open=false;const ln=document.querySelector('.lane2');if(ln)ln.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}});
  el.querySelector('.coach').addEventListener('toggle',e=>{if(!e.target.open)stop()});
  show();
  const obs=new MutationObserver(()=>{if(!el.isConnected){stop();obs.disconnect()}});obs.observe(document.body,{childList:true,subtree:true})}
window.LCCOACH={mount,has:id=>!!C[id],add:(o,go)=>{Object.assign(C,o);Object.assign(GO,go||{})}};
})();
