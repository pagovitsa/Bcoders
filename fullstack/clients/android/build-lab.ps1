# Windows SDK 36 fallback for this dependency-free synthetic Java client only.
param([Parameter(Mandatory)][string]$OutputDirectory,
      [string]$Sdk="$env:LOCALAPPDATA\Android\Sdk",
      [string]$Jdk="$env:LOCALAPPDATA\Android\jdk-21")
$ErrorActionPreference = 'Stop'
function Invoke-LabTool([string]$file, [string[]]$arguments) {
    & $file @arguments
    if ($LASTEXITCODE -ne 0) { throw "$file failed ($LASTEXITCODE)" }
}
$tools = Join-Path $Sdk 'build-tools\36.0.0'
$api = Join-Path $Sdk 'platforms\android-36\android.jar'
$source = Join-Path $PSScriptRoot 'src\main'
$dir = (New-Item -ItemType Directory -Path $OutputDirectory).FullName
Push-Location -LiteralPath $dir
try {
    [xml]$manifest = Get-Content -Raw -Encoding utf8 -LiteralPath "$source\AndroidManifest.xml"
    $manifest.manifest.SetAttribute('package','gr.bcoders.lab')
    $manifest.Save("$dir\AndroidManifest.xml")
    Invoke-LabTool "$tools\aapt2.exe" @('compile','--dir',"$source\res",'-o','resources.zip')
    Invoke-LabTool "$tools\aapt2.exe" @('link','--manifest','AndroidManifest.xml','--min-sdk-version','26','--target-sdk-version','35','--version-code','1','--version-name','1.0','-I',$api,'-o','base.apk','resources.zip')
    $files = (Get-ChildItem -LiteralPath "$source\java" -Recurse -Filter '*.java').FullName
    Invoke-LabTool "$Jdk\bin\javac.exe" (@('-encoding','UTF-8','-source','8','-target','8','-bootclasspath',$api,'-classpath',"$tools\core-lambda-stubs.jar",'-d','classes') + $files)
    Invoke-LabTool "$Jdk\bin\jar.exe" @('cf','classes.jar','-C','classes','.')
    Invoke-LabTool "$Jdk\bin\java.exe" @('-cp',"$tools\lib\d8.jar",'com.android.tools.r8.D8','--min-api','26','--lib',$api,'--output','.','classes.jar')
    Invoke-LabTool "$Jdk\bin\jar.exe" @('uf','base.apk','classes.dex')
    Invoke-LabTool "$tools\zipalign.exe" @('-p','4','base.apk','aligned.apk')
    $env:BC_LAB_STORE_PASSWORD = [guid]::NewGuid().ToString('N')
    try {
        Invoke-LabTool "$Jdk\bin\keytool.exe" @('-genkeypair','-alias','lab','-keystore','temporary.p12','-storepass:env','BC_LAB_STORE_PASSWORD','-keyalg','RSA','-keysize','2048','-validity','7','-dname','CN=Bcoders Synthetic Lab')
        Invoke-LabTool "$Jdk\bin\java.exe" @('-jar',"$tools\lib\apksigner.jar",'sign','--ks','temporary.p12','--ks-pass','env:BC_LAB_STORE_PASSWORD','--out','lab.apk','aligned.apk')
    } finally {
        Remove-Item Env:BC_LAB_STORE_PASSWORD
        if (Test-Path -LiteralPath "$dir\temporary.p12") { Remove-Item -LiteralPath "$dir\temporary.p12" }
    }
    Invoke-LabTool "$Jdk\bin\java.exe" @('-jar',"$tools\lib\apksigner.jar",'verify','--verbose','lab.apk')
    Invoke-LabTool "$tools\zipalign.exe" @('-c','-p','4','lab.apk')
    Invoke-LabTool "$tools\aapt2.exe" @('dump','badging','lab.apk')
    Get-FileHash -LiteralPath "$dir\lab.apk"
} finally { Pop-Location }
