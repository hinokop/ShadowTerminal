@echo off
setlocal
cd /d "%~dp0"
rem Regulaerer Windows-Start mit lokaler Python-Dateibruecke.
rem Optional ohne Bruecke: START_TERMINAL.bat --no-bridge
if /i "%~1"=="--no-bridge" goto ohne_bruecke
if not "%~1"=="" goto aufruf
where py >nul 2>&1
if not errorlevel 1 (
  py -3 -c "import sys; sys.exit(sys.version_info.major != 3)" >nul 2>&1
  if not errorlevel 1 goto mit_py
)
where python >nul 2>&1
if not errorlevel 1 (
  python -c "import sys; sys.exit(sys.version_info.major != 3)" >nul 2>&1
  if not errorlevel 1 goto mit_python
)
echo [err] Python 3 not found. Start without file bridge: START_TERMINAL.bat --no-bridge
pause
exit /b 1
:mit_py
title tor
py -3 "%~dp0terminal_lokal.py"
goto ende_bruecke
:mit_python
title tor
python "%~dp0terminal_lokal.py"
:ende_bruecke
set "SHADOW_EXIT=%errorlevel%"
if not "%SHADOW_EXIT%"=="0" pause
exit /b %SHADOW_EXIT%
:ohne_bruecke
if not "%~2"=="" goto aufruf
set "SHADOW_TERMINAL_FRAGMENT="
call "%~dp0tools\start-edge.cmd"
set "SHADOW_EXIT=%errorlevel%"
if not "%SHADOW_EXIT%"=="0" pause
exit /b %SHADOW_EXIT%
:aufruf
echo Aufruf: START_TERMINAL.bat [--no-bridge]
exit /b 2
