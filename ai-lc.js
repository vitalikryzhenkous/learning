// Live coding для AI-ролей: 11 задач. Модель и инструменты заменены заглушками, сеть не нужна.
// Подключается после lc.js и coach.js. Поле h: стенд, который вызывает решение с заглушками и собирает результат для сравнения.
(function(){
const R=String.raw;
const PATS={
 loop:{n:'Цикл агента с лимитом',sig:'Модель сама решает, что делать дальше: спросил модель → выполнил инструмент → вернул результат в историю. Всегда есть потолок шагов.'},
 split:{n:'Жадная сборка кусков',sig:'Элементы идут по порядку, их нельзя резать, а у куска есть потолок размера: добавляй, пока влезает.'},
 vec:{n:'Близость векторов и top-k',sig:'«Найди похожее по смыслу»: косинус между запросом и каждым документом, затем k лучших.'},
 retry:{n:'Повтор с растущей паузой',sig:'Внешний API отвечает 429 или 5xx: ошибка временная, попыток ограниченное число.'},
 stream:{n:'Буфер потока',sig:'Данные приходят кусками, границы кусков не совпадают с границами сообщений: копи остаток.'},
 bucket:{n:'Ведро токенов',sig:'«Не больше N в секунду, но короткий всплеск можно»: запас пополняется со временем.'},
 pool:{n:'Ограниченный параллелизм',sig:'Много независимых ожиданий, одновременно можно не больше N, порядок ответов важен.'},
 metric:{n:'Метрики поиска',sig:'«Как понять, что стало лучше?»: набор вопросов с правильными документами и число по нему.'},
 idem:{n:'Идемпотентная обработка',sig:'Событие может прийти дважды или не по порядку, а итог должен быть одинаковым.'},
 layers:{n:'Стек слоёв',sig:'Вложенные изменения, которые можно подтвердить или откатить: каждый begin кладёт новый слой.'}
};
const agentH=R`async (F,[script,max])=>{let i=0;const seen=[];
  const llm=async msgs=>{seen.push(msgs.filter(m=>m.role==='tool').map(m=>String(m.content)));return script[Math.min(i++,script.length-1)]};
  const tools={add:async({a,b})=>a+b,weather:async()=>{throw new Error('timeout')}};
  const r=await F(llm,tools,'вопрос',max);return {...r,calls:i,toolMsgs:seen[seen.length-1]}}`;
const call=(name,args,id)=>({type:'tool',id:id||'c1',name,args:args||{}}),fin=text=>({type:'final',text});

const K=[
{id:'agent-loop',n:'Цикл агента с инструментами',pat:'loop',lvl:'средняя',fn:'runAgent',h:agentH,
 src:'Cognition (сборник вопросов по компаниям), гайд topcoding для AI Agent Engineer.',
 task:'Напиши цикл агента без фреймворка. llm(messages) возвращает либо {type:"final", text}, либо {type:"tool", id, name, args}. Выполни инструмент, положи результат в историю и спроси модель снова. Ошибка инструмента не роняет агента: модель должна увидеть текст, который начинается с "error". Не больше maxSteps обращений к модели.',
 ex:['ответ модели final → {stop: "final", text: "..."}','шаги кончились → {stop: "limit", text: null}'],
 ask:[['Кто выполняет инструмент, модель или мой код?','Твой код. Модель только просит: имя и аргументы.'],['Что делать с неизвестным инструментом?','Вернуть модели текст ошибки, пусть исправится.'],['Инструмент упал: повторять самому?','Здесь нет. Отдай ошибку модели, решит она. Повторы сетевых ошибок обычно живут внутри инструмента.']],
 start:'async function runAgent(llm, tools, question, maxSteps) {\n  const messages = [{ role: "user", content: question }];\n  // ответ модели:      { role: "assistant", ...reply }\n  // ответ инструмента: { role: "tool", id, content }\n\n}',
 tests:[[[[fin('готово')],5],{stop:'final',text:'готово',calls:1,toolMsgs:[]}],
  [[[call('add',{a:2,b:3}),fin('пять')],5],{stop:'final',text:'пять',calls:2,toolMsgs:['5']}],
  [[[call('weather'),fin('погоды нет')],5],{stop:'final',text:'погоды нет',calls:2,toolMsgs:['error: timeout']}],
  [[[call('rm_rf'),fin('ок')],5],{stop:'final',text:'ок',calls:2,toolMsgs:['error: unknown tool']}],
  [[[call('add',{a:1,b:1})],3],{stop:'limit',text:null,calls:3,toolMsgs:['2','2']}]],
 hints:['Это for с потолком, а не while(true): сначала реши, что вернуть, когда шаги кончились.','На каждом шаге: спросил модель, записал её ответ в messages. final → верни сразу.','try/catch вокруг инструмента: и результат, и ошибка идут в messages с ролью tool. Тексты: "error: unknown tool" и "error: " + e.message.'],
 js:R`async function runAgent(llm, tools, question, maxSteps) {
  const messages = [{ role: "user", content: question }];
  for (let step = 0; step < maxSteps; step++) {
    const reply = await llm(messages);
    messages.push({ role: "assistant", ...reply });
    if (reply.type === "final") return { stop: "final", text: reply.text };

    let content;
    try {
      if (!Object.hasOwn(tools, reply.name)) throw new Error("unknown tool");
      content = String(await tools[reply.name](reply.args));
    } catch (e) {
      content = "error: " + e.message;        // модель увидит ошибку и сменит план
    }
    messages.push({ role: "tool", id: reply.id, content });
  }
  return { stop: "limit", text: null };        // честный выход вместо вечного цикла
}`,
 py:R`async def run_agent(llm, tools, question, max_steps):
    messages = [{"role": "user", "content": question}]
    for _ in range(max_steps):
        reply = await llm(messages)
        messages.append({"role": "assistant", **reply})
        if reply["type"] == "final":
            return {"stop": "final", "text": reply["text"]}
        try:
            if reply["name"] not in tools:
                raise KeyError("unknown tool")
            content = str(await tools[reply["name"]](**reply["args"]))
        except Exception as e:
            content = f"error: {e.args[0] if e.args else e}"
        messages.append({"role": "tool", "id": reply["id"], "content": content})
    return {"stop": "limit", "text": None}`,
 t:'maxSteps обращений к модели',m:'O(шагов): растёт история',topts:['maxSteps обращений к модели','Одно обращение','Число инструментов в квадрате','Без верхней границы'],mopts:['O(шагов): растёт история','O(1)','O(инструментов²)','O(log шагов)'],
 talk:['Модель выбирает действие, мой код его выполняет: права и проверка аргументов на моей стороне.','Ошибка инструмента возвращается модели как текст, поэтому агент может поправиться.','Выход всегда есть: ответ, лимит шагов. В бою добавлю лимит денег и общий таймаут.','Время считаю в обращениях к модели: не больше maxSteps. История растёт с каждым шагом, а с ней цена.']},

{id:'agent-stuck',n:'Почини зациклившегося агента',pat:'loop',lvl:'средняя',fn:'runAgent',h:agentH,
 src:'techinterview.org (этап отладки), гайд codemia по Amazon Agentic AI Engineer.',
 task:'Агент в редакторе на некоторых входах крутится вечно. Найди причины и почини. Требования: модель видит ошибку инструмента ("error: ..."), третий подряд одинаковый вызов (то же имя и те же аргументы) не выполняется, а останавливает агента с {stop: "repeat", text: null}, и есть потолок maxSteps → {stop: "limit", text: null}.',
 ex:['три раза подряд weather({}) → {stop: "repeat", text: null}'],
 ask:[['Одинаковый вызов это имя или имя с аргументами?','Имя и аргументы вместе. Одна функция с разными аргументами это нормальная работа.'],['Можно ли остановиться уже на втором повторе?','Нет. Один повтор бывает полезен после временной ошибки.'],['Где искать сначала?','В трассе: что модель видела на каждом шаге. Часто она не видит свою ошибку.']],
 start:R`async function runAgent(llm, tools, question, maxSteps) {
  const messages = [{ role: "user", content: question }];
  while (true) {
    const reply = await llm(messages);
    if (reply.type === "final") return { stop: "final", text: reply.text };
    try {
      const content = String(await tools[reply.name](reply.args));
      messages.push({ role: "tool", id: reply.id, content });
    } catch (e) {
      console.log("tool failed", e.message);
    }
  }
}`,
 tests:[[[[call('add',{a:2,b:3}),fin('пять')],5],{stop:'final',text:'пять',calls:2,toolMsgs:['5']}],
  [[[call('weather'),fin('нет данных')],5],{stop:'final',text:'нет данных',calls:2,toolMsgs:['error: timeout']}],
  [[[call('weather')],10],{stop:'repeat',text:null,calls:3,toolMsgs:['error: timeout','error: timeout']}],
  [[[call('add',{a:1,b:1}),call('add',{a:1,b:2}),call('add',{a:1,b:3}),fin('ок')],10],{stop:'final',text:'ок',calls:4,toolMsgs:['2','3','4']}],
  [[[call('add',{a:1,b:1}),call('add',{a:1,b:2}),call('add',{a:1,b:3}),call('add',{a:1,b:4})],3],{stop:'limit',text:null,calls:3,toolMsgs:['2','3']}]],
 hints:['Найди три дыры: нет потолка, ошибка уходит в console.log, повторы никто не считает.','Модель повторяет вызов, потому что не знает о сбое. Положи ошибку в messages.','Ключ вызова: name + JSON.stringify(args). Совпал с прошлым → счётчик +1, иначе счётчик = 1. На трёх выходи до запуска инструмента.'],
 js:R`async function runAgent(llm, tools, question, maxSteps) {
  const messages = [{ role: "user", content: question }];
  let lastKey = null, same = 0;
  for (let step = 0; step < maxSteps; step++) {          // 1. потолок шагов
    const reply = await llm(messages);
    messages.push({ role: "assistant", ...reply });      // модель помнит свои вызовы
    if (reply.type === "final") return { stop: "final", text: reply.text };

    const key = reply.name + JSON.stringify(reply.args);
    same = key === lastKey ? same + 1 : 1;
    lastKey = key;
    if (same === 3) return { stop: "repeat", text: null }; // 2. топчемся на месте

    let content;
    try { content = String(await tools[reply.name](reply.args)); }
    catch (e) { content = "error: " + e.message; }       // 3. модель видит сбой
    messages.push({ role: "tool", id: reply.id, content });
  }
  return { stop: "limit", text: null };
}`,
 py:R`import json

async def run_agent(llm, tools, question, max_steps):
    messages = [{"role": "user", "content": question}]
    last_key, same = None, 0
    for _ in range(max_steps):
        reply = await llm(messages)
        messages.append({"role": "assistant", **reply})
        if reply["type"] == "final":
            return {"stop": "final", "text": reply["text"]}
        key = reply["name"] + json.dumps(reply["args"], sort_keys=True)
        same = same + 1 if key == last_key else 1
        last_key = key
        if same == 3:
            return {"stop": "repeat", "text": None}
        try:
            content = str(await tools[reply["name"]](**reply["args"]))
        except Exception as e:
            content = f"error: {e}"
        messages.append({"role": "tool", "id": reply["id"], "content": content})
    return {"stop": "limit", "text": None}`,
 t:'maxSteps обращений к модели',m:'O(шагов): растёт история',topts:['maxSteps обращений к модели','Одно обращение','Всегда ровно три обращения','Без верхней границы'],mopts:['O(шагов): растёт история','O(1)','O(инструментов²)','O(log шагов)'],
 talk:['Начинаю с воспроизведения: беру вход, на котором цикл вечный, и смотрю, что видит модель.','Корень: ошибка инструмента терялась, модель повторяла тот же вызов.','Лимит шагов лечит симптом, возврат ошибки лечит причину. Нужны оба.','Добавлю тест на этот вход и метрику «остановлен по лимиту», чтобы увидеть повторение в бою.','Потолок обращений к модели равен maxSteps, история растёт линейно.']},

{id:'llm-retry',n:'Повтор запроса к модели',pat:'retry',lvl:'средняя',fn:'withRetry',
 src:'aiengineerinsights (обновлено 24.11.2026) и techinterview.org: обёртка вокруг капризного API модели.',
 h:R`async (F,[plan,opts])=>{let i=0;const waits=[];
  const fn=async()=>{const s=plan[Math.min(i++,plan.length-1)];if(s==='ok')return 'ответ';const e=new Error('HTTP '+s.status);Object.assign(e,s);throw e};
  try{return {value:await F(fn,{...opts,sleep:async ms=>{waits.push(ms)}}),calls:i,waits}}catch(e){return {error:e.message,calls:i,waits}}}`,
 task:'Напиши withRetry(fn, {tries, base, sleep}). fn() обращается к модели. При статусе 429 или 5xx подожди и повтори: паузы base, base·2, base·4… Если у ошибки есть retryAfter (мс), жди именно столько. Остальные ошибки бросай сразу. Всего не больше tries вызовов, потом брось последнюю ошибку. Для паузы вызывай await sleep(ms).',
 ex:['429, 503, ok при base = 100 → паузы [100, 200], 3 вызова','400 → ошибка сразу, 1 вызов'],
 ask:[['Почему не повторять 400?','Запрос неверный, повтор даст тот же ответ и потратит лимит.'],['tries это повторы или все вызовы?','Все вызовы вместе с первым.'],['Нужна ли случайная добавка к паузе (jitter)?','В бою да, иначе все клиенты повторят одновременно. Здесь без неё, чтобы тесты были точными.']],
 start:'async function withRetry(fn, { tries, base, sleep }) {\n  \n}',
 tests:[[[['ok'],{tries:3,base:100}],{value:'ответ',calls:1,waits:[]}],
  [[[{status:429},{status:503},'ok'],{tries:4,base:100}],{value:'ответ',calls:3,waits:[100,200]}],
  [[[{status:400}],{tries:4,base:100}],{error:'HTTP 400',calls:1,waits:[]}],
  [[[{status:429,retryAfter:700},'ok'],{tries:3,base:100}],{value:'ответ',calls:2,waits:[700]}],
  [[[{status:500}],{tries:3,base:50}],{error:'HTTP 500',calls:3,waits:[50,100]}]],
 hints:['Цикл по попыткам, внутри try: успех → сразу return.','В catch реши два вопроса: ошибка временная? это была последняя попытка? Если нет или да, бросай.','Пауза: e.retryAfter ?? base * 2 ** i. После последней попытки спать не нужно.'],
 js:R`async function withRetry(fn, { tries, base, sleep }) {
  for (let i = 0; ; i++) {
    try {
      return await fn();
    } catch (e) {
      const temporary = e.status === 429 || e.status >= 500;
      if (!temporary || i === tries - 1) throw e;   // чинить нечего или попытки кончились
      await sleep(e.retryAfter ?? base * 2 ** i);   // в бою: + случайная добавка
    }
  }
}`,
 py:R`async def with_retry(fn, tries, base, sleep):
    for i in range(tries):
        try:
            return await fn()
        except ApiError as e:
            temporary = e.status == 429 or e.status >= 500
            if not temporary or i == tries - 1:
                raise
            await sleep(e.retry_after if e.retry_after is not None else base * 2 ** i)`,
 t:'O(tries) вызовов',m:'O(1)',topts:['O(tries) вызовов','O(2^tries) вызовов','O(1) вызовов','O(tries²) вызовов'],
 talk:['Делю ошибки на временные и постоянные: повторяю только 429 и 5xx.','Паузы растут вдвое, но подсказка сервера retryAfter важнее моей формулы.','В бою добавлю jitter, общий срок на запрос и предохранитель, если провайдер лежит.','Запрос с побочным действием повторяю только с ключом идемпотентности.','Вызовов не больше tries, память постоянная.']},

{id:'sse-parser',n:'Разбор потока ответа модели',pat:'stream',lvl:'средняя',fn:'StreamParser',mode:'cls',
 src:'Cohere (сборник вопросов по компаниям); сборка JSON из потока есть и у aiengineerinsights.',
 task:'Модель отдаёт ответ потоком событий вида «data: {"t":"При"}», после каждого события пустая строка (\\n\\n). Сеть режет поток где угодно, даже посреди JSON. Напиши класс StreamParser: push(chunk) возвращает массив новых кусочков текста t. Событие «data: [DONE]» текста не даёт.',
 ex:['push(\'data: {"t":"При\') → []','push(\'вет"}\\n\\n\') → ["Привет"]'],
 ask:[['Может ли в одном куске быть несколько событий?','Да, и половина следующего тоже.'],['Может ли разрез пройти между двумя \\n?','Да. Этот случай есть в тестах.'],['Куски приходят строками или байтами?','Строками. С байтами нужен TextDecoder с {stream: true}, иначе порвётся кириллица.']],
 start:'class StreamParser {\n  constructor() {\n    \n  }\n  push(chunk) {\n    \n  }\n}',
 tests:[[[null,[['push','data: {"t":"Привет"}\n\n']]],[['Привет']]],
  [[null,[['push','data: {"t":"При'],['push','вет"}\n\n']]],[[],['Привет']]],
  [[null,[['push','data: {"t":"a"}\n\ndata: {"t":"b"}\n\nda'],['push','ta: {"t":"c"}\n'],['push','\n']]],[['a','b'],[],['c']]],
  [[null,[['push','data: {"t":"x"}\n\ndata: [DONE]\n\n']]],[['x']]]],
 hints:['Нельзя разбирать кусок сразу: копи всё в this.buf.','Событие готово, когда в буфере есть \\n\\n. Раздели по этому разделителю.','После split последний элемент всегда недописан (или пуст): верни его в буфер через pop().'],
 js:R`class StreamParser {
  constructor() {
    this.buf = "";                       // хвост, который ещё не дописан
  }
  push(chunk) {
    this.buf += chunk;
    const parts = this.buf.split("\n\n");
    this.buf = parts.pop();              // последнее событие ещё не закончено
    const out = [];
    for (const p of parts) {
      const data = p.replace(/^data: ?/, "");
      if (data === "[DONE]") continue;
      out.push(JSON.parse(data).t);
    }
    return out;
  }
}`,
 py:R`import json

class StreamParser:
    def __init__(self):
        self.buf = ""

    def push(self, chunk):
        self.buf += chunk
        *parts, self.buf = self.buf.split("\n\n")
        out = []
        for p in parts:
            data = p.removeprefix("data:").strip()
            if data != "[DONE]":
                out.append(json.loads(data)["t"])
        return out`,
 t:'O(буфер + кусок) на push',m:'O(самое длинное событие)',topts:['O(буфер + кусок) на push','O(весь поток²) на push','O(1) на push','O(log n) на push'],mopts:['O(самое длинное событие)','O(1)','O(весь ответ)','O(число событий²)'],
 talk:['Границы сетевых кусков не совпадают с границами событий, поэтому держу буфер.','Разбираю только законченные события, хвост жду дальше.','Проверяю три разреза: внутри JSON, внутри слова data и между двумя переводами строки.','В бою добавлю обрыв соединения и событие с ошибкой посреди потока.','Память ограничена одним событием, весь ответ хранить не нужно.']},

{id:'token-bucket',n:'Лимит токенов на клиента',pat:'bucket',lvl:'средняя',fn:'TokenBucket',mode:'cls',
 src:'Anthropic, Cohere, xAI (сборник вопросов по компаниям).',
 task:'Напиши класс TokenBucket({capacity, perSec}). В начале ведро полное. take(n, now) забирает n токенов в момент now (мс) и возвращает true. Если токенов не хватает, возвращает false и ничего не забирает. Ведро пополняется на perSec токенов в секунду, но не выше capacity.',
 ex:['capacity 10, perSec 5: take(10, 0) → true, take(1, 0) → false, take(5, 1000) → true'],
 ask:[['Почему время приходит аргументом?','Так код легко тестировать: не нужно ждать настоящую секунду.'],['Дробные токены копятся?','Да. За 100 мс при 5 в секунду набежит половина токена.'],['Запрос больше ёмкости?','Всегда false. В реальном API верни понятную ошибку, а не «повтори позже».']],
 start:'class TokenBucket {\n  constructor({ capacity, perSec }) {\n    \n  }\n  take(n, now) {\n    \n  }\n}',
 tests:[[[{capacity:10,perSec:5},[['take',10,0],['take',1,0],['take',5,1000],['take',1,1000]]],[true,false,true,false]],
  [[{capacity:10,perSec:5},[['take',10,0],['take',10,60000],['take',1,60000]]],[true,true,false]],
  [[{capacity:2,perSec:5},[['take',2,0],['take',1,100],['take',1,200]]],[true,false,true]],
  [[{capacity:3,perSec:1},[['take',4,0],['take',3,0]]],[false,true]]],
 hints:['Таймер не нужен. Когда приходит запрос, посчитай, сколько набежало с прошлого раза.','Храни два числа: сколько токенов сейчас и когда считали в последний раз.','tokens = min(capacity, tokens + (now − last) / 1000 · perSec). Потом сравни с n.'],
 js:R`class TokenBucket {
  constructor({ capacity, perSec }) {
    this.cap = capacity;
    this.rate = perSec;
    this.tokens = capacity;
    this.last = 0;
  }
  take(n, now) {
    const grown = (now - this.last) / 1000 * this.rate;
    this.tokens = Math.min(this.cap, this.tokens + grown);  // пополняем лениво
    this.last = now;
    if (this.tokens < n) return false;
    this.tokens -= n;
    return true;
  }
}`,
 py:R`class TokenBucket:
    def __init__(self, capacity, per_sec):
        self.cap, self.rate = capacity, per_sec
        self.tokens, self.last = capacity, 0

    def take(self, n, now):
        self.tokens = min(self.cap, self.tokens + (now - self.last) / 1000 * self.rate)
        self.last = now
        if self.tokens < n:
            return False
        self.tokens -= n
        return True`,
 t:'O(1)',m:'O(1) на клиента',mopts:['O(1) на клиента','O(запросов за минуту)','O(capacity)','O(n log n)'],
 talk:['Храню только остаток и время последнего расчёта, пополняю в момент запроса.','Ёмкость задаёт допустимый всплеск, скорость задаёт средний поток.','Для LLM считаю токены, а не запросы: один запрос бывает в тысячу раз дороже другого.','На нескольких серверах остаток живёт в Redis, а «пополнить и забрать» идёт одной атомарной операцией.','O(1) по времени и два числа на клиента.']},

{id:'parallel-tools',n:'Параллельные инструменты',pat:'pool',lvl:'средняя',fn:'runAll',
 src:'гайд topcoding для AI Agent Engineer; похожие задачи про пакетную обработку приписывают Anthropic и Perplexity.',
 h:R`async (F,[ms,limit])=>{let now=0,peak=0;
  const jobs=ms.map((d,i)=>async()=>{now++;peak=Math.max(peak,now);await new Promise(r=>setTimeout(r,Math.abs(d)));now--;if(d<0)throw new Error('job '+i);return i});
  return {out:await F(jobs,limit),peak}}`,
 task:'Модель попросила сразу несколько инструментов. Напиши runAll(jobs, limit): jobs это массив функций, каждая возвращает Promise. Одновременно работают не больше limit. Результаты верни в исходном порядке: {ok: true, value} или {ok: false, error: текст}. Одна ошибка не отменяет остальные.',
 ex:['5 заданий, limit = 2 → в любой момент работают не больше двух','на входе теста длительности в мс, минус означает сбой'],
 ask:[['Почему не Promise.all сразу на всё?','Он запустит всё разом и пробьёт лимит API. И упадёт на первой же ошибке.'],['Порядок ответов важен?','Да, модель сопоставляет ответы со своими вызовами.'],['Массив может быть пустым?','Да, верни пустой массив.']],
 start:'async function runAll(jobs, limit) {\n  \n}',
 tests:[[[[30,10,20],2],{out:[{ok:true,value:0},{ok:true,value:1},{ok:true,value:2}],peak:2}],
  [[[20,-5,10,5,15],3],{out:[{ok:true,value:0},{ok:false,error:'job 1'},{ok:true,value:2},{ok:true,value:3},{ok:true,value:4}],peak:3}],
  [[[5,5,5],1],{out:[{ok:true,value:0},{ok:true,value:1},{ok:true,value:2}],peak:1}],
  [[[5,5],10],{out:[{ok:true,value:0},{ok:true,value:1}],peak:2}],
  [[[],3],{out:[],peak:0}]],
 hints:['Представь limit рабочих у одной стопки заданий: освободился и взял следующее.','Общий счётчик next. Рабочий: пока next < jobs.length, взять i = next++ и выполнить.','Пиши результат в out[i], а не push: порядок сохранится сам.'],
 js:R`async function runAll(jobs, limit) {
  const out = new Array(jobs.length);
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;                    // забрали задание до первого await
      try { out[i] = { ok: true, value: await jobs[i]() }; }
      catch (e) { out[i] = { ok: false, error: e.message }; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  return out;
}`,
 py:R`import asyncio

async def run_all(jobs, limit):
    gate = asyncio.Semaphore(limit)

    async def one(job):
        async with gate:
            try:
                return {"ok": True, "value": await job()}
            except Exception as e:
                return {"ok": False, "error": str(e)}

    return await asyncio.gather(*(one(j) for j in jobs))  # порядок сохраняется`,
 t:'≈ сумма времён / limit',m:'O(n)',topts:['≈ сумма времён / limit','Сумма всех времён','Всегда время самого долгого','O(n²)'],
 talk:['Инструменты ждут сеть, поэтому параллельность даёт выигрыш даже в одном потоке.','Держу limit рабочих, которые берут задания по общему счётчику.','Пишу по индексу, поэтому порядок ответов совпадает с порядком вызовов.','Ошибка одного задания превращается в результат и не роняет остальные.','Время примерно сумма, делённая на limit, но не меньше самого долгого задания. Память O(n).']},

{id:'chunker',n:'Нарезка документа для RAG',pat:'split',lvl:'средняя',fn:'chunkText',
 src:'Harvey (сборник вопросов по компаниям), aiengineerinsights, techinterview.org.',
 task:'Напиши chunkText(text, maxWords, overlap). Дели текст по предложениям (конец: точка, ! или ? и пробел), предложения не разрезай. В куске не больше maxWords слов. Следующий кусок начинается с последних overlap предложений прошлого, но если с ними новое предложение не влезает, убирай повтор с начала. Предложение длиннее maxWords идёт отдельным куском.',
 ex:['chunkText("A b. C d. E f.", 4, 1) → ["A b. C d.", "C d. E f."]'],
 ask:[['Считаем слова или токены?','Здесь слова. В бою бери токенизатор своей модели.'],['Зачем повтор?','Чтобы мысль на стыке кусков нашлась хотя бы в одном из них целиком.'],['Пустой текст?','Верни пустой массив.']],
 start:'function chunkText(text, maxWords, overlap) {\n  const sentences = text.trim().split(/(?<=[.!?])\\s+/).filter(Boolean);\n  \n}',
 tests:[[['A b. C d. E f.',4,1],['A b. C d.','C d. E f.']],[['A b. C d. E f.',4,0],['A b. C d.','E f.']],
  [['One two three. Four five. Six seven eight.',5,1],['One two three. Four five.','Four five. Six seven eight.']],
  [['Да. Это очень длинное предложение из семи слов. Нет.',4,1],['Да.','Это очень длинное предложение из семи слов.','Нет.']],[['',4,1],[]]],
 hints:['Иди по предложениям и держи текущий кусок массивом. Влезает → добавляй.','Не влезло и кусок не пуст → сохрани его, новый начни с последних overlap предложений.','Осторожно: slice(-0) вернёт весь массив. И пока повтор плюс новое предложение не влезают, делай shift().'],
 js:R`function chunkText(text, maxWords, overlap) {
  const sentences = text.trim().split(/(?<=[.!?])\s+/).filter(Boolean);
  const words = list => list.reduce((n, s) => n + s.split(/\s+/).length, 0);
  const out = [];
  let cur = [];
  for (const s of sentences) {
    if (cur.length && words([...cur, s]) > maxWords) {
      out.push(cur.join(" "));
      cur = overlap ? cur.slice(-overlap) : [];
      while (cur.length && words([...cur, s]) > maxWords) cur.shift();
    }
    cur.push(s);
  }
  if (cur.length) out.push(cur.join(" "));
  return out;
}`,
 py:R`import re

def chunk_text(text, max_words, overlap):
    sentences = [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]
    words = lambda xs: sum(len(x.split()) for x in xs)
    out, cur = [], []
    for s in sentences:
        if cur and words(cur + [s]) > max_words:
            out.append(" ".join(cur))
            cur = cur[-overlap:] if overlap else []
            while cur and words(cur + [s]) > max_words:
                cur.pop(0)
        cur.append(s)
    if cur:
        out.append(" ".join(cur))
    return out`,
 t:'O(n · размер куска)',m:'O(n)',topts:['O(n · размер куска)','O(n²) всегда','O(log n)','O(2ⁿ)'],
 talk:['Режу по предложениям: обрубленная мысль плохо ищется и плохо цитируется.','Собираю жадно, пока влезает, затем переношу хвост как перекрытие.','Крайние случаи: предложение длиннее лимита, нулевой повтор, пустой текст.','Таблицы и код так резать нельзя: им нужны свои правила.','Пересчитываю слова текущего куска, поэтому O(n · размер куска). Со счётчиком слов будет O(n).']},

{id:'cosine-topk',n:'Поиск похожих документов',pat:'vec',lvl:'лёгкая',fn:'topSimilar',
 src:'aiengineerinsights; поиск дублей по косинусу есть у techinterview.org.',
 task:'Напиши topSimilar(query, docs, k). query это вектор, docs это [{id, v}]. Верни id k самых похожих документов по косинусной близости, от более похожего к менее. У нулевого вектора близость 0. При равенстве сохраняй исходный порядок.',
 ex:['topSimilar([1, 0], [{id: "a", v: [0, 1]}, {id: "b", v: [5, 0]}], 1) → ["b"]'],
 ask:[['Почему косинус, а не скалярное произведение?','Косинус смотрит на направление и не награждает длинные векторы. Для нормированных векторов это одно и то же.'],['Сколько документов?','Тысячи: перебор подходит. На миллионах нужен приближённый индекс, например HNSW.']],
 start:'function topSimilar(query, docs, k) {\n  \n}',
 tests:[[[[1,0],[{id:'a',v:[0,1]},{id:'b',v:[5,0]}],1],['b']],[[[1,1],[{id:'a',v:[1,0]},{id:'b',v:[2,2]},{id:'c',v:[-1,-1]}],2],['b','a']],
  [[[1,0],[{id:'long',v:[100,100]},{id:'near',v:[1,0.1]}],1],['near']],[[[1,0],[{id:'zero',v:[0,0]},{id:'opp',v:[-1,0]}],2],['zero','opp']],[[[1],[],3],[]]],
 hints:['Косинус: скалярное произведение, делённое на произведение длин.','Длину запроса посчитай один раз. Если какая-то длина 0, близость 0.','Посчитай близость для всех, отсортируй по убыванию, возьми k. Скажи вслух, что куча даст O(n log k).'],
 js:R`function topSimilar(query, docs, k) {
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const len = a => Math.sqrt(dot(a, a));
  const ql = len(query);
  return docs
    .map(d => {
      const norm = ql * len(d.v);
      return { id: d.id, score: norm ? dot(query, d.v) / norm : 0 };
    })
    .sort((a, b) => b.score - a.score)   // сортировка в JS устойчивая
    .slice(0, k)
    .map(d => d.id);
}`,
 py:R`import numpy as np

def top_similar(query, docs, k):
    if not docs:
        return []
    m = np.array([d["v"] for d in docs], dtype=float)
    q = np.array(query, dtype=float)
    norm = np.linalg.norm(m, axis=1) * np.linalg.norm(q)
    score = np.divide(m @ q, norm, out=np.zeros(len(docs)), where=norm > 0)
    order = np.argsort(-score, kind="stable")[:k]
    return [docs[i]["id"] for i in order]`,
 t:'O(n·d + n log n)',m:'O(n)',topts:['O(n·d + n log n)','O(log n)','O(n²·d)','O(k)'],
 talk:['Косинус сравнивает направление, поэтому длинный документ не выигрывает размером.','n документов по d измерений: O(n·d) на близость и O(n log n) на сортировку.','Для top-k хватит кучи: O(n log k).','На миллионах беру HNSW: быстрее, но часть верных документов теряется, и это надо измерять через recall@k.','Память O(n) на оценки.']},

{id:'eval-recall',n:'Оценка поиска: recall@k и MRR',pat:'metric',lvl:'лёгкая',fn:'evalSearch',
 src:'techinterview.org: домашнее задание «20 вопросов, посчитай recall@5».',
 task:'Напиши evalSearch(cases, k). Каждый случай: {relevant: [id…], got: [id…]}, got отсортирован по выдаче поиска. Верни {recall, mrr} по первым k результатам, средние по всем случаям, с округлением до двух знаков. recall: доля нужных документов, которые нашлись. mrr: 1 / место первого нужного, или 0, если его нет.',
 ex:['relevant [a, b], got [x, a, b], k = 2 → recall 0.5, mrr 0.5'],
 ask:[['В got бывают повторы?','Нет.'],['relevant бывает пустым?','Нет. В жизни такие вопросы проверяют отдельно: система должна честно сказать «не знаю».'],['Зачем две метрики?','recall говорит, нашли ли вообще, mrr говорит, насколько высоко.']],
 start:'function evalSearch(cases, k) {\n  \n}',
 tests:[[[[{relevant:['a','b'],got:['x','a','b']}],2],{recall:.5,mrr:.5}],[[[{relevant:['a'],got:['a']},{relevant:['b'],got:['x','y']}],5],{recall:.5,mrr:.5}],
  [[[{relevant:['a','b','c'],got:['a','x','c']}],3],{recall:.67,mrr:1}],[[[{relevant:['a'],got:['x','y','z','a']}],3],{recall:0,mrr:0}]],
 hints:['Сначала отрежь got до k, дальше работай только с этим куском.','recall: сколько из relevant есть в куске, делить на relevant.length.','mrr: индекс первого нужного в куске, плюс один, и перевернуть.'],
 js:R`function evalSearch(cases, k) {
  let recall = 0, mrr = 0;
  for (const c of cases) {
    const top = c.got.slice(0, k);
    const need = new Set(c.relevant);
    recall += top.filter(id => need.has(id)).length / need.size;
    const first = top.findIndex(id => need.has(id));
    if (first >= 0) mrr += 1 / (first + 1);
  }
  const avg = x => Math.round(x / cases.length * 100) / 100;
  return { recall: avg(recall), mrr: avg(mrr) };
}`,
 py:R`def eval_search(cases, k):
    recall = mrr = 0.0
    for c in cases:
        top, need = c["got"][:k], set(c["relevant"])
        recall += len(need & set(top)) / len(need)
        mrr += next((1 / (i + 1) for i, d in enumerate(top) if d in need), 0)
    n = len(cases)
    return {"recall": round(recall / n, 2), "mrr": round(mrr / n, 2)}`,
 t:'O(случаев · k)',m:'O(нужных документов)',topts:['O(случаев · k)','O(случаев²)','O(log k)','O(k!)'],mopts:['O(нужных документов)','O(1)','O(случаев²)','O(k²)'],
 talk:['Оцениваю поиск отдельно от генерации: если документ не найден, промпт не спасёт.','recall@k показывает, попал ли нужный документ в контекст, MRR показывает его место.','20–50 вопросов с правильными документами уже ловят грубые поломки.','Запускаю набор в CI: правка нарезки или модели не должна уронить recall.','Стоит O(случаев · k), память на множество нужных документов.']},

{id:'login-events',n:'События входа из очереди',pat:'idem',lvl:'средняя',fn:'applyEvents',
 src:'моя задача к кейсу «Вход через SSO: 100 человек сразу», не из сборников.',
 task:'Бэкенд вычитывает пачку событий входа из очереди. Напиши applyEvents(events), событие: {id, user, v, status}. Очередь может доставить одно событие дважды и в другом порядке. Повтор id пропусти. Событие с v не больше уже применённого у этого пользователя пропусти. Событие без user положи в dead. Верни {state: {user: status}, dead: [id…], applied: число применённых}.',
 ex:['login (v1), logout (v2), снова login (v1) → состояние logout'],
 ask:[['Почему нельзя просто записать последнее пришедшее?','Опоздавший «вход» перезапишет «выход», и закрытая сессия оживёт.'],['Зачем складывать плохие события отдельно?','Одно битое событие иначе остановит всю очередь. А выбросить молча нельзя: его надо разобрать.'],['Где хранить виденные id в бою?','В базе, в той же транзакции, что и изменение.']],
 start:'function applyEvents(events) {\n  \n}',
 tests:[[[[{id:'e1',user:'ann',v:1,status:'login'},{id:'e2',user:'bob',v:1,status:'login'}]],{state:{ann:'login',bob:'login'},dead:[],applied:2}],
  [[[{id:'e1',user:'ann',v:1,status:'login'},{id:'e1',user:'ann',v:1,status:'login'}]],{state:{ann:'login'},dead:[],applied:1}],
  [[[{id:'e2',user:'ann',v:2,status:'logout'},{id:'e1',user:'ann',v:1,status:'login'}]],{state:{ann:'logout'},dead:[],applied:1}],
  [[[{id:'bad',v:1,status:'login'},{id:'e1',user:'ann',v:1,status:'login'}]],{state:{ann:'login'},dead:['bad'],applied:1}],[[[]],{state:{},dead:[],applied:0}]],
 hints:['Две разные проверки: «это событие уже было» и «это событие опоздало».','Set виденных id и Map «пользователь → последняя применённая версия».','Порядок: повтор → битое → опоздавшее → применить. После каждой проверки continue.'],
 js:R`function applyEvents(events) {
  const seen = new Set(), version = new Map();
  const state = {}, dead = [];
  let applied = 0;
  for (const e of events) {
    if (seen.has(e.id)) continue;                       // повторная доставка
    seen.add(e.id);
    if (!e.user) { dead.push(e.id); continue; }         // битое: в сторону, очередь идёт
    if (e.v <= (version.get(e.user) ?? 0)) continue;    // опоздало: уже знаем новее
    version.set(e.user, e.v);
    state[e.user] = e.status;
    applied++;
  }
  return { state, dead, applied };
}`,
 py:R`def apply_events(events):
    seen, version, state, dead = set(), {}, {}, []
    applied = 0
    for e in events:
        if e["id"] in seen:
            continue
        seen.add(e["id"])
        if not e.get("user"):
            dead.append(e["id"])
            continue
        if e["v"] <= version.get(e["user"], 0):
            continue
        version[e["user"]] = e["v"]
        state[e["user"]] = e["status"]
        applied += 1
    return {"state": state, "dead": dead, "applied": applied}`,
 t:'O(n)',m:'O(n)',
 talk:['Очередь обещает «хотя бы раз», поэтому повтор это норма, а не авария.','Повтор ловлю по id, опоздание ловлю по версии: это разные случаи.','Битое событие уходит в отдельную очередь и не держит остальных.','В базе это одна транзакция: ключ события и новое состояние. Подтверждаю очереди после коммита.','Один проход: O(n) времени, O(n) памяти на виденные id. В бою старые id чищу по сроку.']},

{id:'kv-tx',n:'Хранилище с вложенными транзакциями',pat:'layers',lvl:'сложная',fn:'Store',mode:'cls',
 src:'OpenAI, xAI (сборник вопросов по компаниям); хранилище в памяти приписывают и Anthropic.',
 task:'Напиши класс Store: set(key, value), get(key) → значение или null, del(key), begin(), commit(), rollback(). Транзакции вкладываются. commit переносит изменения на уровень выше, rollback выбрасывает последний уровень. commit и rollback возвращают true, а без открытой транзакции false.',
 ex:['set(a, 1); begin(); set(a, 2); rollback(); get(a) → 1'],
 ask:[['commit внутренней транзакции сразу попадает в базу?','Нет, только в родительскую. Её rollback отменит и это.'],['Удаление внутри транзакции откатывается?','Да. Поэтому удаление тоже надо запомнить, а не просто стереть ключ.'],['Несколько потоков?','Нет, один. На интервью часто просят добавить это следующим уровнем.']],
 start:'class Store {\n  constructor() {\n    \n  }\n  set(key, value) {}\n  get(key) {}\n  del(key) {}\n  begin() {}\n  commit() {}\n  rollback() {}\n}',
 tests:[[[null,[['set','a',1],['get','a'],['get','b']]],[null,1,null]],
  [[null,[['set','a',1],['begin'],['set','a',2],['get','a'],['rollback'],['get','a']]],[null,null,null,2,true,1]],
  [[null,[['begin'],['set','a',1],['begin'],['set','a',2],['commit'],['get','a'],['rollback'],['get','a']]],[null,null,null,null,true,2,true,null]],
  [[null,[['set','a',1],['begin'],['del','a'],['get','a'],['commit'],['get','a']]],[null,null,null,null,true,null]],
  [[null,[['commit'],['rollback']]],[false,false]]],
 hints:['Слой это Map с изменениями. База тоже слой, самый нижний.','get идёт от верхнего слоя вниз и берёт первый, где ключ есть.','Удаление записывай как null: ключ в слое есть, значит, ниже не смотрим. commit: снять верхний слой и переписать его записи в следующий.'],
 js:R`class Store {
  constructor() {
    this.layers = [new Map()];               // [база, транзакция, вложенная…]
  }
  top() { return this.layers[this.layers.length - 1]; }
  set(key, value) { this.top().set(key, value); }
  del(key) { this.top().set(key, null); }    // пометка «удалён» закрывает нижние слои
  get(key) {
    for (let i = this.layers.length - 1; i >= 0; i--)
      if (this.layers[i].has(key)) return this.layers[i].get(key);
    return null;
  }
  begin() { this.layers.push(new Map()); }
  commit() {
    if (this.layers.length === 1) return false;
    const done = this.layers.pop();
    for (const [k, v] of done) this.top().set(k, v);
    return true;
  }
  rollback() {
    if (this.layers.length === 1) return false;
    this.layers.pop();
    return true;
  }
}`,
 py:R`class Store:
    def __init__(self):
        self.layers = [{}]

    def set(self, key, value):
        self.layers[-1][key] = value

    def delete(self, key):
        self.layers[-1][key] = None

    def get(self, key):
        for layer in reversed(self.layers):
            if key in layer:
                return layer[key]
        return None

    def begin(self):
        self.layers.append({})

    def commit(self):
        if len(self.layers) == 1:
            return False
        done = self.layers.pop()
        self.layers[-1].update(done)
        return True

    def rollback(self):
        if len(self.layers) == 1:
            return False
        self.layers.pop()
        return True`,
 t:'get O(глубина), set O(1)',m:'O(изменённых ключей)',topts:['get O(глубина), set O(1)','get O(n), set O(n)','get O(log n), set O(log n)','begin O(n), get O(1)'],mopts:['O(изменённых ключей)','Копия всей базы на begin','O(1)','O(глубина²)'],
 talk:['Наивно: копировать всю базу на begin. Работает, но O(n) на каждую транзакцию.','Храню только изменения слоями: begin дешёвый, rollback это снять слой.','Удаление помечаю, иначе get провалится в нижний слой и вернёт старое.','Так же устроены слои в Docker и снимки в базах.','get проходит по слоям, set за O(1), память только на изменённые ключи.']}
];
window.LCADD(PATS,K);

// ---------- тренер: идея, рисунок по шагам, псевдокод, системный дизайн ----------
const f=(arr,on,ok,t,items,ln,say,hit)=>({arr,on,ok,side:{t,items,hit},ln,say});
const cyc=['модель','мой код','история'];
const CO={
 'agent-loop':{idea:'Агент это обычный цикл. Модель говорит, какой инструмент нужен, твой код его запускает и дописывает результат в историю. Так до финального ответа или до потолка шагов.',an:'Как штурман и водитель: штурман говорит, куда повернуть, руль держит водитель.',
  ps:['история = [вопрос]','повторить не больше maxSteps раз:','    ответ = модель(история);  записать в историю','    если ответ финальный: вернуть его','    попробовать: результат = инструмент(аргументы)','    при ошибке: результат = "error: …"','    записать результат в историю','вернуть «лимит»'],
  fr:()=>[f(cyc,[2],[],'история',['вопрос: сколько 2 + 3?'],[0],'В истории только вопрос.',0),f(cyc,[0],[],'история',['вопрос','модель: add(2, 3)'],[1,2],'Модель не считает сама, а просит инструмент add.',1),f(cyc,[1],[0],'история',['вопрос','модель: add(2, 3)'],[4],'Наш код запускает add и получает 5.'),f(cyc,[2],[0,1],'история',['вопрос','модель: add(2, 3)','tool: 5'],[6],'Результат дописан. Без этого шага модель его не увидит.',2),f(cyc,[0],[1,2],'история',['вопрос','модель: add(2, 3)','tool: 5','модель: пять'],[2,3],'Второй круг: модель видит 5 и отвечает. Выходим.',3)],
  sd:{t:'Обвязка агента',nodes:['Запрос','Цикл с лимитами','Инструменты с правами','Трасса каждого шага'],hi:1,text:'В бою вокруг этого же цикла стоят лимит денег, проверка аргументов, права на инструменты и запись каждого шага. Поэтому на интервью просят написать его руками: видно, понимаешь ли ты, что спрятано во фреймворке.'}},
 'agent-stuck':{idea:'Агент повторяет вызов, потому что не знает, что тот провалился. Верни ему ошибку. А если он всё равно топчется, останови: по одинаковым вызовам и по общему числу шагов.',an:'Как стучать в закрытую дверь: пока никто не скажет «заперто», будешь стучать дальше.',
  ps:['повторить не больше maxSteps раз:','    ответ = модель(история)','    если финальный: вернуть','    ключ = имя + аргументы','    повторов = ключ как в прошлый раз ? +1 : 1','    если повторов = 3: вернуть «repeat»','    результат или "error: …" → в историю','вернуть «limit»'],
  fr:()=>[f(cyc,[1],[0],'модель видит',['вопрос'],[6],'Было: инструмент упал, ошибка ушла в console.log.'),f(cyc,[0],[],'модель видит',['вопрос'],[1],'История не изменилась. Модель видит то же самое и делает то же самое. Вечный цикл.'),f(cyc,[2],[0,1],'модель видит',['вопрос','error: timeout'],[6],'Стало: ошибка в истории. У модели есть повод сменить план.',1),f(cyc,[0],[],'одинаковых подряд',['weather({}) × 2'],[3,4],'Модель упрямится: тот же вызов второй раз. Один повтор разрешаем.',0),f(cyc,[0],[],'одинаковых подряд',['weather({}) × 3'],[5],'Третий раз: не запускаем, останавливаемся с пометкой repeat.',0)],
  sd:{t:'Предохранители агента',nodes:['Шаг агента','Счётчик шагов и денег','Детектор повторов','Стоп и человек'],hi:2,text:'Лимит шагов, лимит денег и детектор повторов работают вместе. Причину остановки пишут в трассу: рост остановок по repeat часто показывает сломанный инструмент раньше, чем его мониторинг.'}},
 'llm-retry':{idea:'Временную ошибку лечит время. Жди всё дольше, слушай подсказку сервера и не повторяй то, что от повтора не исправится.',an:'Как звонок на занятую линию: перезваниваешь через минуту, потом через две, а не каждую секунду.',
  ps:['для i от 0 до tries − 1:','    попробовать: вернуть fn()','    при ошибке e:','        если не 429 и не 5xx: бросить e','        если попытка последняя: бросить e','        ждать e.retryAfter или base · 2^i'],
  fr:()=>[f(['1-й','2-й','3-й'],[0],[],'паузы',[],[0,1],'Первый вызов: сервер отвечает 429, слишком много запросов.'),f(['429','2-й','3-й'],[0],[],'паузы',['100 мс'],[2,5],'Ошибка временная. Ждём base = 100 мс.',0),f(['429','503','3-й'],[1],[0],'паузы',['100 мс','200 мс'],[2,5],'Снова сбой, пауза вдвое длиннее.',1),f(['429','503','ok'],[2],[0,1],'паузы',['100 мс','200 мс'],[1],'Третий вызов успешен. Возвращаем ответ.')],
  sd:{t:'Ретраи и предохранитель',nodes:['Сервис','Ретрай с паузой','Предохранитель','API модели'],hi:1,text:'Когда сотни клиентов повторяют одновременно, они добивают сервер, который пытается встать. Поэтому к паузе добавляют случайность, а при долгом сбое предохранитель временно перестаёт звонить и включает запасную модель.'}},
 'sse-parser':{idea:'Складывай куски в буфер. Как только в нём появился конец события, забери готовое, а остаток оставь ждать продолжения.',an:'Как читать телеграмму, порванную на полоски: предложение понятно только до точки.',
  ps:['буфер += кусок','части = разделить буфер по пустой строке','буфер = последняя часть        # не дописана','для каждой готовой части:','    убрать "data: "','    если "[DONE]": пропустить','    добавить поле t в ответ'],
  fr:()=>[f(['data: {"t":"При'],[0],[],'буфер',['data: {"t":"При'],[0,1,2],'Пришёл обрывок. Пустой строки нет, отдавать нечего.',0),f(['data: {"t":"При','вет"}⏎⏎da'],[1],[0],'буфер',['data: {"t":"Привет"}⏎⏎da'],[0],'Приклеили второй кусок. Теперь внутри есть конец события.',0),f(['Привет','da'],[0],[],'буфер',['da'],[1,2,4,6],'Готовое событие разобрали, хвост «da» остался ждать.',0)],
  sd:{t:'Поток до экрана',nodes:['Модель','Сервер: разбор событий','Клиент','Текст на экране'],hi:1,text:'Поток не ускоряет весь ответ, но первое слово появляется почти сразу. Цена: ошибку могут прислать посреди ответа, а проверить весь текст до показа уже нельзя.'}},
 'token-bucket':{idea:'Представь ведро с токенами. Запрос вычерпывает, время доливает. Доливать можно в момент запроса: посчитай, сколько прошло с прошлого раза.',an:'Как бочка под водостоком: можно набрать сразу много, но потом жди дождя.',
  ps:['tokens = capacity;  last = 0','take(n, now):','    tokens += (now − last) · скорость','    tokens = min(capacity, tokens)','    last = now','    если tokens < n: вернуть false','    tokens −= n;  вернуть true'],
  fr:()=>[f(['0 мс','0 мс','1000 мс'],[],[],'в ведре',['10 из 10'],[0],'Ведро полное: 10 токенов, доливаем 5 в секунду.',0),f(['take 10','0 мс','1000 мс'],[0],[],'в ведре',['0 из 10'],[1,6],'Взяли всё сразу: всплеск разрешён.',0),f(['take 10','take 1','1000 мс'],[1],[0],'в ведре',['0 из 10'],[5],'Токенов нет: отказ. Ничего не списали.',0),f(['take 10','take 1','take 5'],[2],[0],'в ведре',['0 + 5 = 5'],[2,3,4],'Прошла секунда, набежало 5. Хватает.',0)],
  sd:{t:'Лимиты LLM-шлюза',nodes:['Команда','Ведро в Redis','LLM-шлюз','Провайдер'],hi:1,text:'У моделей лимит считают в токенах. До ответа его длина неизвестна, поэтому шлюз резервирует оценку, а после ответа возвращает лишнее.'}},
 'parallel-tools':{idea:'Заведи limit рабочих и одну общую стопку. Каждый берёт следующее задание, как только освободился, и кладёт ответ на своё место.',an:'Как кассы в магазине: открыто две, очередь общая, свободная зовёт следующего.',
  ps:['out = массив длины n;  next = 0','рабочий:','    пока next < n:','        i = next;  next += 1','        out[i] = результат или ошибка','запустить limit рабочих и дождаться всех','вернуть out'],
  fr:()=>[f(['A','B','C','D'],[],[],'рабочие',['1: свободен','2: свободен'],[0],'Четыре задания, limit = 2.'),f(['A','B','C','D'],[0,1],[],'рабочие',['1: A','2: B'],[2,3],'Двое взяли A и B. C и D ждут.'),f(['A','B','C','D'],[0,2],[1],'рабочие',['1: A','2: C'],[3,4],'B закончилось раньше A. Рабочий сразу взял C.',1),f(['A','B','C','D'],[3],[0,1,2],'рабочие',['1: D','2: свободен'],[2,3],'Последнее задание. Никогда не было больше двух сразу.',0),f(['A','B','C','D'],[],[0,1,2,3],'out',['A','B','C','D'],[6],'Ответы на своих местах, хотя закончились вразнобой.')],
  sd:{t:'Переборка между сервисами',nodes:['Агент','Не больше N сразу','Внешний API','Ответы по порядку'],hi:1,text:'Ограничение параллельности защищает и чужой API, и твою память. Тот же приём стоит у пула соединений к базе и у воркеров очереди.'}},
 'chunker':{idea:'Собирай кусок из целых предложений, пока влезает. Когда не влезло, закрой кусок и перенеси пару последних предложений в следующий.',an:'Как упаковывать книги в коробки: книгу не рвёшь, а на новой коробке пишешь, чем закончилась прошлая.',
  ps:['кусок = []','для предложения s:','    если кусок не пуст и с s не влезает:','        сохранить кусок','        кусок = последние overlap предложений','        пока с s не влезает: убрать первое','    добавить s в кусок','сохранить последний кусок'],
  fr:()=>[f(['A b.','C d.','E f.'],[0],[],'кусок (лимит 4 слова)',['A b.'],[1,6],'Первое предложение, 2 слова.'),f(['A b.','C d.','E f.'],[1],[0],'кусок (лимит 4 слова)',['A b.','C d.'],[6],'Второе влезло: ровно 4 слова.'),f(['A b.','C d.','E f.'],[2],[],'готово',['A b. C d.'],[2,3],'Третье не влезает. Закрываем кусок.',0),f(['A b.','C d.','E f.'],[1,2],[],'кусок (лимит 4 слова)',['C d.','E f.'],[4,6],'Новый кусок начинаем с C d.: это перекрытие.')],
  sd:{t:'Загрузка документов в RAG',nodes:['Документ','Нарезка','Эмбеддинги','Индекс'],hi:1,text:'Качество RAG часто ломается здесь, а не в модели. Маленькие куски точнее ищутся, большие дают больше контекста. Поэтому размер подбирают по recall@k, а не на глаз.'}},
 'cosine-topk':{idea:'У похожих текстов векторы смотрят в одну сторону. Посчитай угол между запросом и каждым документом и возьми k самых близких.',an:'Как стрелки компасов: важно, куда показывает, а не какой длины стрелка.',
  ps:['длина запроса = |q|','для каждого документа d:','    близость = (q · d) / (|q| · |d|)','    если длина 0: близость = 0','отсортировать по убыванию','вернуть k первых id'],
  fr:()=>[f(['[1,1]','[1,0]','[2,2]','[-1,-1]'],[0],[],'близость',[],[0],'Запрос [1, 1] и три документа.'),f(['[1,1]','[1,0]','[2,2]','[-1,-1]'],[0,1],[],'близость',['a: 0.71'],[1,2],'Угол 45°: близость 0.71.',0),f(['[1,1]','[1,0]','[2,2]','[-1,-1]'],[0,2],[1],'близость',['a: 0.71','b: 1.00'],[1,2],'То же направление. Длина другая, но это неважно.',1),f(['[1,1]','[1,0]','[2,2]','[-1,-1]'],[0,3],[1,2],'близость',['a: 0.71','b: 1.00','c: −1.00'],[1,2],'Обратное направление: −1.',2),f(['[1,1]','[1,0]','[2,2]','[-1,-1]'],[],[1,2],'ответ, k = 2',['b','a'],[4,5],'Берём двух лучших.')],
  sd:{t:'Векторный поиск',nodes:['Вопрос','Эмбеддинг','Индекс HNSW','k кусков в промпт'],hi:2,text:'Полный перебор точен и годится для тысяч документов. На миллионах берут приближённый индекс и платят частью точности. Артикулы и имена векторы ищут плохо, поэтому рядом ставят обычный текстовый поиск.'}},
 'eval-recall':{idea:'Собери вопросы, для которых знаешь правильные документы. Прогони поиск и посчитай два числа: какую долю нашёл и как высоко стоит первый верный.',an:'Как контрольная с ключом ответов: без ключа спорим о вкусах, с ключом сравниваем баллы.',
  ps:['для каждого случая:','    top = первые k результатов','    recall += найдено нужных / всего нужных','    место = где первый нужный','    mrr += 1 / место, или 0','вернуть средние'],
  fr:()=>[f(['x','a','b'],[],[],'нужны',['a','b'],[0],'Поиск вернул x, a, b. Нужны a и b, k = 2.'),f(['x','a','b'],[0,1],[],'top 2',['x','a'],[1],'Смотрим только первые два.'),f(['x','a','b'],[],[1],'recall',['1 из 2 = 0.5'],[2],'Нашёлся один нужный из двух.',0),f(['x','a','b'],[1],[],'mrr',['1 / 2 = 0.5'],[3,4],'Первый нужный на втором месте.',0)],
  sd:{t:'Проверка перед выкладкой',nodes:['Правка промпта или нарезки','Золотой набор','Метрики против прошлых','Выкладка или стоп'],hi:1,text:'Это ответ на частый вопрос интервью «как узнаешь, что не стало хуже». Поиск и генерацию меряют отдельно, набор пополняют реальными провалами.'}},
 'login-events':{idea:'Каждому событию нужны два ответа: «я его уже видел?» и «я уже знаю что-то новее?». Если оба «нет», применяй.',an:'Как почта с письмами вразнобой: смотришь на дату в письме, а не на то, когда его принесли.',
  ps:['видел = {};  версия = {}','для события e:','    если e.id уже видел: дальше','    если нет user: в dead, дальше','    если e.v ≤ версия[user]: дальше','    версия[user] = e.v;  состояние[user] = e.status','вернуть состояние и dead'],
  fr:()=>[f(['e2: выход v2','e1: вход v1','e2: выход v2'],[0],[],'ann',['выход, v2'],[1,5],'Первым пришёл выход, версия 2. Применяем.',0),f(['e2: выход v2','e1: вход v1','e2: выход v2'],[1],[0],'ann',['выход, v2'],[4],'Опоздавший вход, версия 1. Мы знаем новее: пропускаем.',0),f(['e2: выход v2','e1: вход v1','e2: выход v2'],[2],[0],'ann',['выход, v2'],[2],'Повторная доставка e2. Уже видели: пропускаем.',0)],
  sd:{t:'Потребитель событий входа',nodes:['Приложение','Очередь','Бэкенд вычитывает','Состояние пользователя'],hi:2,text:'Это сердце кейса «Вход через SSO: 100 человек сразу». Очередь сглаживает всплеск, а идемпотентность делает безопасными повторы, которые она неизбежно создаёт.'}},
 'kv-tx':{idea:'Не меняй базу внутри транзакции. Записывай изменения в отдельный слой сверху. Подтвердить: слить слой вниз. Откатить: выбросить.',an:'Как калька поверх чертежа: рисуешь на кальке, а чертёж цел, пока не решил перенести.',
  ps:['слои = [база]','set / del: записать в верхний слой','get: искать сверху вниз, первый найденный','begin: положить пустой слой','commit: снять слой, записи перенести ниже','rollback: снять слой и выбросить'],
  fr:()=>[f(['база'],[0],[],'слои сверху вниз',['база: a = 1'],[0,1],'set(a, 1) без транзакции пишет прямо в базу.',0),f(['база','слой 1'],[1],[],'слои сверху вниз',['слой 1: a = 2','база: a = 1'],[3,1],'begin и set(a, 2): пишем в новый слой.',0),f(['база','слой 1'],[1],[],'слои сверху вниз',['слой 1: a = 2','база: a = 1'],[2],'get(a) смотрит сверху и находит 2.',0),f(['база'],[0],[],'слои сверху вниз',['база: a = 1'],[5],'rollback снял слой. Снова a = 1.',0)],
  sd:{t:'Слои изменений',nodes:['Запись','Верхний слой','Слияние','База'],hi:1,text:'Тем же приёмом пользуются слои Docker, ветки git и чекпоинты агента: пробуешь изменения отдельно и переносишь, только когда уверен.'}}
};
window.LCCOACH.add(CO,{'agent-loop':['react-loop','tool-protocol'],'agent-stuck':['react-loop','tracing'],'llm-retry':['retry-breaker','gateway'],'sse-parser':['gateway'],'token-bucket':['rate-limit','gateway'],'parallel-tools':['supervisor','retry-breaker'],'chunker':['rag'],'cosine-topk':['hybrid-search','rag'],'eval-recall':['evals'],'login-events':['idempotent-consumer','outbox'],'kv-tx':['checkpoint']});
})();
