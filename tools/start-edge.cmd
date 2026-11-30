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
if not exist "%SHADOW_ROOT%terminal-locale.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-vfs.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-intel.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-exporte.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-recherche.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-sys.js" goto fehlt
if not exist "%SHADOW_ROOT%terminal-dateibefehle.js" goto fehlt

set "EDGE="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE if exist "%LocalAppData%\Microsoft\Edge\Application\msedge.exe" set "EDGE=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
if not defined EDGE goto kein_edge

rem Dateiadresse bilden: Backslashes zu Schraegstrichen, Leerzeichen zu %%20
set "BASIS=%SHADOW_ROOT%"
set "URL=!BASIS:\=/!"
set "URL=!URL: =%%20!"

set "SHADOW_PLACEMENT="
if defined SHADOW_TERMINAL_WINDOW_POSITION if defined SHADOW_TERMINAL_WINDOW_SIZE set "SHADOW_PLACEMENT=--window-position=!SHADOW_TERMINAL_WINDOW_POSITION! --window-size=!SHADOW_TERMINAL_WINDOW_SIZE!"
if not defined SHADOW_PLACEMENT set "SHADOW_PLACEMENT=--window-size=1440,900"
start "" "!EDGE!" --app="file:///!URL!index.html?geospatial-v2=solo!SHADOW_TERMINAL_FRAGMENT!" --user-data-dir="%SHADOW_ROOT%profil" --start-fullscreen --no-first-run --no-default-browser-check !SHADOW_PLACEMENT!
exit /b 0

:fehlt
echo index.html, szenario.js, karte-modul.js, akten-modul.js, recherche-modul.js, fall-modul.js, terminal-locale.js, terminal-vfs.js, terminal-intel.js, terminal-exporte.js, terminal-recherche.js, terminal-sys.js oder terminal-dateibefehle.js fehlt neben dieser Datei.
pause
exit /b 1

:kein_edge
echo Microsoft Edge wurde nicht gefunden.
pause
exit /b 1
