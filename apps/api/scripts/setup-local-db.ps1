$ErrorActionPreference = 'Stop'

$apiDir = Split-Path -Parent $PSScriptRoot
$mysqlExe = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe'
$envPath = Join-Path $apiDir '.env'

if (-not (Test-Path $mysqlExe)) {
  throw "MySQL CLI was not found at $mysqlExe"
}

function ConvertFrom-SecurePlain([System.Security.SecureString]$sec) {
  $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  try {
    return [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
  } finally {
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

function New-RandomSecret([int]$byteLen = 32) {
  $bytes = New-Object byte[] $byteLen
  [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
  return ([System.BitConverter]::ToString($bytes) -replace '-', '').ToLowerInvariant()
}

Write-Host ''
Write-Host '=== AIZDIGI Local MySQL & Backend Setup (Private Prompt) ===' -ForegroundColor Cyan
Write-Host 'Your MySQL root password and secrets are never logged, printed, or passed as CLI arguments.'
Write-Host ''

$rootUser = Read-Host 'MySQL administrator username [default: root]'
if ([string]::IsNullOrWhiteSpace($rootUser)) { $rootUser = 'root' }

$rootPassSecure = Read-Host 'Enter MySQL administrator password (hidden)' -AsSecureString
$rootPass = ConvertFrom-SecurePlain $rootPassSecure

$tempCnf = Join-Path $env:TEMP ("aizdigi_mysql_" + [System.Guid]::NewGuid().ToString('N') + '.cnf')

try {
  $cnfContent = @"
[client]
host=127.0.0.1
port=3306
user=$rootUser
password=$rootPass
"@
  [System.IO.File]::WriteAllText($tempCnf, $cnfContent, [System.Text.UTF8Encoding]::new($false))
  $rootPass = $null

  # 1. Verify connection cleanly without modifying anything unrelated
  & $mysqlExe "--defaults-extra-file=$tempCnf" -e "SELECT VERSION() AS mysql_version;" | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw 'Could not authenticate against local MySQL 8.0 with the provided administrator credentials.'
  }
  Write-Host '[OK] Authenticated to local MySQL Server.' -ForegroundColor Green

  # 2. Check existing aizdigi_dev database & aizdigi_user safely
  $dbExists = (& $mysqlExe "--defaults-extra-file=$tempCnf" -N -B -e "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME='aizdigi_dev';")
  if ($dbExists -eq 'aizdigi_dev') {
    Write-Host '[OK] Database `aizdigi_dev` already exists (preserved without modification).' -ForegroundColor Yellow
  } else {
    & $mysqlExe "--defaults-extra-file=$tempCnf" -e "CREATE DATABASE aizdigi_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    if ($LASTEXITCODE -ne 0) { throw 'Failed to create database aizdigi_dev.' }
    Write-Host '[OK] Created dedicated database `aizdigi_dev`.' -ForegroundColor Green
  }

  $existingUserCount = [int](& $mysqlExe "--defaults-extra-file=$tempCnf" -N -B -e "SELECT COUNT(*) FROM mysql.user WHERE user='aizdigi_user';")

  $appDbUser = 'aizdigi_user'
  $appDbPass = ''

  if (Test-Path $envPath) {
    $envLines = Get-Content $envPath
    $dbLine = $envLines | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
    if ($dbLine -and $dbLine -match 'mysql://([^:]+):([^@]+)@') {
      Write-Host '[OK] Existing apps/api/.env DATABASE_URL detected and will be preserved.' -ForegroundColor Yellow
      $appDbUser = $Matches[1]
    }
  }

  if ($existingUserCount -eq 0) {
    $appDbPass = New-RandomSecret 24
    $createUserSql = @"
CREATE USER 'aizdigi_user'@'localhost' IDENTIFIED BY '$appDbPass';
CREATE USER 'aizdigi_user'@'127.0.0.1' IDENTIFIED BY '$appDbPass';
GRANT ALL PRIVILEGES ON aizdigi_dev.* TO 'aizdigi_user'@'localhost';
GRANT ALL PRIVILEGES ON aizdigi_dev.* TO 'aizdigi_user'@'127.0.0.1';
FLUSH PRIVILEGES;
"@
    $createUserSql | & $mysqlExe "--defaults-extra-file=$tempCnf"
    if ($LASTEXITCODE -ne 0) { throw 'Failed to create least-privilege MySQL user aizdigi_user.' }
    Write-Host '[OK] Created dedicated `aizdigi_user` with privileges scoped strictly to `aizdigi_dev`.' -ForegroundColor Green
  } elseif (-not (Test-Path $envPath)) {
    Write-Host '[INFO] MySQL user `aizdigi_user` already exists and was NOT overwritten.' -ForegroundColor Yellow
    $existingAppPassSec = Read-Host 'Enter existing password for `aizdigi_user` (or leave blank to enter a different existing MySQL user)' -AsSecureString
    $entered = ConvertFrom-SecurePlain $existingAppPassSec
    if ([string]::IsNullOrWhiteSpace($entered)) {
      $appDbUser = Read-Host 'Enter MySQL username to configure in apps/api/.env'
      $otherSec = Read-Host "Enter password for $appDbUser (hidden)" -AsSecureString
      $appDbPass = ConvertFrom-SecurePlain $otherSec
    } else {
      $appDbPass = $entered
    }
    $entered = $null
    # Ensure scoped privileges on aizdigi_dev exist safely
    $grantSql = "GRANT ALL PRIVILEGES ON aizdigi_dev.* TO '$appDbUser'@'127.0.0.1'; GRANT ALL PRIVILEGES ON aizdigi_dev.* TO '$appDbUser'@'localhost'; FLUSH PRIVILEGES;"
    $grantSql | & $mysqlExe "--defaults-extra-file=$tempCnf" 2>$null
  }
} finally {
  if (Test-Path $tempCnf) {
    [System.IO.File]::WriteAllText($tempCnf, '')
    Remove-Item -Force $tempCnf -ErrorAction SilentlyContinue
  }
}

# 3. Create or update apps/api/.env without exposing credentials
if (-not (Test-Path $envPath)) {
  $sessionSecret = New-RandomSecret 32
  $encodedPass = [System.Uri]::EscapeDataString($appDbPass)
  $appDbPass = $null
  $envContent = @"
NODE_ENV=development
PORT=4000
FRONTEND_ORIGIN=http://localhost:5173
APP_ORIGIN=http://localhost:5173
PUBLIC_APP_URL=http://localhost:5173

DATABASE_URL="mysql://$appDbUser`:$encodedPass@127.0.0.1:3306/aizdigi_dev"

SESSION_SECRET="$sessionSecret"
SESSION_COOKIE_NAME="aizdigi_sid"
CSRF_COOKIE_NAME="aizdigi_csrf"
SESSION_TTL_HOURS=168
COOKIE_SECURE=false

MAIL_FROM="AIZDIGI <no-reply@aizdigi.local>"
MAIL_SMTP_HOST=""
MAIL_SMTP_PORT=587
MAIL_SMTP_SECURE=false
MAIL_SMTP_USER=""
MAIL_SMTP_PASS=""
"@
  [System.IO.File]::WriteAllText($envPath, $envContent, [System.Text.UTF8Encoding]::new($false))
  $encodedPass = $null
  Write-Host '[OK] Created apps/api/.env cleanly (excluded from Git).' -ForegroundColor Green
} else {
  Write-Host '[OK] Preserved existing apps/api/.env.' -ForegroundColor Yellow
}

# 4. Run Prisma validate, generate, migrate deploy, and seed
Push-Location $apiDir
try {
  npx prisma validate
  if ($LASTEXITCODE -ne 0) { throw 'Prisma schema validation failed.' }

  npx prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { throw 'Prisma migrate deploy failed.' }

  npm run prisma:seed
  if ($LASTEXITCODE -ne 0) { throw 'Database seed failed.' }

  Write-Host ''
  Write-Host '=== Next Step: One-Time Initial Admin Account Bootstrap ===' -ForegroundColor Cyan
  $adminEmail = Read-Host 'Enter initial Admin email'
  $adminName = Read-Host 'Enter initial Admin full name'
  $adminPassSec = Read-Host 'Enter strong Admin password (min 10 chars, upper+lower+digit, hidden)' -AsSecureString
  $adminPass = ConvertFrom-SecurePlain $adminPassSec

  $env:ADMIN_BOOTSTRAP_EMAIL = $adminEmail
  $env:ADMIN_BOOTSTRAP_NAME = $adminName
  $env:ADMIN_BOOTSTRAP_PASSWORD = $adminPass
  $adminPass = $null

  try {
    npm run bootstrap:admin
  } finally {
    Remove-Item Env:ADMIN_BOOTSTRAP_EMAIL -ErrorAction SilentlyContinue
    Remove-Item Env:ADMIN_BOOTSTRAP_NAME -ErrorAction SilentlyContinue
    Remove-Item Env:ADMIN_BOOTSTRAP_PASSWORD -ErrorAction SilentlyContinue
  }
} finally {
  Pop-Location
}

Write-Host ''
Write-Host 'Setup complete! You can now return to Antigravity to continue verification.' -ForegroundColor Green
