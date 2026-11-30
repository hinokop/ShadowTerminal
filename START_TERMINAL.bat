@echo off
setlocal
cd /d "%~dp0"
rem Regulaerer Windows-Start mit lokaler Python-Dateibruecke.
rem Optional ohne Bruecke: START_TERMINAL.bat --no-bridge
if /i "%~1"=="--no-bridge" goto ohne_bruecke
if not "%~1"=="" goto aufruf
where py >nul 2>&1
if not errorlevel 1 (
  py -3 "%~dp0terminal_lokal.py"
  if errorlevel 1 pause
  exit /b
)
python "%~dp0terminal_lokal.py"
if errorlevel 1 (
  echo Fuer den lokalen Datenbankzugriff wird Python 3 benoetigt.
  echo Ohne Dateibruecke: START_TERMINAL.bat --no-bridge
  pause
)
exit /b
:ohne_bruecke
if not "%~2"=="" goto aufruf
set "SHADOW_TERMINAL_FRAGMENT="
call "%~dp0tools\start-edge.cmd"
exit /b %errorlevel%
:aufruf
echo Aufruf: START_TERMINAL.bat [--no-bridge]
exit /b 2
