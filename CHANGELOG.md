# Änderungen

## 1.3.0 – 28.11.2026

- Sichtbare Beschriftung Berichtstag entfernt und Datum zwischen den Pfeilen auf gleicher Höhe ausgerichtet.
- Gemeinsame Vergleichstabelle aus UI Kit 1.17.0: lesbare Feldnamen, ausreichende Abstände und gleich breite Alt-/Neu-Werte auf schmalen Karten.
- THG-Icon mit Schulbuch und Historienuhr als lokale Brand-Dateien ergänzt.
- Karte und UI Kit bleiben vollständig in der Integration enthalten.

## 1.2.0 – 28.11.2026

- Als HACS-Integration mit `custom_components/thg_historie` verpackt.
- Karte und UI Kit werden bei der Installation vollständig mitgeliefert.
- Automatische lokale Auslieferung und Frontend-Anmeldung; manueller Datei-Upload und Dashboard-Ressourceneintrag entfallen.
- Einrichtung über Geräte & Dienste oder optional über `thg_historie:` in YAML.
- Idempotente Registrierung bei paralleler YAML-/UI-Einrichtung.
- Umstiegsanleitung zum Entfernen der bisherigen manuellen Ressourcen und JS-Dateien.
- Bestehender Schulabruf, Berichts-YAML und gespeicherte Änderungen werden weiterverwendet.

## 1.1.0 – 28.11.2026

- Tagespfeile links/rechts neben der direkten Datumsauswahl.
- Darstellung auf HA UI Kit 1.16.1 umgestellt und das Kit lokal in die fertige JS-Datei eingebunden.
- Reiter für 8b, 10a und Schulfrei sowie Alt-/Neu-Vergleich erhalten.
- Datumssprünge berücksichtigen Schaltjahre und Zeitumstellungen.
- Datum und Pfeile während laufender Speicherung gesperrt; Fehler setzen die Auswahl zurück.
- Veraltete Tagesberichte werden während des Wechsels nicht angezeigt.
- Faltzustände bleiben bei Datenaktualisierungen erhalten.
- Quellcode, Build-Skript, DOM-/Funktionsprüfungen und HA-Beispielkonfiguration veröffentlicht.
