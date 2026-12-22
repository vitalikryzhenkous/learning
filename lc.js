// Модуль «Live coding»: задачи интервью по паттернам. Ход интервью: уточни → идея → код с тестами → сложность → объясни вслух.
// Код запускается в отдельном потоке (Web Worker) с ограничением по времени; если поток недоступен — в странице.
(function(){
const {esc,$,shuf}=CORE;
const ST=CORE.store('lc-v1',{k:{},code:{}});const S=ST.S,save=ST.save;
const PATS={
 hash:{n:'Хеш-таблица',sig:'Нужно быстро найти пару, дубликат, посчитать частоты или сгруппировать — за один проход.'},
 two:{n:'Два указателя',sig:'Строка или отсортированный массив, сравниваешь элементы с двух концов или двигаешь два индекса навстречу.'},
 win:{n:'Скользящее окно',sig:'Самый длинный или короткий непрерывный кусок с условием: окно растёт справа и сжимается слева.'},
 pre:{n:'Префиксные суммы',sig:'Суммы подмассивов, в том числе с отрицательными числами: sum(i..j) = pre[j] − pre[i].'},
 stack:{n:'Стек',sig:'Вложенность и парность: скобки, «последний открытый закрывается первым», ближайший больший элемент.'},
 bin:{n:'Бинарный поиск',sig:'Отсортированные данные или монотонное условие: каждый шаг отбрасывает половину.'},
 graph:{n:'Обход графа (BFS/DFS)',sig:'Сетка, связи, «сколько групп», «кратчайший путь в шагах».'},
 heap:{n:'Куча и top-k',sig:'«k самых …»: частых, больших, близких. Куча на k элементов или корзины по частоте.'},
 intv:{n:'Интервалы',sig:'Отрезки времени или чисел: отсортируй по началу и иди слева направо.'},
 dp:{n:'Динамическое программирование',sig:'Минимум, максимум или число способов, а ответ складывается из ответов на меньшие подзадачи.'},
 design:{n:'Структура данных',sig:'Спроектировать класс с операциями за O(1): обычно хеш-таблица плюс порядок (список или Map).'}
};
const T=['O(1)','O(log n)','O(n)','O(n log n)','O(n²)'];
const K=[
{id:'two-sum',n:'Сумма двух',pat:'hash',lvl:'лёгкая',fn:'twoSum',
 task:'Дан массив чисел nums и число target. Верни индексы двух чисел, сумма которых равна target, по возрастанию.',
 ex:['twoSum([2, 7, 11, 15], 9) → [0, 1]','twoSum([3, 2, 4], 6) → [1, 2]'],
 ask:[['Всегда ли есть ответ?','Да, ровно одна пара.'],['Можно взять один элемент дважды?','Нет, индексы разные.'],['Массив отсортирован?','Нет. Отсюда видно, что два указателя без сортировки не сработают.']],
 start:'function twoSum(nums, target) {\n  // верни [i, j]\n}',
 tests:[[[[2,7,11,15],9],[0,1]],[[[3,2,4],6],[1,2]],[[[3,3],6],[0,1]],[[[-1,-2,-3,-4,-5],-8],[2,4]]],
 hints:['Наивно — два вложенных цикла, O(n²). Что повторяется во внутреннем цикле?','Для каждого x ты ищешь число target − x. Можно ли искать мгновенно?','Map: число → индекс. Сначала проверь, есть ли target − x, потом положи x.'],
 js:'function twoSum(nums, target) {\n  const seen = new Map();            // число -> индекс\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}',
 py:'def two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        if target - x in seen:\n            return [seen[target - x], i]\n        seen[x] = i\n    return []',
 t:'O(n)',m:'O(n)',
 talk:['Наивно: перебрать все пары, это O(n²).','Для каждого числа мне нужно его дополнение target − x, и искать его хочется за O(1).','Храню уже виденные числа в хеш-таблице, один проход.','Итого O(n) по времени и O(n) по памяти: память меняю на скорость.']},
{id:'group-anagrams',n:'Группы анаграмм',pat:'hash',lvl:'средняя',fn:'groupAnagrams',norm:'groups',
 task:'Дан массив строк. Сгруппируй анаграммы (слова из одних и тех же букв). Порядок групп и слов в группе не важен.',
 ex:['groupAnagrams(["eat","tea","tan","ate","nat","bat"]) → [["eat","tea","ate"], ["tan","nat"], ["bat"]]'],
 ask:[['Только строчные латинские буквы?','Да.'],['Пустая строка возможна?','Да, это отдельная группа.']],
 start:'function groupAnagrams(strs) {\n  \n}',
 tests:[[[["eat","tea","tan","ate","nat","bat"]],[["bat"],["nat","tan"],["ate","eat","tea"]]],[[[""]],[[""]]],[[["a"]],[["a"]]],[[["ab","ba","abc","cab","bca","x"]],[["ab","ba"],["abc","bca","cab"],["x"]]]],
 hints:['У всех анаграмм есть общий «отпечаток». Какой?','Отсортированные буквы: "eat", "tea", "ate" → "aet".','Map: отпечаток → список слов. В конце верни значения Map.'],
 js:"function groupAnagrams(strs) {\n  const groups = new Map();          // ключ — буквы по порядку\n  for (const s of strs) {\n    const key = [...s].sort().join('');\n    if (!groups.has(key)) groups.set(key, []);\n    groups.get(key).push(s);\n  }\n  return [...groups.values()];\n}",
 py:'from collections import defaultdict\n\ndef group_anagrams(strs):\n    groups = defaultdict(list)\n    for s in strs:\n        groups["".join(sorted(s))].append(s)\n    return list(groups.values())',
 t:'O(n·k log k)',m:'O(n·k)',topts:['O(n·k log k)','O(n²·k)','O(n)','O(k)'],mopts:['O(1)','O(n·k)','O(n²)','O(k)'],
 talk:['n слов длиной до k. Ключ группы — отсортированные буквы.','Сортировка слова стоит k log k, всего O(n·k log k).','Можно быстрее: ключ — счётчик 26 букв, тогда O(n·k). Скажу это как улучшение.']},
{id:'palindrome',n:'Палиндром',pat:'two',lvl:'лёгкая',fn:'isPalindrome',
 task:'Строка — палиндром, если после удаления всего, кроме букв и цифр, она читается одинаково в обе стороны (без учёта регистра). Верни true или false.',
 ex:['isPalindrome("A man, a plan, a canal: Panama") → true','isPalindrome("race a car") → false'],
 ask:[['Учитывать регистр?','Нет.'],['Можно создать очищенную копию строки?','Можно, но интервьюер спросит, как без лишней памяти.']],
 start:'function isPalindrome(s) {\n  \n}',
 tests:[[["A man, a plan, a canal: Panama"],true],[["race a car"],false],[[" "],true],[["0P"],false],[["No lemon, no melon"],true]],
 hints:['Сравнивать нужно первый символ с последним, второй с предпоследним.','Два индекса: l с начала, r с конца, идут навстречу.','Пропускай символы, которые не буквы и не цифры, не копируя строку.'],
 js:"function isPalindrome(s) {\n  const ok = c => /[a-z0-9]/i.test(c);\n  let l = 0, r = s.length - 1;\n  while (l < r) {\n    if (!ok(s[l])) { l++; continue; }\n    if (!ok(s[r])) { r--; continue; }\n    if (s[l].toLowerCase() !== s[r].toLowerCase()) return false;\n    l++; r--;\n  }\n  return true;\n}",
 py:'def is_palindrome(s):\n    l, r = 0, len(s) - 1\n    while l < r:\n        if not s[l].isalnum():\n            l += 1\n        elif not s[r].isalnum():\n            r -= 1\n        elif s[l].lower() != s[r].lower():\n            return False\n        else:\n            l, r = l + 1, r - 1\n    return True',
 t:'O(n)',m:'O(1)',
 talk:['Простой путь: очистить строку и сравнить с перевёрнутой, это O(n) памяти.','Без копии: два указателя навстречу, пропуская лишние символы.','O(n) по времени, O(1) по памяти.']},
{id:'longest-substring',n:'Самая длинная подстрока без повторов',pat:'win',lvl:'средняя',fn:'lengthOfLongestSubstring',
 task:'Дана строка s. Найди длину самой длинной подстроки, в которой нет повторяющихся символов.',
 ex:['lengthOfLongestSubstring("abcabcbb") → 3 ("abc")','lengthOfLongestSubstring("pwwkew") → 3 ("wke")'],
 ask:[['Подстрока или подпоследовательность?','Подстрока: символы идут подряд.'],['Какие символы?','Любые: буквы, цифры, пробелы.']],
 start:'function lengthOfLongestSubstring(s) {\n  \n}',
 tests:[[["abcabcbb"],3],[["bbbbb"],1],[["pwwkew"],3],[[""],0],[["dvdf"],3],[["abba"],2]],
 hints:['Перебор всех подстрок — O(n²) и больше. Как не начинать каждый раз заново?','Окно [left, right]: расширяй вправо, а при повторе сдвигай left.','Запоминай последний индекс каждого символа: left прыгает сразу за повтор, но никогда не назад.'],
 js:'function lengthOfLongestSubstring(s) {\n  const last = new Map();            // символ -> последний индекс\n  let left = 0, best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const c = s[right];\n    if (last.has(c) && last.get(c) >= left) left = last.get(c) + 1;\n    last.set(c, right);\n    best = Math.max(best, right - left + 1);\n  }\n  return best;\n}',
 py:'def length_of_longest_substring(s):\n    last, left, best = {}, 0, 0\n    for right, c in enumerate(s):\n        if last.get(c, -1) >= left:\n            left = last[c] + 1\n        last[c] = right\n        best = max(best, right - left + 1)\n    return best',
 t:'O(n)',m:'O(k), k — размер алфавита',mopts:['O(1)','O(k), k — размер алфавита','O(n²)','O(n log n)'],
 talk:['Непрерывный кусок с условием — признак скользящего окна.','Правая граница идёт вперёд, левая прыгает за последний повтор.','Каждый символ входит в окно и выходит из него один раз: O(n).','Проверка «last[c] >= left» спасает на строке "abba".']},
{id:'subarray-sum',n:'Подмассивы с суммой k',pat:'pre',lvl:'средняя',fn:'subarraySum',
 task:'Дан массив целых nums и число k. Посчитай, сколько непрерывных подмассивов имеют сумму ровно k.',
 ex:['subarraySum([1, 1, 1], 2) → 2','subarraySum([1, 2, 3], 3) → 2'],
 ask:[['Бывают отрицательные числа?','Да. Поэтому окно не работает: сумма не растёт монотонно.'],['Нули бывают?','Да, и каждый ноль добавляет новые подмассивы.']],
 start:'function subarraySum(nums, k) {\n  \n}',
 tests:[[[[1,1,1],2],2],[[[1,2,3],3],2],[[[1,-1,0],0],3],[[[3,4,7,2,-3,1,4,2],7],4]],
 hints:['Сумма подмассива i..j — это pre[j] − pre[i−1], где pre — префиксная сумма.','Идёшь слева направо с текущей суммой sum. Сколько раньше встречалась сумма sum − k?','Map: префиксная сумма → сколько раз. Начни с {0: 1}.'],
 js:'function subarraySum(nums, k) {\n  const seen = new Map([[0, 1]]);    // префиксная сумма -> сколько раз\n  let sum = 0, count = 0;\n  for (const x of nums) {\n    sum += x;\n    count += seen.get(sum - k) || 0;\n    seen.set(sum, (seen.get(sum) || 0) + 1);\n  }\n  return count;\n}',
 py:'from collections import Counter\n\ndef subarray_sum(nums, k):\n    seen, total, count = Counter({0: 1}), 0, 0\n    for x in nums:\n        total += x\n        count += seen[total - k]\n        seen[total] += 1\n    return count',
 t:'O(n)',m:'O(n)',
 talk:['Окно отпадает из-за отрицательных чисел, скажу это вслух.','Сумма подмассива — разность двух префиксных сумм.','Для каждого префикса ищу, сколько раз встречалась сумма sum − k: хеш-таблица.','O(n) по времени и памяти.']},
{id:'parentheses',n:'Правильные скобки',pat:'stack',lvl:'лёгкая',fn:'isValid',
 task:'Строка из символов ()[]{}. Верни true, если каждая открытая скобка закрыта скобкой того же типа и в правильном порядке.',
 ex:['isValid("()[]{}") → true','isValid("([)]") → false'],
 ask:[['Других символов нет?','Нет.'],['Пустая строка?','Считаем правильной.']],
 start:'function isValid(s) {\n  \n}',
 tests:[[["()"],true],[["()[]{}"],true],[["(]"],false],[["([)]"],false],[["{[]}"],true],[["("],false],[[")"],false]],
 hints:['Какая скобка должна закрыться первой?','Последняя открытая закрывается первой — это стек.','Открывающую клади в стек, на закрывающей снимай и сравнивай. В конце стек пуст.'],
 js:"function isValid(s) {\n  const pair = { ')': '(', ']': '[', '}': '{' };\n  const stack = [];\n  for (const c of s) {\n    if (c in pair) {\n      if (stack.pop() !== pair[c]) return false;\n    } else stack.push(c);\n  }\n  return stack.length === 0;\n}",
 py:'def is_valid(s):\n    pair = {")": "(", "]": "[", "}": "{"}\n    stack = []\n    for c in s:\n        if c in pair:\n            if not stack or stack.pop() != pair[c]:\n                return False\n        else:\n            stack.append(c)\n    return not stack',
 t:'O(n)',m:'O(n)',
 talk:['Вложенность — признак стека: последний открытый закрывается первым.','Проверяю два края: закрывающая при пустом стеке и непустой стек в конце.','O(n) по времени, O(n) по памяти в худшем случае.']},
{id:'search-insert',n:'Позиция вставки',pat:'bin',lvl:'лёгкая',fn:'searchInsert',
 task:'Дан отсортированный массив различных чисел и target. Верни индекс target или место, куда его вставить, чтобы порядок сохранился.',
 ex:['searchInsert([1, 3, 5, 6], 5) → 2','searchInsert([1, 3, 5, 6], 2) → 1'],
 ask:[['Дубликаты бывают?','Нет, числа различные.'],['Нужна именно O(log n)?','Да, это и есть суть задачи.']],
 start:'function searchInsert(nums, target) {\n  \n}',
 tests:[[[[1,3,5,6],5],2],[[[1,3,5,6],2],1],[[[1,3,5,6],7],4],[[[1,3,5,6],0],0],[[[1],1],0]],
 hints:['Массив отсортирован — значит, можно отбрасывать половину.','Ищи первую позицию, где nums[i] >= target.','Полуинтервал [lo, hi): пока lo < hi, mid = середина; если nums[mid] < target, lo = mid + 1, иначе hi = mid.'],
 js:'function searchInsert(nums, target) {\n  let lo = 0, hi = nums.length;      // первая позиция, где nums[i] >= target\n  while (lo < hi) {\n    const mid = (lo + hi) >> 1;\n    if (nums[mid] < target) lo = mid + 1;\n    else hi = mid;\n  }\n  return lo;\n}',
 py:'def search_insert(nums, target):\n    lo, hi = 0, len(nums)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid\n    return lo',
 t:'O(log n)',m:'O(1)',
 talk:['Отсортированный массив и требование O(log n) — бинарный поиск.','Формулирую как «первая позиция, где nums[i] ≥ target»: так нет особых случаев.','Полуинтервал [lo, hi) — меньше ошибок на границах.']},
{id:'islands',n:'Число островов',pat:'graph',lvl:'средняя',fn:'numIslands',
 task:'Дана сетка из "1" (суша) и "0" (вода). Остров — группа суши, соединённая по горизонтали и вертикали. Посчитай острова.',
 ex:['numIslands([["1","1","0"],["0","1","0"],["0","0","1"]]) → 2'],
 ask:[['Диагонали соединяют?','Нет, только четыре стороны.'],['Можно менять сетку?','Да. Если нельзя — заведу отдельный массив посещённых.']],
 start:'function numIslands(grid) {\n  \n}',
 tests:[[[[["1","1","0","0","0"],["1","1","0","0","0"],["0","0","1","0","0"],["0","0","0","1","1"]]],3],[[[["1","1","1"],["0","1","0"],["1","1","1"]]],1],[[[["0"]]],0],[[[["1","0","1","0","1"]]],3]],
 hints:['Каждая клетка — вершина графа, соседи — четыре стороны.','Нашёл "1" — это новый остров. Теперь «затопи» его целиком, чтобы не посчитать дважды.','Обход в ширину (очередь) или в глубину (рекурсия) от клетки, помечая посещённые как "0".'],
 js:"function numIslands(grid) {\n  const R = grid.length, C = grid[0].length;\n  let count = 0;\n  const sink = (r, c) => {           // обход в ширину от клетки суши\n    const queue = [[r, c]];\n    grid[r][c] = '0';\n    while (queue.length) {\n      const [y, x] = queue.shift();\n      for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {\n        const ny = y + dy, nx = x + dx;\n        if (ny >= 0 && ny < R && nx >= 0 && nx < C && grid[ny][nx] === '1') {\n          grid[ny][nx] = '0';\n          queue.push([ny, nx]);\n        }\n      }\n    }\n  };\n  for (let r = 0; r < R; r++)\n    for (let c = 0; c < C; c++)\n      if (grid[r][c] === '1') { count++; sink(r, c); }\n  return count;\n}",
 py:'from collections import deque\n\ndef num_islands(grid):\n    R, C, count = len(grid), len(grid[0]), 0\n    for r in range(R):\n        for c in range(C):\n            if grid[r][c] != "1":\n                continue\n            count += 1\n            grid[r][c] = "0"\n            q = deque([(r, c)])\n            while q:\n                y, x = q.popleft()\n                for ny, nx in ((y+1, x), (y-1, x), (y, x+1), (y, x-1)):\n                    if 0 <= ny < R and 0 <= nx < C and grid[ny][nx] == "1":\n                        grid[ny][nx] = "0"\n                        q.append((ny, nx))\n    return count',
 t:'O(R·C)',m:'O(R·C)',topts:['O(R·C)','O((R·C)²)','O(R+C)','O(log(R·C))'],mopts:['O(1)','O(R·C)','O(R+C)','O((R·C)²)'],
 talk:['Сетка — это граф: клетка — вершина, четыре соседа — рёбра.','Считаю компоненты связности: нашёл сушу — счётчик плюс один и обхожу весь остров.','Каждая клетка посещается один раз: O(R·C). Очередь в худшем случае тоже O(R·C).','Рекурсивный DFS на огромной сетке может переполнить стек — поэтому выбрал очередь.']},
{id:'top-k',n:'k самых частых',pat:'heap',lvl:'средняя',fn:'topKFrequent',norm:'sort',
 task:'Дан массив чисел и k. Верни k самых частых чисел в любом порядке.',
 ex:['topKFrequent([1, 1, 1, 2, 2, 3], 2) → [1, 2]'],
 ask:[['Ответ единственный?','Да, ничьих на границе нет.'],['Насколько большой массив?','До 100 000: сортировка всех частот проходит, но хочется лучше O(n log n).']],
 start:'function topKFrequent(nums, k) {\n  \n}',
 tests:[[[[1,1,1,2,2,3],2],[1,2]],[[[1],1],[1]],[[[4,4,4,5,5,6,6,6,6],2],[4,6]],[[[7,7,8,9,9,9],1],[9]]],
 hints:['Сначала посчитай частоты в Map.','Нужны не все частоты по порядку, а только k лучших: куча на k элементов — O(n log k).','Ещё быстрее: корзины, где индекс — частота (она не больше n). Иди от больших частот к меньшим.'],
 js:'function topKFrequent(nums, k) {\n  const freq = new Map();\n  for (const x of nums) freq.set(x, (freq.get(x) || 0) + 1);\n  const buckets = Array.from({ length: nums.length + 1 }, () => []);\n  for (const [x, f] of freq) buckets[f].push(x);  // индекс = частота\n  const out = [];\n  for (let f = buckets.length - 1; f > 0 && out.length < k; f--) out.push(...buckets[f]);\n  return out.slice(0, k);\n}',
 py:'import heapq\nfrom collections import Counter\n\ndef top_k_frequent(nums, k):\n    freq = Counter(nums)\n    return heapq.nlargest(k, freq, key=freq.get)  # куча: O(n log k)',
 t:'O(n) с корзинами, O(n log k) с кучей',m:'O(n)',topts:['O(n) с корзинами, O(n log k) с кучей','O(n²)','O(k log n)','O(1)'],
 talk:['Частоты — хеш-таблица за O(n).','Отбор k лучших: куча на k элементов, O(n log k).','Частота ограничена n, поэтому корзины дают O(n). Называю оба варианта и выбираю по ситуации.']},
{id:'merge-intervals',n:'Слияние интервалов',pat:'intv',lvl:'средняя',fn:'mergeIntervals',
 task:'Дан массив интервалов [start, end]. Слей все пересекающиеся и верни результат, отсортированный по началу.',
 ex:['mergeIntervals([[1,3],[2,6],[8,10],[15,18]]) → [[1,6],[8,10],[15,18]]'],
 ask:[['[1,4] и [4,5] пересекаются?','Да, касание считается: получится [1,5].'],['Вход отсортирован?','Нет.']],
 start:'function mergeIntervals(intervals) {\n  \n}',
 tests:[[[[[1,3],[2,6],[8,10],[15,18]]],[[1,6],[8,10],[15,18]]],[[[[1,4],[4,5]]],[[1,5]]],[[[[4,7],[1,4]]],[[1,7]]],[[[[1,4],[2,3]]],[[1,4]]]],
 hints:['Если интервалы идут по возрастанию начала, пересекаться могут только соседи.','Отсортируй по началу и держи «текущий» последний интервал результата.','Если начало следующего ≤ конца последнего — расширь конец (max!), иначе добавь новый.'],
 js:'function mergeIntervals(intervals) {\n  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);\n  const out = [];\n  for (const [s, e] of sorted) {\n    const last = out[out.length - 1];\n    if (last && s <= last[1]) last[1] = Math.max(last[1], e);\n    else out.push([s, e]);\n  }\n  return out;\n}',
 py:'def merge_intervals(intervals):\n    out = []\n    for s, e in sorted(intervals):\n        if out and s <= out[-1][1]:\n            out[-1][1] = max(out[-1][1], e)\n        else:\n            out.append([s, e])\n    return out',
 t:'O(n log n)',m:'O(n)',
 talk:['Сортирую по началу: после этого пересекаются только соседи.','Один проход: расширяю последний интервал или начинаю новый.','Max на конце важен: [1,4] поглощает [2,3].','Сортировка доминирует: O(n log n).']},
{id:'coin-change',n:'Размен монет',pat:'dp',lvl:'средняя',fn:'coinChange',
 task:'Даны номиналы монет и сумма amount. Верни наименьшее число монет, которыми её можно набрать, или −1, если нельзя. Монет каждого номинала сколько угодно.',
 ex:['coinChange([1, 2, 5], 11) → 3 (5 + 5 + 1)','coinChange([2], 3) → −1'],
 ask:[['Жадно, крупными монетами, нельзя?','Нет: для монет [1, 3, 4] и суммы 6 жадно выйдет 4+1+1, а лучше 3+3.'],['amount = 0?','Ответ 0.']],
 start:'function coinChange(coins, amount) {\n  \n}',
 tests:[[[[1,2,5],11],3],[[[2],3],-1],[[[1],0],0],[[[2,5,10,1],27],4],[[[1,3,4],6],2]],
 hints:['Жадный выбор ломается — нужен перебор, но умный.','Ответ для суммы s = 1 + лучший ответ для s − c по всем монетам c.','Массив dp от 0 до amount: dp[0] = 0, остальные — бесконечность, заполняй снизу вверх.'],
 js:'function coinChange(coins, amount) {\n  const dp = new Array(amount + 1).fill(Infinity);  // dp[s] — минимум монет для суммы s\n  dp[0] = 0;\n  for (let s = 1; s <= amount; s++)\n    for (const c of coins)\n      if (c <= s) dp[s] = Math.min(dp[s], dp[s - c] + 1);\n  return dp[amount] === Infinity ? -1 : dp[amount];\n}',
 py:'def coin_change(coins, amount):\n    dp = [0] + [float("inf")] * amount\n    for s in range(1, amount + 1):\n        for c in coins:\n            if c <= s:\n                dp[s] = min(dp[s], dp[s - c] + 1)\n    return -1 if dp[amount] == float("inf") else dp[amount]',
 t:'O(amount·n)',m:'O(amount)',topts:['O(amount·n)','O(2^amount)','O(n log n)','O(amount)'],mopts:['O(1)','O(amount)','O(amount·n)','O(n)'],
 talk:['Сначала показываю, почему жадность ломается: [1, 3, 4] и 6.','Подзадача: минимум монет для меньшей суммы. Переход: dp[s] = min(dp[s − c] + 1).','Заполняю снизу вверх: O(amount·n) времени, O(amount) памяти.']},
{id:'lru',n:'LRU-кэш',pat:'design',lvl:'средняя',fn:'LRUCache',mode:'cls',
 task:'Спроектируй класс LRUCache(capacity): get(key) возвращает значение или −1, put(key, value) кладёт значение. При переполнении удаляется ключ, к которому дольше всего не обращались. Обе операции за O(1).',
 ex:['const c = new LRUCache(2); c.put(1, 1); c.put(2, 2); c.get(1) → 1; c.put(3, 3); c.get(2) → −1'],
 ask:[['get тоже «освежает» ключ?','Да, любое обращение делает ключ самым свежим.'],['put существующего ключа?','Обновляет значение и тоже освежает.']],
 start:'class LRUCache {\n  constructor(capacity) {\n    \n  }\n  get(key) {\n    \n  }\n  put(key, value) {\n    \n  }\n}',
 tests:[[[2,[["put",1,1],["put",2,2],["get",1],["put",3,3],["get",2],["put",4,4],["get",1],["get",3],["get",4]]],[null,null,1,null,-1,null,-1,3,4]],[[1,[["put",2,1],["get",2],["put",3,2],["get",2],["get",3]]],[null,1,null,-1,2]],[[2,[["put",2,1],["put",2,2],["get",2],["put",1,1],["put",4,1],["get",2]]],[null,null,2,null,null,-1]]],
 hints:['Нужны две вещи за O(1): найти по ключу и знать порядок использования.','Классика: хеш-таблица + двусвязный список. В JS проще: Map хранит порядок вставки.','При обращении удали ключ и вставь заново — он станет последним. Самый старый — первый ключ Map.'],
 js:'class LRUCache {\n  constructor(capacity) {\n    this.cap = capacity;\n    this.map = new Map();            // порядок вставки = порядок использования\n  }\n  get(key) {\n    if (!this.map.has(key)) return -1;\n    const v = this.map.get(key);\n    this.map.delete(key);            // переносим в конец: «свежий»\n    this.map.set(key, v);\n    return v;\n  }\n  put(key, value) {\n    this.map.delete(key);\n    this.map.set(key, value);\n    if (this.map.size > this.cap) this.map.delete(this.map.keys().next().value);\n  }\n}',
 py:'from collections import OrderedDict\n\nclass LRUCache:\n    def __init__(self, capacity):\n        self.cap, self.data = capacity, OrderedDict()\n\n    def get(self, key):\n        if key not in self.data:\n            return -1\n        self.data.move_to_end(key)\n        return self.data[key]\n\n    def put(self, key, value):\n        self.data[key] = value\n        self.data.move_to_end(key)\n        if len(self.data) > self.cap:\n            self.data.popitem(last=False)',
 t:'O(1) на операцию',m:'O(capacity)',topts:['O(1) на операцию','O(log n) на операцию','O(n) на операцию','O(capacity²)'],mopts:['O(1)','O(capacity)','O(capacity²)','O(log n)'],
 talk:['Требование O(1) на обе операции подсказывает: хеш-таблица плюс порядок.','На собеседовании назову классику — Map + двусвязный список — и скажу, что Map в JS уже хранит порядок.','Так устроен кэш ответов в LLM-шлюзе: свежие запросы в памяти, старые вытесняются.']}
];
const by={};K.forEach(k=>by[k.id]=k);
// Задачи другого набора (ai-lc.js): свои паттерны, свой список. track отделяет их от классических.
function add(pats,list){Object.keys(pats).forEach(p=>PATS[p]=Object.assign({track:'ai'},pats[p]));list.forEach(k=>{k.track='ai';K.push(k);by[k.id]=k})}
const trk=k=>k.track||'';
const homeOf=k=>trk(k)==='ai'?'#lc-ai':'#lc';

// ---------- запуск тестов ----------
async function runner(d){const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const norms={groups:v=>Array.isArray(v)?v.map(g=>Array.isArray(g)?[...g].sort():g).sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:1):v,sort:v=>Array.isArray(v)?[...v].sort((a,b)=>a-b):v};
  let F;try{F=new Function(d.code+'\n;return typeof '+d.fn+'!=="undefined"?'+d.fn+':undefined;')()}catch(e){return {err:'Ошибка в коде: '+e.message}}
  if(typeof F!=='function')return {err:'Не нашёл '+(d.mode==='cls'?'класс ':'функцию ')+d.fn+'. Проверь имя.'};
  const N=norms[d.norm]||(v=>v);const out=[];const H=d.h?new Function('return '+d.h)():null;
  for(const [args,exp] of d.tests){let got,er=null;
    try{const a=JSON.parse(JSON.stringify(args));if(H)got=await H(F,a);else if(d.mode==='cls'){const o=new F(a[0]);got=a[1].map(([m,...x])=>{const r=o[m](...x);return r===undefined?null:r})}else got=await F(...a);if(got===undefined)got=null}catch(e){er=e.message}
    out.push({args,exp,got,er,ok:!er&&eq(N(got),N(exp))})}
  return {out}}
function run(k,code){return new Promise(res=>{const d={code,fn:k.fn,mode:k.mode||'fn',tests:k.tests,norm:k.norm||'',h:k.h||''};
  let w=null,done=false;const fin=r=>{if(done)return;done=true;clearTimeout(to);try{w&&w.terminate()}catch(e){}res(r)};
  const local=()=>{runner(d).then(fin,e=>fin({err:e.message}))};
  const to=setTimeout(()=>fin({err:'Код работает дольше 3 секунд — похоже на бесконечный цикл. Проверь условие выхода.'}),3000);
  try{const url=URL.createObjectURL(new Blob(['const runner='+runner.toString()+';onmessage=async e=>{try{postMessage(await runner(e.data))}catch(x){postMessage({err:x.message})}};'],{type:'text/javascript'}));
    w=new Worker(url);w.onmessage=e=>fin(e.data);w.onerror=e=>{e.preventDefault&&e.preventDefault();w=null;local()};w.postMessage(d)}catch(e){w=null;local()}})}

// ---------- уровни ----------
const ks=id=>S.k[id]||(S.k[id]={});
// s.say: галочка старого правила, полученную ступень не отбираем. Теперь «Объясню» даёт только пересказ в другой день.
function lv(id){const s=S.k[id];if(!s)return 0;if(s.pass&&s.cx&&(s.say||CORE.tell.told('lc',id)))return 4;if(s.pass)return 3;if(s.tried||s.pat)return 2;return s.seen?1:0}
function mark(id,f,v){ks(id)[f]=v===undefined?1:v;save();if(f!=='seen')CORE.log('lc')}
CORE.tell.src('lc',id=>{const k=by[id];return k&&{n:k.n,href:'#lc-'+id,parts:['Идея','Почему работает','Сложность'],refs:[['Опорные пункты',k.talk]]}});
const LVN=['—','Слышал','Пробовал','Решил','Объясню'];
const STEPS=[['ask','Уточни'],['idea','Идея'],['code','Код'],['cx','Сложность'],['say','Объясни']];

// ---------- экраны ----------
let root=null;
function show(h){root=$('lcbody');$('lc').hidden=false;
  if(h==='lc-how'){how();return 'Как проходить интервью'}
  if(h==='lc-ai'){home('ai');return 'Задачи для AI-ролей'}
  const k=by[h.slice(3)];if(k){kata(k,0);return k.n}
  home('');return 'Live coding'}
function lane(cur,done){return '<ol class="lane2">'+STEPS.map(([k,t],i)=>'<li class="'+(i===cur?'on ':'')+(done&&done[k]?'ok':'')+'" data-i="'+i+'"><button type="button"><b>'+(done&&done[k]?'✓':i+1)+'</b>'+t+'</button></li>').join('')+'</ol>'}
function home(t){const ai=t==='ai',groups={};K.filter(k=>trk(k)===t).forEach(k=>(groups[k.pat]=groups[k.pat]||[]).push(k));
  root.innerHTML=(ai?'<h1>Live coding для AI-ролей</h1><p class="lead">На Applied AI, Agentic AI и GenAI чаще просят собрать рабочий кусок системы: цикл агента, повтор запроса, разбор потока. Модель в задачах заменена заглушкой, поэтому тесты всегда дают один и тот же результат.</p>':
  '<h1>Live coding</h1><p class="lead">Задачи с интервью, сгруппированные по паттернам. Важен не только код: интервьюер слушает, как ты уточняешь условие, ищешь идею, оцениваешь сложность и объясняешь решение. Поэтому у каждой задачи пять шагов.</p>')+
  '<div class="box" style="margin-bottom:18px"><h3>Ход интервью</h3>'+lane(-1)+'<p class="anal"><a href="#lc-how">Что говорить на каждом шаге →</a> · Код пишешь на JavaScript и запускаешь тесты прямо здесь, решение на Python — для сравнения.</p></div><div class="lcg">'+
  Object.entries(groups).map(([p,ks])=>'<div class="lcp'+(ks.length>1?' w2':'')+'"><div class="lch"><h2>'+esc(PATS[p].n)+'</h2><p class="anal">Признак: '+esc(PATS[p].sig)+'</p></div><div class="grid">'+ks.map(k=>{const v=lv(k.id);return '<a class="card" href="#lc-'+k.id+'" style="--c:#2e7d6b"><b>'+esc(k.n)+'</b><div class="en">'+esc(k.lvl)+'</div><p>'+esc(k.task)+'</p><div class="lvl" data-lv="'+v+'" style="--lc:#2e7d6b"><span class="sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>'+(v?LVN[v]:'ещё не пробовал')+'</span></div></a>'}).join('')+'</div></div>').join('')+'</div>'}
function how(){root.innerHTML='<a class="back" href="#lc">← Задачи</a><h1>Как проходить live coding</h1><p class="lead">Интервьюер оценивает четыре вещи: понимание задачи, ход мысли, рабочий код и общение. Молчаливое правильное решение часто оценивают ниже, чем проговорённое почти правильное.</p>'+
  '<div class="hows">'+[
   ['Уточни','2–3 минуты','Перескажи задачу своими словами. Спроси о границах: пустой вход, отрицательные числа, дубликаты, размер данных. Размер подсказывает нужную сложность: 10⁵ элементов — значит, нужно O(n log n) или лучше.','«Правильно понимаю, что индексы нужны по возрастанию? Массив может быть пустым?»'],
   ['Идея','3–5 минут','Сначала назови наивное решение и его сложность — это страховка. Потом ищи признак паттерна: пара или частоты → хеш-таблица, непрерывный кусок → окно, вложенность → стек.','«В лоб — два цикла, O(n²). Узкое место — поиск пары, его можно сделать за O(1) хеш-таблицей».'],
   ['Код','10–15 минут','Пиши и комментируй вслух крупными блоками, не каждую строку. Имена переменных говорящие. Застрял — скажи, что именно проверяешь.','«Здесь храню число → индекс. Сначала проверяю дополнение, потом кладу, чтобы не взять элемент дважды».'],
   ['Сложность','1–2 минуты','Время и память отдельно, с объяснением, откуда они. Назови компромисс: что отдал ради чего.','«Один проход — O(n). Таблица до n элементов — O(n) памяти. Память меняю на скорость».'],
   ['Объясни и проверь','2–3 минуты','Прогони код на примере вручную и на крайнем случае. Предложи улучшение, даже если не будешь его писать.','«Проверю на [3, 3] и 6… Если бы массив был отсортирован, хватило бы двух указателей и O(1) памяти».']
  ].map(([t,d,b,q],i)=>'<div class="howc"><span class="un">'+(i+1)+'</span><div><h3>'+t+' <em>'+d+'</em></h3><p>'+b+'</p><p class="q">'+q+'</p></div></div>').join('')+'</div>'+
  '<div class="two"><div class="box no"><h3>Частые ошибки</h3><ul><li>Сразу писать код, не уточнив условие.</li><li>Молчать больше минуты: интервьюер не видит, что ты думаешь.</li><li>Не назвать наивное решение и остаться ни с чем.</li><li>Не проверить код на примере перед словами «готово».</li></ul></div><div class="box ok"><h3>Что помогает</h3><ul><li>Говорить «сначала сделаю просто, потом улучшу».</li><li>Писать примеры входа и выхода комментарием в коде.</li><li>Принимать подсказку интервьюера как часть диалога, а не провал.</li><li>Тренировать вслух: здесь у каждой задачи есть шаг «Объясни».</li></ul></div></div>'}

function kata(k,step){if(!S.k[k.id]?.seen)mark(k.id,'seen');const s=ks(k.id);
  const done={ask:s.ask,idea:s.pat,code:s.pass,cx:s.cx,say:s.say||CORE.tell.told('lc',k.id)};
  root.innerHTML='<a class="back" href="'+homeOf(k)+'">← Задачи</a><div class="dh" style="--c:#2e7d6b"><span class="pill">'+esc(PATS[k.pat].n)+' · '+esc(k.lvl)+'</span><h1>'+esc(k.n)+'</h1><p class="gist">'+esc(k.task)+'</p><div class="exs">'+k.ex.map(e=>'<code>'+esc(e)+'</code>').join('')+'</div>'+(k.src?'<p class="anal ksrc">Где спрашивают: '+esc(k.src)+'</p>':'')+'</div>'+
  '<div id="lcoach"></div>'+lane(step,done)+'<div id="lstep" class="prac" style="--c:#2e7d6b"></div>';
  root.querySelectorAll('.lane2 li').forEach(li=>li.querySelector('button').addEventListener('click',()=>kata(k,+li.dataset.i)));
  if(window.LCCOACH)LCCOACH.mount($('lcoach'),k,step===0&&!s.pass);
  const v=$('lstep');
  [askV,ideaV,codeV,cxV,sayV][step](k,v,()=>kata(k,Math.min(4,step+1)))}
function nextBtn(t){return '<div class="ctl"><button type="button" class="go" data-next>'+(t||'Дальше')+'</button></div>'}
function wireNext(v,go){v.querySelector('[data-next]')?.addEventListener('click',go)}
function askV(k,v,go){v.innerHTML='<h3>Какие вопросы задать интервьюеру?</h3><p class="anal">Сначала подумай сам, потом открывай ответы. Хорошие вопросы показывают, что ты видишь крайние случаи.</p>'+
  k.ask.map(([q,a],i)=>'<div class="sit"><p><b>'+esc(q)+'</b></p><button type="button" class="pillb" data-a="'+i+'">Ответ интервьюера</button><p class="why" hidden id="la'+i+'">'+esc(a)+'</p></div>').join('')+nextBtn('Условие понятно');
  v.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>{$('la'+b.dataset.a).hidden=false;b.remove()}));
  wireNext(v,()=>{mark(k.id,'ask');go()})}
function ideaV(k,v,go){const s=ks(k.id);const opts=shuf([k.pat,...shuf(Object.keys(PATS).filter(p=>p!==k.pat&&(PATS[p].track||'')===trk(k))).slice(0,3)]);
  v.innerHTML='<h3>Какой паттерн подходит?</h3><p class="anal">Назови сначала наивное решение и его сложность, потом выбери идею получше.</p><div class="opts">'+opts.map(p=>'<button type="button" class="opt" data-p="'+p+'">'+esc(PATS[p].n)+'</button>').join('')+'</div><div id="lif"></div>'+
  '<h3 style="margin-top:16px">Подсказки</h3><div id="lhints">'+k.hints.map((h,i)=>'<div class="hint1" '+(i?'hidden':'')+' data-h="'+i+'"><button type="button" class="pillb">Подсказка '+(i+1)+'</button><p hidden>'+esc(h)+'</p></div>').join('')+'</div>'+nextBtn('К коду');
  v.querySelectorAll('.opt').forEach(b=>b.addEventListener('click',()=>{if(v.querySelector('.opt.right'))return;const ok=b.dataset.p===k.pat;
    v.querySelectorAll('.opt').forEach(o=>{if(o.dataset.p===k.pat)o.classList.add('right');else if(o===b)o.classList.add('wrong')});
    if(ok)mark(k.id,'pat');
    $('lif').innerHTML='<div class="pfb '+(ok?'good':'bad')+'"><b>'+(ok?'Да.':'Здесь лучше «'+esc(PATS[k.pat].n)+'».')+'</b> Признак: '+esc(PATS[k.pat].sig)+'</div>'}));
  v.querySelectorAll('.hint1').forEach(d=>d.querySelector('button').addEventListener('click',e=>{e.target.remove();d.querySelector('p').hidden=false;const n=v.querySelector('.hint1[data-h="'+(+d.dataset.h+1)+'"]');if(n)n.hidden=false}));
  wireNext(v,go)}
function codeV(k,v,go){const code=S.code[k.id]??k.start;
  v.innerHTML='<div class="codeh"><h3 style="margin:0">Напиши решение</h3><span class="lang">JavaScript · '+k.tests.length+' тестов</span></div>'+
  '<textarea class="ced" id="ced" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Редактор кода">'+esc(code)+'</textarea>'+
  '<div class="ctl"><button type="button" class="go" id="lrun">▶ Запустить тесты</button><button type="button" class="sec" id="lsol">Показать решение</button><button type="button" class="sec" id="lrst">Сбросить</button></div><div id="lres" aria-live="polite"></div><div id="lsolv"></div>';
  const ed=$('ced');
  ed.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();const a=ed.selectionStart,b=ed.selectionEnd;ed.value=ed.value.slice(0,a)+'  '+ed.value.slice(b);ed.selectionStart=ed.selectionEnd=a+2}
    else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('lrun').click()}});
  ed.addEventListener('input',()=>{S.code[k.id]=ed.value;save()});
  $('lrst').addEventListener('click',()=>{ed.value=k.start;S.code[k.id]=k.start;save()});
  $('lrun').addEventListener('click',async()=>{$('lres').innerHTML='<p class="anal">Запускаю…</p>';mark(k.id,'tried');const r=await run(k,ed.value);
    if(r.err){$('lres').innerHTML='<div class="pfb bad">'+esc(r.err)+'</div>';return}
    const n=r.out.filter(x=>x.ok).length,all=n===r.out.length;if(all)mark(k.id,'pass');
    const J=x=>{const s=JSON.stringify(x);return s&&s.length>90?s.slice(0,88)+'…':s};
    $('lres').innerHTML='<div class="pfb '+(all?'good':'bad')+'"><b>'+n+' из '+r.out.length+' тестов прошли.</b> '+(all?'Решение работает. Дальше — сложность.':'Посмотри на первый упавший тест: что на входе и чего ждали.')+'</div>'+
      '<table class="ltab tres"><thead><tr><th></th><th>Вход</th><th>Ждали</th><th>Получили</th></tr></thead><tbody>'+r.out.map(x=>'<tr class="'+(x.ok?'tok':'tno')+'"><td>'+(x.ok?'✓':'✗')+'</td><td><code>'+esc(J(x.args))+'</code></td><td><code>'+esc(J(x.exp))+'</code></td><td><code>'+esc(x.er?'ошибка: '+x.er:J(x.got))+'</code></td></tr>').join('')+'</tbody></table>'+(all?nextBtn('К сложности'):'');
    wireNext($('lres'),go)});
  $('lsol').addEventListener('click',()=>{$('lsolv').innerHTML=solHTML(k,'js');wireSol(k)})}
function solHTML(k,l){return '<div class="ltabs sol">'+[['js','JavaScript'],['py','Python']].map(([x,t])=>'<a href="#lc-'+k.id+'" data-l="'+x+'" class="'+(x===l?'on':'')+'">'+t+'</a>').join('')+'</div><pre class="code">'+k[l].split('\n').map(x=>'<span>'+(esc(x)||' ')+'</span>').join('')+'</pre>'}
function wireSol(k){$('lsolv').querySelectorAll('[data-l]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();$('lsolv').innerHTML=solHTML(k,a.dataset.l);wireSol(k)}))}
function cxV(k,v,go){const to=k.topts||[...new Set([k.t,...T.filter(x=>x!==k.t)])].slice(0,4),mo=k.mopts||[...new Set([k.m,...T.filter(x=>x!==k.m)])].slice(0,4);let got={};
  const blk=(id,title,opts)=>'<h3>'+title+'</h3><div class="yn cxq" data-q="'+id+'">'+shuf(opts).map(o=>'<button type="button" data-o="'+esc(o)+'">'+esc(o)+'</button>').join('')+'</div>';
  v.innerHTML=blk('t','Время',to)+blk('m','Память (дополнительная)',mo)+'<div id="lcx"></div>';
  v.querySelectorAll('.cxq').forEach(q=>q.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||q.dataset.done)return;q.dataset.done=1;const ans=q.dataset.q==='t'?k.t:k.m;got[q.dataset.q]=b.dataset.o===ans;
    q.querySelectorAll('button').forEach(x=>x.classList.add(x.dataset.o===ans?'right':(x===b?'wrongx':'dim')));
    if(Object.keys(got).length===2){const ok=got.t&&got.m;if(ok)mark(k.id,'cx');
      $('lcx').innerHTML='<div class="pfb '+(ok?'good':'bad')+'"><b>'+(ok?'Верно.':'Ответ: время '+esc(k.t)+', память '+esc(k.m)+'.')+'</b> '+esc(k.talk[k.talk.length-1])+'</div>'+nextBtn('Объяснить вслух');wireNext($('lcx'),go)}}))}
function sayV(k,v){const s=ks(k.id);
  v.innerHTML='<h3>Объясни решение вслух за две минуты</h3><p class="anal">Скажи это своими словами, лучше вслух, даже если рядом никого. Опорные пункты:</p><ol class="talk">'+k.talk.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>'+
  (s.pass&&s.cx?CORE.tell.html('lc',k.id,!!s.say):'<div class="pfb bad">Чтобы дойти до «Объясню», нужны ещё '+[!s.pass&&'пройденные тесты',!s.cx&&'верная сложность'].filter(Boolean).join(' и ')+'.</div>')+
  (()=>{const Q=K.filter(x=>trk(x)===trk(k)),i=Q.indexOf(k),a=Q[i-1],b=Q[i+1];return '<div class="pn">'+(a?'<a href="#lc-'+a.id+'">← '+esc(a.n)+'</a>':'<span></span>')+(b?'<a href="#lc-'+b.id+'">'+esc(b.n)+' →</a>':'')+'</div>'})();}

CORE.register({id:'lc',title:'Live coding',color:'#2e7d6b',home:'#lc',short:'Код',
  about:'Задачи интервью по паттернам: уточнить, найти идею, написать код с тестами, оценить сложность, объяснить.',
  lv:LVN,
  sub:[['Задачи','#lc',h=>h==='lc'||(!!by[h.slice(3)]&&!trk(by[h.slice(3)]))],['Для AI-ролей','#lc-ai',h=>h==='lc-ai'||trk(by[h.slice(3)]||{})==='ai'],['Как проходить интервью','#lc-how',h=>h==='lc-how']],
  match:h=>h==='lc'||h==='lc-how'||h==='lc-ai'||(h.startsWith('lc-')&&!!by[h.slice(3)]),
  show, hide:()=>{},
  skills:()=>K.map(k=>({id:k.id,n:k.n,g:PATS[k.pat].n,lv:lv(k.id)})),
  next:()=>{const k=K.find(k=>lv(k.id)>0&&lv(k.id)<3)||K.find(k=>lv(k.id)<3)||K.find(k=>lv(k.id)<4&&!CORE.tell.has('lc',k.id));
    return k?{t:{ru:'Задача «'+k.n+'»',en:'Problem '+k.fn,uk:'Задача '+k.fn},why:{ru:'Паттерн «'+PATS[k.pat].n+'». Пять шагов, как на интервью: уточни, идея, код, сложность, объясни.',en:'Five steps, like an interview: clarify, idea, code, complexity, explain.',uk:'Пʼять кроків, як на інтервʼю: уточни, ідея, код, складність, поясни.'},href:'#lc-'+k.id}:null}
});
window.LCK=K;window.LCADD=add;window.LCLV=lv;
})();
