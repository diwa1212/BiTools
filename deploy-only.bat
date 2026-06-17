@echo off
setlocal enabledelayedexpansion
title Elitia BI - deploy to Vercel (no database step)
cd /d "%~dp0"
set COREPACK_ENABLE_DOWNLOAD_PROMPT=0

echo.
echo  ============================================================
echo   ELITIA BI - DEPLOY (Claude already prepared the database)
echo  ============================================================
echo.

if not exist "node_modules\next\package.json" (
  echo  Installing packages first...
  call corepack enable >nul 2>&1
  call pnpm install --reporter=append-only
)
if not exist "node_modules\next\package.json" (
  echo  [X] Install failed. Rerun me with internet connected.
  pause
  exit /b 1
)
echo  [OK] Packages ready

echo.
call npx --yes vercel whoami
if errorlevel 1 (
  echo  Log in to Vercel: choose "Continue with Email", click the link
  echo  in the email Vercel sends, then come back here.
  call npx --yes vercel login
  if errorlevel 1 (
    echo  [X] Login did not complete. Rerun me.
    pause
    exit /b 1
  )
)
echo  [OK] Vercel connected

echo.
echo  Creating the project on Vercel...
call npx --yes vercel link --yes --project elitia-bi
if errorlevel 1 (
  echo  [X] Could not link. Rerun me.
  pause
  exit /b 1
)

echo.
echo  Sending app settings to the Vercel project (for edge + runtime)...
for /f "usebackq eol=# tokens=1* delims==" %%A in (".env.vercel") do (
  if not "%%B"=="" (
    call npx --yes vercel env rm %%A production --yes >nul 2>&1
    echo %%B| call npx --yes vercel env add %%A production >nul 2>&1
    echo    set %%A
  )
)
echo  [OK] Settings saved

echo.
echo  Building and deploying (3-5 minutes)...
call npx --yes vercel --prod --yes
if errorlevel 1 (
  echo  [X] Deploy failed - copy the error above to Claude.
  pause
  exit /b 1
)

set PNAME=
for /f "delims=" %%N in ('powershell -NoProfile -Command "(Get-Content .vercel/project.json | ConvertFrom-Json).name" 2^>nul') do set PNAME=%%N
echo.
echo  ============================================================
echo   DEPLOYED. Tell Claude it is done - Claude fills the database
echo   and verifies everything from the cloud side.
if not "!PNAME!"=="" (
  echo   URL: https://!PNAME!.vercel.app
  start https://!PNAME!.vercel.app
)
echo  ============================================================
echo.
pause
