/* THG report card 1.2.0 · locally bundled HA UI Kit. */
const thgEscape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const thgFieldOrder=['Datum','Klasse','Stunde','Uhrzeit','Eintrag','Fach','Aufgabe','Fälligkeit','Lehrer','Raum','Info','Beschreibung','Quelle'];
function thgRows(value) {
  // Also support previously loaded reports whose line breaks were flattened.
  const text=String(value??'').replace(/\r\n?/g,'\n').replace(/(^|\s)(Klasse|Stunde|Fach|Lehrer|Raum|Info|Quelle|Beschreibung|Aufgabe|Fälligkeit|Datum|Uhrzeit):\s*/g,'\n$2: ').trim();
  const rows=[];
  const add=(label,value)=>{
    value=value.trim();if(!value)return;
    const existing=rows.find(row=>row.label===label);
    if(existing){
      if(label==='Stunde'&&existing.value.replace(/[.\s]/g,'')===value.replace(/[.\s]/g,''))return;
      if(existing.value===value||existing.value.startsWith(value+' ('))return;
      if(value.startsWith(existing.value+' ('))existing.value=value;
      else if(!existing.value.split('\n').includes(value))existing.value+='\n'+value;
    }else rows.push({label,value});
  };
  const lines=text.split('\n').filter(line=>line.trim());
  let header=lines[0]||'';
  if(!/^(Klasse|Stunde|Fach|Lehrer|Raum|Info|Quelle|Beschreibung|Aufgabe|Fälligkeit|Datum|Uhrzeit):/.test(header)){
    lines.shift();
    const date=header.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if(date){add('Datum',`${date[3]}.${date[2]}.${date[1]}`);header=header.slice(date[0].length).replace(/^[\s·:]+/,'');}
    const hour=header.match(/^(\d+(?:\s*[–-]\s*\d+)?)\.\s*Stunde\b/);
    if(hour){add('Stunde',hour[1]+'.');header=header.slice(hour[0].length).replace(/^[\s·:]+/,'');}
    const time=header.match(/^(\d{2}:\d{2}\s*[–-]\s*\d{2}:\d{2})/);
    if(time){add('Uhrzeit',time[1]);header=header.slice(time[0].length).replace(/^[\s·:]+/,'');}
    add('Eintrag',header);
  }
  for(const line of lines){
    const field=line.match(/^(Klasse|Stunde|Fach|Lehrer|Raum|Info|Quelle|Beschreibung|Aufgabe|Fälligkeit|Datum|Uhrzeit):\s*(.*)$/);
    if(field)add(field[1],field[2]);else add('Beschreibung',line);
  }
  return rows.sort((a,b)=>thgFieldOrder.indexOf(a.label)-thgFieldOrder.indexOf(b.label));
}
function thgValue(value, title = '') {
  if (!value) return '';
  return (title ? `<h4>${thgEscape(title)}</h4>` : '') + thgRows(value).map(item =>
    row({title:item.label, description:item.value}).replace(/\n/g, '<br>')).join('');
}

function thgComparison(before, after) {
  const oldRows = thgRows(before), newRows = thgRows(after);
  const oldValues = new Map(oldRows.map(item => [item.label,item.value]));
  const newValues = new Map(newRows.map(item => [item.label,item.value]));
  const labels = [...new Set([...oldRows,...newRows].map(item => item.label))]
    .sort((a,b) => thgFieldOrder.indexOf(a)-thgFieldOrder.indexOf(b));
  return statisticsTable({label:'Änderungen im Vergleich: Alt und Neu',
    columns:[{label:'Angabe'},{label:'Alt'},{label:'Neu'}],
    rows:labels.map(label => [label,oldValues.get(label)??'–',newValues.get(label)??'–'])
  }).replace(/\n/g, '<br>');
}

function thgEntryValues(entry) {
  return entry.action === 'changed' && (entry.before || entry.after)
    ? thgComparison(entry.before,entry.after)
    : thgValue(entry.before,'Vorher') + thgValue(entry.after,entry.action === 'added' ? 'Neu eingetragen' : 'Jetzt') + thgValue(entry.text);
}

function thgValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}

class ThgReportCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this._tab = '8b';
    this._requestId = 0;
  }
  connectedCallback() { this.bind(); this.render(); }
  disconnectedCallback() { this._unbind?.(); this._unbind = null; }
  bind() {
    if (this._unbind) return;
    const unbindKit = bindUI(this.shadowRoot, ({action,data}) => {
      if (action === 'navigate' && ['8b','10a','school_free'].includes(data.page)) {
        this._tab = data.page;
        this.render();
      }
      if (action === 'previous-day') this.changeDay(-1);
      if (action === 'next-day') this.changeDay(1);
    });
    const change = event => {
      if (event.target.id === 'thg-report-date') this.selectDate(event.target.value);
    };
    const keydown = event => {
      const nav = event.target.closest('nav');
      if (!nav || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const tabs = ['8b','10a','school_free'];
      const index = tabs.indexOf(this._tab);
      this._tab = tabs[event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index+(event.key === 'ArrowRight' ? 1 : 2))%3];
      this.render();
      this.shadowRoot.querySelector(`[data-page="${this._tab}"]`)?.focus();
    };
    this.shadowRoot.addEventListener('change',change);
    this.shadowRoot.addEventListener('keydown',keydown);
    this._unbind = () => {
      unbindKit();
      this.shadowRoot.removeEventListener('change',change);
      this.shadowRoot.removeEventListener('keydown',keydown);
    };
  }
  setConfig(config) {
    this._config = {entity:'sensor.thg_aenderungsbericht',date_entity:'input_datetime.thg_bericht_tag',...config};
    if (this._hass) this.readStates();
    this.render();
  }
  readStates() {
    this._report = this._hass.states[this._config.entity];
    this._date = this._hass.states[this._config.date_entity];
    if (this._requestedDate === this._date?.state) this._requestedDate = null;
  }
  set hass(hass) {
    const oldReport = this._report, oldDate = this._date;
    const oldZone = this._hass?.config?.time_zone;
    const oldTheme = this._hass?.themes?.darkMode;
    this._hass = hass;
    if (!this._config) return;
    this.readStates();
    if (oldReport !== this._report || oldDate !== this._date || oldZone !== hass.config?.time_zone || oldTheme !== hass.themes?.darkMode) this.render();
  }
  getCardSize() { return 7; }
  getGridOptions() { return {columns:12,min_columns:6,rows:'auto'}; }
  selectedDate() {
    if (this._requestedDate) return this._requestedDate;
    if (thgValidDate(this._date?.state) && this._date.state !== '1970-01-01') return this._date.state;
    return new Intl.DateTimeFormat('sv-SE',{timeZone:this._hass?.config?.time_zone || 'Europe/Berlin'}).format(new Date());
  }
  changeDay(offset) {
    if (this._saving) return;
    // UTC arithmetic preserves calendar days across daylight-saving changes.
    const date = new Date(`${this.selectedDate()}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate()+offset);
    return this.selectDate(date.toISOString().slice(0,10));
  }
  async selectDate(value) {
    if (!this._hass || this._saving || !thgValidDate(value) || value === this.selectedDate()) return;
    const requestId = ++this._requestId;
    this._requestedDate = value;
    this._saving = true;
    this._error = '';
    this.render();
    try {
      await this._hass.callService('input_datetime','set_datetime',{entity_id:this._config.date_entity,date:value});
    } catch {
      if (requestId === this._requestId) {
        this._requestedDate = null;
        this._error = 'Der Tag konnte nicht ausgewählt werden. Bitte Verbindung prüfen.';
      }
    } finally {
      if (requestId === this._requestId) { this._saving = false; this.render(); }
    }
  }
  renderEntry(entry) {
    const actions = {added:['Neu','success'],changed:['Geändert','active'],removed:['Entfernt','error']};
    const [label,state] = actions[entry.action] || ['Änderung','neutral'];
    const detected = entry.detected_at && !isNaN(Date.parse(entry.detected_at))
      ? `<p class="hint">Erkannt ${thgEscape(new Date(entry.detected_at).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}))} Uhr</p>` : '';
    return `<article class="subpanel" data-entry="${thgEscape(entry.action)}">${row({title:`${entry.time || '–'} Uhr`,description:'Für Home Assistant protokolliert',trailing:statusBadge({label,state})})}${thgEntryValues(entry)}${detected}</article>`;
  }
  render() {
    if (!this._config || !this._hass) return;
    const focused = this.shadowRoot.activeElement;
    const focusKey = focused?.id ? ['id',focused.id] : focused?.dataset.action ? ['action',focused.dataset.action,focused.dataset.page] : null;
    const folded = new Map([...this.shadowRoot.querySelectorAll('[data-settings]')].map(element =>
      [element.dataset.settings,element.querySelector('[data-ui="collapse"]')?.getAttribute('aria-expanded') !== 'false']));
    const a = this._report?.attributes || {}, tabs = a.tabs || {};
    const selected = this.selectedDate(), ready = this._report?.state === selected, tab = tabs[this._tab];
    const labels = [['8b','8b','Klasse 8b'],['10a','10a','Klasse 10a'],['school_free','Schulfrei','Gemeinsam']];
    const title = this._tab === 'school_free' ? 'Schulfreie Tage' : `Änderungen für ${tab?.label || labels.find(t=>t[0]===this._tab)[2]}`;
    const updated = a.aktualisiert && !isNaN(Date.parse(a.aktualisiert)) ? new Date(a.aktualisiert).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'}) : '';
    const notes = Array.isArray(a.hinweise) ? a.hinweise : [];
    let content;
    if (!ready) content = loadingState('Bericht wird geladen …');
    else if (!tab) content = notice('Bitte die aktualisierte Berichtsdatei installieren und einmal den Bericht neu laden. Die bisherige Konfiguration enthält noch keine Tabs.');
    else content = row({title,description:updated ? `Stand ${updated} Uhr` : '',trailing:counter(tab.total || 0,'Änderungen')})
      + notes.map(n=>notice(n)).join('')
      + `<div class="toolbar" aria-label="Änderungen im gewählten Tab">${[['added','Neu','success'],['changed','Geändert','active'],['removed','Entfernt','error']].map(([key,label,state])=>statusBadge({label:`${tab.counts?.[key] || 0} ${label}`,state})).join('')}</div>`
      + (tab.total === 0 ? emptyState('Keine Änderungen protokolliert. Für diesen Tag liegen in diesem Tab keine neuen, geänderten oder entfernten Einträge vor.')
        : (Array.isArray(tab.groups) ? tab.groups : []).filter(group=>group.total>0).map(group=>{
          const id = `thg-${this._tab}-${String(group.kind).replace(/[^a-zA-Z0-9_-]/g,'-')}`;
          return section({id,title:group.title,trailing:counter(group.total,'Änderungen'),expanded:folded.get(id) ?? true,
            content:(group.entries || []).map(entry=>this.renderEntry(entry)).join('') + (group.omitted ? notice(`${group.omitted} weitere Änderungen stehen vollständig im HA-Logbuch.`) : '')});
        }).join(''))
      + (a.ohne_zuordnung ? notice('Weitere Einträge ohne eindeutige Klassenzuordnung stehen im vollständigen HA-Logbuch.') : '')
      + `<p class="hint">Die Zeiten zeigen, wann Änderungen erkannt bzw. für Home Assistant protokolliert wurden. Betreuungskalender sind nicht Teil dieses Vergleichs.</p>`;
    this.shadowRoot.innerHTML = `<style>${UI_CSS}</style><ha-card>
      ${navigation({label:'THG Änderungsbericht',items:labels.map(([id,label])=>({id,label})),active:this._tab,help:false,settings:false})}
      <main><h3>THG · Änderungsbericht</h3>
        <div class="week" role="group" aria-label="Berichtstag wechseln">
          ${iconButton({icon:'left',label:'Vorheriger Tag',action:'previous-day',disabled:this._saving})}
          ${field({id:'thg-report-date',label:'Berichtstag',type:'date',value:selected,disabled:this._saving})}
          ${iconButton({icon:'right',label:'Nächster Tag',action:'next-day',disabled:this._saving})}
        </div>
        ${this._error ? notice(this._error,{error:true}) : ''}
        <section aria-label="${thgEscape(title)}" aria-busy="${!ready}">${content}</section>
        ${versionInfo({frontend:'1.2.0',ui:UI_VERSION,label:'THG Bericht'})}
      </main></ha-card>`;
    // Keep changed values identifiable within the shared comparison table.
    this.shadowRoot.querySelectorAll('[data-entry="changed"] table tbody tr').forEach(tr=>{
      const cells = tr.querySelectorAll('td');
      if (cells.length === 3 && cells[1].textContent !== cells[2].textContent) {
        const strong = document.createElement('strong');
        strong.append(...cells[2].childNodes);
        cells[2].append(strong);
        cells[2].setAttribute('aria-label',`Geändert: ${cells[2].textContent}`);
      }
    });
    if (focusKey) {
      const control = [...this.shadowRoot.querySelectorAll('button,input')].find(element=>focusKey[0] === 'id'
        ? element.id === focusKey[1] : element.dataset.action === focusKey[1] && element.dataset.page === focusKey[2]);
      control?.focus({preventScroll:true});
    }
  }
}
if (!customElements.get('thg-report-card')) customElements.define('thg-report-card',ThgReportCard);
window.customCards = window.customCards || [];
if (!window.customCards.some(card=>card.type === 'thg-report-card')) window.customCards.push({type:'thg-report-card',name:'THG Änderungsbericht',description:'Tagesbericht mit Tabs für 8b, 10a und Schulfrei sowie Tagespfeilen.'});
