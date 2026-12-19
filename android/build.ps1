param([Parameter(Mandatory)][uri]$Api)
$ErrorActionPreference='Stop'
if (!$Api.IsAbsoluteUri -or $Api.Scheme -notin 'http','https' -or $Api.UserInfo -or $Api.Query -or $Api.Fragment -or $Api.AbsolutePath -ne '/sms') { throw 'Expected API URL ending in /sms' }
Set-Location $PSScriptRoot
$sdk=Split-Path (Split-Path (Get-Command adb).Source)
$tools="$sdk/build-tools/35.0.0"
$platform="$sdk/platforms/android-35/android.jar"
$key="$HOME/.android/debug.keystore"
if (!(Test-Path $key)) { throw 'Android debug.keystore required' }
$env:Path="$env:JAVA_HOME/bin;$env:Path"
function Invoke-BuildStep($exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) { throw "Failed $exe" }
}
$out="build/"+[guid]::NewGuid().ToString('N')
New-Item -ItemType Directory -Path "$out/res/xml","$out/classes" | Out-Null
Copy-Item res/* "$out/res" -Recurse
# Internal test build only. MainActivity restricts HTTP resources to LAN addresses.
"<network-security-config><base-config cleartextTrafficPermitted='true'/></network-security-config>" | Set-Content "$out/res/xml/network.xml" -Encoding utf8NoBOM
$env:VUE_APP_BASE_URL=$Api.AbsoluteUri
Invoke-BuildStep npm.cmd --prefix ../vue3 run build
Invoke-BuildStep "$tools/aapt2.exe" compile --dir "$out/res" -o "$out/resources.zip"
Invoke-BuildStep "$tools/aapt2.exe" link -I $platform --manifest AndroidManifest.xml -o "$out/base.apk" "$out/resources.zip"
Invoke-BuildStep javac -encoding UTF-8 --release 8 -classpath $platform -d "$out/classes" MainActivity.java PhotoFile.java UpdateFile.java AppUpdate.java
Invoke-BuildStep jar cf "$out/app.jar" -C "$out/classes" .
Invoke-BuildStep "$tools/d8.bat" --lib $platform --min-api 26 --output $out "$out/app.jar"
# jar normalizes nested Windows asset paths to APK forward slashes.
Copy-Item ../vue3/dist/build/h5 "$out/assets" -Recurse
Invoke-BuildStep jar uf "$out/base.apk" -C $out classes.dex -C $out assets
$entries = & jar tf "$out/base.apk"
if ($entries -match '\\' -or $entries -notcontains 'assets/index.html' -or !($entries -match '^assets/assets/index-.*js$')) { throw 'Invalid asset paths' }
Invoke-BuildStep "$tools/zipalign.exe" -p 4 "$out/base.apk" "$out/aligned.apk"
foreach ($icon in 'study-target','study-search','study-cloud') {
    if ($entries -notcontains "assets/static/$icon.svg") { throw "Missing study icon: $icon" }
}
$version=([xml](Get-Content AndroidManifest.xml -Raw)).manifest.versionName
$apk="$out/Xianxue-Student-$version-test.apk"
Invoke-BuildStep "$tools/apksigner.bat" sign --ks $key --ks-key-alias androiddebugkey --ks-pass pass:android --key-pass pass:android --out $apk "$out/aligned.apk"
Invoke-BuildStep "$tools/apksigner.bat" verify --verbose $apk
Invoke-BuildStep "$tools/zipalign.exe" -c 4 $apk
Copy-Item $apk build/
Get-FileHash $apk | Format-List
