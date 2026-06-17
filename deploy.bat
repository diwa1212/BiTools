@echo off
setlocal enabledelayedexpansion
title Elitia BI - one-click deploy
cd /d "%~dp0"
set COREPACK_ENABLE_DOWNLOAD_PROMPT=0

echo.
echo  ============================================================
echo   ELITIA BI - DEPLOY TO THE INTERNET
echo   Folder: %CD%
echo  ============================================================
echo.

if not exist package.json (
  echo  [X] package.json not found here. Keep this file inside the
  echo      project folder.
  pause
  exit /b 1
)

where node >nul 2>&1
if errorlevel 1 (
  echo  [X] Node.js missing. Opening nodejs.org - install LTS, rerun me.
  start https://nodejs.org
  pause
  exit /b 1
)
for /f "delims=" %%V in ('node -v') do echo  [OK] Node.js %%V found

call corepack enable >nul 2>&1
where pnpm >nul 2>&1
if errorlevel 1 call npm install -g pnpm >nul 2>&1
where pnpm >nul 2>&1
if errorlevel 1 (
  echo  [X] pnpm setup failed. Right-click me - Run as administrator, once.
  pause
  exit /b 1
)
echo  [OK] pnpm ready

echo.
echo  Installing project packages...
call pnpm install --reporter=append-only
if not exist "node_modules\next\package.json" (
  echo  [X] Install failed. Check internet and rerun me.
  pause
  exit /b 1
)
echo  [OK] Project installed

echo.
echo  Filling your Supabase database with the demo dataset...
call pnpm db:push
if errorlevel 1 (
  echo.
  echo  [X] Could not reach the database. FIX: supabase.com/dashboard -
  echo      your project - Connect - copy the "Session pooler" string -
  echo      paste as DATABASE_URL in .env.local with your password - rerun me.
  pause
  exit /b 1
)
echo  [OK] Database is seeded

echo.
call npx --yes vercel whoami
if errorlevel 1 (
  echo  Logging in to Vercel - choose "Continue with Email", click the
  echo  verify link Vercel emails you, then return here.
  call npx --yes vercel login
  if errorlevel 1 (
    echo  [X] Login did not complete. Rerun me.
    pause
    exit /b 1
  )
)
echo  [OK] Vercel account connected

echo.
echo  Linking this folder to a Vercel project...
call npx --yes vercel link --yes
if errorlevel 1 (
  echo  [X] Could not link. Rerun me.
  pause
  exit /b 1
)

echo.
echo  Sending app settings to Vercel...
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
  echo  [X] Deploy failed - copy the error text above to Claude.
  pause
  exit /b 1
)

set PNAME=
for /f "delims=" %%N in ('powershell -NoProfile -Command "(Get-Content .vercel/project.json | ConvertFrom-Json).name" 2^>nul') do set PNAME=%%N
echo.
echo  ============================================================
echo   DONE. Your app is live.
if not "!PNAME!"=="" (
  echo   URL: https://!PNAME!.vercel.app
  start https://!PNAME!.vercel.app
) else (
  echo   Your URL is the Production link printed just above.
)
echo  ============================================================
echo.
pause
