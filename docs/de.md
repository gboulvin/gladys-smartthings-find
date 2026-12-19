# SmartThings Find

Samsung SmartTag und Galaxy Tracker: Standort und Akku über SmartThings Find

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **SmartThings Find** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

1. Melden Sie sich auf [smartthingsfind.samsung.com](https://smartthingsfind.samsung.com) mit Ihrem Samsung-Konto an.
2. Kopieren Sie in den Entwicklertools Ihres Browsers den Wert des Cookies `JSESSIONID` dieser Seite.
3. Fügen Sie ihn im Tab Konfiguration der Integration unter **Sitzungs-Cookie** ein und klicken Sie auf **Verbindung testen**.

Optional: die Schwelle für schwachen Akku (standardmäßig 20 %) und das Aktualisierungsintervall (standardmäßig 5 Minuten). Die Sitzung läuft gelegentlich ab: Wird der Status rot, fügen Sie ein neues Cookie ein. Das Cookie wird als Geheimnis gespeichert und nie protokolliert.

Samsung veröffentlicht keine offizielle API für SmartThings Find: Die Integration liest denselben Webdienst wie die Website und kann ausfallen, wenn Samsung ihn ändert.

## Verwendung

Starten Sie eine Suche im Tab Erkennung: Jeder Tracker wird ein Gerät mit zwei Funktionen, seinem **Akku** (%) und seinem **Standort** (`Breitengrad,Längengrad`). Fügen Sie sie Ihren Dashboards und Szenen hinzu. Die Verbindung läuft über die Samsung-Cloud (einen lokalen Modus gibt es nicht).

## Szenen und Dashboards

- Auslöser: **Tracker bewegt** (neuer Standort mindestens 50 m vom vorherigen entfernt; Variablen: Name, Breiten-/Längengrad, Strecke) und **Tracker-Akku schwach** (Variablen: Name, Akku). Beide lassen sich auf einen Tracker filtern.
- Aktionen: **Tracker aktualisieren** (Ausgabe: Anzahl) und **Tracker orten** (Ausgaben: gefunden, Breitengrad, Längengrad, Akku). Diese Aktionen lösen nie die Auslöser aus.
- Widget **Tracker**: Akku jedes Trackers, letzter Standort und eine Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-smartthings-find/issues).
