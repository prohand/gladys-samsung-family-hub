# Samsung Family Hub

Blicken Sie aus Gladys in Ihren Samsung Family Hub Kühlschrank: Die Fotos seiner Innenkameras erscheinen als Gladys-Kameras, auf Ihren Dashboards und in Ihren Szenen. Alles bleibt in Ihrem Heimnetz: Die Integration liest den Kühlschrank direkt, ohne Samsung-Cloud und ohne Samsung-Konto.

## Voraussetzungen

- Ein Samsung Family Hub Kühlschrank mit Innenkameras, im selben Netzwerk wie Gladys.
- Eine feste IP-Adresse für den Kühlschrank: Reservieren Sie eine im Router (DHCP-Reservierung), damit sich die Adresse nicht ändert.

Der Kühlschrank macht neue Fotos, wenn seine Tür geschlossen wird; ein neues Foto lässt sich nicht erzwingen. Ein Foto kann daher mehrere Stunden alt sein, das ist normal.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store der externen Integrationen.
2. Suchen Sie **Samsung Family Hub** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** der Integration:

- **IP-Adresse des Kühlschranks**: die Adresse des Kühlschranks in Ihrem Netz, zum Beispiel `192.168.1.50`. Sie finden sie in der Geräteliste Ihres Routers oder in den WLAN-Einstellungen des Kühlschrank-Displays.
- **Aktualisierungsintervall (s)**: wie oft Gladys die Fotos liest, 60 bis 3600 Sekunden (standardmäßig 300).

Speichern Sie und klicken Sie dann auf **Verbindung testen**: Die Meldung nennt die Anzahl der Innenkameras, die geantwortet haben. Der Verbindungsstatus wird auch oben auf dem Bildschirm angezeigt.

## Verwendung

Öffnen Sie den Tab **Entdecken** und fügen Sie die Kameras hinzu: eine Gladys-Kamera pro Innenkamera des Kühlschranks (meist drei, eine pro Fachebene). Jede Kamera zeigt das letzte Foto, das Gladys aktualisiert, sobald der Kühlschrank ein neues macht. Fügen Sie sie mit dem Standard-Widget **Kamera** einem Dashboard hinzu oder senden Sie ein Foto mit der Szenenaktion **Kamerabild senden**.

## Szenen und Dashboards

**Szenenauslöser**

- **Neues Kühlschrankfoto**: Eine Innenkamera hat ein neues Foto gemacht (meist nachdem die Tür geschlossen wurde). Sie können ihn auf eine Kamera beschränken; die Szene erhält die Kameranummer.
- **Kühlschrank nicht erreichbar**: Der Kühlschrank antwortet im Netz nicht mehr (mit dem Grund).
- **Kühlschrank wieder erreichbar**: Der Kühlschrank antwortet wieder (mit der Anzahl der Kameras).

**Szenenaktion**

- **Kühlschrankfotos aktualisieren**: Liest sofort alle Kameras und aktualisiert die Gladys-Kameras. Gibt die Anzahl der Kameras und der neuen Fotos zurück. Praktisch vor dem Senden eines Fotos, zum Beispiel beim Verlassen des Supermarkts.

**Dashboard-Widget**

- **Im Kühlschrank**: das letzte Foto einer Innenkamera (der ersten oder der in den Widget-Einstellungen gewählten), die Verbindung des Kühlschranks, wann das letzte neue Foto kam, und ein Knopf **Aktualisieren**.

## Fehlerbehebung

- **Der Kühlschrank antwortet nicht**: Prüfen Sie die IP-Adresse, ob der Kühlschrank eingeschaltet und mit dem WLAN verbunden ist und ob Gladys sein Netz erreicht. Die Integration liest den Kühlschrank über Port 17654.
- **Kein Foto**: Öffnen und schließen Sie die Kühlschranktür und klicken Sie dann auf **Aktualisieren**.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/prohand/gladys-samsung-family-hub/issues).
