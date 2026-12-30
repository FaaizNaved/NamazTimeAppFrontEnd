# Builds the release APK from a copy at C:\nz: Windows' 260-character path limit breaks the native build in this folder.
#   powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1
$ErrorActionPreference = 'Stop'
$src = Split-Path $PSScriptRoot
$dst = 'C:\nz'
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
$env:NODE_ENV = 'production'

robocopy $src $dst /MIR /XD "$src\.git" "$src\android" "$dst\android" "$src\dist" "$src\.expo" .cxx /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "Copy failed ($LASTEXITCODE)" }
Push-Location $dst
try {
  npx expo prebuild -p android --no-install
  if ($LASTEXITCODE) { throw 'Prebuild failed' }
  Set-Location android
  .\gradlew.bat assembleRelease '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a,x86_64' --console=plain --no-daemon
  if ($LASTEXITCODE) { throw 'Build failed' }
} finally { Pop-Location }

New-Item -ItemType Directory -Force "$src\dist" | Out-Null
Copy-Item "$dst\android\app\build\outputs\apk\release\app-release.apk" "$src\dist\NamazTime.apk" -Force
Get-Item "$src\dist\NamazTime.apk" | Select-Object FullName, Length
