$ErrorActionPreference = 'Stop'

$project = Split-Path -Parent $PSScriptRoot
$android = Join-Path $project 'android'
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = $env:ANDROID_SDK_ROOT }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android\Sdk' }
$verifyApk = Join-Path $env:ANDROID_HOME 'build-tools\36.0.0\apksigner.bat'
if (-not (Test-Path -LiteralPath $verifyApk)) { throw 'Install Android SDK Build-Tools 36.0.0.' }

$keytool = 'keytool.exe'
if ($env:JAVA_HOME) { $keytool = Join-Path $env:JAVA_HOME 'bin\keytool.exe' }
if (-not (Get-Command $keytool -ErrorAction SilentlyContinue)) { throw 'Set JAVA_HOME to a JDK 21 installation.' }

Push-Location $project
try {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Web build failed.' }
    & npm.cmd exec -- cap sync android
    if ($LASTEXITCODE -ne 0) { throw 'Capacitor sync failed.' }

    $signingDir = Join-Path $env:USERPROFILE '.android\capicua-preview'
    New-Item -ItemType Directory -Force -Path $signingDir | Out-Null
    $passwordFile = Join-Path $signingDir 'password.txt'
    $storeFile = Join-Path $signingDir 'capicua.p12'
    if (-not (Test-Path -LiteralPath $passwordFile)) {
        if (Test-Path -LiteralPath $storeFile) { throw 'Restore the password for the existing Capicua keystore.' }
        Set-Content -LiteralPath $passwordFile -Value ([guid]::NewGuid().ToString('N')) -Encoding Ascii
    }
    $env:CAPICUA_APK_KEYSTORE = $storeFile
    $env:CAPICUA_APK_STORE_PASSWORD = (Get-Content -LiteralPath $passwordFile -Raw).Trim()
    if (-not (Test-Path -LiteralPath $storeFile)) {
        & $keytool -genkeypair -keystore $storeFile -storetype PKCS12 -alias capicua -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Capicua Preview' -storepass:env CAPICUA_APK_STORE_PASSWORD
        if ($LASTEXITCODE -ne 0) { throw 'APK signing key generation failed.' }
    }

    Set-Location $android
    & .\gradlew.bat :app:assembleRelease
    if ($LASTEXITCODE -ne 0) { throw 'Android release build failed.' }

    $apk = Join-Path $android 'app\build\outputs\apk\release\app-release.apk'
    & $verifyApk verify $apk
    if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
    $output = Join-Path $project 'artifacts\android'
    New-Item -ItemType Directory -Force -Path $output | Out-Null
    Copy-Item -LiteralPath $apk -Destination (Join-Path $output 'Capicua.apk') -Force
    Write-Output (Join-Path $output 'Capicua.apk')
} finally {
    Remove-Item Env:CAPICUA_APK_KEYSTORE, Env:CAPICUA_APK_STORE_PASSWORD -ErrorAction SilentlyContinue
    Pop-Location
}
