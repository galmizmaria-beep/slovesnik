(function(){
'use strict';
const S=window.Slovesnik,$=s=>document.querySelector(s),E=S.esc,modeKeys=Object.keys(S.modes),contentModes=modeKeys.filter(k=>k!=='mix'),KEY='slovesnik.project.v1';
let nativeMixEdit=false;
let p=S.demo(),active=p.active,section='tasks',selected={},view='question',testing=false,phone=false,game=null,undo=[],redo=[],saveJob,previewJob,toastJob,db=null,editSnapshot=null,lightExport=null;
const nav=[['project','◇ Проект'],['tasks','✎ Задания'],['rules','⚑ Правила'],['design','◉ Дизайн'],['screens','▣ Экраны'],['export','↗ Экспорт'],['chapters','☷ Оглавление']];
const name=()=>p.name,bank=()=>p.banks[active],items=()=>S.getItems(p,active);
const current=()=>bank().items.find(q=>q.id===selected[active])||bank().items[0],formatSize=n=>n<1024?n+' Б':n<1024*1024?(n/1024).toFixed(1)+' КБ':(n/1024/1024).toFixed(2)+' МБ';
const titleNames={mint:'Шалфей',ink:'Ночь',peach:'Персик',violet:'Лаванда',sky:'Небо'};
function toast(s){let t=$('#toast');t.hidden=false;t.textContent=s;clearTimeout(toastJob);toastJob=setTimeout(()=>t.hidden=true,4500);}
function capture(){let str=JSON.stringify(p);if(!undo.length||undo.at(-1)!==str){undo.push(str);if(undo.length>24)undo.shift();}redo=[];updateButtons();}
function updateButtons(){$('#undo').disabled=!undo.length;$('#redo').disabled=!redo.length;}
function change(fn,{render=true}={}){capture();fn();p.active=active;reconcileManualChapters();lightExport=null;if(render)renderAll();scheduleSave();schedulePreview();}
function scheduleSave(){clearTimeout(saveJob);$('#saveState').textContent='● Сохраняю…';saveJob=setTimeout(saveDraft,250);}
function openDB(){return new Promise(resolve=>{try{let req=indexedDB.open('SlovesnikDraft',1);req.onupgradeneeded=()=>req.result.createObjectStore('projects');req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>resolve(null);}catch{resolve(null);}});}
async function saveDraft(){let data=JSON.stringify(p),success=false;if(db){try{await new Promise((ok,no)=>{let tx=db.transaction('projects','readwrite');tx.objectStore('projects').put(data,KEY);tx.oncomplete=ok;tx.onerror=no;});success=true;}catch{}}if(!success)try{localStorage.setItem(KEY,data);success=true;}catch{}$('#saveState').textContent=success?'● Черновик сохранён':'⚠ Сохраните проект файлом';}
async function loadDraft(){await openDB();let data=null;if(db){try{data=await new Promise(resolve=>{let q=db.transaction('projects').objectStore('projects').get(KEY);q.onsuccess=()=>resolve(q.result);q.onerror=()=>resolve(null)});}catch{}}if(!data)try{data=localStorage.getItem(KEY)}catch{}if(data)try{p=S.normalize(JSON.parse(data));active=p.active;toast('Черновик восстановлен');}catch{}renderAll();schedulePreview();}
function updateMode(){nativeMixEdit=false;p.active=active;testing=false;view=section==='chapters'?'toc':'question';lightExport=null;renderAll();scheduleSave();schedulePreview();}
function renderModes(){$('#modeStrip').innerHTML=modeKeys.map(k=>'<button class="mode-card '+(k===active?'active':'')+'" data-mode="'+k+'"><span class="mode-icon">'+S.modes[k].icon+'</span><span><strong>'+S.modes[k].title+'</strong><small>'+S.modes[k].desc+' · '+S.getItems(p,k).length+'</small></span></button>').join('');}
function renderNav(){$('#nav').innerHTML=nav.map(([k,t])=>'<button data-section="'+k+'" class="'+(section===k?'active':'')+'">'+t+'</button>').join('');$('#paneTitle').textContent=S.modes[active].title;$('#paneDesc').textContent=active==='mix'?'Объедините любые механики в единую игру':S.modes[active].desc;}
function field(label,key,value,kind='text',scope='q',opt={}){let attr='data-scope="'+scope+'" data-key="'+key+'"',help=opt.help?'<span class="subtle">'+E(opt.help)+'</span>':'',ph=opt.placeholder?' placeholder="'+E(opt.placeholder)+'"':'',extra=opt.min!==undefined?' min="'+opt.min+'" max="'+opt.max+'" step="'+(opt.step||1)+'"':'';
 if(kind==='textarea')return '<div class="field"><label>'+E(label)+'</label><textarea '+attr+ph+'>'+E(value??'')+'</textarea>'+help+'</div>';
 if(kind==='select')return '<div class="field"><label>'+E(label)+'</label><select '+attr+'>'+opt.options.map(x=>'<option value="'+E(x[0])+'" '+(String(x[0])===String(value)?'selected':'')+'>'+E(x[1])+'</option>').join('')+'</select>'+help+'</div>';
 if(kind==='switch')return '<label class="switch">'+E(label)+'<input type="checkbox" '+attr+(value?' checked':'')+'></label>';
 return '<div class="field"><label>'+E(label)+(kind==='range'?' <span class="counter" data-range-for="'+key+'">'+E(value)+'</span>':'')+'</label><input type="'+kind+'" '+attr+' value="'+E(value??'')+'"'+extra+ph+(opt.disabled?' disabled':'')+'>'+help+'</div>';
}
const qfield=(label,key,q,kind,opt)=>field(label,key,q[key],kind,'q',opt),dfield=(label,key,b,kind,opt)=>field(label,key,b.design[key],kind,'design',opt),rfield=(label,key,b,kind,opt)=>field(label,key,b.rules[key],kind,'rules',opt);
function group(title,body){return '<div class="group"><h4>'+title+'</h4>'+body+'</div>'}
function upload(label,key,value,scope,type='image'){let ok=S.media(value,type),size=value?formatSize(Math.round(value.length*.75)):'';return '<div class="file-row">'+(ok&&type==='image'?'<img src="'+ok+'" alt="">':'<span class="mode-icon" style="width:35px;height:35px;min-width:35px;font-size:16px">'+(type==='audio'?'♫':'▧')+'</span>')+'<span class="file-info"><b>'+E(label)+'</b><br>'+ (value?size:'Не загружено')+'</span><label class="btn mini">Загрузить<input class="upload-input" type="file" accept="'+(type==='audio'?'audio/*':'image/png,image/jpeg,image/webp,image/gif,image/avif')+'" data-upload="'+key+'" data-scope="'+scope+'"></label>'+(value?'<button class="btn mini danger" data-action="removeAsset" data-key="'+key+'" data-scope="'+scope+'" title="Удалить">×</button>':'')+'</div>';}
const typeHelp={group:'Создайте группы через |. Каждый элемент — с новой строки: элемент=>Группа 1|Группа 2. Ученик выбирает одну или несколько групп для каждой карточки.',selectparts:'Введите слова, фразы или предложения отдельными вариантами, отметьте верные. В игре все фрагменты выглядят одинаково до выбора.',tile:'Нажимайте на перемешанные карточки или перетаскивайте их. Слоги и фрагменты вводите в правильном порядке через знак |.',guess:'Ученик видит число букв и вводит слово. Можно добавить подсказку или изображение.',blank:'Впишите слово с пропусками, один символ _ на каждое поле. Правильные фрагменты разделите знаком |.',single:'Отметьте один верный вариант ответа.',multi:'Отметьте все верные варианты ответа.',order:'Введите элементы в правильном порядке через |. В игре они перемешаются.',input:'Несколько допустимых ответов можно разделять знаком |.',match:'Введите пары по одной на строку: левый=>правый.',edit:'Выделяйте исправляемые участки так: [[ошибка=>правильный вариант]]. Для вставки: [[∅=>,]], для удаления: [[,=>∅]]. В игре ученик кликает по тексту и исправляет его.',search:'Введите слова через |. Автоматическое размещение или собственная сетка. Для филворда выбирайте клетки по прямой, для змейки — с поворотами.',many:'Введите список допустимых слов и минимальное число для победы. Игрок соединяет соседние буквы.',route:'Создайте сетку: строки разделяйте переносом строки, клетки — |. Нажмите на клетки схемы в правильной последовательности, чтобы настроить маршрут.'};
function typeOptions(mode){return Object.entries(S.types).filter(([k,v])=>mode==='mix'||v[1]===mode||v[1]==='any').map(([k,v])=>[k,v[0]]);}
function renderTasks(){if(active==='mix'&&!nativeMixEdit)return renderMix();let b=bank(),q=current();if(q)selected[active]=q.id;
 let list=(active==='mix'?'<button class="btn mini" data-action="mixRoute">← Маршрут игры</button>':'')+'<div class="section-heading"><h3>Задания</h3><span class="status-pill">'+b.items.length+' шт.</span></div><div class="row"><button class="btn primary mini" data-action="addTask">＋ Добавить</button><button class="btn mini" data-action="bulk">Списком</button>'+(q?'<button class="btn mini" data-action="duplicate">Копия</button>':'')+'</div><div class="question-list">'+b.items.map((q,i)=>'<div class="question-card '+(q.id===selected[active]?'sel':'')+'"><span class="q-num">'+(i+1).toString().padStart(2,'0')+'</span><button class="q-select" data-question="'+q.id+'"><b>'+E(q.title)+'</b><small>'+E(S.types[q.type][0])+(S.validate(q).length?' · ⚠':'')+'</small></button><button class="mini-icon" data-action="moveTask" data-id="'+q.id+'" data-dir="-1" '+(i===0?'disabled':'')+' title="Вверх">↑</button><button class="mini-icon" data-action="moveTask" data-id="'+q.id+'" data-dir="1" '+(i===b.items.length-1?'disabled':'')+' title="Вниз">↓</button></div>').join('')+'</div>';
 if(!q)return list+'<div class="empty">Добавьте первое задание.</div>';
 let kind=S.types[q.type][2],f=qfield('Название задания','title',q)+qfield('Тип задания','type',q,'select',{options:typeOptions(active)})+qfield('Условие','prompt',q,'textarea',{help:'Формулы: $\\frac{1}{2}$, $x^2$, $\\sqrt{9}$. Математика отображается сразу.'})+'<div class="type-info">'+E(typeHelp[kind]||'')+'</div>';
 if(['text','transform','phrase','semantic','mix'].includes(active))f+=qfield('Текст для чтения / контекст (необязательно)','passage',q,'textarea');
 if(kind==='group')f+=qfield('Названия групп через |','categories',q,'textarea',{placeholder:'Существительное|Глагол'})+qfield('Карточки и группы','groupItems',q,'textarea',{help:'Например: река=>Существительное. Для нескольких групп: учитель=>Существительное|Одушевлённое. Каждая карточка на отдельной строке.'});
 if(['tile','guess','input'].includes(kind))f+=qfield('Правильный ответ','answer',q,'text',{help:kind==='input'||kind==='guess'?'Варианты ответа разделите |.':'Одно слово (буквы перемешаются автоматически).'});
 if(kind==='tile')f+=qfield('Фрагменты / слоги (необязательно)','tokens',q,'text',{placeholder:'МО|ЛО|КО'});
 if(kind==='blank')f+=qfield(['textRestore','listenCloze'].includes(q.type)?'Текст с пропусками (_)':'Шаблон с пропусками','blank',q,'text',{placeholder:'м_л_ко'})+qfield('Ответы по порядку, через |','answer',q,'text');
 if(kind==='order')f+=qfield('Элементы в правильном порядке','tokens',q,'textarea',{placeholder:'Первое|Второе|Третье'});
 if(kind==='match')f+=qfield('Пары: левый=>правый','pairs',q,'textarea');
 if(kind==='single'||kind==='multi'||kind==='selectparts'){
  f+='<div class="field-label">'+(kind==='selectparts'?'Фрагменты текста · отметьте правильные':'Варианты ответа · отметьте правильные')+'</div>'+q.options.map((o,i)=>'<div class="option-edit"><input type="'+(kind==='single'?'radio':'checkbox')+'" name="correct-option" data-correct="'+i+'" '+(q.correct.includes(i)?'checked':'')+' aria-label="Правильный вариант '+(i+1)+'"><input type="text" data-option="'+i+'" value="'+E(o)+'" placeholder="Вариант '+(i+1)+'"><button class="btn mini danger" data-action="removeOption" data-i="'+i+'" '+(q.options.length<=2?'disabled':'')+'>×</button></div>'+(kind==='selectparts'?'':'<div class="option-media-row">'+(S.media(q.optionImages?.[i])?'<img src="'+S.media(q.optionImages[i])+'" alt=""><button class="btn mini danger" data-action="removeOptionImage" data-i="'+i+'">Удалить фото</button>':'')+'<label class="btn mini">▧ Картинка<input class="upload-input" type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-option-upload="'+i+'"></label></div>')).join('')+'<button class="btn mini" data-action="addOption">＋ Вариант</button>';
 }
 if(kind==='edit'){f+=(['punct','remove'].includes(q.type)?'<div class="type-info">В игре все слова выглядят одинаково. Никаких подсказок в местах пропущенных знаков: ученик выбирает слово и знак самостоятельно.</div>':'');f+=qfield('Текст с разметкой исправлений','text',q,'textarea',{help:'Пример: Я знаю[[∅=>,]] что ты придёшь.'})+'<div class="row"><button class="btn mini" data-action="insertMark" data-mark="[[ошибка=>ответ]]">Исправление</button><button class="btn mini" data-action="insertMark" data-mark="[[∅=>,]]">Вставить знак</button><button class="btn mini" data-action="insertMark" data-mark="[[,=>∅]]">Удаление</button></div>';}
 if(['search','many','route'].includes(kind)){
  if(kind!=='route')f+=qfield('Слова (через |)','words',q,'textarea')+qfield('Размер автоматической сетки','size',q,'number',{min:3,max:14});if(kind==='many')f+=qfield('Сколько слов найти','goal',q,'number',{min:1,max:50});f+=qfield('Направления','directions',q,'select',{options:[[4,'Только стороны'],[8,'Стороны и диагонали']]})+qfield(kind==='route'?'Сетка (строки и |)':'Своя сетка (пусто — автоматически)','grid',q,'textarea',{help:'Например: А|Б|В на первой строке, Д|Е|Ж на второй.'});
  if(kind==='route')f+=qfield('Маршрут: строка, столбец через ;','path',q,'textarea')+'<div class="row"><button class="btn mini" data-action="clearPath">Очистить маршрут</button><span class="subtle">Кликайте по соседним клеткам</span></div><div id="gridEdit"></div>'+qfield('Итоговое послание (необязательно)','completion',q)+(q.type==='mathpath'?group('Размер математических клеток',qfield('Ширина клетки, px','mathCellWidth',q,'range',{min:90,max:320})+qfield('Высота клетки, px','mathCellHeight',q,'range',{min:48,max:180})+qfield('Размер формул, px','mathFont',q,'range',{min:12,max:48})+'<p>Формулы автоматически уменьшаются, если не помещаются; сетка адаптируется к экрану.</p>'):'');
  else f+='<button class="btn mini" data-action="regrid">Перемешать сетку</button><div id="gridEdit"></div>';
 }
 f+=qfield('Подсказка','hint',q,'textarea')+qfield('Пояснение к ответу','explanation',q,'textarea')+qfield('Баллы за это задание (0 — общие)','points',q,'number',{min:0,max:10000})+upload('Иллюстрация к заданию','image',q.image,'q')+upload('Аудиозадание','audio',q.audio,'q','audio')+((active==='listen'||S.types[q.type][1]==='listen')?qfield('Текст для синтеза речи (если нет аудиофайла)','spoken',q,'textarea',{help:'Загруженное аудио имеет приоритет. Если нужен другой текст, удалите старую запись или загрузите новую. Синтез зависит от голосов браузера.'}):'')+'<div id="qValidation"></div><button class="btn danger" data-action="deleteTask">Удалить это задание</button>';
 return list+group('Настройка задания',f);
}
function renderMix(){let all=modeKeys.flatMap(k=>p.banks[k].items.map(q=>({q,k}))),byId=new Map(all.map(el=>[el.q.id,el])),seq=bank().sequence||[];return '<button class="btn mini" data-action="mixNative">Собственные задания «Микса» ('+bank().items.length+')</button><div class="type-info">Создайте задания в любом из семи разделов, затем добавьте их сюда в любом порядке. Настройки дизайна и правил «Микса» независимы. Во вкладке «Задание» можно пройти весь маршрут по порядку. После ответа нажмите «Следующее задание»; для проверки с таймером запустите «Тестировать».</div><div class="section-heading"><h3>Маршрут игры</h3><span class="status-pill">'+seq.length+'</span></div><div class="field"><label>Добавить готовое задание</label><select id="mixSelect">'+all.map(({q,k})=>'<option value="'+q.id+'">'+E(S.modes[k].short+' · '+q.title)+'</option>').join('')+'</select></div><div class="row"><button class="btn primary mini" data-action="addMix" '+(!all.length?'disabled':'')+'>＋ В маршрут</button><button class="btn mini" data-action="allMix">Все задания</button><button class="btn mini danger" data-action="clearMix">Очистить</button></div><div style="margin-top:8px">'+seq.map((id,i)=>{let el=byId.get(id);return el?'<div class="mixed-item"><span class="q-num">'+(i+1)+'</span><strong>'+E(el.q.title)+'<br><span class="subtle">'+E(S.modes[el.k].short+' · '+S.types[el.q.type][0])+'</span></strong><button data-action="mixMove" data-i="'+i+'" data-dir="-1" title="Вверх" '+(i===0?'disabled':'')+'>↑</button><button data-action="mixMove" data-i="'+i+'" data-dir="1" title="Вниз" '+(i===seq.length-1?'disabled':'')+'>↓</button><button data-action="mixRemove" data-i="'+i+'" title="Убрать">×</button></div>':''}).join('')+'</div>'+(!seq.length?'<p class="empty">Маршрут пока пуст.</p>':'');}
function renderProject(){let total=modeKeys.reduce((sum,k)=>sum+p.banks[k].items.length,0);return group('Проект',field('Название проекта','name',p.name,'text','project')+'<div class="twocol"><span class="status-pill">'+total+' заданий</span><span class="status-pill">'+modeKeys.length+' режимов</span></div><p>Один проект хранит все режимы. При экспорте используется выбранный сейчас режим; «Микс» объединяет задания разных режимов.</p>'+(p.archiveField?'<p class="note">Прежний раздел «Поле слов» сохранён в архиве проекта и не участвует в игре.</p>':''))+group('Работа с проектом','<div class="row"><button class="btn mini" data-action="blankProject">Новый пустой</button><button class="btn mini" data-action="resetDemo">Заводские настройки</button></div><p>Новый проект или сброс заменяет черновик. Предварительно сохраните текущий файл.</p>')+group('Математический язык','<p>В любом тексте, вариантах, карточках и клетках можно писать формулы в delimiters $...$ или \\( ... \\). Поддерживаются дроби, степени, индексы, корни, греческие буквы, знаки сравнения и системы. Галочка «Числовая проверка» учитывает дроби и десятичные числа.</p><div style="font-size:20px;text-align:center">'+S.rich('$\\frac{a}{b}+x^2\\leq \\sqrt{9}$')+'</div>');}
function renderRules(){let b=bank();return group('Язык игры',rfield('Язык интерфейса игры','language',b,'select',{options:Object.entries(S.gameLanguages),help:'Переводит только интерфейс игры. Авторский текст заданий, ответов и собственные надписи не меняются. Настраивается отдельно для каждого режима.'}))+group('Сложность',rfield('Количество жизней (0 — без ограничения)','lives',b,'number',{min:0,max:99})+rfield('Время игры в секундах (0 — без таймера)','seconds',b,'number',{min:0,max:86400})+rfield('Баллы за верный ответ','points',b,'number',{min:0,max:10000})+rfield('Количество подсказок','hints',b,'number',{min:0,max:99})+rfield('После неверного ответа','wrong',b,'select',{options:[['retry','Повторить задание'],['skip','Перейти к следующему']]})+rfield('Процент верных ответов для победы','winAt',b,'number',{min:0,max:100})+rfield('Перемешать задания','shuffle',b,'switch'))+group('Проверка и обратная связь',rfield('Учитывать регистр букв','caseSensitive',b,'switch')+rfield('Считать Е и Ё равнозначными','foldYo',b,'switch')+rfield('Числовая проверка','numeric',b,'switch')+rfield('Допустимая погрешность','tolerance',b,'number',{min:0,max:100000,step:0.0001})+rfield('Показывать пояснения','showExplanation',b,'switch')+rfield('Окно обратной связи после ответа','feedback',b,'switch')+rfield('Экранная клавиатура для ввода','keyboard',b,'switch')+rfield('Звуковые эффекты','sound',b,'switch'));}
function renderExtraHeroes(d){let list=d.extraHeroes||[];return '<p>Загрузите одного или несколько PNG / GIF. Каждый герой имеет собственную позицию, размер и видимость. Перетаскивайте зелёные рамки на игровом слайде.</p><label class="btn primary mini">＋ Добавить героев<input type="file" class="upload-input" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" data-extra-upload multiple></label>'+list.map((h,i)=>{let scope='extra:'+h.id,f=(label,key,kind,opt)=>field(label,key,h[key],kind,scope,opt);return '<div class="extra-hero-card"><div class="row"><strong>'+E(h.name||('Герой '+(i+2)))+'</strong><button class="btn mini danger" data-action="deleteExtraHero" data-id="'+E(h.id)+'">Удалить героя</button></div>'+upload('Изображение','image',h.image,scope)+f('Название','name')+f('Показывать','visible','switch')+f('Положение X, %','x','range',{min:0,max:100,step:.1})+f('Положение Y, %','y','range',{min:0,max:100,step:.1})+f('Ширина, %','width','range',{min:5,max:100,step:.1})+f('Высота, %','height','range',{min:5,max:100,step:.1})+'</div>';}).join('');}
function renderDesign(){let b=bank(),d=b.design;return group('Готовые стили','<div class="theme-grid">'+Object.entries(S.themes).map(([k,v])=>'<button class="theme '+(d.theme===k?'active':'')+'" data-theme="'+k+'"><span class="swatches">'+v.slice(0,4).map(c=>'<i style="background:'+c+'"></i>').join('')+'</span>'+titleNames[k]+'</button>').join('')+'</div><p>Смена стиля не удаляет задания, героев и загруженные изображения.</p>')+group('Цвета и типографика','<div class="twocol">'+[['Фон','bg'],['Плашки','panel'],['Текст','text'],['Кнопки','accent'],['Текст кнопок','buttonText'],['Клетки','cell'],['Выделение','selected'],['Верно','correct'],['Ошибка','wrong']].map(([l,k])=>dfield(l,k,b,'color')).join('')+'</div>'+dfield('Шрифт','font',b,'select',{options:[['Arial','Arial'],['Georgia','Georgia'],['Trebuchet MS','Trebuchet MS'],['Verdana','Verdana'],['Tahoma','Tahoma'],['Times New Roman','Times New Roman'],['Courier New','Courier New'],['Comic Sans MS','Comic Sans MS'],['system-ui','Системный']]})+dfield('Размер текста','fontSize',b,'range',{min:15,max:40})+dfield('Размер игровых кнопок, %','buttonScale',b,'range',{min:50,max:200,step:5})+dfield('Размер вариантов ответа и карточек, %','answerScale',b,'range',{min:50,max:200,step:5})+dfield('Размер названия в ходе игры, %','gameTitleScale',b,'range',{min:50,max:200,step:5})+dfield('Показывать прогресс','showProgress',b,'switch'))+group('Фон и герой',upload('Фон игры','background',d.background,'design')+dfield('Показывать основного героя','showHero',b,'switch')+dfield('Размер боковой области, %','heroSize',b,'range',{min:8,max:35})+dfield('Символ героя','hero',b)+upload('Основной персонаж (PNG / GIF)','heroImage',d.heroImage,'design')+dfield('Свободное расположение героя и реплики','heroFreeLayout',b,'switch')+'<p>В режиме редактора перетащите героя или реплику за зелёную пунктирную рамку. Потяните угол рамки, чтобы изменить размер. Положение и размер также можно задать вручную. Настройки сохраняются отдельно для выбранного режима. Рамки в игру не попадают.</p>'+dfield('Положение героя X, %','heroX',b,'range',{min:0,max:100,step:.1})+dfield('Положение героя Y, %','heroY',b,'range',{min:0,max:100,step:.1})+dfield('Размер героя, %','heroFreeSize',b,'range',{min:5,max:100,step:.1}))+group('Дополнительные герои',renderExtraHeroes(d))+group('Реплика героя',field('Показывать реплику','showBubble',d.showBubble==null?!!d.showHero:!!d.showBubble,'switch','design')+dfield('Положение реплики X, %','bubbleX',b,'range',{min:0,max:100,step:.1})+dfield('Положение реплики Y, %','bubbleY',b,'range',{min:0,max:100,step:.1})+dfield('Ширина реплики, %','bubbleWidth',b,'range',{min:8,max:100,step:.1})+dfield('Высота реплики, %','bubbleHeight',b,'range',{min:4,max:100,step:.1})+dfield('Шрифт реплики','bubbleFont',b,'select',{options:[['','Шрифт игры'],['Arial','Arial'],['Georgia','Georgia'],['Trebuchet MS','Trebuchet MS'],['Verdana','Verdana'],['Tahoma','Tahoma'],['Times New Roman','Times New Roman'],['Courier New','Courier New'],['Comic Sans MS','Comic Sans MS'],['system-ui','Системный']]})+dfield('Размер текста реплики, px (0 — авто)','bubbleFontSize',b,'range',{min:0,max:48})+'<div class="twocol">'+field('Цвет текста','bubbleTextColor',d.bubbleTextColor||d.text,'color','design')+field('Цвет фона','bubbleBgColor',d.bubbleBgColor||d.panel,'color','design')+'</div>'+dfield('Непрозрачность фона реплики, %','bubbleOpacity',b,'range',{min:0,max:100})+dfield('Обычная реплика (пусто — по умолчанию)','bubbleIdle',b,'textarea')+dfield('При правильном ответе','bubbleCorrect',b,'textarea')+dfield('При неверном ответе','bubbleWrong',b,'textarea')+dfield('Вступление к подсказке','bubbleHint',b,'textarea'));}
function renderScreens(){let b=bank(),d=b.design;return group('Титульный экран',dfield('Использовать титульный экран','showStart',b,'switch')+dfield('Показывать текст заголовка','showTitle',b,'switch')+dfield('Показывать описание','showDescription',b,'switch')+dfield('Плашка титульника','startCard',b,'switch')+dfield('Положение кнопки по X, %','playX',b,'range',{min:5,max:95,disabled:d.startCard,help:'Для свободного размещения выключите плашку титульника.'})+dfield('Положение кнопки по Y, %','playY',b,'range',{min:5,max:95,disabled:d.startCard})+dfield('Ширина кнопки «Играть», %','playScale',b,'range',{min:10,max:75})+dfield('Размер текста кнопки «Играть», %','playTextScale',b,'range',{min:50,max:200,step:5})+dfield('Название игры','startTitle',b)+dfield('Размер заголовка, %','startTitleScale',b,'range',{min:50,max:200,step:5})+dfield('Правила игры / описание','instructions',b,'textarea')+dfield('Надпись на кнопке','playText',b)+upload('Фон титульного листа','titleBackground',d.titleBackground,'design')+upload('Иллюстрация на титульнике','titleImage',d.titleImage,'design')+upload('Своя кнопка «Играть»','titleButton',d.titleButton,'design'))+group('Победа',dfield('Заголовок','winTitle',b)+dfield('Размер заголовка победы, %','winTitleScale',b,'range',{min:50,max:200,step:5})+dfield('Размер кнопок победы, %','winButtonScale',b,'range',{min:50,max:200,step:5})+dfield('Текст','winText',b,'textarea')+upload('Изображение победы','winImage',d.winImage,'design'))+group('Поражение',dfield('Заголовок','loseTitle',b)+dfield('Размер заголовка поражения, %','loseTitleScale',b,'range',{min:50,max:200,step:5})+dfield('Размер кнопок поражения, %','loseButtonScale',b,'range',{min:50,max:200,step:5})+dfield('Текст','loseText',b,'textarea')+upload('Изображение поражения','loseImage',d.loseImage,'design'));}
// Chapter authoring keeps chapter assignments distinct by occurrence, not by task ID.
const tocExpanded=Object.create(null),tocFilters=Object.create(null),tocTargets=Object.create(null),tocChecks=Object.create(null);
const tocCheckSet=()=>tocChecks[active]||(tocChecks[active]=new Set());
const tocOccurrence=(ci,ti)=>ci+':'+ti;
function tocRoute(mode=active){return S.getItems(p,mode).map(q=>String(q.id));}
function tocTaskMap(mode=active){let map=new Map();for(let key of modeKeys){if(mode!=='mix'&&key!==mode)continue;for(let q of p.banks[key].items)map.set(String(q.id),{q,key});}return map;}
function tocAutoEntries(mode=active,cfg=S.chapterConfig(p,mode)){
 const tmp={...p,banks:{...p.banks,[mode]:{...p.banks[mode],chapters:{...cfg,mode:'auto',entries:[]}}}};
 return S.buildChapters(tmp,mode,true).map((e,i)=>({id:String(e.id||('auto-'+i)),title:String(e.title||('Раздел '+(i+1))),items:Array.isArray(e.items)?e.items.slice():[]}));
}
function tocManualEntries(mode=active,cfg=S.chapterConfig(p,mode)){
 const route=tocRoute(mode),remaining=new Map();
 for(let id of route)remaining.set(id,(remaining.get(id)||0)+1);
 const usedIds=new Set(),entries=[];
 for(let [i,e] of (Array.isArray(cfg.entries)?cfg.entries:[]).entries()){
   let id=String(e.id||('chapter-'+i));while(usedIds.has(id))id+='-copy';usedIds.add(id);
   let list=[];for(let raw of Array.isArray(e.items)?e.items:[]){let qid=String(raw),n=remaining.get(qid)||0;if(n>0){list.push(qid);remaining.set(qid,n-1);}}
   entries.push({id,title:String(e.title||('Раздел '+(i+1))),items:list});
 }
 if(!entries.length){let auto=tocAutoEntries(mode,cfg);if(auto.length)return auto;entries.push({id:'chapter-first',title:'Раздел 1',items:[]});}
 for(let id of route){let n=remaining.get(id)||0;if(n>0){entries.at(-1).items.push(id);remaining.set(id,n-1);}}
 return entries;
}
function reconcileManualChapters(){for(let mode of modeKeys){let raw=p.banks[mode]?.chapters;if(raw?.mode==='manual'){
   const cfg=S.chapterConfig(p,mode);
   // Preserve deliberately empty authored chapters if the effective game does not display them.
   const entries=tocManualEntries(mode,{...cfg,entries:Array.isArray(raw.entries)?raw.entries:cfg.entries});
   p.banks[mode].chapters={mode:'manual',threshold:cfg.threshold,entries};
 }}}
function tocManualConfig(){
 const cfg=S.chapterConfig(p,active),raw=bank().chapters;return {...cfg,entries:tocManualEntries(active,{...cfg,entries:raw?.mode==='manual'&&Array.isArray(raw.entries)?raw.entries:cfg.entries})};
}
function tocPreview(){testing=false;view='toc';}
function tocChanged(fn){tocPreview();change(()=>{fn();tocCheckSet().clear();});}
function tocWrite(cfg,entries,mode='manual'){bank().chapters={mode,threshold:cfg.threshold,entries};}
function tocMutate(fn){let cfg=tocManualConfig(),entries=cfg.entries;tocChanged(()=>{fn(entries);tocWrite(cfg,entries);});}
function tocTitleOptions(entries,selected){
 return entries.map((e,i)=>'<option value="'+E(e.id)+'" '+(e.id===selected?'selected':'')+'>'+E((i+1)+'. '+e.title)+'</option>').join('');
}
function tocIsExpanded(e,i,total){let set=tocExpanded[active]||(tocExpanded[active]=Object.create(null));return Object.hasOwn(set,e.id)?set[e.id]:total<=20||i===0;}
function tocSearchText(map,id){let entry=map.get(String(id));return entry?([entry.q.title,entry.q.prompt,S.types[entry.q.type]?.[0],S.modes[entry.key]?.short].join(' ').toLocaleLowerCase('ru')):String(id).toLocaleLowerCase('ru');}
function tocMatches(map,id){return tocSearchText(map,id).includes((tocFilters[active]||'').trim().toLocaleLowerCase('ru'));}
function tocSelectMatching(entries,only=null,toggle=false){let candidates=[],map=tocTaskMap(),set=tocCheckSet();entries.forEach((e,ci)=>{if(only!==null&&ci!==only)return;e.items.forEach((id,ti)=>{if(tocMatches(map,id))candidates.push(tocOccurrence(ci,ti));});});let remove=toggle&&candidates.length&&candidates.every(k=>set.has(k));for(let k of candidates)remove?set.delete(k):set.add(k);renderPanel();}
function tocUpdateSelection(){let n=tocCheckSet().size,c=$('#tocSelectedCount'),move=$('[data-action="tocBulkMove"]');if(c)c.textContent=n+' выбрано';if(move)move.disabled=!n;}
function tocMoveOccurrences(entries,keys,targetId){
 let dest=entries.findIndex(e=>e.id===targetId);if(dest<0)return 0;
 let moved=[];for(let ci=0;ci<entries.length;ci++){if(ci===dest)continue;entries[ci].items=entries[ci].items.filter((id,ti)=>{if(keys.has(tocOccurrence(ci,ti))){moved.push(id);return false;}return true;});}
 entries[dest].items.push(...moved);return moved.length;
}
function renderChapters(){
 let cfg=S.chapterConfig(p,active),manual=cfg.mode==='manual',entries=manual?tocManualConfig().entries:tocAutoEntries(active,cfg),total=items().length,map=tocTaskMap(),checks=tocCheckSet(),f=tocFilters[active]||'';
 let modeSelect='<div class="field"><label for="tocMode">Оглавление в готовой игре</label><select id="tocMode">'+[['off','Выключено'],['auto','Автоматически'],['manual','Вручную']].map(([v,l])=>'<option value="'+v+'" '+(cfg.mode===v?'selected':'')+'>'+l+'</option>').join('')+'</select><span class="subtle">Настройки действуют независимо для каждого игрового раздела.</span></div>';
 let html=group('Режим оглавления',modeSelect+
   (cfg.mode==='auto'?'<div class="field"><label for="tocThreshold">Автоматически показывать от количества заданий</label><input id="tocThreshold" type="number" min="1" max="800" value="'+E(cfg.threshold)+'"><span class="subtle">Если заданий меньше порога, игра начинается без оглавления.</span></div>':'')+
   (cfg.mode==='off'?'<p class="note">Оглавление не появится в обычной игре. Справа можно предварительно посмотреть его возможную структуру.</p>':'')+
   (!manual?'<button class="btn mini" data-action="tocConvert">Настроить автоматически созданные главы вручную</button>':'<p class="note">Порядок глав и их заданий определяет маршрут игры. Одинаковое задание в «Миксе» можно включить несколько раз.</p>'));
 html+=group('Расположение окна на слайде',dfield('Свободное расположение','tocFreeLayout',bank(),'switch')+
 dfield('По горизонтали, %','tocX',bank(),'range',{min:0,max:100})+dfield('По вертикали, %','tocY',bank(),'range',{min:0,max:100})+dfield('Ширина окна, %','tocWidth',bank(),'range',{min:35,max:100})+
 '<p class="note">Перетащите окно за зелёную пунктирную рамку в предпросмотре. Потяните за правый нижний угол, чтобы изменить ширину. Положение сохраняется отдельно для каждого режима.</p><button class="btn mini" data-action="tocResetPosition">Вернуть стандартное положение</button>');
 if(!manual){
   html+=group('Автоматическое оглавление · '+total+' заданий',entries.map((e,i)=>'<div class="toc-auto-row"><span class="q-num">'+(i+1)+'</span><strong>'+E(e.title)+'</strong><span class="status-pill">'+e.items.length+' шт.</span></div>').join('')||'<p class="empty">Добавьте задания.</p>');
   return html;
 }
 const currentTarget=entries.some(e=>e.id===tocTargets[active])?tocTargets[active]:entries[0]?.id||'';
 tocTargets[active]=currentTarget;
 html+='<div class="toc-tools"><div class="section-heading"><h3>Главы</h3><span class="status-pill">'+entries.length+' · '+total+' заданий</span></div><div class="row"><button class="btn primary mini" data-action="tocAdd">＋ Глава</button><button class="btn mini" data-action="tocExpandAll">Раскрыть все</button><button class="btn mini" data-action="tocCollapseAll">Свернуть все</button></div><div class="field"><label for="tocFilter">Найти задание в главах</label><input id="tocFilter" type="search" value="'+E(f)+'" placeholder="Название, условие или тип"></div><div class="row"><button class="btn mini" data-action="tocSelectMatching">Отметить по фильтру</button><button class="btn mini" data-action="tocClearChecks">Снять отметки</button><span class="status-pill" id="tocSelectedCount">'+checks.size+' выбрано</span></div><div class="toc-bulk"><select id="tocBulkTarget" aria-label="Глава для переноса выбранных заданий">'+tocTitleOptions(entries,currentTarget)+'</select><button class="btn mini primary" data-action="tocBulkMove" '+(!checks.size?'disabled':'')+'>Перенести</button></div><span class="subtle">Новые задания попадают в последнюю главу. При удалении главы задания переносятся в соседнюю.</span></div>';
 for(let [ci,e] of entries.entries()){
   let open=tocIsExpanded(e,ci,total),list='';
   if(open){
    list='<div class="toc-list"><div class="row"><button class="btn mini" data-action="tocSelectChapter" data-ci="'+ci+'">Отметить / снять отметки главы</button><span class="subtle">Можно переносить каждое вхождение отдельно.</span></div>'+e.items.map((id,ti)=>{let item=map.get(String(id)),q=item?.q,search=tocSearchText(map,id),visible=tocMatches(map,id);return '<div class="toc-task" data-toc-search="'+E(search)+'" '+(!visible?'hidden':'')+'><input type="checkbox" aria-label="Отметить задание '+(ti+1)+' главы '+(ci+1)+'" data-toc-check="'+tocOccurrence(ci,ti)+'" '+(checks.has(tocOccurrence(ci,ti))?'checked':'')+'><span class="q-num">'+(ti+1)+'</span><div class="toc-task-label"><strong>'+E(q?.title||'Задание')+'</strong><small>'+E((active==='mix'?(S.modes[item?.key]?.short||'')+' · ':'')+(S.types[q?.type]?.[0]||''))+'</small></div><div class="toc-task-arrows"><button class="mini-icon" data-action="tocTaskMove" data-ci="'+ci+'" data-ti="'+ti+'" data-dir="-1" '+(ti===0?'disabled':'')+' aria-label="Задание выше">↑</button><button class="mini-icon" data-action="tocTaskMove" data-ci="'+ci+'" data-ti="'+ti+'" data-dir="1" '+(ti===e.items.length-1?'disabled':'')+' aria-label="Задание ниже">↓</button></div><select class="toc-task-select" data-toc-assign="'+tocOccurrence(ci,ti)+'" aria-label="Глава задания '+(ti+1)+'">'+tocTitleOptions(entries,e.id)+'</select></div>';}).join('')+(e.items.length?'':'<p class="empty">Пока нет заданий. Выберите задания другой главы и перенесите сюда.</p>')+'</div>';
   }
   html+='<div class="toc-chapter"><div class="toc-chapter-head"><button class="mini-icon toc-toggle" data-action="tocToggle" data-ci="'+ci+'" aria-expanded="'+open+'" title="'+(open?'Свернуть':'Раскрыть')+' главу">'+(open?'▾':'▸')+'</button><span class="q-num">'+(ci+1)+'</span><input type="text" data-toc-title="'+E(e.id)+'" value="'+E(e.title)+'" maxlength="160" aria-label="Название главы '+(ci+1)+'"><span class="status-pill">'+e.items.length+' шт.</span></div><div class="row toc-chapter-actions"><button class="btn mini" data-action="tocChapterMove" data-ci="'+ci+'" data-dir="-1" '+(ci===0?'disabled':'')+'>↑ Выше</button><button class="btn mini" data-action="tocChapterMove" data-ci="'+ci+'" data-dir="1" '+(ci===entries.length-1?'disabled':'')+'>↓ Ниже</button><button class="btn mini danger" data-action="tocDelete" data-ci="'+ci+'" '+(entries.length===1?'disabled':'')+'>Удалить главу</button></div>'+list+'</div>';
 }
 return html;
}
function tocAction(act,el){
 let cfg=tocManualConfig(),entries=cfg.entries,ci=Number(el.dataset.ci),ti=Number(el.dataset.ti),dir=Number(el.dataset.dir);
 switch(act){
   case 'tocResetPosition':tocPreview();change(()=>Object.assign(bank().design,{tocFreeLayout:false,tocX:50,tocY:0,tocWidth:80}));return true;
   case 'tocConvert': {let auto=tocAutoEntries(active,S.chapterConfig(p,active));tocChanged(()=>tocWrite(cfg,auto.length?auto:[{id:S.uid(),title:'Раздел 1',items:[]}]));return true;}
   case 'tocAdd':tocMutate(es=>{let id=S.uid();es.push({id,title:'Раздел '+(es.length+1),items:[]});(tocExpanded[active]||(tocExpanded[active]=Object.create(null)))[id]=true;});return true;
   case 'tocToggle':if(entries[ci]){let open=tocExpanded[active]||(tocExpanded[active]=Object.create(null));open[entries[ci].id]=!tocIsExpanded(entries[ci],ci,items().length);renderPanel();}return true;
   case 'tocExpandAll':case 'tocCollapseAll':{let open=tocExpanded[active]||(tocExpanded[active]=Object.create(null));for(let e of entries)open[e.id]=act==='tocExpandAll';renderPanel();return true;}
   case 'tocSelectMatching':tocSelectMatching(entries);return true;
   case 'tocSelectChapter':if(entries[ci])tocSelectMatching(entries,ci,true);return true;
   case 'tocClearChecks':tocCheckSet().clear();renderPanel();return true;
   case 'tocBulkMove':{let target=$('#tocBulkTarget')?.value,keys=new Set(tocCheckSet());if(!keys.size||!target)return true;let count=0;tocMutate(es=>count=tocMoveOccurrences(es,keys,target));toast('Перенесено заданий: '+count);return true;}
   case 'tocChapterMove':if(entries[ci]&&entries[ci+dir])tocMutate(es=>{[es[ci],es[ci+dir]]=[es[ci+dir],es[ci]];});return true;
   case 'tocTaskMove':if(entries[ci]?.items[ti]!==undefined&&entries[ci].items[ti+dir]!==undefined)tocMutate(es=>{let a=es[ci].items;[a[ti],a[ti+dir]]=[a[ti+dir],a[ti]];});return true;
   case 'tocDelete':if(entries.length>1&&entries[ci]){let e=entries[ci],to=entries[ci+1]||entries[ci-1];confirmModal('Удалить главу «'+e.title+'»?','Все '+e.items.length+' заданий будут перенесены в соседнюю главу «'+to.title+'». Задания не удалятся.',()=>tocMutate(es=>{let old=es[ci],next=es[ci+1]||es[ci-1];if(es[ci+1])next.items.unshift(...old.items);else next.items.push(...old.items);es.splice(ci,1);}));}return true;
 }
 return false;
}
function tocInput(el){
 if(el.id==='tocFilter'){tocFilters[active]=el.value;let f=el.value.trim().toLocaleLowerCase('ru');for(let row of document.querySelectorAll('.toc-task'))row.hidden=!row.dataset.tocSearch.includes(f);return true;}
 if(el.dataset.tocTitle!==undefined){beginEdit();let cfg=tocManualConfig(),e=cfg.entries.find(x=>x.id===el.dataset.tocTitle);if(e){e.title=el.value.trim()||('Раздел '+(cfg.entries.indexOf(e)+1));tocWrite(cfg,cfg.entries);for(let o of document.querySelectorAll('.toc-tools option,.toc-task-select option'))if(o.value===e.id)o.textContent=(cfg.entries.indexOf(e)+1)+'. '+e.title;lightExport=null;tocPreview();scheduleSave();schedulePreview();}return true;}
 return false;
}
function tocChange(el){
 if(el.id==='tocMode'){let cfg=S.chapterConfig(p,active),mode=el.value;if(!['off','auto','manual'].includes(mode))return true;let old=bank().chapters,entries=Array.isArray(old?.entries)?old.entries:cfg.entries||[];if(mode==='manual'&&!entries.length)entries=tocAutoEntries(active,cfg);tocChanged(()=>tocWrite(cfg,entries,mode));return true;}
 if(el.id==='tocThreshold'){let cfg=S.chapterConfig(p,active),threshold=Math.max(1,Math.min(800,Math.round(Number(el.value)||20)));tocChanged(()=>tocWrite({...cfg,threshold},bank().chapters?.entries||cfg.entries||[],cfg.mode));return true;}
 if(el.id==='tocBulkTarget'){tocTargets[active]=el.value;return true;}
 if(el.dataset.tocCheck!==undefined){let checks=tocCheckSet();el.checked?checks.add(el.dataset.tocCheck):checks.delete(el.dataset.tocCheck);tocUpdateSelection();return true;}
 if(el.dataset.tocAssign!==undefined){let target=el.value,key=el.dataset.tocAssign;tocMutate(es=>tocMoveOccurrences(es,new Set([key]),target));return true;}
 if(el.dataset.tocTitle!==undefined){commitEdit();return true;}
 return el.id==='tocFilter';
}
function renderExport(){return group('Выбранный режим','<p><b>'+E(S.modes[active].title)+'</b> · '+items().length+' заданий. Проверьте проект перед экспортом. HTML-файл включает игру и все медиа; интернет не нужен.</p><div class="row"><button class="btn primary mini" data-action="validate">Проверить задания</button><button class="btn mini" data-action="html">Скачать HTML</button></div>')+group('Для Genially','<p>Получите код iframe для вставки внешнего контента в Genially. Размер зависит от изображений и аудио; используйте «Облегчить код» перед копированием. Возможность вставки зависит от текущих ограничений платформы.</p><div class="row"><button class="btn mini" data-action="light">Облегчить код</button><button class="btn primary mini" data-action="genially">Получить код</button></div>')+group('Редактируемый файл','<p>Сохранение .slovesnik.json сохраняет одновременно все режимы, а не только выбранный. Позднее загрузите файл для дальнейшего редактирования.</p><button class="btn mini" data-action="save">Сохранить проект</button>');}
function renderPanel(){let scroll=$('#panelContent').scrollTop;$('#panelContent').innerHTML=({project:renderProject,tasks:renderTasks,rules:renderRules,design:renderDesign,screens:renderScreens,chapters:renderChapters,export:renderExport})[section]();$('#panelContent').scrollTop=scroll;smallUpdates();}
function smallUpdates(){let q=current(),target=$('#qValidation');if(q&&target){let errors=S.validate(q);target.innerHTML=errors.length?'<div class="error-box">'+errors.map(E).join('<br>')+'</div>':'<div class="valid-box">✓ Задание готово к игре</div>'}let grid=$('#gridEdit');if(grid&&q){try{let cells=S.buildGrid(q),path=S.pathCoords(q.path);grid.innerHTML='<div class="grid-editor '+(q.type==='mathpath'?'math-route':'')+'" style="--cols:'+cells[0].length+'">'+cells.map((row,r)=>row.map((v,c)=>{let idx=path.findIndex(t=>t[0]===r&&t[1]===c);return '<button data-action="pathCell" data-r="'+r+'" data-c="'+c+'" class="'+(idx>=0?'selected':'')+(q.type==='mathpath'?' math-editor-cell':'')+'" '+(S.types[q.type][2]==='route'?'':'disabled')+'>'+(q.type==='mathpath'?'<span class="math-cell-content">'+S.rich(v)+'</span>':S.rich(v))+(idx>=0?'<small>'+(idx+1)+'</small>':'')+'</button>'}).join('')).join('')+'</div>';if(q.type==='mathpath')S.fitMathCells(grid);}catch(e){grid.innerHTML='<p class="error-box">'+E(e.message)+'</p>'}}}
function renderAll(){renderModes();renderNav();renderPanel();updateButtons();$('#projectTitle').textContent=p.name;$('#modeCount').textContent=items().length+' заданий';}
function fitPreview(){let stage=$('.preview-stage'),inner=$('#previewInner');if(!stage||!inner)return;let w=stage.clientWidth-16,h=stage.clientHeight-16;if(w<10||h<10)return;let ratio=phone?9/16:16/9;let sh=Math.min(h,w/ratio),sw=sh*ratio;inner.style.width=Math.round(sw)+'px';inner.style.height=Math.round(sh)+'px';S.fitMathCells(inner);S.fitMathCells($('#gridEdit'));}
function schedulePreview(){clearTimeout(previewJob);previewJob=setTimeout(renderPreview,100);}
function renderPreview(){if(game)game.destroy();let q=active==='mix'&&!nativeMixEdit?items()[0]:current(),stage=$('#previewInner');let list=items();
 if(view==='question'&&!testing&&q&&S.validate(q).length){stage.innerHTML='<div class="g-end" style="color:#426653;min-height:100%"><div class="g-card"><h3>Настройте задание</h3><p style="font-size:13px">'+S.validate(q).map(E).join('<br>')+'</p></div></div>';game=null;}
 else if(testing&&list.some(x=>S.validate(x).length)){stage.innerHTML='<div class="g-end" style="color:#804e42;min-height:100%"><div class="g-card"><h3>Проверьте задания</h3><p style="font-size:13px">В проекте есть незаполненные поля. Исправьте ошибки перед тестированием.</p></div></div>';game=null;}
 else{let previewProject=p;if(active==='mix'&&nativeMixEdit&&!testing&&view==='question'&&q&&!list.some(x=>x.id===q.id)){previewProject={...p,banks:{...p.banks,mix:{...bank(),sequence:[q.id]}}};}game=S.mountGame(stage,previewProject,{mode:active,preview:testing?'auto':view,questionId:(active!=='mix'||nativeMixEdit)&&!testing&&view==='question'?q?.id:undefined,static:!testing});}
 $('#previewInner').classList.toggle('phone',phone);$('#previewInner').classList.toggle('layout-edit',!testing&&view==='question');$('#previewInner').classList.toggle('toc-layout-edit',!testing&&view==='toc');fitPreview();$('#testBtn').classList.toggle('active',testing);$('#editBtn').classList.toggle('active',!testing);document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view===view&&!testing));$('#previewLabel').textContent=testing?'Тестовый режим · игровой процесс':active==='mix'&&view==='question'?'Живой предпросмотр · весь маршрут':'Живой предпросмотр · изменения сразу видны';}
// Live editor companion handles. These handlers are in editor.js only, never export.
let companionDrag=null;
const percent=(n,min=0,max=100)=>Math.round(Math.max(min,Math.min(max,n))*10)/10;
const companionVars={heroX:'--g-hero-x',heroY:'--g-hero-y',heroFreeSize:'--g-hero-free-width',heroFreeHeight:'--g-hero-free-height',bubbleX:'--g-bubble-x',bubbleY:'--g-bubble-y',bubbleWidth:'--g-bubble-width',bubbleHeight:'--g-bubble-height'};
function companionRects(root,d){
 let r=root.getBoundingClientRect(),data={rw:r.width,rh:r.height};
 for(let el of root.querySelectorAll('[data-layout]')){let k=el.dataset.layout;let a=el.getBoundingClientRect();data[k]={x:(a.left-r.left+root.scrollLeft)/r.width*100,y:(a.top-r.top+root.scrollTop)/r.height*100,w:a.width/r.width*100,h:a.height/r.height*100};}
 return data;
}
function companionApply(root,d){
 for(let [k,v] of Object.entries(companionVars))root.style.setProperty(v,Number(d[k])+'%');
 let aside=root.querySelector('.g-hero');if(aside)aside.classList.toggle('g-hero-free',!!d.heroFreeLayout);
 for(let el of root.querySelectorAll('.g-extra-hero[data-layout]')){let h=(d.extraHeroes||[]).find(x=>'extra-'+x.id===el.dataset.layout);if(h)Object.assign(el.style,{left:h.x+'%',top:h.y+'%',width:h.width+'%',height:h.height+'%'});}

}
$('#previewInner').addEventListener('pointerdown',e=>{
 if(testing||view!=='question'||e.button!==0||companionDrag)return;
 let el=e.target.closest('[data-layout]');if(!el){el=[...$('#previewInner').querySelectorAll('[data-layout]')].find(n=>{let b=n.getBoundingClientRect();return b.width&&b.height&&e.clientX>=b.right-16&&e.clientX<=b.right+8&&e.clientY>=b.bottom-16&&e.clientY<=b.bottom+8;});}let root=el?.closest('.game-root');if(!el||!root)return;
 let r=el.getBoundingClientRect();if(r.width<1||r.height<1)return;
 let resize=e.clientX>=r.right-22&&e.clientY>=r.bottom-22,d=bank().design,rects=companionRects(root,d),which=el.dataset.layout;
 companionDrag={pointer:e.pointerId,x:e.clientX,y:e.clientY,resize,root,d,which,rects,started:false};
 e.preventDefault();e.stopPropagation();
 try{$('#previewInner').setPointerCapture(e.pointerId)}catch{}
});
$('#previewInner').addEventListener('pointermove',e=>{
 let drag=companionDrag;if(!drag||drag.pointer!==e.pointerId)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 if(!drag.started&&Math.hypot(dx,dy)<2)return;
 let {d,root,rects,which,resize}=drag,a=rects[which];if(!a)return;
 let extra=which.startsWith('extra-')?(d.extraHeroes||[]).find(h=>'extra-'+h.id===which):null,isHero=which==='hero'||!!extra;
 if(which.startsWith('extra-')&&!extra)return;
 if(!drag.started){commitEdit();beginEdit();drag.started=true;if(!extra){d.heroFreeLayout=true;
  if(rects.hero){let h=rects.hero;d.heroX=percent(h.x);d.heroY=percent(h.y);d.heroFreeSize=percent(h.w,5,100);d.heroFreeHeight=percent(h.h,5,100);}
  if(rects.bubble){let b=rects.bubble;d.bubbleX=percent(b.x);d.bubbleY=percent(b.y);d.bubbleWidth=percent(b.w,8,100);d.bubbleHeight=percent(b.h,4,100);}
 }}
 let x=percent(a.x),y=percent(a.y),w=percent(a.w,isHero?5:8,100),h=percent(a.h,isHero?5:4,100);
 if(resize){if(isHero){let wpx=a.w/100*rects.rw,hpx=a.h/100*rects.rh,s=1+(dx*wpx+dy*hpx)/(wpx*wpx+hpx*hpx);
    s=Math.max(Math.min(.99,Math.max(5/a.w,5/a.h)),Math.min(s,(100-x)/a.w,(100-y)/a.h,100/a.w,100/a.h));w=percent(a.w*s,5,100);h=percent(a.h*s,5,100);
  }else{w=percent(a.w+dx/rects.rw*100,8,Math.max(8,100-x));h=percent(a.h+dy/rects.rh*100,4,Math.max(4,100-y));}
 }else{x=percent(a.x+dx/rects.rw*100,0,Math.max(0,100-w));y=percent(a.y+dy/rects.rh*100,0,Math.max(0,100-h));}
 x=percent(x,0,Math.max(0,100-w));y=percent(y,0,Math.max(0,100-h));
 if(extra)Object.assign(extra,{x,y,width:w,height:h});
 else if(which==='hero'){d.heroX=x;d.heroY=y;d.heroFreeSize=w;d.heroFreeHeight=h;}
 else{d.bubbleX=x;d.bubbleY=y;d.bubbleWidth=w;d.bubbleHeight=h;}
 companionApply(root,d);e.preventDefault();e.stopPropagation();
});
function finishCompanionDrag(e){let drag=companionDrag;if(!drag||e.pointerId!==drag.pointer)return;companionDrag=null;if(drag.started){commitEdit();lightExport=null;if(section==='design')renderPanel();scheduleSave();schedulePreview();}e.preventDefault();e.stopPropagation();}
$('#previewInner').addEventListener('pointerup',finishCompanionDrag);
$('#previewInner').addEventListener('pointercancel',finishCompanionDrag);
$('#previewInner').addEventListener('lostpointercapture',finishCompanionDrag);
let tocDrag=null;
function applyTocPosition(wrap,d){
 wrap.classList.toggle('g-toc-custom',!!d.tocFreeLayout);
 for(const [key,css] of [['tocX','--toc-x'],['tocY','--toc-y'],['tocWidth','--toc-width']])wrap.style.setProperty(css,d[key]+'%');
}
$('#previewInner').addEventListener('pointerdown',e=>{
 if(testing||view!=='toc'||e.button!==0||tocDrag)return;
 let card=e.target.closest('[data-toc-layout]');if(!card||e.target.closest('button,input,select'))return;
 let wrap=card.closest('.g-toc-wrap'),root=card.closest('.game-root'),r=root.getBoundingClientRect(),a=card.getBoundingClientRect();
 if(!r.width||!r.height)return;
 tocDrag={pointer:e.pointerId,x:e.clientX,y:e.clientY,a,r,card,wrap,d:bank().design,resize:e.clientX>=a.right-24&&e.clientY>=a.bottom-24,started:false};
 e.preventDefault();e.stopPropagation();try{$('#previewInner').setPointerCapture(e.pointerId)}catch{}
});
$('#previewInner').addEventListener('pointermove',e=>{
 let t=tocDrag;if(!t||e.pointerId!==t.pointer)return;
 let dx=e.clientX-t.x,dy=e.clientY-t.y;if(!t.started&&Math.hypot(dx,dy)<2)return;
 let {a,r,d,wrap,card,resize}=t;
 if(!t.started){commitEdit();beginEdit();t.started=true;d.tocFreeLayout=true;d.tocWidth=percent(a.width/r.width*100,35,100);}
 if(resize)d.tocWidth=percent((a.width+dx)/r.width*100,35,100);
 applyTocPosition(wrap,d);let size=card.getBoundingClientRect();
 let x=a.left-r.left+(resize?0:dx),y=a.top-r.top+(resize?0:dy);
 d.tocX=percent(x/Math.max(1,r.width-size.width)*100);
 d.tocY=percent(y/Math.max(1,r.height-size.height)*100);
 applyTocPosition(wrap,d);
 e.preventDefault();e.stopPropagation();
});
function finishTocDrag(e){let t=tocDrag;if(!t||e.pointerId!==t.pointer)return;tocDrag=null;if(t.started){commitEdit();lightExport=null;if(section==='chapters')renderPanel();scheduleSave();schedulePreview();}e.preventDefault();e.stopPropagation();}
for(let ev of ['pointerup','pointercancel','lostpointercapture'])$('#previewInner').addEventListener(ev,finishTocDrag);
function sourceFor(scope){return scope?.startsWith('extra:')?(bank().design.extraHeroes||[]).find(h=>h.id===scope.slice(6)):scope==='q'?current():scope==='design'?bank().design:scope==='rules'?bank().rules:p;}
function designPreview(key){
 const starts=['showStart','showTitle','showDescription','startCard','playX','playY','playScale','playTextScale','startTitle','startTitleScale','instructions','playText','titleBackground','titleImage','titleButton'];
 const next=key.startsWith('toc')?'toc':starts.includes(key)?'start':key.startsWith('win')?'win':key.startsWith('lose')?'lose':['buttonScale','answerScale','gameTitleScale','heroSize','showHero','hero','heroImage','showProgress','showBubble','heroFreeLayout','heroX','heroY','heroFreeSize','heroFreeHeight'].includes(key)||key.startsWith('bubble')?'question':null;
 if(next){view=next;testing=false;}
}
function normalizeValue(el,old){if(el.type==='checkbox')return el.checked;if(el.type==='range'||el.type==='number'||typeof old==='number')return el.value===''?0:Number(el.value);return el.value;}
function beginEdit(){if(editSnapshot===null)editSnapshot=JSON.stringify(p);}
function commitEdit(){if(editSnapshot!==null&&editSnapshot!==JSON.stringify(p)){undo.push(editSnapshot);if(undo.length>24)undo.shift();redo=[];updateButtons();}editSnapshot=null;}
$('#panelContent').addEventListener('focusin',e=>{if(e.target.matches('[data-scope][data-key],[data-option],[data-toc-title]'))beginEdit();});
$('#panelContent').addEventListener('focusout',commitEdit);
$('#panelContent').addEventListener('input',e=>{let el=e.target;if(tocInput(el))return;if(el.dataset.option!==undefined){beginEdit();current().options[+el.dataset.option]=el.value;lightExport=null;smallUpdates();scheduleSave();schedulePreview();return;}if(!el.dataset.scope||!el.dataset.key||el.type==='file'||el.dataset.key==='type')return;let target=sourceFor(el.dataset.scope);if(!target)return;beginEdit();let oldValue=target[el.dataset.key];target[el.dataset.key]=normalizeValue(el,oldValue);if(el.dataset.scope==='design'){let k=el.dataset.key;if(['tocX','tocY','tocWidth'].includes(k)){target.tocFreeLayout=true;let toggle=$('[data-key="tocFreeLayout"]');if(toggle)toggle.checked=true;}if(['heroX','heroY','heroFreeSize','bubbleX','bubbleY','bubbleWidth','bubbleHeight'].includes(k)){target.heroFreeLayout=true;let toggle=$('[data-key="heroFreeLayout"]');if(toggle)toggle.checked=true;if(k==='heroFreeSize'&&Number(oldValue)>0)target.heroFreeHeight=Math.max(5,Math.min(100,Number(target.heroFreeHeight||53)*Number(target.heroFreeSize)/Number(oldValue)));}designPreview(el.dataset.key);if(el.dataset.key==='startCard')for(let k of ['playX','playY']){let slider=$('[data-key="'+k+'"]');if(slider)slider.disabled=target.startCard;}}if(el.dataset.scope.startsWith('extra:')){target.x=percent(target.x,0,100-target.width);target.y=percent(target.y,0,100-target.height);view='question';testing=false;const card=el.closest('.extra-hero-card');for(let k of ['x','y']){let i=card?.querySelector('[data-key="'+k+'"]');if(i&&Number(i.value)!==target[k]){i.value=target[k];let c=i.closest('.field')?.querySelector('.counter');if(c)c.textContent=target[k];}}}let c=el.closest('.field')?.querySelector('.counter');if(c)c.textContent=el.value;smallUpdates();lightExport=null;$('#projectTitle').textContent=p.name;scheduleSave();schedulePreview();});
$('#panelContent').addEventListener('change',async e=>{let el=e.target;if(tocChange(el))return;if(el.hasAttribute('data-extra-upload')){let files=[...el.files],target=bank().design;if(!files.length)return;let added=[],fails=[];for(let f of files){try{let v=await readMedia(f);if(!S.media(v))throw Error('Выберите изображение.');added.push({name:f.name.replace(/\.[^.]+$/,'').slice(0,100),image:v});}catch(err){fails.push(f.name+': '+err.message);}}if(!Object.values(p.banks).some(b=>b.design===target))return;if(added.length)change(()=>{target.extraHeroes=[...(target.extraHeroes||[])];for(let h of added){let n=target.extraHeroes.length;target.extraHeroes.push({id:S.uid(),name:h.name||('Герой '+(n+2)),image:h.image,visible:true,x:Math.max(0,78-(n%3)*20),y:10+Math.floor(n/3)%3*25,width:18,height:36});}view='question';testing=false;});toast((added.length?'Добавлено героев: '+added.length:'Не удалось загрузить героев')+(fails.length?' · '+fails.join('; '):''));return;}if(el.dataset.optionUpload!==undefined){let f=el.files?.[0],q=current(),i=+el.dataset.optionUpload;if(!f||!q)return;try{let v=await readMedia(f);if(!S.media(v))throw Error('Выберите изображение.');change(()=>{q.optionImages=q.optionImages||[];q.optionImages[i]=v;});toast('Картинка добавлена');}catch(err){toast(err.message);}return;}if(el.dataset.upload){let f=el.files?.[0];if(!f)return;let scope=el.dataset.scope,key=el.dataset.upload,target=sourceFor(scope);try{let v=await readMedia(f);if(!target)return;change(()=>{target[key]=v;if(scope==='design'){if(key==='heroImage')target.showHero=true;designPreview(key);}else if(scope.startsWith('extra:')){target.visible=true;view='question';testing=false;}});toast('Файл добавлен · '+formatSize(Math.round(v.length*.75)));}catch(e){toast(e.message);}return;}if(el.dataset.correct!==undefined){change(()=>{let q=current(),i=+el.dataset.correct;if(S.types[q.type][2]==='single')q.correct=[i];else q.correct=el.checked?[...new Set([...q.correct,i])]:q.correct.filter(x=>x!==i);});return;}if(el.dataset.key==='type'){let t=el.value;change(()=>{let q=current(),fresh=S.question(t);Object.assign(q,{...fresh,id:q.id,title:q.title,prompt:q.prompt,image:q.image,audio:q.audio,hint:q.hint,explanation:q.explanation});});return;}commitEdit();if(el.dataset.scope&&el.dataset.key&&el.type!=='file'){smallUpdates();}});
function download(content,filename,type){let blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function filename(){return (p.name||'Словесник').replace(/[^\p{L}\p{N}\- _]/gu,'_').slice(0,70);}
function getErrors(){return items().map((q,i)=>({i:i+1,name:q.title,e:S.validate(q)})).filter(x=>x.e.length);}
function ensureValid(){let err=getErrors();if(!items().length||err.length){modal('Проверьте задания',!items().length?'<p>В этом режиме нет заданий.</p>':err.map(x=>'<div class="error-box">№ '+x.i+' · '+E(x.name)+'<br>'+x.e.map(E).join('<br>')+'</div>').join(''),[{text:'Закрыть',fn:hideModal}]);return false;}return true;}
function embeddedProject(project){let mode=active,copy={schema:1,name:project.name,active:mode,banks:{}};for(let k of modeKeys)copy.banks[k]={items:[],rules:{...S.baseRules},design:{...S.baseDesign}};if(mode==='mix'){let used=new Set(project.banks.mix.sequence);for(let k of contentModes)copy.banks[k].items=project.banks[k].items.filter(q=>used.has(q.id));copy.banks.mix={...project.banks.mix};}else copy.banks[mode]={...project.banks[mode]};return copy;}
function exportHTML(project){let subset=embeddedProject(project),cache=Object.create(null);function collect(v){if(typeof v==='string'&&!v.startsWith('data:')){let re=/\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g,m;while((m=re.exec(v))){let tex=(m[1]||m[2]||m[3]||m[4]).trim();cache[tex]=S.math(tex);}}else if(v&&typeof v==='object')Object.values(v).forEach(collect);}collect(subset);let safeCache=JSON.stringify(cache).replace(/</g,'\\u003c');let data=JSON.stringify(subset).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');let selectedLang=S.gameLang(subset.banks[active].rules.language);let core=$('#gameCore').textContent.replace(/const gameExtraLocales=(\{[^\n]*\});/,(_,raw)=>{let all=JSON.parse(raw);return 'const gameExtraLocales='+JSON.stringify(all[selectedLang]?{[selectedLang]:all[selectedLang]}:{})+';';}).replace(/<\/script/gi,'<\\/script'),css=$('#gameStyle').textContent;return '<!doctype html><html lang="'+S.gameLang(subset.banks[active].rules.language)+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(project.name)+'</title><style>html,body{width:100%;height:100%;margin:0;overflow:hidden;background:transparent}#game{position:absolute;left:50%;top:50%;width:1280px;height:720px;overflow:hidden;transform-origin:center}#game>.game-root{overflow:hidden!important}'+css+'</style></head><body><main id="game"></main><script>'+core+'<\/script><script>window.SlovesnikMathCache='+safeCache+';const project='+data+';Slovesnik.mountGame(document.getElementById("game"),project);Slovesnik.fitExport(document.getElementById("game"));<\/script></body></html>';}
function embedCode(project){let html=exportHTML(project);return '<iframe title="'+E(project.name)+'" width="100%" height="100%" style="border:0;display:block;width:100%;height:100%;overflow:hidden" scrolling="no" allow="autoplay; fullscreen" allowfullscreen srcdoc="'+E(html)+'"></iframe>';}
function hideModal(){$('#modal').hidden=true;}
function modal(title,html,buttons){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=html;let actions=$('#modalActions');actions.innerHTML='';for(let b of buttons){let btn=document.createElement('button');btn.className='btn '+(b.primary?'primary':'');btn.textContent=b.text;btn.addEventListener('click',b.fn);actions.append(btn);}$('#modal').hidden=false;}
async function copyText(s){try{await navigator.clipboard.writeText(s);toast('Код скопирован');return;}catch{}let area=$('#codeText');if(area){area.focus();area.select();if(document.execCommand('copy'))toast('Код скопирован');else toast('Выделите и скопируйте код вручную');}}
function showCode(project){let code=embedCode(project);modal('Код для Genially','<p>Размер: <b>'+formatSize(new Blob([code]).size)+'</b>. Вставьте этот iframe как внешний контент. Для больших проектов уменьшите изображения или используйте опубликованную HTML-версию.</p><textarea id="codeText" readonly>'+E(code)+'</textarea>',[{text:'Закрыть',fn:hideModal},{text:'Скачать код',fn:()=>download(code,filename()+'-Genially.txt','text/plain')},{text:'Копировать',primary:true,fn:()=>copyText(code)}]);}
async function dataURL(f){return new Promise((ok,no)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=no;reader.readAsDataURL(f)})}
// Strict lossless optimization. No canvas resize/re-encode: preserve compressed formats,
// original pixel samples/dimensions, animation frames, timings, alpha and metadata.
// An existing encoder may already be optimal. In all failure/no-smaller cases keep original.
const IMAGE_OPT_LIMIT=80*1024*1024;
function bytesEqual(a,b){if(a.length!==b.length)return false;for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;}
function joinImageBytes(parts){let n=parts.reduce((s,p)=>s+p.length,0),out=new Uint8Array(n),off=0;for(let p of parts){out.set(p,off);off+=p.length;}return out;}
function imageU32be(a,p){return new DataView(a.buffer,a.byteOffset,a.byteLength).getUint32(p,false);}
function imageU32le(a,p){return new DataView(a.buffer,a.byteOffset,a.byteLength).getUint32(p,true);}
function imageU24le(a,p){return a[p]|(a[p+1]<<8)|(a[p+2]<<16);}
function imageU16le(a,p){return a[p]|(a[p+1]<<8);}
function imageTag(a,p){return String.fromCharCode(a[p],a[p+1],a[p+2],a[p+3]);}
const imageCrcTable=Uint32Array.from({length:256},(_,c)=>{for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function imageCrc32(a){let crc=0xffffffff;for(let v of a)crc=imageCrcTable[(crc^v)&255]^(crc>>>8);return (crc^0xffffffff)>>>0;}
async function imageDeflate(bytes,decompress=false){
 let C=decompress?globalThis.DecompressionStream:globalThis.CompressionStream;if(!C)throw Error('Missing stream compression');
 let reader=new Blob([bytes]).stream().pipeThrough(new C('deflate')).getReader(),chunks=[],size=0;
 try{for(;;){let x=await reader.read();if(x.done)break;if((size+=x.value.length)>IMAGE_OPT_LIMIT){await reader.cancel();throw Error('Image decompression limit');}chunks.push(x.value);}}finally{reader.releaseLock();}
 return joinImageBytes(chunks);
}
function makePngIdat(data){let a=new Uint8Array(data.length+12),d=new DataView(a.buffer);d.setUint32(0,data.length,false);a.set([73,68,65,84],4);a.set(data,8);d.setUint32(data.length+8,imageCrc32(a.subarray(4,data.length+8)),false);return a;}
function imagePaeth(a,b,c){let p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
function pngUnfilter(filtered,rowBytes,bpp,height){
 if(filtered.length!==(rowBytes+1)*height)throw Error('Unexpected PNG scanline size');
 let raw=new Uint8Array(rowBytes*height);
 for(let y=0;y<height;y++){let source=y*(rowBytes+1),target=y*rowBytes,t=filtered[source];if(t>4)throw Error('Unknown PNG filter');
  for(let x=0;x<rowBytes;x++){let left=x>=bpp?raw[target+x-bpp]:0,above=y?raw[target+x-rowBytes]:0,corner=y&&x>=bpp?raw[target+x-rowBytes-bpp]:0,p=t===0?0:t===1?left:t===2?above:t===3?(left+above)>>1:imagePaeth(left,above,corner);raw[target+x]=(filtered[source+x+1]+p)&255;}
 }
 return raw;
}
function pngRefilter(raw,rowBytes,bpp,height){
 let filtered=new Uint8Array((rowBytes+1)*height),row=new Uint8Array(rowBytes),selected=new Uint8Array(rowBytes);
 for(let y=0;y<height;y++){let off=y*rowBytes,target=y*(rowBytes+1),best=Infinity,bestType=0;
  for(let t=0;t<5;t++){let score=0;for(let x=0;x<rowBytes;x++){let a=x>=bpp?raw[off+x-bpp]:0,b=y?raw[off+x-rowBytes]:0,c=y&&x>=bpp?raw[off+x-rowBytes-bpp]:0,p=t===0?0:t===1?a:t===2?b:t===3?(a+b)>>1:imagePaeth(a,b,c),v=(raw[off+x]-p)&255;row[x]=v;score+=v<128?v:256-v;}if(score<best){best=score;bestType=t;selected.set(row);}}
  filtered[target]=bestType;filtered.set(selected,target+1);
 }
 return filtered;
}
async function optimizePngLossless(a){
 if(a.length<45||!bytesEqual(a.subarray(0,8),new Uint8Array([137,80,78,71,13,10,26,10])))return a;
 let chunks=[],idat=[],pos=8,start=-1,stop=-1,ended=false,ihdr=null,hasEnd=false;while(pos<a.length){if(pos+12>a.length)return a;let n=imageU32be(a,pos),end=pos+12+n;if(end>a.length)return a;let tag=imageTag(a,pos+4);if(!chunks.length){if(tag!=='IHDR'||n!==13)return a;ihdr=a.subarray(pos+8,pos+21);}
  if(tag==='IDAT'){if(ended)return a;if(imageCrc32(a.subarray(pos+4,end-4))!==imageU32be(a,end-4))return a;if(start<0)start=chunks.length;stop=chunks.length;idat.push(a.subarray(pos+8,end-4));}else if(start>=0)ended=true;
  chunks.push(a.subarray(pos,end));pos=end;if(tag==='IEND'){hasEnd=true;break;}
 }
 if(!hasEnd||pos!==a.length||start<0||!ihdr)return a;
 let original=joinImageBytes(idat),best=original; // merging IDAT chunks alone is safe
 if(globalThis.DecompressionStream&&globalThis.CompressionStream){
  try{let filtered=await imageDeflate(original,true),repacked=await imageDeflate(filtered);if(repacked.length<best.length&&bytesEqual(filtered,await imageDeflate(repacked,true)))best=repacked;
   // Refiter only standard non-interlaced data and reasonably sized images. Preserve raw
   // scanline bytes, including transparent hidden RGB and sub-byte sample padding.
   let width=imageU32be(ihdr,0),height=imageU32be(ihdr,4),bits=ihdr[8],channels={0:1,2:3,3:1,4:2,6:4}[ihdr[9]],bpp=Math.max(1,Math.ceil(bits*channels/8)),rowBytes=Math.ceil(width*bits*channels/8);
   if(width&&height&&channels&&ihdr[10]===0&&ihdr[11]===0&&ihdr[12]===0&&[1,2,4,8,16].includes(bits)&&rowBytes*height<=16*1024*1024&&filtered.length===(rowBytes+1)*height){
    let raw=pngUnfilter(filtered,rowBytes,bpp,height),alternate=pngRefilter(raw,rowBytes,bpp,height),candidate=await imageDeflate(alternate);
    if(candidate.length<best.length&&bytesEqual(raw,pngUnfilter(await imageDeflate(candidate,true),rowBytes,bpp,height)))best=candidate;
   }
  }catch{} // no stream support/large image: original coded bytes remain valid
 }
 let result=joinImageBytes([a.subarray(0,8),...chunks.slice(0,start),makePngIdat(best),...chunks.slice(stop+1)]);
 return result.length<a.length?result:a;
}
// GIF: keep the original logical screen, frame descriptors, color tables, GCEs,
// application/comment/plain-text extensions, frame order, delays and disposal. Each
// frame's LZW stream is repacked, optionally recompressed, then decoded and compared.
function gifReadSubblocks(a,pos){let parts=[],start=pos;for(;;){if(pos>=a.length)throw Error('Truncated GIF');let n=a[pos++];if(!n)break;if(pos+n>a.length)throw Error('Truncated GIF sub-block');parts.push(a.subarray(pos,pos+n));pos+=n;}return {data:joinImageBytes(parts),start,end:pos};}
function gifPackSubblocks(data){let a=new Uint8Array(data.length+Math.ceil(data.length/255)+1),p=0;for(let i=0;i<data.length;i+=255){let n=Math.min(255,data.length-i);a[p++]=n;a.set(data.subarray(i,i+n),p);p+=n;}a[p]=0;return a;}
function gifDecodeLzw(data,min,count){
 if(min<2||min>8||count<=0||count>16*1024*1024)throw Error('Unsupported GIF size');
 let clear=1<<min,end=clear+1,next=end+1,width=min+1,pos=0,buf=0,nb=0,old=-1,first=0,k=0,output=new Uint8Array(count),prefix=new Int16Array(4096),suffix=new Uint8Array(4096),stack=new Uint8Array(4097);
 function code(){while(nb<width){if(pos>=data.length)return -1;buf|=data[pos++]<<nb;nb+=8;}let c=buf&((1<<width)-1);buf>>>=width;nb-=width;return c;}
 for(;;){let c=code();if(c<0)throw Error('No GIF end code');if(c===clear){next=end+1;width=min+1;old=-1;continue;}if(c===end){if(k!==count)throw Error('GIF index count mismatch');return output;}
  if(old<0){if(c>=clear||k>=count)throw Error('Invalid GIF first code');output[k++]=first=c;old=c;continue;}
  let original=c,n=0;if(c===next){stack[n++]=first;c=old;}else if(c>next||c===next)throw Error('Invalid GIF dictionary code');
  while(c>=clear){if(c<end+1||c>=next||n>=4096)throw Error('GIF dictionary loop');stack[n++]=suffix[c];c=prefix[c];}
  first=c;stack[n++]=c;if(k+n>count)throw Error('Too many GIF pixels');while(n)output[k++]=stack[--n];
  if(next<4096){prefix[next]=old;suffix[next]=first;next++;if(next===(1<<width)&&width<12)width++;}
  old=original;
 }
}
function gifEncodeLzw(pixels,min){
 let clear=1<<min,end=clear+1,next=end+1,width=min+1,dict=new Map(),output=new Uint8Array(Math.ceil(pixels.length*1.6)+64),pos=0,buf=0,bits=0;
 const emit=c=>{buf|=c<<bits;bits+=width;while(bits>=8){if(pos>=output.length)throw Error('GIF encode limit');output[pos++]=buf&255;buf>>>=8;bits-=8;}};
 emit(clear);let p=pixels[0];if(p>=clear)throw Error('Invalid GIF palette index');
 for(let i=1;i<pixels.length;i++){let c=pixels[i];if(c>=clear)throw Error('Invalid GIF palette index');let key=(p<<8)|c,found=dict.get(key);if(found!==undefined){p=found;continue;}emit(p);
  if(next<4096){dict.set(key,next++);if(next>(1<<width)&&width<12)width++;}
  else{emit(clear);dict.clear();next=end+1;width=min+1;}p=c;
 }
 emit(p);if(next===(1<<width)&&width<12)width++;emit(end);if(bits)output[pos++]=buf&255;return output.subarray(0,pos);
}
function optimizeGifLossless(a){
 if(a.length<14||!['GIF87a','GIF89a'].includes(String.fromCharCode(...a.subarray(0,6))))return a;
 let pos=13;if(a[10]&128)pos+=3*(1<<((a[10]&7)+1));if(pos>a.length)return a;
 let parts=[a.subarray(0,pos)],pixelsTotal=0,frames=0;
 while(pos<a.length){let start=pos,mark=a[pos++];if(mark===0x3b){if(!frames||pos!==a.length)return a;parts.push(a.subarray(start,pos));let result=joinImageBytes(parts);return result.length<a.length?result:a;}
  if(mark===0x21){if(pos>=a.length)return a;pos++;let b=gifReadSubblocks(a,pos);pos=b.end;parts.push(a.subarray(start,pos));continue;}
  if(mark!==0x2c||pos+9>a.length)return a;let width=imageU16le(a,pos+4),height=imageU16le(a,pos+6),packed=a[pos+8];pos+=9;if(packed&128)pos+=3*(1<<((packed&7)+1));if(pos>=a.length||!width||!height)return a;
  let min=a[pos++],b=gifReadSubblocks(a,pos),best=b.data,count=width*height;frames++;pixelsTotal+=count;
  // Don't decode enormous animations; repacking the existing blocks preserves everything.
  if(pixelsTotal<=32*1024*1024&&min>=2&&min<=8){try{let pixels=gifDecodeLzw(b.data,min,count),encoded=gifEncodeLzw(pixels,min);if(encoded.length<best.length&&bytesEqual(pixels,gifDecodeLzw(encoded,min,count)))best=encoded;}catch{}}
  let packedData=gifPackSubblocks(best),original=a.subarray(pos,b.end);parts.push(a.subarray(start,pos),packedData.length<original.length?packedData:original);pos=b.end;
 }
 return a;
}
// JPEG: only remove legal FF marker-fill bytes from the pre-SOS marker stream.
// Preserve all coefficients, Huffman/quantization tables, metadata and scan bytes.
function optimizeJpegLossless(a){
 if(a.length<4||a[0]!==255||a[1]!==216)return a;
 let parts=[a.subarray(0,2)],pos=2;while(pos<a.length){let start=pos;if(a[pos]!==255)return a;while(pos<a.length&&a[pos]===255)pos++;if(pos>=a.length)return a;let mark=a[pos++];if(mark===0x00||mark===0xd8)return a;
  if(mark===0xda||mark===0xd9){parts.push(a.subarray(pos-2));let result=joinImageBytes(parts);return result.length<a.length?result:a;}
  if(mark===1||mark>=0xd0&&mark<=0xd7){parts.push(a.subarray(pos-2,pos));continue;}
  if(pos+2>a.length)return a;let n=(a[pos]<<8)|a[pos+1];if(n<2||pos+n>a.length)return a;parts.push(a.subarray(pos-2,pos+n));pos+=n;
 }
 return a;
}
// WebP: simplify a featureless extended container to its identical VP8/VP8L
// payload only when headers agree. Animated or metadata-bearing files stay untouched.
function optimizeWebpLossless(a){
 if(a.length<30||imageTag(a,0)!=='RIFF'||imageTag(a,8)!=='WEBP'||imageU32le(a,4)+8!==a.length)return a;
 let pos=12,parts=[];while(pos<a.length){if(pos+8>a.length)return a;let n=imageU32le(a,pos+4),end=pos+8+n+(n&1);if(end>a.length)return a;parts.push({tag:imageTag(a,pos),data:a.subarray(pos+8,pos+8+n),chunk:a.subarray(pos,end)});pos=end;}
 if(parts.length!==2||parts[0].tag!=='VP8X'||parts[0].data.length!==10||parts[0].data[0]!==0||parts[0].data[1]||parts[0].data[2]||parts[0].data[3])return a;
 let w=imageU24le(parts[0].data,4)+1,h=imageU24le(parts[0].data,7)+1,p=parts[1].data,actualW=0,actualH=0;if(parts[1].tag==='VP8L'&&p.length>=5&&p[0]===0x2f){let n=imageU32le(p,1);actualW=(n&0x3fff)+1;actualH=((n>>>14)&0x3fff)+1;if((n>>>28)&1)return a; // alpha flag would conflict with VP8X
 }else if(parts[1].tag==='VP8 '&&p.length>=10&&!(p[0]&1)&&p[3]===0x9d&&p[4]===1&&p[5]===0x2a){actualW=imageU16le(p,6)&0x3fff;actualH=imageU16le(p,8)&0x3fff;}else return a;
 if(w!==actualW||h!==actualH)return a;
 let header=a.slice(0,12);new DataView(header.buffer).setUint32(4,4+parts[1].chunk.length,true);return joinImageBytes([header,parts[1].chunk]);
}
async function compressImage(src){
 if(typeof src!=='string')return src;let match=/^data:(image\/(?:png|jpe?g|webp|gif|avif));base64,/i.exec(src);if(!match)return src;
 try{let raw=atob(src.slice(match[0].length));if(raw.length>35*1024*1024)return src;let a=Uint8Array.from(raw,c=>c.charCodeAt(0)),mime=match[1].toLowerCase(),out=a;
  if(mime==='image/png')out=await optimizePngLossless(a);else if(mime==='image/gif')out=optimizeGifLossless(a);else if(mime==='image/jpeg'||mime==='image/jpg')out=optimizeJpegLossless(a);else if(mime==='image/webp')out=optimizeWebpLossless(a);
  if(out.length>=a.length)return src;let data=await dataURL(new Blob([out],{type:mime}));return data.length<src.length?data:src;
 }catch{return src;}
}
// Optimize all embedded images, including questions, chapter artwork and additional
// helpers. Deduplicate identical sources, leave the original project and audio untouched.
async function optimizeProjectImages(copy){let memo=new Map();async function visit(v){for(let k of Object.keys(v)){let x=v[k];if(typeof x==='string'&&/^data:image\//i.test(x)){if(!memo.has(x))memo.set(x,await compressImage(x));v[k]=memo.get(x);}else if(x&&typeof x==='object')await visit(x);}}await visit(copy);return copy;}

async function readMedia(file){if(!/^(image\/(png|jpe?g|webp|gif|avif)|audio\/[a-z0-9.+-]+)$/i.test(file.type))throw Error('Формат файла не поддерживается. Используйте PNG, JPG, WebP, GIF или аудио.');if(file.size>35*1024*1024)throw Error('Файл слишком большой (максимум 35 МБ). Сожмите его перед загрузкой.');let v=await dataURL(file);if(!file.type.startsWith('image/'))return v;let img=new Image();img.src=v;try{await img.decode();if(!img.naturalWidth||!img.naturalHeight)throw Error();}catch{throw Error('Изображение повреждено или не поддерживается браузером. Выберите другой файл.');}return compressImage(v);}
async function optimize(){if(!ensureValid())return;toast('Оптимизирую изображения без потери качества…');let snapshot=JSON.stringify(p),mode=active,copy=JSON.parse(snapshot),before=embedCode(copy).length;await optimizeProjectImages(copy);if(active!==mode||JSON.stringify(p)!==snapshot){toast('Проект изменился. Запустите оптимизацию ещё раз.');return;}
 lightExport=copy;let after=embedCode(copy).length;modal('Код готов к копированию','<p>Исходный размер: '+formatSize(before)+'<br>После оптимизации: <b>'+formatSize(after)+'</b>. Только сжатие без потери качества; размеры, пиксели, прозрачность, анимация и аудио сохранены. Оригиналы оставлены, если безопасно уменьшить их не удалось. Материалы проекта не изменены.</p>',[{text:'Закрыть',fn:hideModal},{text:'Код для Genially',primary:true,fn:()=>{if(lightExport===copy&&active===mode&&JSON.stringify(p)===snapshot)showCode(copy);else{hideModal();toast('Проект изменился. Создайте новый код.');}}}]);}
function newTask(){modal('Новое задание','<p>Выберите механику.</p><div class="field"><select id="newType">'+typeOptions(active).map(([k,l])=>'<option value="'+k+'">'+E(l)+'</option>').join('')+'</select></div>',[{text:'Отмена',fn:hideModal},{text:'Добавить',primary:true,fn:()=>{let q=S.question($('#newType').value);hideModal();change(()=>{bank().items.push(q);if(active==='mix')bank().sequence.push(q.id);selected[active]=q.id;});}}]);}
function bulk(){modal('Добавить задания списком','<p>Каждая строка — вопрос и ответ через <b>=&gt;</b>. Например:<br>Столица России? =&gt; Москва<br>Реши $3^2$ =&gt; 9</p><textarea id="bulkInput" placeholder="Вопрос => Ответ"></textarea>',[{text:'Отмена',fn:hideModal},{text:'Добавить',primary:true,fn:()=>{let lines=$('#bulkInput').value.split('\n').map(l=>{let i=l.indexOf('=>');return i>=0?[l.slice(0,i).trim(),l.slice(i+2).trim()]:null;}).filter(x=>x&&x[0]&&x[1]);if(!lines.length){toast('Укажите хотя бы одну пару вопрос => ответ');return;}hideModal();change(()=>{let qs=lines.map((l,i)=>Object.assign(S.question('input'),{title:'Задание '+(bank().items.length+i+1),prompt:l[0],answer:l[1]}));for(const q of qs){bank().items.push(q);if(active==='mix')bank().sequence.push(q.id);}selected[active]=qs[0].id});}}]);}
function confirmModal(title,description,fn){modal(title,'<p>'+E(description)+'</p>',[{text:'Отмена',fn:hideModal},{text:'Подтвердить',fn:()=>{hideModal();fn()},primary:true}]);}
function doAction(act,el){commitEdit();if(act.startsWith('toc')&&tocAction(act,el))return;let q=current(),b=bank();switch(act){
 case 'addTask':newTask();break;case 'bulk':bulk();break;
 case 'duplicate':if(q)change(()=>{let n=S.clone(q);n.id=S.uid();n.title+=' (копия)';b.items.splice(b.items.indexOf(q)+1,0,n);if(active==='mix')b.sequence.push(n.id);selected[active]=n.id});break;
 case 'deleteTask':if(q)confirmModal('Удалить задание?','Задание также удалится из последовательности «Микс».',()=>change(()=>{b.items=b.items.filter(x=>x.id!==q.id);p.banks.mix.sequence=p.banks.mix.sequence.filter(id=>id!==q.id);selected[active]=b.items[0]?.id}));break;
 case 'moveTask':change(()=>{let i=b.items.findIndex(x=>x.id===el.dataset.id),j=i+Number(el.dataset.dir);if(j>=0&&j<b.items.length)[b.items[i],b.items[j]]=[b.items[j],b.items[i]]});break;
 case 'addOption':if(q)change(()=>q.options.push(''));break;case 'removeOptionImage':if(q)change(()=>q.optionImages[+el.dataset.i]='');break;case 'removeOption':if(q)change(()=>{let i=+el.dataset.i;q.options.splice(i,1);q.optionImages?.splice(i,1);q.correct=q.correct.filter(n=>n!==i).map(n=>n>i?n-1:n)});break;
 case 'insertMark':if(q)change(()=>{q.text+=(q.text?' ':'')+el.dataset.mark});break;
 case 'clearPath':change(()=>q.path='');break;
 case 'pathCell':if(q&&S.types[q.type][2]==='route')change(()=>{let path=S.pathCoords(q.path),pos=[+el.dataset.r,+el.dataset.c],i=path.findIndex(x=>x[0]===pos[0]&&x[1]===pos[1]);if(i>=0)path=path.slice(0,i);else path.push(pos);q.path=path.map(x=>[x[0]+1,x[1]+1].join(',')).join(';')});break;
 case 'regrid':if(q)change(()=>{let old=q.id;q.id=S.uid();p.banks.mix.sequence=p.banks.mix.sequence.map(id=>id===old?q.id:id);for(let mode of [active,'mix'])for(let e of p.banks[mode].chapters?.entries||[])e.items=e.items.map(id=>id===old?q.id:id);selected[active]=q.id;});break;
 case 'mixNative':nativeMixEdit=true;renderPanel();break;
 case 'mixRoute':nativeMixEdit=false;renderPanel();break;
 case 'addMix':{let id=$('#mixSelect')?.value;if(id)change(()=>b.sequence.push(id));break;}
 case 'allMix':change(()=>b.sequence=modeKeys.flatMap(k=>p.banks[k].items.map(q=>q.id)));break;
 case 'clearMix':if(b.sequence.length)confirmModal('Очистить «Микс»?','Задания других режимов останутся на месте.',()=>change(()=>b.sequence=[]));break;
 case 'mixMove':change(()=>{let i=+el.dataset.i,j=i+Number(el.dataset.dir);if(j>=0&&j<b.sequence.length)[b.sequence[i],b.sequence[j]]=[b.sequence[j],b.sequence[i]]});break;
 case 'mixRemove':change(()=>b.sequence.splice(+el.dataset.i,1));break;
 case 'removeAsset':change(()=>{let target=sourceFor(el.dataset.scope);if(!target)return;target[el.dataset.key]='';if(el.dataset.scope==='design'&&el.dataset.key==='heroImage')target.showHero=false;});break;
 case 'deleteExtraHero':change(()=>{b.design.extraHeroes=(b.design.extraHeroes||[]).filter(h=>h.id!==el.dataset.id);view='question';testing=false;});break;
 case 'blankProject':case 'resetDemo':confirmModal(act==='blankProject'?'Создать пустой проект?':'Вернуть заводские настройки?','Текущие задания заменятся; действие можно отменить кнопкой ↶.',()=>change(()=>{p=S.demo();if(act==='blankProject'){for(let k of modeKeys)p.banks[k].items=[];p.banks.mix.sequence=[];}active='words';p.active=active;selected={};testing=false;view='question'}));break;
 case 'save':download(JSON.stringify(p,null,2),filename()+'.slovesnik.json','application/json');toast('Проект сохранён файлом');break;
 case 'html':if(ensureValid()){download(exportHTML(p),filename()+'.html','text/html');toast('HTML готов');}break;
 case 'genially':if(ensureValid())showCode(lightExport||p);break;
 case 'light':optimize();break;
 case 'validate':if(ensureValid())toast('✓ Все задания проверены · '+items().length);break;
 case 'load':$('#loadFile').click();break;
 case 'fullscreen':$('#previewPane').classList.toggle('full');break;
 case 'device':phone=!phone;$('#deviceBtn').textContent=phone?'▯ Телефон':'▰ Компьютер';$('#previewInner').classList.toggle('phone',phone);fitPreview();break;
 case 'test':if(ensureValid()){testing=true;renderPreview();}break;case 'editMode':testing=false;view='question';renderPreview();break;
 case 'resetTest':renderPreview();break;
 case 'undo':if(undo.length){lightExport=null;redo.push(JSON.stringify(p));p=S.normalize(JSON.parse(undo.pop()));active=p.active;selected={};renderAll();scheduleSave();schedulePreview();}break;
 case 'redo':if(redo.length){lightExport=null;undo.push(JSON.stringify(p));p=S.normalize(JSON.parse(redo.pop()));active=p.active;selected={};renderAll();scheduleSave();schedulePreview();}break;
 }}
 document.addEventListener('click',e=>{const el=e.target.closest('button');if(!el||el.disabled)return;if(el.dataset.mode){active=el.dataset.mode;updateMode();return;}if(el.dataset.section){section=el.dataset.section;if(section==='chapters'){tocPreview();schedulePreview();}renderNav();renderPanel();return;}if(el.dataset.question){selected[active]=el.dataset.question;testing=false;view='question';renderPanel();schedulePreview();return;}if(el.dataset.view){view=el.dataset.view;testing=false;renderPreview();return;}if(el.dataset.theme){let keys=['bg','panel','text','accent','buttonText','cell','selected'];change(()=>{let v=S.themes[el.dataset.theme];keys.forEach((k,i)=>bank().design[k]=v[i]);bank().design.theme=el.dataset.theme});return;}if(el.dataset.action)doAction(el.dataset.action,el);});
 $('#loadFile').addEventListener('change',async e=>{let f=e.target.files[0];if(!f)return;try{let next=S.normalize(JSON.parse(await f.text()));confirmModal('Загрузить проект?','Все режимы будут заменены данными из файла. Можно отменить загрузку кнопкой ↶.',()=>{change(()=>{p=next;active=p.active;selected={};testing=false;view='question'});toast('Проект загружен');});}catch(err){toast('Ошибка загрузки: '+err.message);}e.target.value='';});
 $('#closeModal').onclick=hideModal;document.addEventListener('keydown',e=>{if(e.key==='Escape'){hideModal();$('#previewPane').classList.remove('full');}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();doAction('save',{});}});window.addEventListener('beforeunload',()=>{try{localStorage.setItem(KEY,JSON.stringify(p));}catch{}});
 // Test-only observable, no private data beyond current editor project.
 window.SlovesnikEditor={project:()=>S.clone(p),exportHTML:()=>exportHTML(p),embedCode:()=>embedCode(p),selectMode:m=>{if(S.modes[m]){active=m;updateMode();}}};
 renderAll();renderPreview();new ResizeObserver(fitPreview).observe($('.preview-stage'));loadDraft();
})();
