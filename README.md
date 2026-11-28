# THG Historie

Änderungsbericht für Home Assistant: protokollierte Schuleinträge nach Tag, Klasse und Kalenderart anzeigen.

**Version 1.1.0 · HA UI Kit 1.16.1**

## Funktionen

- Pfeile links/rechts wechseln zum vorherigen/nächsten Kalendertag. Das Datum kann direkt ausgewählt werden.
- Separate Reiter für **8b**, **10a** und **Schulfrei**.
- Zähler für neue, geänderte und entfernte Einträge.
- Einklappbare Kalenderarten; Faltzustände bleiben bei Datenaktualisierungen erhalten.
- Alt-/Neu-Vergleich mit ausgerichteten Feldern; geänderte neue Werte erscheinen fett.
- Gemeinsame UI-Kit-Komponenten und Home-Assistant-Themefarben.
- Die fertige Karte enthält das UI Kit vollständig lokal. Für die Anzeige sind keine zusätzlichen Downloads zur Laufzeit erforderlich.

Die Karte zeigt **erkannte Änderungen**, nicht sämtliche aktuellen Termine. Die Zeitangaben sind Erkennungs-/Protokollierungszeiten, keine Erfassungszeiten der Schule. Betreuungskalender gehören nicht zum Vergleich.

## Voraussetzungen

Die Karte verwendet den vorhandenen THG-Änderungsbericht in Home Assistant:

- `sensor.thg_aenderungsbericht` mit Berichtstag als Zustand und den Attributen `tabs`, `aktualisiert`, optional `hinweise` und `ohne_zuordnung`.
- `input_datetime.thg_bericht_tag` als Datumsauswahl.
- Eine Automation, die beim Ändern dieses Datums den gespeicherten Tagesbericht lädt.

Dieses Repository enthält die Karte und ein Beispiel für ihre HA-Anbindung. Der persönliche THG-Abrufdienst, seine Zugangsdaten und das gespeicherte Änderungsjournal werden hier nicht mitgeliefert. Die Karte führt keine direkte Anmeldung an der Schul-App durch.

## Karte installieren oder aktualisieren

1. Die Datei [`thg-report-card.js`](thg-report-card.js) herunterladen. Bei GitHub die Datei öffnen und **Raw/Download raw file** verwenden.
2. Nach `/config/www/thg-report-card.js` kopieren und eine vorhandene Datei ersetzen. Bei Installationen, die den Konfigurationsordner als `/homeassistant` anzeigen, lautet der Pfad `/homeassistant/www/thg-report-card.js`.
3. Unter **Einstellungen → Dashboards → Ressourcen** genau eine Ressource registrieren bzw. die vorhandene ändern:

   ```text
   /local/thg-report-card.js?v=1.1.0
   ```

   Typ: **JavaScript-Modul**. Die Ressourcenverwaltung ist gegebenenfalls nur mit aktiviertem erweitertem Modus sichtbar.
4. Dashboard vollständig neu laden. Bei einem reinen Kartenupdate ist kein HA-Neustart erforderlich.
5. Die Karte im Dashboard über den Code-Editor einfügen:

   ```yaml
   type: custom:thg-report-card
   entity: sensor.thg_aenderungsbericht
   date_entity: input_datetime.thg_bericht_tag
   ```

Für die fertige `thg-report-card.js` reicht diese eine Datei. `src/`, `vendor/` und Node.js werden auf dem Home-Assistant-System nicht benötigt.

## Vorhandenen THG-Abruf anbinden

[`examples/thg_bericht.yaml`](examples/thg_bericht.yaml) enthält Helfer, Berichtsskript, Sensor und die Automation zur Tagesauswahl. Das Beispiel setzt einen bereits eingerichteten `rest_command.thg_schulabruf` voraus, der `report_only: true` verarbeitet und einen Bericht als JSON zurückgibt.

Wer diese Helfer/Skripte bereits in einer anderen Package-Datei definiert hat, übernimmt nur fehlende Teile und legt keine doppelten Definitionen an. Nach YAML-Änderungen die Konfiguration prüfen und Home Assistant neu starten. Das Beispiel verändert keine Abrufzeiten oder Zugangsdaten.

Der erwartete Bericht enthält `date`, `markdown`, `generated_at`, `total` und `tabs`; optional `summary_markdown`, `notes` und `unassigned`. Jeder Klassenreiter enthält `label`, `total`, `counts` und `groups`. Gruppen enthalten `kind`, `title`, `total`, `entries` und optional `omitted`. Einträge verwenden `action` (`added`, `changed`, `removed`), `time`, optional `before`, `after`, `text` und `detected_at`.

## Entwicklung und Prüfung

```sh
npm install
npm run build
npm run check
npm test
```

`src/thg-report-card.js` enthält die lesbare Kartenlogik. Das Build-Skript prüft die Prüfsummen des fest eingebundenen UI Kits und erzeugt daraus die eigenständige Datei im Repository-Hauptverzeichnis. Das Kit stammt aus [`v9h45n47mh-lab/ha-ui-kit`](https://github.com/v9h45n47mh-lab/ha-ui-kit), Version 1.16.1, Commit `df950aa1b337b44887f48dbf6e20db65fa0ac4c7`.

Geprüft sind Datumssprünge über Monats-/Jahresgrenzen, Schaltjahre, Sommer-/Winterzeit, HA-Dienstaufrufe, Fehlerfälle, Ereignisse der Datumsauswahl und Reiter, Alt-/Neu-Vergleich, Escaping sowie das Entfernen/Wiedereinfügen der Karte. Die DOM-Prüfungen verwenden eine simulierte Browserumgebung. Eine visuelle Prüfung auf Desktop/Handy und in beiden Themes sowie ein Test im tatsächlichen Home Assistant stehen noch aus.

## Lizenz

MIT. Die Original-Lizenz des eingebundenen UI Kits liegt unter `vendor/family-ui/1.16.1/LICENSE` und ist auch in der fertigen Karte enthalten.
