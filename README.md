# THG Historie

![THG Historie](custom_components/thg_historie/brand/icon.png)

Home-Assistant-Integration mit mitgelieferter und automatisch eingebundener Dashboard-Karte für den THG-Änderungsbericht.

**Version 1.3.0 · HA UI Kit 1.17.0**

## Installation über HACS / Community Store

1. In HACS die **Benutzerdefinierten Repositories** öffnen.
2. `https://github.com/v9h45n47mh-lab/thg-historie` hinzufügen, Kategorie **Integration**.
3. **THG Historie** herunterladen und Home Assistant neu starten.
4. Unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach **THG Historie** suchen und hinzufügen. Schulzugangsdaten werden hier nicht abgefragt.
5. Dashboard-Karte einfügen oder die vorhandene THG-Karte weiterverwenden:

   ```yaml
   type: custom:thg-report-card
   entity: sensor.thg_aenderungsbericht
   date_entity: input_datetime.thg_bericht_tag
   ```

Die Integration enthält die fertige Karte unter `custom_components/thg_historie/frontend/thg-report-card.js`. Sie liefert die Datei lokal aus und meldet sie automatisch als Frontendmodul an. Das UI Kit ist vollständig enthalten. Es ist weder ein Datei-Upload nach `www` noch ein manueller Eintrag unter Dashboard-Ressourcen erforderlich.

Das Repository wird als benutzerdefinierte HACS-Integration installiert. Es wird nicht behauptet, dass es bereits im offiziellen HACS-Standardkatalog gelistet ist.

## Umstieg von der bisherigen manuellen Karte

1. Die bisherige JS-Datei und deine THG-YAML-Dateien auf dem PC sichern.
2. Unter **Einstellungen → Dashboards → Ressourcen** alle manuell angelegten Einträge für `/local/thg-report-card.js` entfernen, einschließlich Varianten mit `?v=...`. Auch einen separat angelegten Ressourcen-Eintrag für `thg-ui-kit-1.17.0.js` entfernen, falls vorhanden. Die alten Einträge vor dem ersten Neustart mit der neuen Integration entfernen, damit nicht zuerst eine alte Kartenversion geladen wird.
3. THG Historie wie oben über HACS installieren, HA neu starten und die Integration hinzufügen.
4. Dashboard mit Strg+F5 bzw. vollständig geleertem Frontend-Cache neu laden. Die bestehende Kartenkonfiguration kann bleiben.
5. Nach erfolgreichem Test die alten Dateien `/config/www/thg-report-card.js` und gegebenenfalls `/config/www/thg-ui-kit-1.17.0.js` löschen. Andere UI-Kit-Dateien anderer Anwendungen behalten. Je nach Dateieditor wird `/config` als `/homeassistant` angezeigt.

**Weiterhin benötigt und zu behalten:**

- `packages/thg_schulabruf.yaml` mit dem vorhandenen privaten Abrufschlüssel und den Zeitplänen.
- `packages/thg_bericht.yaml` bzw. die bereits vorhandenen Berichtsdefinitionen.
- `sensor.thg_aenderungsbericht` und `input_datetime.thg_bericht_tag`.
- `input_text.thg_letzte_aenderung` mit seinem bestehenden Wert.
- Berichts-/Abrufskripte und die Automationen zur Tagesauswahl und zum regelmäßigen Schulabruf.
- THG-Kalender, Hausaufgaben- und Wecker-Anbindungen.

Diese Integration übernimmt die automatische Auslieferung der Karte. Der bestehende Abrufdienst und die Speicherung der Schulhistorie bleiben unverändert. Die Beispiel-YAML nicht nochmals parallel einrichten, wenn diese Definitionen bereits vorhanden sind.

## Alternative: Integration manuell installieren

Den gesamten Ordner `custom_components/thg_historie` nach `/config/custom_components/thg_historie` kopieren, HA neu starten und die Integration über Geräte & Dienste hinzufügen.

Optional kann die Einbindung stattdessen über die bestehende `configuration.yaml` aktiviert werden:

```yaml
thg_historie:
```

Eine der beiden Aktivierungsarten genügt. Auch bei versehentlicher gleichzeitiger YAML-/UI-Aktivierung wird das Frontend nur einmal registriert.

## Funktionen

- Tagespfeile und Datum auf einer Höhe, ohne sichtbare Beschriftung über dem Datum.
- Lesbarer Alt-/Neu-Vergleich: breite Karten mit drei Spalten, schmale Karten mit Feldnamen über zwei gleich breiten Werten.
- Mitgeliefertes Icon für THG Historie.
- Separate Reiter für **8b**, **10a** und **Schulfrei**.
- Zähler für neue, geänderte und entfernte Einträge.
- Einklappbare Kalenderarten; Faltzustände bleiben bei Datenaktualisierungen erhalten.
- Alt-/Neu-Vergleich mit ausgerichteten Feldern; geänderte neue Werte erscheinen fett.
- Gemeinsame UI-Kit-Komponenten und Home-Assistant-Themefarben.

Die Karte zeigt erkannte Änderungen. Die Zeitangaben sind Erkennungs-/Protokollierungszeiten, keine Erfassungszeiten der Schule. Betreuungskalender gehören nicht zum Vergleich.

## Vorhandenen Bericht anbinden

Der Zustand von `sensor.thg_aenderungsbericht` ist der Berichtstag. Benötigte Attribute: `tabs`, `aktualisiert`; optional `hinweise` und `ohne_zuordnung`. Das Ändern von `input_datetime.thg_bericht_tag` muss den gespeicherten Tagesbericht laden.

[`examples/thg_bericht.yaml`](examples/thg_bericht.yaml) enthält die bestehende Anbindung als Referenz. Sie setzt einen eingerichteten `rest_command.thg_schulabruf` voraus, der `report_only: true` verarbeitet und einen JSON-Bericht liefert. Nach YAML-Änderungen die Konfiguration prüfen und HA neu starten. Helfer, Skripte und Sensoren jeweils nur einmal definieren.

Der erwartete Bericht enthält `date`, `markdown`, `generated_at`, `total` und `tabs`; optional `summary_markdown`, `notes` und `unassigned`. Jeder Klassenreiter enthält `label`, `total`, `counts` und `groups`. Gruppen enthalten `kind`, `title`, `total`, `entries` und optional `omitted`. Einträge verwenden `action` (`added`, `changed`, `removed`), `time`, optional `before`, `after`, `text` und `detected_at`.

Der persönliche Abrufdienst, Zugangsdaten und gespeicherte Schuländerungen sind nicht Teil dieses Repositories.

## Entwicklung und Prüfung

```sh
npm install
npm run build
npm run check
npm test
python -m unittest discover -s tests -p 'test_*.py'
```

`src/thg-report-card.js` enthält die lesbare Kartenlogik. Das Build-Skript prüft UI-Kit-Prüfsummen und Versionsgleichheit und erzeugt sowohl das installierbare Integrationsfrontend als auch die weiterhin verfügbare eigenständige JS-Datei im Hauptverzeichnis. Die Hauptverzeichnis-Datei dient nur der bisherigen manuellen Installationsvariante.

UI-Kit-Quelle: [`v9h45n47mh-lab/ha-ui-kit`](https://github.com/v9h45n47mh-lab/ha-ui-kit), Version 1.17.0, Commit `3808a9e809c21a8d769c2ccc24649a2fb5d68907`.

Geprüft: Datumssprünge, Schaltjahre und Zeitumstellungen, HA-Dienstaufrufe, Fehlerfälle, DOM-Ereignisse, Vergleich und Escaping sowie die Integrationsregistrierung einschließlich paralleler YAML-/UI-Einrichtung und des mitgelieferten Frontends. Die HA-Schnittstellen werden dabei simuliert; eine Installation in einem echten HA-System sowie eine visuelle Desktop-/Mobilprüfung stehen noch aus.

## Lizenz

MIT. Die Original-Lizenz des UI Kits liegt unter `vendor/family-ui/1.17.0/LICENSE` und ist auch in der ausgelieferten Karte enthalten.
