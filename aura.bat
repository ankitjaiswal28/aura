@echo off
rem AURA dev helper.  Usage: aura.bat start ^| stop ^| status
rem Handles the Pixel 8 emulator, Metro and the app. Not the backend.
setlocal
cd /d "%~dp0"

set "SDK=%ANDROID_HOME%"
if not defined SDK set "SDK=%LOCALAPPDATA%\Android\Sdk"
set "ADB=%SDK%\platform-tools\adb.exe"
set "DEVICE=emulator-5554"

if /i "%~1"=="start" goto start
if /i "%~1"=="stop" goto stop
if /i "%~1"=="status" goto status
echo Usage: aura.bat start ^| stop ^| status
exit /b 1

:start
set "FRESH="
"%ADB%" -s %DEVICE% get-state >nul 2>&1
if not errorlevel 1 goto boot
echo Starting emulator...
set "FRESH=1"
start "AURA emulator" /min "%SDK%\emulator\emulator.exe" -avd Pixel_8 -port 5554

:boot
echo Waiting for the emulator to boot...
set /a TRIES=0
:bootloop
"%ADB%" -s %DEVICE% shell getprop sys.boot_completed 2>nul | findstr /b "1" >nul
if not errorlevel 1 goto metro
set /a TRIES+=1
if %TRIES% geq 60 goto bootfail
ping -n 6 127.0.0.1 >nul
goto bootloop

:bootfail
echo The emulator did not boot within 5 minutes.
exit /b 1

:metro
curl -s -m 3 http://localhost:8081/status | findstr "packager-status:running" >nul
if not errorlevel 1 goto app
echo Starting Metro...
start "AURA Metro" /min cmd /c npm start
set /a TRIES=0
:metroloop
ping -n 3 127.0.0.1 >nul
curl -s -m 3 http://localhost:8081/status | findstr "packager-status:running" >nul
if not errorlevel 1 goto app
set /a TRIES+=1
if %TRIES% lss 30 goto metroloop
echo Metro did not start. Check the "AURA Metro" window.
exit /b 1

:app
rem Without this link the app shows "Unable to load script".
"%ADB%" -s %DEVICE% reverse tcp:8081 tcp:8081 >nul
if errorlevel 1 echo NOTE: could not link the emulator to Metro.
rem Java cannot create its socket file in AppData\Local\Temp on this PC,
rem so point it at another folder for this build.
if not exist "%USERPROFILE%\.gradle\sock" mkdir "%USERPROFILE%\.gradle\sock"
set "JAVA_TOOL_OPTIONS=-Djdk.net.unixdomain.tmpdir=%USERPROFILE:\=/%/.gradle/sock"
echo Building and launching the app...
call npx react-native run-android --device %DEVICE% --no-packager
if errorlevel 1 exit /b 1
if not defined FRESH goto backend
rem A just-booted emulator can be too slow for the first load, so open the app again.
echo Letting the emulator settle, then reopening the app...
ping -n 46 127.0.0.1 >nul
"%ADB%" -s %DEVICE% shell am force-stop com.aura
"%ADB%" -s %DEVICE% shell am start -n com.aura/.MainActivity >nul

:backend
curl -s -m 5 http://localhost:11023/health >nul 2>&1
if errorlevel 1 echo NOTE: the backend is not answering on port 11023.
exit /b 0

:stop
"%ADB%" -s %DEVICE% get-state >nul 2>&1
if errorlevel 1 goto stopmetro
echo Stopping emulator...
"%ADB%" -s %DEVICE% emu kill

:stopmetro
rem Only stop port 8081 if it really is Metro.
curl -s -m 3 http://localhost:8081/status | findstr "packager-status:running" >nul
if errorlevel 1 goto stopped
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /r /c:":8081 .*LISTENING"') do (
    echo Stopping Metro, process %%p...
    taskkill /pid %%p /t /f >nul 2>&1
)

:stopped
echo Done.
exit /b 0

:status
"%ADB%" -s %DEVICE% get-state >nul 2>&1
if errorlevel 1 (echo Emulator: stopped) else (echo Emulator: running)
curl -s -m 3 http://localhost:8081/status | findstr "packager-status:running" >nul
if errorlevel 1 (echo Metro:    stopped) else (echo Metro:    running)
curl -s -m 3 http://localhost:11023/health >nul 2>&1
if errorlevel 1 (echo Backend:  not answering) else (echo Backend:  running)
exit /b 0
