/* Словесник • самостоятельное игровое ядро, v1.0 */
(function(g){
'use strict';
const DEMO_AUDIO={};
const clone=o=>JSON.parse(JSON.stringify(o)), uid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), split=s=>String(s??'').split(/\s*\|\s*|\n/).map(x=>x.trim()).filter(Boolean), clamp=(n,min,max,d)=>Number.isFinite(+n)?Math.min(max,Math.max(min,+n)):d, norm=(s,r={})=>{s=String(s??'').normalize('NFC').trim().replace(/\s+/g,' ');if(!r.caseSensitive)s=s.toLowerCase();if(r.foldYo)s=s.replace(/ё/g,'е');return s;};
const modes={
words:{title:'Словесные головоломки',short:'Слова',icon:'Аа',desc:'Слова, буквы и значения'},
corrector:{title:'Корректор',short:'Корректор',icon:'✎',desc:'Исправление и пунктуация'},
semantic:{title:'Смысловые связи',short:'Связи',icon:'◈',desc:'Значения и классификация'},
transform:{title:'Преобразуй',short:'Преобразуй',icon:'⇄',desc:'Формы и преобразования'},
text:{title:'Работа с текстом',short:'Текст',icon:'▤',desc:'Чтение и понимание'},
listen:{title:'Слышу — понимаю',short:'Аудио',icon:'♫',desc:'Аудирование и диктант'},
phrase:{title:'Фраза за фразой',short:'Фразы',icon:'▰',desc:'Предложения и порядок'},
mix:{title:'Микс',short:'Микс',icon:'✦',desc:'Свободная последовательность'}
};
const types={
assemble:['Собери слово','words','tile'],anagram:['Анаграмма','words','tile'],guess:['Угадай слово','words','guess'],missing:['Вставь пропущенные буквы','words','blank'],meaning:['Угадай значение','words','single'],odd:['Найди лишнее','words','single'],chain:['Словесная цепочка','words','order'],syllables:['Собери из слогов','words','tile'],transform:['Преобразуй слово','words','input'],clue:['Слово по подсказке','words','input'],
spelling:['Орфографические ошибки','corrector','edit'],grammar:['Грамматические ошибки','corrector','edit'],speech:['Речевые ошибки','corrector','edit'],punct:['Расставь знаки препинания','corrector','edit'],remove:['Убери лишние знаки','corrector','edit'],replace:['Замени неверное слово','corrector','edit'],restore:['Восстанови текст','corrector','edit'],matherror:['Исправь вычисление','corrector','edit'],
synonyms:['Синонимы','semantic','match'],antonyms:['Антонимы','semantic','match'],paronyms:['Паронимы и значения','semantic','match'],idioms:['Фразеологизмы и толкования','semantic','match'],collocation:['Лексическая сочетаемость','semantic','match'],contextLink:['Слово и контекст','semantic','match'],features:['Понятие и признаки','semantic','group'],classification:['Классификация по признакам','semantic','group'],formulaLink:['Формула и применение','semantic','match'],
form:['Измени форму слова','transform','input'],wordFormation:['Образуй новую часть речи','transform','input'],verbForm:['Измени время / наклонение','transform','input'],directSpeech:['Прямая и косвенная речь','transform','input'],synConstruction:['Синонимичная конструкция','transform','input'],questionNegation:['Вопрос или отрицание','transform','input'],mathTransform:['Преобразуй выражение','transform','input'],
textHighlight:['Выдели ключевые слова','text','selectparts'],textHeadings:['Заголовки к абзацам','text','match'],textRestore:['Восстанови пропуски','text','blank'],textEvidence:['Найди доказательство в тексте','text','selectparts'],textFact:['Факты и мнения','text','group'],textEvents:['Последовательность событий','text','order'],textPlan:['Составь план','text','order'],textTruth:['Верные утверждения','text','multi'],
dictation:['Запиши услышанное','listen','input'],listenSpell:['Выбери написание','listen','single'],stress:['Отметь ударение','listen','single'],listenOrder:['Порядок услышанного','listen','order'],listenMatch:['Звук и значение / изображение','listen','single'],listenDifference:['Различие звучащих слов','listen','multi'],listenCloze:['Пропуски в аудиотексте','listen','blank'],
sentence:['Собери предложение','phrase','order'],expression:['Устойчивое выражение','phrase','order'],joinPhrase:['Начало и конец фразы','phrase','match'],dialogue:['Восстанови диалог','phrase','order'],completePhrase:['Дополни предложение','phrase','single'],paragraphOrder:['Порядок абзацев','phrase','order'],mathSteps:['Шаги решения задачи','phrase','order'],
single:['Один ответ','any','single'],multi:['Несколько ответов','any','multi'],input:['Ввод ответа','any','input'],order:['Восстанови порядок','any','order'],match:['Сопоставление','any','match']};
// Old word-field projects are retained in a hidden archive on migration; the obsolete types
// are deliberately not part of the editor's visible mode list.
const baseRules={lives:3,seconds:0,points:100,hints:3,wrong:'retry',winAt:100,shuffle:false,caseSensitive:false,foldYo:true,numeric:false,tolerance:0.001,showExplanation:true,feedback:true,keyboard:false,sound:true};
const baseDesign={theme:'mint',bg:'#e5f1eb',panel:'#fffdf8',text:'#223c3a',accent:'#266a5e',buttonText:'#ffffff',cell:'#fffaf0',selected:'#cce2b4',correct:'#2e8b57',wrong:'#b55452',font:'Arial',fontSize:24,buttonScale:100,answerScale:100,gameTitleScale:100,startTitleScale:100,winTitleScale:100,loseTitleScale:100,playTextScale:100,winButtonScale:100,loseButtonScale:100,hero:'✦',heroImage:'',heroSize:20,background:'',titleBackground:'',titleImage:'',titleButton:'',winImage:'',loseImage:'',showStart:true,startCard:true,showDescription:true,playX:50,playY:80,playScale:30,showHero:true,showProgress:true,showTitle:true,startTitle:'Словесник',instructions:'Выполняй задания, собирай очки и открывай новые знания!',playText:'Играть',winTitle:'Отличная работа!',winText:'Ты успешно справился с заданиями!',loseTitle:'Попробуем ещё раз?',loseText:'Каждая попытка приближает к успеху.'};
const themes={mint:['#e5f1eb','#fffdf8','#223c3a','#266a5e','#ffffff','#fffaf0','#cce2b4'],ink:['#192d3b','#243d4c','#f3eee1','#68bea8','#102a28','#304c5d','#6d617e'],peach:['#f8e9dc','#fff9ed','#4b3329','#b65d36','#fff','#fff6e8','#f2ca99'],violet:['#eee8f5','#fffbff','#383249','#7956b0','#fff','#f6f0ff','#ddc9f1'],sky:['#e5effa','#fff','#213d57','#3478ac','#fff','#f1f8ff','#b4dcef']};
function question(type='assemble'){let q={id:uid(),type,title:'Новое задание',prompt:'Выполни задание',answer:'',options:['',''],correct:[0],text:'',passage:'',categories:'',groupItems:'',spoken:'',optionImages:[],words:'',grid:'',path:'',size:7,directions:8,goal:1,mathCellWidth:176,mathCellHeight:88,mathFont:25,completion:'',hint:'',explanation:'',image:'',audio:'',tokens:'',blank:'',pairs:'',points:0};const kind=types[type]?.[2];if(kind==='tile'){q.answer='МОРЕ';q.prompt='Собери слово';if(type==='syllables'){q.answer='МОЛОКО';q.tokens='МО|ЛО|КО';}}if(kind==='guess'||kind==='input'){q.answer='МОРЕ';q.prompt='Назови большой водоём.';}if(kind==='blank'){q.blank='м_л_ко';q.answer='о|о';q.prompt='Вставь пропущенные буквы';if(['textRestore','listenCloze'].includes(type)){q.blank='Мы пошли в _ за книгами.';q.answer='библиотеку';q.prompt='Восстанови пропуск';}}if(kind==='single'||kind==='multi'||kind==='selectparts'){q.options=['МОРЕ','ЛЕС','ПОЛЕ'];q.correct=[0];q.prompt='Выбери название водоёма';}if(kind==='order'){q.tokens='Зима|Весна|Лето|Осень';q.prompt='Восстанови порядок';}if(kind==='group'){q.categories='Живое|Неживое';q.groupItems='Кот=>Живое\nКамень=>Неживое';q.prompt='Распредели по группам';}if(kind==='match'){q.pairs='море=>водоём\nлес=>деревья';q.prompt='Соедини пары';}if(kind==='edit'){q.text='Мы подошли к [[берегу=>берегу]] реки.';q.prompt='Исправь текст';q.text='Он [[ложит=>кладёт]] книгу на стол.';}if(type==='punct'){q.text='Я знаю[[∅=>,]] что ты придёшь.';q.prompt='Вставь знак препинания';}if(type==='remove'){q.text='Мама[[,=>∅]] читает книгу.';q.prompt='Убери лишнюю запятую';}if(kind==='search'||kind==='many'){q.words='МОРЕ|ЛЕС|ПОЛЕ';q.prompt=kind==='many'?'Составь слова из соседних букв':'Найди все слова';q.goal=3;}if(types[type]?.[1]==='listen')q.spoken='Море';if(kind==='route'){q.grid='СТАРТ|КОТ|ОСА|ЛЕС\nМОРЕ|САД|ПОЛЕ|ДОМ\nГОРЫ|РЕКА|ЛУГ|ФИНИШ';q.path='1,1;1,2;2,2;2,3;3,3;3,4';q.prompt='Пройди от старта к финишу';}return q;}
function demo(){
 const make=(type,fields)=>Object.assign(question(type),fields);
 const words=[
 make('assemble',{title:'Словарное слово',prompt:'Составь из букв слово, обозначающее человека, который управляет оркестром.',answer:'ДИРИЖЁР',hint:'Начинается на Д',explanation:'Запоминаем написание: дирижёр.'}),
 make('anagram',{title:'Анаграмма',prompt:'Расшифруй слово: торжественное мероприятие с выступлениями.',answer:'ФЕСТИВАЛЬ'}),
 make('guess',{title:'Угадай слово',prompt:'Устройство для наблюдения за отдалёнными предметами.',answer:'БИНОКЛЬ',hint:'Первая буква Б'}),
 make('missing',{title:'Словарная орфография',prompt:'Вставь недостающие гласные в слово.',blank:'в_н_грет',answer:'и|е',explanation:'Винегрет — словарное слово.'}),
 make('meaning',{title:'Лексическое значение',prompt:'Что означает слово «абонемент»?',options:['Право многократного посещения','Музыкальный инструмент','Вид растения'],correct:[0]}),
 make('odd',{title:'Лишнее слово',prompt:'Найди лишнее слово: три слова обозначают музыкальные инструменты.',options:['Скрипка','Флейта','Дирижёр','Труба'],correct:[2]}),
 make('chain',{title:'Последовательность',prompt:'Расположи слова в порядке увеличения размера.',tokens:'Буква|Слово|Предложение|Текст'}),
 make('syllables',{title:'Из слогов',prompt:'Собери слово «библиотека» из слогов.',answer:'БИБЛИОТЕКА',tokens:'БИ|БЛИ|О|ТЕ|КА'}),
 make('transform',{title:'Грамматическая форма',prompt:'Поставь «сто» в творительный падеж.',answer:'ста',explanation:'У числительного «сто» форма косвенных падежей — «ста».'}),
 make('clue',{title:'По определению',prompt:'Перенос названия с одного предмета на другой по сходству называется…',answer:'метафора',hint:'Переносное значение.'})];
 const corrector=[
 make('spelling',{title:'Правописание',prompt:'Найди и исправь неверно написанное слово.',text:'На выставке мы увидели необычный [[пейзажж=>пейзаж]].'}),
 make('grammar',{title:'Грамматическая норма',prompt:'Исправь грамматическую ошибку.',text:'[[Ихний=>Их]] класс подготовил интересный проект.'}),
 make('speech',{title:'Речевая норма',prompt:'Устрани речевую избыточность.',text:'Он вернулся [[обратно=>∅]] домой.'}),
 make('punct',{title:'Границы частей СПП',prompt:'Поставь запятую на границе частей сложноподчинённого предложения.',text:'Когда начался дождь[[∅=>,]] мы вернулись домой.'}),
 make('remove',{title:'Лишняя запятая',prompt:'Найди и убери лишнюю запятую.',text:'Ветер затих[[,=>∅]] и быстро стих шум листвы.'}), 
 make('replace',{title:'Паронимы',prompt:'Замени неправильно употреблённый пароним.',text:'Учитель [[одел=>надел]] очки.'}),
 make('restore',{title:'Восстанови текст',prompt:'Впиши недостающее слово.',text:'Книга — [[∅=>источник]] знаний.',hint:'Синоним слова «кладезь».'}),
 make('matherror',{title:'Математика',prompt:'Исправь результат вычисления.',text:'[[$2^3=6$=>$2^3=8$]]',explanation:'Два в третьей степени равно восьми.'})];
 // Исправленная демонстрация лишней запятой: однородные сказуемые.
 corrector[4].text='Ветер затих[[,=>∅]] и переменил направление.';
 const semantic=[
 make('synonyms',{title:'Синонимы',prompt:'Соедини близкие по значению слова.',pairs:'смелый=>храбрый\nбольшой=>огромный\nбыстрый=>стремительный'}),
 make('antonyms',{title:'Антонимы',prompt:'Найди слова с противоположным значением.',pairs:'добрый=>злой\nсветлый=>тёмный\nвысокий=>низкий'}),
 make('paronyms',{title:'Паронимы',prompt:'Соотнеси паронимы и их значения.',pairs:'адресат=>получатель письма\nадресант=>отправитель письма'}),
 make('idioms',{title:'Фразеологизмы',prompt:'Соедини выражение и его значение.',pairs:'бить баклуши=>бездельничать\nспустя рукава=>небрежно\nзарубить на носу=>надолго запомнить'}),
 make('collocation',{title:'Сочетаемость',prompt:'Составь нормативные словосочетания.',pairs:'одержать=>победу\nоказать=>помощь\nпринять=>решение'}),
 make('contextLink',{title:'Слово в контексте',prompt:'Соотнеси слово с предложением.',pairs:'эффектный=>На сцене зрителей покорил … костюм.\nэффективный=>Врач предложил … метод лечения.'}),
 make('features',{title:'Понятие и признаки',prompt:'Укажи все подходящие группы для каждого слова.',categories:'Имена существительные|Одушевлённые|Обозначают человека',groupItems:'учитель=>Имена существительные|Одушевлённые|Обозначают человека\nберёза=>Имена существительные\nкот=>Имена существительные|Одушевлённые'}),
 make('classification',{title:'Классификация',prompt:'Распредели слова по частям речи.',categories:'Существительное|Прилагательное|Глагол',groupItems:'солнце=>Существительное\nяркий=>Прилагательное\nсияет=>Глагол\nокно=>Существительное'}),
 make('formulaLink',{title:'Математика',prompt:'Соотнеси формулу и её применение.',pairs:'$S=ab$=>Площадь прямоугольника\n$V=a^3$=>Объём куба\n$P=2(a+b)$=>Периметр прямоугольника'})];
 const transformed=[
 make('form',{title:'Форма существительного',prompt:'Поставь «сапоги» в родительный падеж множественного числа.',answer:'сапог'}),
 make('wordFormation',{title:'Словообразование',prompt:'Образуй имя существительное от глагола «читать», обозначающее человека.',answer:'читатель'}),
 make('verbForm',{title:'Время глагола',prompt:'Поставь глагол «пишет» в прошедшее время, женский род.',answer:'писала'}),
 make('directSpeech',{title:'Косвенная речь',prompt:'Замени прямую речь косвенной: Учитель сказал: «Мы начинаем урок».',answer:'Учитель сказал, что они начинают урок.|Учитель сказал, что они начинают урок'}),
 make('synConstruction',{title:'Синтаксические конструкции',prompt:'Замени придаточную часть причастным оборотом: Дерево, которое растёт у дома.',answer:'Дерево, растущее у дома.|Дерево, растущее у дома'}),
 make('questionNegation',{title:'Вопросительное предложение',prompt:'Преобразуй утверждение «Ты прочитал книгу» в вопрос, сохранив порядок слов.',answer:'Ты прочитал книгу?'}),
 make('mathTransform',{title:'Преобразование выражения',prompt:'Раскрой скобки в выражении $2(x+3)$. Введи результат без пробелов.',answer:'2x+6|2*x+6'})];
 const reading=[
 make('textHighlight',{title:'Ключевые слова',prompt:'Выдели существительные в предложении.',options:['На','окне','расцвели','яркие','цветы.'],correct:[1,4]}),
 make('textHeadings',{title:'Заголовки',prompt:'Подбери заголовки к абзацам.',pairs:'Сначала семена помещают во влажную землю.=>Посадка семян\nЧерез несколько дней появляются ростки.=>Первые ростки\nЗатем растение регулярно поливают.=>Уход за растением'}),
 make('textRestore',{title:'Пропуск в тексте',prompt:'Восстанови слово по контексту.',blank:'После зимних холодов наступает _. На деревьях распускаются почки.',answer:'весна'}),
 make('textEvidence',{title:'Доказательство',prompt:'Выбери предложение, которое доказывает, что наступила весна.',options:['В саду тянулись дорожки.','На деревьях набухли почки.','У дома стоял велосипед.'],correct:[1]}),
 make('textFact',{title:'Факт или мнение',prompt:'Раздели высказывания на факты и мнения.',categories:'Факт|Мнение',groupItems:'Земля вращается вокруг Солнца.=>Факт\nОсень — самое красивое время года.=>Мнение\nВ сутках 24 часа.=>Факт'}),
 make('textEvents',{title:'Порядок событий',prompt:'Восстанови последовательность событий.',passage:'Аня нашла старую карту. Она рассматривала её и заметила отметку. Потом отправилась в парк.',tokens:'Нашла карту|Заметила отметку|Отправилась в парк'}),
 make('textPlan',{title:'План текста',prompt:'Расположи пункты плана по порядку.',passage:'Утром мы вышли из дома. По дороге начался дождь. К вечеру мы добрались до озера.',tokens:'Начало путешествия|Дождь по дороге|Прибытие к озеру'}),
 make('textTruth',{title:'Содержание текста',prompt:'Отметь все верные утверждения.',passage:'Миша пришёл в библиотеку в пятницу. Он взял две книги: о животных и о космосе.',options:['Миша пришёл в пятницу.','Он взял три книги.','Одна из книг была о космосе.'],correct:[0,2]})];
 const listening=[
 make('dictation',{title:'Мини-диктант',prompt:'Прослушай слово и запиши его.',spoken:'Дирижёр.',answer:'дирижёр'}),
 make('listenSpell',{title:'Услышанное слово',prompt:'Прослушай слово. Выбери правильное написание.',spoken:'Винегрет.',options:['винегрет','венигрет','винегрэт'],correct:[0]}),
 make('stress',{title:'Ударение',prompt:'Прослушай слово и выбери вариант с правильным ударением.',spoken:'Каталог.',options:['ка́талог','ката́лог','катало́г'],correct:[2]}),
 make('listenOrder',{title:'Порядок слов',prompt:'Прослушай слова. Расположи их в том порядке, в котором они звучали.',spoken:'Зима. Весна. Лето. Осень.',tokens:'Зима|Весна|Лето|Осень'}),
 make('listenMatch',{title:'Звук и значение',prompt:'Прослушай слово. Выбери его значение.',spoken:'Абонемент.',options:['Право многократного посещения','Место для хранения книг','Музыкальный инструмент'],correct:[0]}),
 make('listenDifference',{title:'Различие слов',prompt:'Отметь два слова, которые прозвучали в записи.',spoken:'Эффектный. Эффективный.',options:['эффектный','эффективный','аффектный','дефектный'],correct:[0,1]}),
 make('listenCloze',{title:'Восстанови услышанное',prompt:'Прослушай предложение и восстанови пропущенное слово.',spoken:'После дождя на небе появилась радуга.',blank:'После дождя на небе появилась _.',answer:'радуга'})];
 const phrases=[
 make('sentence',{title:'Собери предложение',prompt:'Составь предложение из слов.',tokens:'Осенью|птицы|улетают|на|юг.'}),
 make('expression',{title:'Устойчивое выражение',prompt:'Собери фразеологизм.',tokens:'Держать|язык|за|зубами'}),
 make('joinPhrase',{title:'Начало и конец',prompt:'Соедини части пословиц.',pairs:'Без труда=>не вытащишь и рыбку из пруда.\nСемь раз отмерь=>один раз отрежь.\nТише едешь=>дальше будешь.'}),
 make('dialogue',{title:'Диалог',prompt:'Расположи реплики диалога в правильном порядке.',tokens:'— Здравствуйте!|— Добрый день! Чем могу помочь?|— Мне нужна книга о природе.|— Вот она, пожалуйста.'}),
 make('completePhrase',{title:'Дополни предложение',prompt:'Закончи фразу: «Чтобы избежать ошибки, нужно…»',options:['проверить написание слова.','пропустить все трудные слова.','не читать условие.'],correct:[0]}),
 make('paragraphOrder',{title:'Порядок абзацев',prompt:'Восстанови последовательность абзацев рассказа.',tokens:'Утром мы отправились в лес.|По дороге нашли грибную поляну.|Вечером вернулись домой с полной корзиной.'}),
 make('mathSteps',{title:'Математическое решение',prompt:'Расположи шаги решения уравнения $2x+6=14$.',tokens:'$2x+6=14$|$2x=14-6$|$2x=8$|$x=4$'})];
 // Demonstration audio is embedded at build time where available. Real teacher uploads take priority.
 const clips=g.SlovesnikDemoAudio||DEMO_AUDIO;
 for(let q of listening){q.audio=clips[q.type]||'';}
 const create=(items,title,theme)=>{let d={...baseDesign,startTitle:title,theme},v=themes[theme];['bg','panel','text','accent','buttonText','cell','selected'].forEach((k,i)=>d[k]=v[i]);return {items,rules:{...baseRules},design:d};};
 return {schema:2,name:'Словесник',active:'words',banks:{
 words:create(words,'Мастерская слов','mint'),corrector:create(corrector,'Корректор','peach'),semantic:create(semantic,'Смысловые связи','sky'),transform:create(transformed,'Преобразуй','violet'),text:create(reading,'Работа с текстом','mint'),listen:create(listening,'Слышу — понимаю','peach'),phrase:create(phrases,'Фраза за фразой','sky'),mix:{...create([],'Словесный микс','violet'),sequence:[words[0].id,corrector[0].id,semantic[0].id,transformed[0].id,reading[0].id,listening[0].id,phrases[0].id]}}};
}
function normalize(p){
 if(!p||typeof p!=='object'||!p.banks)throw Error('Это не проект Словесника.');
 const defaults=demo();let out={schema:2,name:String(p.name||'Словесник').slice(0,120),active:modes[p.active]?p.active:'words',banks:{}};let all=new Set();
 if(p.archiveField||p.banks.field)out.archiveField=clone(p.archiveField||p.banks.field);
 for(let key of Object.keys(modes)){
  let b=p.banks[key]||defaults.banks[key],items=Array.isArray(b.items)?b.items.slice(0,800).filter(x=>x&&types[x.type]&&(types[x.type][1]===key||types[x.type][1]==='any')).map(x=>{
   let q={...question(x.type),...x};q.id=/^[a-zA-Z0-9_-]{1,80}$/.test(String(q.id||''))?String(q.id):uid();
   for(let field of ['title','prompt','answer','text','passage','categories','groupItems','spoken','words','grid','path','completion','hint','explanation','image','audio','tokens','blank','pairs'])q[field]=String(q[field]??'');
   while(all.has(q.id))q.id=uid();all.add(q.id);q.options=Array.isArray(q.options)?q.options.slice(0,40).map(String):[];q.correct=Array.isArray(q.correct)?q.correct.map(Number):[];q.optionImages=Array.isArray(q.optionImages)?q.optionImages.slice(0,q.options.length).map(x=>String(x||'')):[];return q;
  }):[];out.banks[key]={items,rules:{...baseRules,...b.rules},design:{...baseDesign,...b.design}};if(key==='mix')out.banks[key].sequence=Array.isArray(b.sequence)?b.sequence.map(String):[];
 }
 out.banks.mix.sequence=out.banks.mix.sequence.filter(id=>all.has(id));
 return out;
}
function getItems(p,mode){if(mode!=='mix')return p.banks[mode].items;let all=Object.values(p.banks).flatMap(b=>b.items);return p.banks.mix.sequence.map(id=>all.find(q=>q.id===id)).filter(Boolean);}
function shuffled(a,seed){a=[...a];let rnd=seed===undefined?Math.random:()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};for(let i=a.length-1;i>0;i--){let j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
function hash(s){let h=2166136261;for(let ch of String(s))h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;}
function answerNumber(s){s=String(s).trim().replace(/,/g,'.');if(/^[+-]?\d+(?:\.\d+)?$/.test(s))return Number(s);let m=s.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);if(m&&+m[2]!==0)return +m[1]/+m[2];return NaN;}
function equals(a,b,r){if(r.numeric){let x=answerNumber(a),y=answerNumber(b);if(Number.isFinite(x)&&Number.isFinite(y))return Math.abs(x-y)<=clamp(r.tolerance,0,100000,.001);}return norm(a,r)===norm(b,r);}
const empty=v=>v==='∅'?'':v;
function edits(s){let parts=[],last=0;let rx=/\[\[([\s\S]*?)=>([\s\S]*?)\]\]/g,m;function normal(s){for(let word of s.match(/\$[^$]+\$|\s+|[\p{L}\p{N}\-]+|[^\s]/gu)||[]){parts.push({literal:/^\s+$/.test(word),original:word,correct:word,target:false});}}while((m=rx.exec(s))){normal(s.slice(last,m.index));parts.push({original:empty(m[1]),correct:empty(m[2]),target:true,literal:false});last=rx.lastIndex;}normal(s.slice(last));return parts;}
// Punctuation tasks use the same unmarked editable boundary after every word.
const isPunctuation=v=>/^[,;:.!?…—–\-]*$/.test(String(v||'').trim());
function punctuationParts(source){
 let result=[];
 for(const raw of edits(source)){
  if(raw.literal){result.push({...raw});continue;}
  let targetPunct=raw.target&&isPunctuation(raw.original)&&isPunctuation(raw.correct);
  let normalPunct=!raw.target&&raw.original.length>0&&isPunctuation(raw.original);
  if(targetPunct||normalPunct){
   let last=result.at(-1);
   // A marked boundary is stored in the editable slot of the preceding word.
   if(targetPunct&&last?.literal&&/^\s+$/.test(last.original||'')){last=result.slice().reverse().find(x=>!x.literal&&typeof x.word==='string');}
   if(last&&!last.literal&&typeof last.word==='string'){
    last.original+=raw.original;last.correct+=raw.correct;last.target=last.target||raw.target;
   }else if(targetPunct)result.push({...raw,word:''});
   else result.push({...raw,literal:true});
   continue;
  }
  if(raw.original.match(/[\p{L}\p{N}$]/u)){result.push({word:raw.original,original:'',correct:'',target:false,literal:false});}
  else result.push({...raw,literal:true});
 }
 return result;
}
function parseGrid(s){return String(s||'').trim().split(/\n/).filter(x=>x.trim()).map(row=>row.includes('|')?row.split('|').map(x=>x.trim()):[...row.trim()]);}
function groups(q){let categories=split(q.categories),items=String(q.groupItems||'').split('\n').filter(l=>l.trim()).map(l=>{let i=l.indexOf('=>');return i<0?{text:l.trim(),labels:[]}:{text:l.slice(0,i).trim(),labels:split(l.slice(i+2))};});return {categories,items};}
function pathCoords(s){return String(s||'').trim().split(';').filter(Boolean).map(x=>x.split(',').map(n=>Number(n.trim())-1));}
function pairs(s){return String(s||'').split('\n').filter(x=>x.includes('=>')).map(x=>{let i=x.indexOf('=>');return[x.slice(0,i).trim(),x.slice(i+2).trim()]}).filter(x=>x[0]&&x[1]);}
function adjacent(a,b,d=8){let dy=Math.abs(a[0]-b[0]),dx=Math.abs(a[1]-b[1]);return d===4?dy+dx===1:Math.max(dx,dy)===1;}
function buildGrid(q){
 if(q.grid?.trim()){let grid=parseGrid(q.grid);if(!grid.length||grid.some(row=>row.length!==grid[0].length)||!grid[0].length||grid.length>14||grid[0].length>14)throw Error('Сетка должна быть прямоугольной, не более 14×14.');return grid;}
 let words=split(q.words).map(w=>[...w.toLocaleUpperCase().replace(/\s/g,'')]),n=Math.max(clamp(q.size,3,14,7),...words.map(w=>w.length));if(n>14)throw Error('Слово длиннее 14 букв.');let seed=hash(q.id+q.words+n),rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};let dirs=q.directions==4?[[1,0],[-1,0],[0,1],[0,-1]]:[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];let grid;
 for(let attempt=0;attempt<30;attempt++){grid=Array.from({length:n},()=>Array(n).fill(''));let ok=true;
 for(let word of [...words].sort((a,b)=>b.length-a.length)){let found=false;for(let tr=0;tr<600&&!found;tr++){let a=[Math.floor(rand()*n),Math.floor(rand()*n)],d=dirs[Math.floor(rand()*dirs.length)],route=[];for(let i=0;i<word.length;i++){if(i&&q.type==='snake')d=dirs[Math.floor(rand()*dirs.length)];let p=i&&q.type==='snake'?[route[i-1][0]+d[0],route[i-1][1]+d[1]]:[a[0]+d[0]*i,a[1]+d[1]*i];if(p.some(z=>z<0||z>=n)||route.some(x=>x[0]===p[0]&&x[1]===p[1])||(grid[p[0]][p[1]]&&grid[p[0]][p[1]]!==word[i]))break;route.push(p);}if(route.length===word.length){route.forEach((p,i)=>grid[p[0]][p[1]]=word[i]);found=true;}}if(!found){ok=false;break;}}
 if(ok){let abc=words.some(w=>w.some(ch=>/[А-ЯЁ]/.test(ch)))?'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЭЮЯ':'ABCDEFGHIJKLMNOPQRSTUVWXYZ';return grid.map(row=>row.map(ch=>ch||abc[Math.floor(rand()*abc.length)]));}}
 throw Error('Не удалось разместить все слова. Увеличьте сетку или сократите список.');
}
// Native MathML, автономная поддержка базовых команд LaTeX без внешних CDN.
const sym={times:'×',cdot:'·',div:'÷',pm:'±',mp:'∓',le:'≤',leq:'≤',ge:'≥',geq:'≥',neq:'≠',ne:'≠',approx:'≈',infty:'∞',pi:'π',alpha:'α',beta:'β',gamma:'γ',delta:'δ',theta:'θ',lambda:'λ',sigma:'σ',phi:'φ',omega:'ω',mu:'μ',sum:'∑',prod:'∏',int:'∫',lim:'lim',sin:'sin',cos:'cos',tan:'tan',log:'log',ln:'ln',in:'∈',notin:'∉',cup:'∪',cap:'∩',sqrt:'√',to:'→',rightarrow:'→',leftarrow:'←',equiv:'≡',ldots:'…',dots:'…'};
function math(src){let s=String(src).trim();try{
 if(g.SlovesnikMathCache&&Object.prototype.hasOwnProperty.call(g.SlovesnikMathCache,s))return g.SlovesnikMathCache[s];
 if(g.katex?.renderToString){try{return g.katex.renderToString(s,{output:'mathml',throwOnError:true,strict:'ignore',trust:false,displayMode:false,maxExpand:500,maxSize:20});}catch{}}
 let env=s.match(/^\\begin\{(cases|matrix|pmatrix|bmatrix|aligned)\}([\s\S]*?)\\end\{\1\}$/);if(env){let rows=env[2].split(/\\\\/).map(row=>'<mtr>'+row.split('&').map(c=>'<mtd>'+mathBody(c)+'</mtd>').join('')+'</mtr>').join('');let a=env[1]==='cases'?'{':env[1]==='pmatrix'?'(':env[1]==='bmatrix'?'[':'',b=env[1]==='pmatrix'?')':env[1]==='bmatrix'?']':'';return '<math xmlns="http://www.w3.org/1998/Math/MathML"><mrow>'+(a?'<mo stretchy="true">'+a+'</mo>':'')+'<mtable>'+rows+'</mtable>'+(b?'<mo stretchy="true">'+b+'</mo>':'')+'</mrow></math>';}
 return '<math xmlns="http://www.w3.org/1998/Math/MathML">'+mathBody(s)+'</math>';
 }catch{return '<span class="math-fallback">'+esc(s)+'</span>';}}
function mathBody(s){let i=0;const tag=(t,v)=>'<'+t+'>'+v+'</'+t+'>';function atom(){let c=s[i++];if(c===undefined)return '<mrow/>';if(c==='{')return seq('}');if(c==='\\'){let m=s.slice(i).match(/^[A-Za-z]+/);let cmd=m?m[0]:s[i++]||'';if(m)i+=cmd.length;
 if(cmd==='frac'||cmd==='dfrac'||cmd==='tfrac')return '<mfrac>'+atom()+atom()+'</mfrac>';if(cmd==='sqrt'){if(s[i]==='['){i++;let root=seq(']');return '<mroot>'+atom()+root+'</mroot>';}return '<msqrt>'+atom()+'</msqrt>';}if(cmd==='text'||cmd==='mathrm'||cmd==='operatorname'){if(s[i]==='{'){i++;let j=s.indexOf('}',i);if(j<0)j=s.length;let v=s.slice(i,j);i=j+1;return tag('mtext',esc(v));}}
 if(cmd==='left'||cmd==='right')return atom();if(cmd===','||cmd===';'||cmd==='quad'||cmd==='qquad')return '<mspace width=".5em"/>';return tag(cmd in sym&&/^[a-z]{2,}$/.test(sym[cmd])?'mi':'mo',esc(sym[cmd]||cmd));}
 if(/[0-9]/.test(c)){let j=i;while(/[0-9.]/.test(s[i]||'')&&i<s.length)i++;return tag('mn',esc(c+s.slice(j,i)));}if(/\p{L}/u.test(c))return tag('mi',esc(c));return tag('mo',esc(c));}
 function seq(end){let out=[];while(i<s.length&&s[i]!==end){if(/\s/.test(s[i])){i++;continue;}let a=atom(),sup='',sub='';while(s[i]==='^'||s[i]==='_'){let op=s[i++];let v=atom();if(op==='^')sup=v;else sub=v;}if(sup&&sub)a='<msubsup>'+a+sub+sup+'</msubsup>';else if(sup)a='<msup>'+a+sup+'</msup>';else if(sub)a='<msub>'+a+sub+'</msub>';out.push(a);}if(end&&s[i]===end)i++;return '<mrow>'+out.join('')+'</mrow>';}return seq();}
function rich(s){let str=String(s??''),re=/\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g,last=0,m,out='';while((m=re.exec(str))){out+=esc(str.slice(last,m.index)).replace(/\n/g,'<br>')+math(m[1]||m[2]||m[3]||m[4]);last=re.lastIndex;}return out+esc(str.slice(last)).replace(/\n/g,'<br>');}
function media(v,kind='image'){let s=String(v||'');return kind==='audio'?/^data:audio\/[a-z0-9.+-]+;base64,/i.test(s)?esc(s):'':/^data:image\/(png|jpeg|jpg|webp|gif|avif);base64,/i.test(s)?esc(s):'';}
function validate(q){let errors=[],kind=types[q.type]?.[2];if(!q.prompt?.trim())errors.push('Введите условие.');if(!kind)return ['Неизвестный тип задания.'];if(['input','guess','tile'].includes(kind)&&!q.answer?.trim())errors.push('Укажите правильный ответ.');if(kind==='tile'&&q.tokens&&norm(split(q.tokens).join(''))!==norm(q.answer.replace(/\s/g,'')))errors.push('Фрагменты в правильном порядке должны составлять ответ.');if(kind==='blank'){let n=(q.blank.match(/_/g)||[]).length;if(!n||split(q.answer).length!==n)errors.push('Количество пропусков (_) и ответов через | должно совпасть.');}if(['single','multi','selectparts'].includes(kind)){let opts=q.options||[];if(opts.length<2||opts.some(x=>!String(x).trim()))errors.push('Нужно не менее двух непустых вариантов.');if(new Set(opts.map(x=>norm(x))).size!==opts.length)errors.push('Варианты ответа не должны повторяться.');if(!q.correct?.length||q.correct.some(i=>i<0||i>=opts.length)||kind==='single'&&q.correct.length!==1)errors.push('Отметьте правильные варианты.');}if(kind==='group'){let {categories,items}=groups(q);if(categories.length<2||new Set(categories).size!==categories.length)errors.push('Нужно не менее двух уникальных групп.');if(!items.length||items.some(x=>!x.text||!x.labels.length||x.labels.some(l=>!categories.includes(l))))errors.push('Для каждого элемента укажите существующие группы через |.');}if(types[q.type]?.[1]==='listen'&&!q.audio&&!q.spoken?.trim())errors.push('Добавьте аудиофайл или текст для озвучивания.');if(kind==='order'&&split(q.tokens).length<2)errors.push('Добавьте минимум два элемента последовательности.');if(kind==='match'&&(pairs(q.pairs).length<2||new Set(pairs(q.pairs).map(x=>norm(x[1]))).size!==pairs(q.pairs).length))errors.push('Добавьте две или более пары с уникальными правыми элементами.');if(['punct','remove'].includes(q.type)&&edits(q.text||'').some(p=>p.target&&(!isPunctuation(p.original)||!isPunctuation(p.correct))))errors.push('В пунктуационных заданиях размечайте только знаки препинания.');if(kind==='edit'&&!edits(q.text||'').some(p=>p.target&&p.original!==p.correct))errors.push('Добавьте исправление в формате [[ошибка=>ответ]].');if(['search','many','route'].includes(kind)){try{let grid=buildGrid(q);if(kind!=='route'&&!split(q.words).length)errors.push('Введите слова.');if(kind==='many'&&(q.goal<1||q.goal>split(q.words).length))errors.push('Число слов для победы превышает список.');if(kind==='route'){let path=pathCoords(q.path);if(path.length<2||path.some((p,i)=>p.length!==2||!Number.isInteger(p[0])||!Number.isInteger(p[1])||grid[p[0]]?.[p[1]]===undefined||i&&!adjacent(path[i-1],p,+q.directions)||path.slice(0,i).some(x=>x[0]===p[0]&&x[1]===p[1])))errors.push('Укажите непрерывный путь из соседних клеток без повторов.');}else if(q.grid?.trim()){let targets=split(q.words).map(x=>x.toUpperCase().replace(/\s/g,''));for(let word of targets){let ok=false;function walk(r,c,i,seen,d){if(grid[r]?.[c]?.toUpperCase()!==word[i]||seen.includes(r+','+c))return false;if(i===word.length-1)return true;let dirs=+q.directions===4?[[0,1],[0,-1],[1,0],[-1,0]]:[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];return (q.type==='wordsearch'&&d?[d]:dirs).some(dir=>walk(r+dir[0],c+dir[1],i+1,[...seen,r+','+c],dir));}for(let r=0;r<grid.length&&!ok;r++)for(let c=0;c<grid[r].length&&!ok;c++)ok=walk(r,c,0,[],null);if(!ok)errors.push('Слово «'+word+'» не найдено в сетке.');}}}catch(e){errors.push(e.message);}}return errors;}
// Fit the actual rendered MathML (never crop neighboring cells or alter the equation).
function fitMathCells(container){
 if(!container)return;
 for(const cell of container.querySelectorAll('.math-route .math-cell-content')){
  const btn=cell.closest('button');
  if(!btn||!btn.clientWidth||!btn.clientHeight)continue;
  const w=Math.max(1,btn.clientWidth-12),h=Math.max(1,btn.clientHeight-12-(btn.classList.contains('math-editor-cell')?14:0));
  const actualW=Math.max(cell.offsetWidth,cell.scrollWidth),actualH=Math.max(cell.offsetHeight,cell.scrollHeight);
  if(actualW&&actualH){const factor=Math.min(1,w/actualW,h/actualH);cell.style.transform='scale('+factor+')';}
 }
}
// Exported slides are proportionally resized to the available viewport, including tall content.
function fitExport(host){
 if(!host||!g.document)return;
 let pending=false;
 function adjust(){
  pending=false;
  const w=Math.max(1,g.document.documentElement.clientWidth),h=Math.max(1,g.document.documentElement.clientHeight);
  let logicalW=w/h<.85?720:1280,logicalH=Math.max(440,Math.round(logicalW*h/w));
  // Cap the base portrait expansion; long tasks will grow as needed.
  logicalH=Math.min(logicalH,1800);
  host.style.transform='translate(-50%,-50%)';host.style.width=logicalW+'px';host.style.height=logicalH+'px';
  const root=host.querySelector('.game-root');
  let actualW=logicalW,actualH=logicalH;
  if(root){
   fitMathCells(root);
   for(let round=0;round<3;round++){
    actualH=Math.max(logicalH,root.scrollHeight);
    actualW=Math.max(logicalW,root.scrollWidth);
    const changed=host.offsetHeight!==actualH||host.offsetWidth!==actualW;
    if(!changed)break;
    host.style.width=actualW+'px';host.style.height=actualH+'px';fitMathCells(root);
   }
  }
  const scale=Math.min(w/Math.max(1,host.offsetWidth),h/Math.max(1,host.offsetHeight));
  host.style.transform='translate(-50%,-50%) scale('+scale+')';
 }
 function schedule(){if(!pending){pending=true;g.requestAnimationFrame(adjust);}}
 g.addEventListener('resize',schedule);new MutationObserver(schedule).observe(host,{childList:true,subtree:true});host.addEventListener('load',schedule,true);adjust();
}
function mountGame(host,project,opt={}){
 const mode=opt.mode||project.active,b=project.banks[mode],r={...baseRules,...b.rules},d={...baseDesign,...b.design};let items=getItems(project,mode),test=opt.preview||'auto';if(opt.questionId){let i=items.findIndex(x=>x.id===opt.questionId);if(i>=0)items=[items[i]];}if(r.shuffle&&!opt.questionId)items=shuffled(items);
 let state={screen:test==='win'?'win':test==='lose'?'lose':test==='start'?'start':test==='question'?'question':d.showStart?'start':'question',i:0,lives:clamp(r.lives,0,99,3),score:0,errors:0,seconds:clamp(r.seconds,0,86400,0),hints:clamp(r.hints,0,99,3),correct:0,log:[],feedback:null,answer:null};let interval=null,dead=false;
 const color=(key,fallback)=>/^#[0-9a-f]{6}$/i.test(d[key])?d[key]:fallback;
 const cssVars=['bg','panel','text','accent','buttonText','cell','selected','correct','wrong'].map(k=>'--g-'+k+':'+color(k,baseDesign[k])).join(';')+';--g-font:'+(/^[\w ,\-]+$/.test(d.font)?d.font:'Arial')+';--g-size:'+clamp(d.fontSize,15,54,24)+'px;--g-hero:'+clamp(d.heroSize,8,35,20)+'%'+['buttonScale','answerScale','gameTitleScale','startTitleScale','winTitleScale','loseTitleScale','playTextScale','winButtonScale','loseButtonScale'].map(k=>';--g-'+k+':'+clamp(d[k],50,200,100)/100).join('')+';--g-playWidth:'+clamp(d.playScale,10,75,30)+'%';
 host.innerHTML='<div class="game-root" style="'+esc(cssVars)+'"></div>';let root=host.firstElementChild;
 let q=()=>items[state.i];function initialize(){let x=q();if(!x)return;let kind=types[x.type][2];let a={kind,chosen:[],value:'',reveal:0,focusBlank:0,blank:[],edits:[],route:[],found:[],foundCells:[],pairs:{},groupChosen:{},feedback:''};
 if(kind==='tile'||kind==='order'){a.source=(kind==='order'?split(x.tokens):x.tokens?split(x.tokens):[...x.answer.replace(/\s+/g,'')]).map((v,i)=>({id:i,v}));a.pool=shuffled(a.source);if(a.pool.length>1&&a.pool.every((k,i)=>k.id===i))a.pool.push(a.pool.shift());}
 if(kind==='blank')a.blank=split(x.answer).map(()=> '');
 if(kind==='edit'){a.punct=['punct','remove'].includes(x.type);a.parts=a.punct?punctuationParts(x.text):edits(x.text);a.edits=a.parts.map(t=>t.original);}
 if(kind==='group')a.group=groups(x);
 if(kind==='match'){a.list=pairs(x.pairs);a.right=shuffled(a.list.map((x,i)=>({id:i,v:x[1]})));}
 if(['search','route','many'].includes(kind)){a.grid=buildGrid(x);a.targets=split(x.words).map(x=>x.toUpperCase().replace(/\s/g,''));}
 state.answer=a;state.feedback=null;
 }
 function startClock(){if(interval||!state.seconds||opt.static)return;interval=setInterval(()=>{if(dead||state.screen!=='question'||state.feedback)return;state.seconds--;let node=root.querySelector('[data-clock]');if(node)node.textContent=clock();if(state.seconds<=0){clearInterval(interval);interval=null;state.screen='lose';state.feedback=null;render();}},1000);}
 function clock(){return String(Math.floor(state.seconds/60)).padStart(2,'0')+':'+String(state.seconds%60).padStart(2,'0');}
 function beep(ok){if(!r.sound||opt.static)return;try{let A=g.AudioContext||g.webkitAudioContext;if(!A)return;let c=new A(),o=c.createOscillator(),gain=c.createGain();o.connect(gain);gain.connect(c.destination);o.frequency.value=ok?660:180;gain.gain.value=.055;o.start();o.stop(c.currentTime+.14);o.onended=()=>c.close();}catch{}}
 function button(label,act,cls='',attrs=''){return '<button type="button" class="g-btn '+cls+'" data-g="'+act+'" '+attrs+'>'+label+'</button>';}
 function screen(s){let win=s==='win',start=s==='start',img=media(start?d.titleImage:win?d.winImage:d.loseImage),bg=media(start?d.titleBackground||d.background:d.background);root.style.backgroundImage=bg?'url("'+bg+'")':'';let title=start?d.startTitle:win?d.winTitle:d.loseTitle,desc=start?d.instructions:win?d.winText:d.loseText;
 if(start&&!d.startCard){root.innerHTML='<div class="g-cover">'+(img?'<img class="g-cover-image" src="'+img+'" alt="">':'')+(d.showTitle?'<h1>'+rich(title)+'</h1>':'')+(d.showDescription?'<p>'+rich(desc)+'</p>':'')+'<div class="g-free-play" style="left:'+clamp(d.playX,5,95,50)+'%;top:'+clamp(d.playY,5,95,80)+'%;width:'+clamp(d.playScale,10,75,30)+'%">'+button(media(d.titleButton)?'<img alt="'+esc(d.playText)+'" src="'+media(d.titleButton)+'">':esc(d.playText)+'　→','start','primary')+'</div></div>';return;}
 root.innerHTML='<div class="g-end"><div class="g-card g-intro ' +(start?'g-intro-start':win?'g-intro-win':'g-intro-lose')+'">'+(img?'<img class="g-start-img" src="'+img+'" alt="">':(!start?'<div class="g-medal">'+(win?'✦':'↻')+'</div>':''))+(d.showTitle||!start?'<h1>'+rich(title)+'</h1>':'')+(d.showDescription||!start?'<p>'+rich(desc)+'</p>':'')+(start?'<div class="g-stats-label">'+items.length+' заданий · '+(r.lives?state.lives+' жизни':'без ограничения жизней')+'</div>':'<div class="g-summary"><div><b>'+state.score+'</b><small>Баллы</small></div><div><b>'+state.correct+'/'+items.length+'</b><small>Верно</small></div><div><b>'+state.errors+'</b><small>Ошибки</small></div></div>')+(start?button(media(d.titleButton)?'<img alt="'+esc(d.playText)+'" class="g-play-image" src="'+media(d.titleButton)+'">':esc(d.playText)+'　→','start','primary'):button('Играть ещё раз','restart','primary')+button('На старт','home','ghost')+(state.log.length?button('Разбор ответов','review','ghost'):''))+' </div></div>';
 }
 function E_Guess(ch,i,reveal){return i<reveal?esc(ch):'?';}
 function keyboard(x){if(!r.keyboard)return '';let ru=/[а-яё]/i.test([x.answer,x.prompt].join(' ')),letters=ru?'ЙЦУКЕНГШЩЗХЪФЫВАПРОЛДЖЭЯЧСМИТЬБЮЁ':'QWERTYUIOPASDFGHJKLZXCVBNM';return '<div class="g-keyboard">'+[...letters].map(ch=>'<button data-g="key" data-letter="'+ch+'">'+ch+'</button>').join('')+'<button data-g="key" data-letter=" ">Пробел</button><button data-g="key" data-letter="⌫">⌫</button></div>';}
 function answerView(){let x=q(),a=state.answer,k=a.kind;
 if(k==='tile'||k==='order'){return '<div class="g-tile-answer" aria-label="Собранный ответ">'+(a.chosen.length?a.chosen.map((id,i)=>'<button class="g-chip filled" data-g="unpick" data-i="'+i+'" draggable="true" data-tile="'+id+'">'+rich(a.source.find(t=>t.id===id).v)+'</button>').join(''):'<span class="g-placeholder">Нажимай или перетаскивай элементы сюда</span>')+'</div><div class="g-pool">'+a.pool.filter(t=>!a.chosen.includes(t.id)).map(t=>'<button class="g-chip" draggable="true" data-tile="'+t.id+'" data-g="pick" data-i="'+t.id+'">'+rich(t.v)+'</button>').join('')+'</div>';}
 if(k==='guess')return '<div class="g-guess">'+[...split(x.answer)[0]].map((ch,i)=>ch===' '?'　':'<span>'+E_Guess(ch,i,a.reveal)+'</span>').join('')+'</div><label class="g-input-label">Твой ответ<input class="g-answer" data-answer placeholder="Введи слово" value="'+esc(a.value)+'" autocomplete="off"></label>'+keyboard(x);
 if(k==='input')return '<label class="g-input-label">Твой ответ<input class="g-answer" data-answer placeholder="Введи ответ" value="'+esc(a.value)+'" autocomplete="off"></label>'+keyboard(x);
 if(k==='blank'&&['textRestore','listenCloze'].includes(x.type)){let fragments=x.blank.split('_');return '<div class="g-cloze">'+fragments.map((fragment,i)=>rich(fragment)+(i<fragments.length-1?'<input aria-label="Пропуск '+(i+1)+'" data-blank="'+i+'" value="'+esc(a.blank[i])+'" placeholder="Введи фрагмент" autocomplete="off">':'')).join('')+'</div>'+keyboard(x);}
 if(k==='blank'){let i=0;return '<div class="g-blank">'+[...x.blank].map(ch=>ch==='_'?'<input aria-label="Пропуск '+(i+1)+'" data-blank="'+i+'" value="'+esc(a.blank[i++])+'" maxlength="16" autocomplete="off">':esc(ch)).join('')+'</div>'+keyboard(x);}
 if(k==='selectparts')return '<div class="g-edit-text g-selectparts">'+x.options.map((v,i)=>'<button class="g-select-fragment '+(a.chosen.includes(i)?'picked':'')+'" data-g="option" data-i="'+i+'" aria-pressed="'+a.chosen.includes(i)+'">'+rich(v)+'</button>').join(' ')+'</div><p class="g-caption">Выделяй подходящие фрагменты текста. Нажми ещё раз, чтобы снять выделение.</p>';
 if(k==='group')return '<div class="g-group"><div class="g-caption">Для каждого элемента можно выбрать одну или несколько групп.</div>'+a.group.items.map((v,i)=>'<div class="g-group-row"><strong>'+rich(v.text)+'</strong><div class="g-group-choices">'+a.group.categories.map((cat,j)=>'<button class="g-btn '+((a.groupChosen[i]||[]).includes(j)?'primary':'ghost')+'" data-g="group" data-i="'+i+'" data-j="'+j+'" aria-pressed="'+(a.groupChosen[i]||[]).includes(j)+'">'+rich(cat)+'</button>').join('')+'</div></div>').join('')+'</div>';
 if(k==='single'||k==='multi')return '<div class="g-options">'+x.options.map((v,i)=>'<button class="g-option '+(a.chosen.includes(i)?'picked':'')+'" data-g="option" data-i="'+i+'"><span class="g-mark">'+(a.chosen.includes(i)?'✓':k==='multi'?'□':'○')+'</span><span>'+(media(x.optionImages?.[i])?'<img class="g-option-img" src="'+media(x.optionImages[i])+'" alt="'+esc(v)+'">':'')+rich(v)+'</span></button>').join('')+'</div>';
 if(k==='edit'&&a.punct){
  let palette=a.editIndex===undefined?'':'<div class="g-punct-palette"><span>Знак после «'+esc(a.parts[a.editIndex].word||'начала')+'»</span><div class="g-punct-options">'+[',',';',':','—','.','?','!',''].map(sign=>'<button class="g-btn '+(a.edits[a.editIndex]===sign?'primary':'ghost')+'" data-g="punctOption" data-letter="'+esc(sign)+'">'+(sign||'Без знака')+'</button>').join('')+button('Отмена','cancelEdit','ghost')+'</div></div>';
  return '<div class="g-edit-text g-punct-text">'+a.parts.map((p,i)=>p.literal?esc(p.original).replace(/\n/g,'<br>'):'<button class="g-punct-word '+(a.editIndex===i?'active':'')+'" data-g="editPunct" data-i="'+i+'" aria-label="Изменить знак после '+esc(p.word||'начала')+'">'+rich(p.word||'')+esc(a.edits[i])+'</button>').join('')+'</div><p class="g-caption">Нажми на слово, после которого нужно изменить знак препинания. Выбери нужный знак или «Без знака».</p>'+palette;
 }
 if(k==='edit')return '<div class="g-edit-text">'+a.parts.map((p,i)=>p.literal?esc(p.original).replace(/\n/g,'<br>'):'<button class="g-word '+(a.edits[i]!==p.original?'changed':'')+'" data-g="edit" data-i="'+i+'">'+(a.edits[i]?rich(a.edits[i]):'<span class="g-gap">·</span>')+'</button>').join('')+'</div><p class="g-caption">Нажми на слово или знак, который нужно изменить. Пустое поле удаляет элемент.</p>'+(a.editIndex===undefined?'':'<div class="g-editbox"><label>Исправление<input data-edit-input value="'+esc(a.edits[a.editIndex])+'" placeholder="Оставь пустым, чтобы удалить"></label>'+button('Применить','applyEdit','primary')+button('Отмена','cancelEdit','ghost')+'</div>');
 if(k==='match')return '<div class="g-match">'+a.list.map((p,i)=>'<div><button class="g-option '+(a.matchLeft===i?'picked':'')+'" data-g="matchLeft" data-i="'+i+'">'+rich(p[0])+'</button><span>→</span>'+(a.pairs[i]!==undefined?'<button class="g-option picked" data-g="unmatch" data-i="'+i+'">'+rich(a.list[a.pairs[i]][1])+' ×</button>':'<span class="g-slot">Выбери пару</span>')+'</div>').join('')+'</div><div class="g-pool">'+a.right.filter(t=>!Object.values(a.pairs).includes(t.id)).map(t=>'<button class="g-chip" data-g="matchRight" data-i="'+t.id+'">'+rich(t.v)+'</button>').join('')+'</div>';
 if(['search','route','many'].includes(k)){let selected=new Set(a.route.map(p=>p.join(','))),found=new Set(a.foundCells.map(p=>p.join(',')));return (k==='search'?'<div class="g-targets">'+a.targets.map(w=>'<span class="'+(a.found.includes(w)?'done':'')+'">'+esc(w)+'</span>').join('')+'</div>':k==='many'?'<div class="g-targets"><span>Найдено: '+a.found.length+' / '+x.goal+'</span>'+a.found.map(w=>'<span class="done">'+esc(w)+'</span>').join('')+'</div>':'')+'<div class="g-grid '+(x.type==='mathpath'?'math-route':'')+'" style="--cols:'+a.grid[0].length+';--rows:'+a.grid.length+(x.type==='mathpath'?';--math-cell-width:'+clamp(x.mathCellWidth,90,320,176)+'px;--math-cell-height:'+clamp(x.mathCellHeight,48,180,88)+'px;--math-font:'+clamp(x.mathFont,12,48,25)+'px':'')+'">'+a.grid.map((row,ri)=>row.map((v,ci)=>'<button class="g-gridcell '+(selected.has(ri+','+ci)?'selected ':'')+(found.has(ri+','+ci)?'found':'')+'" data-g="cell" data-r="'+ri+'" data-c="'+ci+'" aria-label="Строка '+(ri+1)+', столбец '+(ci+1)+': '+esc(v)+'">'+(x.type==='mathpath'?'<span class="math-cell-content">'+rich(v)+'</span>':rich(v))+'</button>').join('')).join('')+'</div><div class="g-path">'+(a.route.length?rich(a.route.map(p=>a.grid[p[0]][p[1]]).join(k==='route'?' → ':'')):'Выбирай соседние клетки')+'</div>';}
 return '';
 }
 function current(){if(!q()){root.innerHTML='<div class="g-end"><div class="g-card"><h2>Пока нет заданий</h2><p>Добавьте задания в редакторе.</p></div></div>';return;}if(!state.answer)try{initialize();}catch(e){root.innerHTML='<div class="g-card"><h2>Настройте задание</h2><p>'+esc(e.message)+'</p></div>';return;}
 let x=q(),a=state.answer,bg=media(d.background),hero=media(d.heroImage),fb=state.feedback;root.style.backgroundImage=bg?'url("'+bg+'")':'';
 root.innerHTML='<div class="g-play"><div class="g-top"><div class="g-top-title"><span class="g-logo">✦</span><div><strong>'+esc(d.startTitle)+'</strong><small>'+esc(types[x.type][0])+'</small></div></div><div class="g-hud">'+(d.showProgress?'<span>✦ '+(state.i+1)+' / '+items.length+'</span>':'')+'<span>★ '+state.score+'</span>'+(r.lives?'<span aria-label="Жизни">♥ '+state.lives+'</span>':'')+(r.seconds?'<span data-clock>'+clock()+'</span>':'')+'<button class="g-icon" data-g="home" title="На старт">⌂</button></div></div>'+(d.showProgress?'<div class="g-progress"><i style="width:'+100*state.i/items.length+'%"></i></div>':'')+'<div class="g-content '+(d.showHero?'with-hero':'')+'"><div class="g-card g-task"><div class="g-rubric">'+esc(types[x.type][0])+' · '+esc(x.title)+'</div><h2>'+rich(x.prompt)+'</h2>'+(media(x.image)?'<img class="g-question-img" src="'+media(x.image)+'" alt="Иллюстрация к заданию">':'')+(x.passage?'<div class="g-passage">'+rich(x.passage)+'</div>':'')+(media(x.audio,'audio')?'<audio aria-label="Прослушать задание" controls preload="metadata" src="'+media(x.audio,'audio')+'"></audio>':x.spoken?button('♫ Прослушать','speak','ghost'):'')+'<div class="g-answer-body">'+answerView()+'</div><div class="g-controls">'+button('Очистить','clear','ghost')+(r.hints?button('☀ Подсказка ('+state.hints+')','hint','ghost',state.hints?'':'disabled'):'')+button(['search','many'].includes(a.kind)?'Проверить слово':'Проверить','check','primary')+'</div>'+(a.feedback?'<p class="g-inline-feedback" role="status">'+rich(a.feedback)+'</p>':'')+'</div>'+(d.showHero?'<aside class="g-hero">'+(hero?'<img src="'+hero+'" alt="Герой">':'<div class="g-mascot">'+esc(d.hero||'✦')+'</div>')+'<div class="g-bubble">'+(a.feedback?rich(a.feedback):'У тебя всё получится!')+'</div></aside>':'')+'</div></div>'+(fb?'<div class="g-overlay"><div class="g-feedback '+(fb.ok?'ok':'no')+'"><span>'+ (fb.ok?'✓':'!')+'</span><h2>'+ (fb.ok?'Верно!':'Пока неверно')+'</h2><p>'+rich(fb.text)+'</p>'+button(fb.ok?(mode==='mix'?(state.i+1<items.length?'Следующее задание →':'Смотреть результат'):'Продолжить →'):fb.terminal?'Смотреть результат':fb.skip?'Дальше →':'Попробовать ещё раз','advance','primary')+'</div></div>':'');
 }
 function render(){if(dead)return;if(state.screen==='question'){current();fitMathCells(root);startClock();}else if(state.screen==='review'){root.innerHTML='<div class="g-end"><div class="g-card g-review"><h2>Разбор ответов</h2>'+state.log.map(t=>'<div class="g-review-row"><b>'+ (t.ok?'✓':'×')+' '+esc(t.title)+'</b><p>'+rich(t.solution)+'</p></div>').join('')+button('Назад','backFinal','primary')+'</div></div>';}else screen(state.screen);}
 function solution(x){let k=types[x.type][2];if(k==='edit')return edits(x.text).map(p=>p.correct).join('');if(k==='group')return groups(x).items.map(p=>p.text+' — '+p.labels.join(', ')).join('; ');if(k==='single'||k==='multi'||k==='selectparts')return x.correct.map(i=>x.options[i]).join(' · ');if(k==='order')return split(x.tokens).join(' → ');if(k==='match')return pairs(x.pairs).map(p=>p.join(' — ')).join('; ');if(k==='route')return x.completion||pathCoords(x.path).map(p=>buildGrid(x)[p[0]]?.[p[1]]).join(' → ');if(k==='search'||k==='many')return split(x.words).join(' · ');return x.answer;}
 function submit(ok){let x=q();beep(ok);if(ok){state.correct++;state.score+=x.points>0?+x.points:clamp(r.points,0,10000,100);state.log.push({ok:true,title:x.title,solution:solution(x)});}else{state.errors++;if(r.lives>0)state.lives=Math.max(0,state.lives-1);}
 let terminal=!ok&&r.lives>0&&state.lives===0,skip=!ok&&r.wrong==='skip';if(terminal||skip)state.log.push({ok:false,title:x.title,solution:solution(x)});
 let explanation=(r.showExplanation&&x.explanation&&ok)?x.explanation:ok?'Задание выполнено.':terminal?'Жизни закончились.':skip?'Задание пропущено. '+(r.showExplanation?solution(x):''):'Проверь свой ответ.';
 state.feedback={ok,terminal,skip,text:explanation};if(!r.feedback&&!terminal){advance();}else render();
 }
 function advance(){g.speechSynthesis?.cancel();let fb=state.feedback;if(!fb)return;state.feedback=null;if(fb.terminal){state.screen='lose';state.answer=null;}else if(fb.ok||fb.skip){state.i++;state.answer=null;if(state.i>=items.length)state.screen=(state.correct/items.length*100>=clamp(r.winAt,0,100,100))?'win':'lose';}else state.answer.feedback='';render();}
 function testAnswer(){let x=q(),a=state.answer,k=a.kind,yes=false;
 if(k==='tile')yes=equals(a.chosen.map(id=>a.source.find(t=>t.id===id).v).join(''),x.answer.replace(/\s+/g,''),r);
 if(k==='order')yes=a.chosen.length===a.source.length&&a.chosen.every((id,i)=>equals(a.source.find(t=>t.id===id).v,a.source[i].v,r));
 if(k==='guess'||k==='input')yes=split(x.answer).some(s=>equals(a.value,s,r));
 if(k==='blank')yes=split(x.answer).every((s,i)=>equals(a.blank[i],s,r));
 if(k==='group')yes=a.group.items.every((v,i)=>{let expected=v.labels.map(c=>a.group.categories.indexOf(c)),chosen=a.groupChosen[i]||[];return expected.length===chosen.length&&expected.every(n=>chosen.includes(n));});
 if(k==='single'||k==='multi'||k==='selectparts')yes=x.correct.length===a.chosen.length&&x.correct.every(i=>a.chosen.includes(i));
 if(k==='edit')yes=a.parts.every((p,i)=>p.literal||equals(a.edits[i],p.correct,r));
 if(k==='match')yes=a.list.every((_,i)=>a.pairs[i]===i);
 if(k==='route'){let path=pathCoords(x.path);yes=path.length===a.route.length&&path.every((p,i)=>p[0]===a.route[i][0]&&p[1]===a.route[i][1]);}
 if(k==='search'||k==='many'){
  let word=a.route.map(p=>a.grid[p[0]][p[1]]).join('').toUpperCase(),rev=[...word].reverse().join(''),target=a.targets.find(w=>w===word||(k==='search'&&w===rev));if(target&&a.found.includes(target)){a.feedback='Это слово уже найдено';a.route=[];render();return;}
  if(target){a.found.push(target);a.foundCells.push(...a.route);a.route=[];a.feedback='Найдено: '+target;beep(true);if(a.found.length>=(k==='many'?+x.goal:a.targets.length))submit(true);else render();return;}
  a.route=[];submit(false);return;
 }
 submit(yes);
 }
 function reset(screen){g.speechSynthesis?.cancel();if(interval)clearInterval(interval);interval=null;state={screen,i:0,lives:clamp(r.lives,0,99,3),score:0,errors:0,seconds:clamp(r.seconds,0,86400,0),hints:clamp(r.hints,0,99,3),correct:0,log:[],feedback:null,answer:null};render();}
 function onClick(e){let btn=e.target.closest('[data-g]');if(!btn||!root.contains(btn)||btn.disabled)return;let act=btn.dataset.g,i=+btn.dataset.i,a=state.answer,x=q();
 if(act==='start'||act==='restart'){reset('question');return;}if(act==='home'){reset(d.showStart?'start':'question');return;}if(act==='review'){state.finalScreen=state.screen;state.screen='review';render();return;}if(act==='backFinal'){state.screen=state.finalScreen||'win';render();return;}if(act==='advance'){advance();return;}if(state.feedback||!a)return;
 if(act==='speak'){try{if(!g.speechSynthesis)throw Error();g.speechSynthesis.cancel();let utterance=new SpeechSynthesisUtterance(x.spoken);utterance.lang=/[а-яё]/i.test(x.spoken)?'ru-RU':'en-US';utterance.rate=.92;utterance.onerror=()=>{a.feedback='Для этого браузера загрузите аудиофайл в редакторе.';render();};g.speechSynthesis.speak(utterance);}catch{a.feedback='Для этого браузера загрузите аудиофайл в редакторе.';render();}return;}
 if(act==='group'){let j=+btn.dataset.j,chosen=a.groupChosen[i]||[];a.groupChosen[i]=chosen.includes(j)?chosen.filter(v=>v!==j):[...chosen,j];}
 if(act==='pick'&&!a.chosen.includes(i))a.chosen.push(i);
 if(act==='unpick')a.chosen.splice(i,1);
 if(act==='option'){if(a.kind==='single')a.chosen=[i];else a.chosen=a.chosen.includes(i)?a.chosen.filter(n=>n!==i):[...a.chosen,i];}
 if(act==='edit'){a.editIndex=i;render();root.querySelector('[data-edit-input]')?.focus();return;}
 if(act==='editPunct'){a.editIndex=i;render();return;}
 if(act==='punctOption'&&a.punct&&a.editIndex!==undefined){a.edits[a.editIndex]=btn.dataset.letter;delete a.editIndex;}
 if(act==='applyEdit'){a.edits[a.editIndex]=root.querySelector('[data-edit-input]').value;delete a.editIndex;}
 if(act==='cancelEdit')delete a.editIndex;
 if(act==='matchLeft')a.matchLeft=i;
 if(act==='matchRight'&&a.matchLeft!==undefined){a.pairs[a.matchLeft]=i;delete a.matchLeft;}
 if(act==='unmatch')delete a.pairs[i];
 if(act==='cell'){let p=[+btn.dataset.r,+btn.dataset.c],last=a.route.at(-1),idx=a.route.findIndex(z=>z[0]===p[0]&&z[1]===p[1]);if(idx>=0){a.route=a.route.slice(0,idx);a.feedback='';}else if(!last||adjacent(last,p,+x.directions)){if(x.type==='wordsearch'&&a.route.length>1){let f=a.route[0],s=a.route[1];if(p[0]-last[0]!==s[0]-f[0]||p[1]-last[1]!==s[1]-f[1]){a.feedback='Для филворда выбирай буквы по прямой.';render();return;}}a.route.push(p);a.feedback='';}else a.feedback='Выбери соседнюю клетку.';}
 if(act==='hint'&&state.hints>0){state.hints--;if(a.kind==='guess')a.reveal=Math.min(split(x.answer)[0].length,a.reveal+1);a.feedback=x.hint||('Подсказка: '+(a.kind==='search'?'Начни со слова «'+a.targets.find(w=>!a.found.includes(w))+'».':a.kind==='guess'||a.kind==='tile'||a.kind==='input'?'Первая буква: '+x.answer[0]:a.kind==='edit'?'В тексте '+a.parts.filter(p=>p.target&&p.correct!==p.original).length+' исправлений.':a.kind==='route'?'Начни с клетки '+pathCoords(x.path)[0].map(n=>n+1).join(', ')+'.':solution(x)));}
 if(act==='key'){let ch=btn.dataset.letter;if(a.kind==='blank'){let i=a.focusBlank||0;if(ch==='⌫'){a.blank[i]='';}else{a.blank[i]=(a.blank[i]||'')+ch;a.focusBlank=Math.min(a.blank.length-1,i+1);}}else a.value=ch==='⌫'?a.value.slice(0,-1):a.value+ch;}
 if(act==='clear'){if(['search','many','route'].includes(a.kind)){a.route=[];a.feedback='';}else initialize();render();return;}
 if(act==='check'){if(a.editIndex!==undefined){if(!a.punct)a.edits[a.editIndex]=root.querySelector('[data-edit-input]').value;delete a.editIndex;}testAnswer();return;}
 render();
 }
 root.addEventListener('click',onClick);root.addEventListener('input',e=>{let a=state.answer;if(!a)return;if(e.target.matches('[data-answer]'))a.value=e.target.value;if(e.target.matches('[data-blank]'))a.blank[+e.target.dataset.blank]=e.target.value;});
 root.addEventListener('focusin',e=>{if(state.answer&&e.target.matches('[data-blank]'))state.answer.focusBlank=+e.target.dataset.blank;});
 root.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.matches('[data-answer],[data-blank]')){e.preventDefault();testAnswer();}if(e.key==='Enter'&&e.target.matches('[data-edit-input]')){e.preventDefault();root.querySelector('[data-g="applyEdit"]')?.click();}});
 root.addEventListener('dragstart',e=>{let el=e.target.closest('[data-tile]');if(el)e.dataTransfer.setData('text/plain',el.dataset.tile);});
 root.addEventListener('dragover',e=>{if(e.target.closest('.g-tile-answer,.g-pool'))e.preventDefault();});
 root.addEventListener('drop',e=>{let a=state.answer,t=e.target.closest('.g-tile-answer,.g-pool');if(!t||!a?.source)return;e.preventDefault();let id=+e.dataTransfer.getData('text/plain');if(!a.source.some(x=>x.id===id))return;a.chosen=a.chosen.filter(n=>n!==id);if(t.classList.contains('g-tile-answer')){let pos=e.target.closest('[data-g="unpick"]');let dest=pos?Math.min(a.chosen.length,+pos.dataset.i):a.chosen.length;a.chosen.splice(dest,0,id);}render();});
 const mathObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>fitMathCells(root)):null;if(mathObserver)mathObserver.observe(root);render();return {destroy(){dead=true;g.speechSynthesis?.cancel();mathObserver?.disconnect();clearInterval(interval);root.remove();},state:()=>clone(state)};
}
g.Slovesnik={clone,uid,esc,split,norm,clamp,modes,types,baseRules,baseDesign,themes,question,demo,normalize,getItems,rich,math,media,validate,buildGrid,parseGrid,pathCoords,pairs,groups,edits,punctuationParts,equals,shuffled,fitMathCells,fitExport,mountGame};
})(typeof window==='undefined'?globalThis:window);
