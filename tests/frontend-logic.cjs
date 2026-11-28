const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const definitions=new Map();
class Root {
  innerHTML='';listeners=new Map();
  querySelectorAll(){return [];}
  querySelector(){return null;}
  addEventListener(event,fn){const list=this.listeners.get(event)||new Set();list.add(fn);this.listeners.set(event,list);}
  removeEventListener(event,fn){this.listeners.get(event)?.delete(fn);}
}
class HTMLElement {attachShadow(){this.shadowRoot=new Root();return this.shadowRoot;}}
const context=vm.createContext({HTMLElement,customElements:{get:name=>definitions.get(name),define:(name,type)=>definitions.set(name,type)},window:{},document:{},Intl,Date,console,MutationObserver:class{observe(){}disconnect(){}}});
vm.runInContext(fs.readFileSync(__dirname+'/../thg-report-card.js','utf8'),context);
const Card=definitions.get('thg-report-card');
const sample={label:'Klasse 8b',total:1,counts:{changed:1},groups:[{kind:'homework',title:'Hausaufgaben',total:1,entries:[{action:'changed',time:'07:00',before:'2026-11-28 · Mathematik\nRaum: A123',after:'2026-11-28 · Mathematik\nRaum: B456'}]}]};
function setup(config={}){
  const card=new Card(),calls=[];
  card.setConfig(config);
  const setDate=(date,reportDate=date)=>{card.hass={states:{[card._config.date_entity]:{state:date},[card._config.entity]:{state:reportDate,attributes:{tabs:{'8b':sample,'10a':{...sample,label:'Klasse 10a'},school_free:{total:0,counts:{},groups:[]}}}}},config:{time_zone:'Europe/Berlin'},callService:async(...args)=>{calls.push(args);setDate(args[2].date);}};};
  setDate('2026-11-28');return {card,calls,setDate};
}
(async()=>{
  const {card,calls,setDate}=setup();
  assert.match(card.shadowRoot.innerHTML,/HA UI|THG Bericht/);
  assert.match(card.shadowRoot.innerHTML,/data-action="previous-day"/);
  assert.match(card.shadowRoot.innerHTML,/data-action="next-day"/);
  assert.match(card.shadowRoot.innerHTML,/>Alt<.*>Neu</s);
  assert.match(card.shadowRoot.innerHTML,/A123/);assert.match(card.shadowRoot.innerHTML,/B456/);
  for(const [initial,offset,expected] of [
    ['2026-11-28',-1,'2026-11-27'],['2026-12-31',1,'2027-01-01'],['2027-01-01',-1,'2026-12-31'],
    ['2028-02-28',1,'2028-02-29'],['2028-02-29',1,'2028-03-01'],['2027-02-28',1,'2027-03-01'],
    ['2026-03-28',1,'2026-03-29'],['2026-03-29',1,'2026-03-30'],['2026-10-25',-1,'2026-10-24']
  ]){
    setDate(initial);await card.changeDay(offset);assert.equal(card.selectedDate(),expected);
    assert.equal(calls.at(-1)[0],'input_datetime');assert.equal(calls.at(-1)[1],'set_datetime');
    assert.equal(calls.at(-1)[2].entity_id,'input_datetime.thg_bericht_tag');assert.equal(calls.at(-1)[2].date,expected);
  }
  console.log('PASS daily arrows, month/year boundaries, leap years, daylight-saving changes and HA service mapping');
  const before=calls.length;
  for(const invalid of ['','2026-02-30','2026-13-01','garbage','2026-1-2'])await card.selectDate(invalid);
  assert.equal(calls.length,before);await card.selectDate('2026-11-12');assert.equal(card.selectedDate(),'2026-11-12');
  const hass=card._hass;
  card._hass={...hass,callService:async()=>{throw new Error('Network');}};
  await card.changeDay(1);assert.equal(card.selectedDate(),'2026-11-12');assert.match(card.shadowRoot.innerHTML,/role="alert"/);
  let release;card._hass={...hass,callService:()=>new Promise(resolve=>release=resolve)};
  const pending=card.changeDay(1);
  assert.equal(card._saving,true);assert.equal(card.selectedDate(),'2026-11-13');
  assert.match(card.shadowRoot.innerHTML,/Bericht wird geladen/);
  assert.match(card.shadowRoot.innerHTML,/data-action="previous-day"[^>]* disabled/);
  await card.changeDay(1);assert.equal(card.selectedDate(),'2026-11-13');
  release();await pending;assert.equal(card._saving,false);
  setDate('2026-11-13');assert.equal(card._requestedDate,null);assert.doesNotMatch(card.shadowRoot.innerHTML,/Bericht wird geladen/);
  console.log('PASS direct date input, invalid dates, connection errors, concurrent-click guard and asynchronous state updates');
  card._tab='10a';card.render();assert.match(card.shadowRoot.innerHTML,/Klasse 10a/);
  card._tab='school_free';card.render();assert.match(card.shadowRoot.innerHTML,/Keine Änderungen protokolliert/);
  card._tab='8b';sample.groups[0].entries=[{action:'added',time:'08:00',after:'2026-11-28 · Deutsch\nAufgabe: <img src=x onerror=alert(1)> & "Test"'}];
  card.render();assert.match(card.shadowRoot.innerHTML,/&lt;img src=x onerror=alert\(1\)&gt;/);assert.doesNotMatch(card.shadowRoot.innerHTML,/<img/);
  setDate('2026-11-14','2026-11-13');assert.match(card.shadowRoot.innerHTML,/Bericht wird geladen/);assert.doesNotMatch(card.shadowRoot.innerHTML,/data-entry="added"/);
  const other=setup({date_entity:'input_datetime.custom_report_day',entity:'sensor.custom_report'});
  await other.card.changeDay(-1);assert.equal(other.calls.at(-1)[2].entity_id,'input_datetime.custom_report_day');
  assert.equal(card._tab,'8b');other.card._tab='10a';assert.equal(card._tab,'8b');
  console.log('PASS 8b/10a/Schulfrei, Alt/Neu values, safe report escaping, stale-report suppression, configurable entities and independent instances');
  // The actual shared event delegation is used, with one binding per connection.
  card.connectedCallback();const listenerCount=()=>[...card.shadowRoot.listeners.values()].reduce((sum,list)=>sum+list.size,0);
  const count=listenerCount();card.connectedCallback();assert.equal(listenerCount(),count);
  card.disconnectedCallback();assert.equal(listenerCount(),0);card.connectedCallback();assert.equal(listenerCount(),count);
  console.log('PASS event cleanup and reconnect; syntax and UI release checksums verified separately');
})().catch(error=>{console.error(error);process.exit(1)});
