param([Parameter(Mandatory)][string]$Cache,[switch]$Smoke)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $Cache).Path
$archive=Join-Path $root 'win.zip'
if ((Get-FileHash -LiteralPath $archive).Hash -ne '3464537fa4be6b7b073f1c9b694ac2eb1f632d6ec36f6eeac9e00d8a279f188c') {
    throw 'Expected official Electron 39.2.7 win32 x64 archive'
}
$run=Join-Path $root ([guid]::NewGuid().ToString())
$bundle=Join-Path $run 'bundle'
$client=Join-Path $bundle 'resources/app'
New-Item -ItemType Directory -Path $client | Out-Null
tar.exe xf $archive -C $bundle
if ($LASTEXITCODE) {throw 'Failed extraction'}
foreach ($file in 'package.json','main.cjs','policy.cjs','preload.cjs') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination $client
}
$zip=Join-Path $run 'transfer-win-x64.zip'
tar.exe -acf $zip -C $bundle .
if ($LASTEXITCODE) {throw 'Failed packaging'}
Get-FileHash -LiteralPath $zip | Format-List
if (!$Smoke) {return}
# Instrument only a disposable extraction, never the distribution.
$test=Join-Path $run 'test'
New-Item -ItemType Directory -Path $test | Out-Null
tar.exe xf $zip -C $test
if ($LASTEXITCODE) {throw 'Failed test extraction'}
$entry=Join-Path $test 'resources/app'
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'smoke.cjs') -Destination $entry
$package=Join-Path $entry 'package.json'
$manifest=Get-Content -LiteralPath $package -Raw | ConvertFrom-Json
$manifest.main='smoke.cjs'
$manifest | ConvertTo-Json | Set-Content -LiteralPath $package -Encoding utf8NoBOM
$result=Join-Path $test 'result.txt'
$process=Start-Process -FilePath (Join-Path $test 'electron.exe') -ArgumentList @('--disable-background-networking','--no-proxy-server',('--user-data-dir="'+$run+'\profile"')) -WorkingDirectory $test -WindowStyle Hidden -PassThru
if (!$process.WaitForExit(60000)) { $process.Kill($true); throw 'Smoke timeout' }
Get-Content -LiteralPath $result
if ($process.ExitCode -ne 0 -or (Get-Content -LiteralPath $result -Tail 1) -ne 'PASS') {throw 'Native smoke failed'}
