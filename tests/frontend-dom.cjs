const {parseHTML}=require('linkedom'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const {window}=parseHTML('<!doctype html><html><body></body></html>');
const context=vm.createContext(window);
vm.runInContext(fs.readFileSync(__dirname+'/../thg-report-card.js','utf8'),context);
const card=window.document.createElement('thg-report-card'),calls=[];
const sample={label:'Klasse 8b',total:1,counts:{changed:1},groups:[{kind:'homework',title:'Hausaufgaben',total:1,entries:[{action:'changed',time:'07:00',before:'2026-11-28 · Mathematik\nRaum: A123\nAufgabe: Erste Zeile\nAufgabe: Zweite Zeile',after:'2026-11-28 · Mathematik\nRaum: B456\nAufgabe: Erste Zeile\nAufgabe: Dritte Zeile'}]}]};
function update(date){card.hass={config:{time_zone:'Europe/Berlin'},states:{'input_datetime.thg_bericht_tag':{state:date},'sensor.thg_aenderungsbericht':{state:date,attributes:{tabs:{'8b':sample,'10a':{...sample,label:'Klasse 10a'},school_free:{total:0,counts:{},groups:[]}}}}},callService:async(...args)=>{calls.push(args);update(args[2].date);}};}
card.setConfig({});update('2026-11-28');window.document.body.append(card);
const root=card.shadowRoot,tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
  root.querySelector('[data-action="previous-day"]').click();await tick();assert.equal(root.querySelector('input').value,'2026-11-27');
  root.querySelector('[data-action="next-day"]').click();await tick();assert.equal(root.querySelector('input').value,'2026-11-28');assert.equal(calls.length,2);
  assert.equal(root.querySelector('label span').className,'visually-hidden');
  assert.equal(root.querySelector('.fui-date-navigation').querySelectorAll('button').length,2);
  const headers=[...root.querySelectorAll('thead th')].map(el=>el.textContent);assert.deepEqual(headers,['Angabe','Alt','Neu']);
  assert.equal(root.querySelectorAll('[data-entry="changed"] td strong').length,2);
  assert.ok(root.querySelector('table').innerHTML.includes('<br>'));
  root.querySelector('[data-ui="collapse"]').click();update('2026-11-28');
  assert.equal(root.querySelector('[data-ui="collapse"]').getAttribute('aria-expanded'),'false');
  root.querySelector('[data-page="10a"]').click();assert.ok(root.innerHTML.includes('Klasse 10a'));
  root.querySelector('[data-page="school_free"]').click();assert.ok(root.innerHTML.includes('Keine Änderungen protokolliert'));
  card.remove();window.document.body.append(card);const before=calls.length;
  root.querySelector('[data-action="next-day"]').click();await tick();assert.equal(calls.length,before+1);
  const input=root.querySelector('input');input.value='2026-12-04';input.dispatchEvent(new window.Event('change',{bubbles:true}));await tick();assert.equal(calls.at(-1)[2].date,'2026-12-04');
  const key=new window.Event('keydown',{bubbles:true,cancelable:true});key.key='Home';root.querySelector('[data-page="school_free"]').dispatchEvent(key);assert.equal(card._tab,'8b');
  console.log('PASS DOM event delegation: previous/next, input changes, tabs, keyboard, Alt/Neu alignment, changed fields, multiline content, fold state and reconnect');
})().catch(error=>{console.error(error);process.exit(1)});
