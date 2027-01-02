@echo off
rem ============================================================
rem  Shadow Terminal - interner Edge-Launcher (GPU, Geospatial V2)
rem  Oeffnet index.html in einem Edge-Anwendungsfenster (ohne
rem  Adresszeile und Tabs). Das Browserprofil liegt im Ordner
rem  "profil" im Projektstamm; Zustand, Protokoll und Kennungs-
rem  Hash reisen damit mit dem Stick. Ordner "profil" loeschen =
rem  alles auf Anfang.
rem ============================================================
setlocal EnableExtensions EnableDelayedExpansion
for %%I in ("%~dp0..") do set "SHADOW_ROOT=%%~fI\"
cd /d "%SHADOW_ROOT%"

if not exist "%SHADOW_ROOT%index.html" goto fehlt
if not exist "%SHADOW_ROOT%szenario.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%akten-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%recherche-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%fall-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%meldungen-quellen.js" goto fehlt
if not exist "%SHADOW_ROOT%meldungen-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%orte-de.js" goto fehlt
if not exist "%SHADOW_ROOT%orte-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%dokumente-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%dokumente-suche.js" goto fehlt
if not exist "%SHADOW_ROOT%vendor\pdfjs\pdfjs-text.js" goto fehlt
if not exist "%SHADOW_ROOT%meldungen-medien.js" goto fehlt
if not exist "%SHADOW_ROOT%meldungen-ansicht.js" goto fehlt
if not exist "%SHADOW_ROOT%meldungen-karte.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-locale.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-vfs.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-intel.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-exporte.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-feeds.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-recherche.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-sys.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-zustand.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-prozesse.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-dateibefehle.js" goto fehlt

if not exist "%SHADOW_ROOT%karte.js" goto fehlt
if not exist "%SHADOW_ROOT%karte2.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-geometrie.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-geometrie-profil.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-zustand-validierung.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-codec.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-migration.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-idb.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-aufloesung.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-schreiben.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-aktion.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-koordinator.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-start.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-export.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-bild-import.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-karte.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-belege.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-referenzen.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-struktur.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-bytes.js" goto fehlt
if not exist "%SHADOW_ROOT%vendor\zipjs\zip-core.min.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-zip.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-reserve.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-import.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-projektion.js" goto fehlt
if not exist "%SHADOW_ROOT%dossier-paket-export.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-sicherungen.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-nutzlast-inventar.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-geometrie-entwurf.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-messung.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-v2-quellensteuerung.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-v2-oberflaeche.js" goto fehlt
if not exist "%SHADOW_ROOT%karte-v2-anbindung.js" goto fehlt
if not exist "%SHADOW_ROOT%satellite.min.js" goto fehlt
if not exist "%SHADOW_ROOT%profil-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%arbeitsstand-modul.js" goto fehlt
if not exist "%SHADOW_ROOT%shadow-start.js" goto fehlt

set "EDGE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE if exist "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" set "EDGE=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE goto kein_edge
if /i "%~1"=="--check" exit /b 0

rem Dateiadresse bilden: Backslashes zu Schraegstrichen, Leerzeichen zu %%20
set "BASIS=%SHADOW_ROOT%"
set "URL=!BASIS:\=/!"
set "URL=!URL: =%%20!"

set "SHADOW_PLACEMENT="
if defined SHADOW_TERMINAL_WINDOW_POSITION if defined SHADOW_TERMINAL_WINDOW_SIZE set "SHADOW_PLACEMENT=--window-position=!SHADOW_TERMINAL_WINDOW_POSITION! --window-size=!SHADOW_TERMINAL_WINDOW_SIZE!"
if not defined SHADOW_PLACEMENT set "SHADOW_PLACEMENT=--window-size=1440,900"
start "" "!EDGE!" --app="file:///!URL!index.html!SHADOW_TERMINAL_FRAGMENT!" --user-data-dir="%SHADOW_ROOT%profil" --start-fullscreen --no-first-run --no-default-browser-check !SHADOW_PLACEMENT!
exit /b %errorlevel%

:fehlt
echo [err] Application files missing. Restore the project folder.
exit /b 1

:kein_edge
echo [err] Microsoft Edge not found.
exit /b 1
