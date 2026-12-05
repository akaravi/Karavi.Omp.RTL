$ErrorActionPreference = 'Stop'

$packageName = 'karavi-omp-rtl'
$legacyName = 'karavi-opm-rtl'
$manifest = Join-Path $PSScriptRoot 'package.json'
$extensionSource = Join-Path $PSScriptRoot 'karavi-omp-rtl.ts'

if (-not (Test-Path -LiteralPath $manifest -PathType Leaf) -or -not (Test-Path -LiteralPath $extensionSource -PathType Leaf)) {
    throw 'The OMP plugin manifest or extension source is missing.'
}
if (-not (Get-Command omp -ErrorAction SilentlyContinue)) {
    throw 'The `omp` command is not on PATH. Install Oh My Pi first: https://omp.sh/install'
}

# `omp plugin link` does not install the plugin's runtime dependencies.
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'node_modules\bidi-shaper') -PathType Container)) {
    if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
        throw 'node_modules is missing and npm is unavailable. Run `npm install --omit=dev` in the repository, or install the plugin from Git instead: omp plugin install https://github.com/akaravi/Karavi.Omp.RTL.git'
    }
    npm install --prefix $PSScriptRoot --omit=dev --no-audit --no-fund --ignore-scripts
    if ($LASTEXITCODE -ne 0) { throw 'Could not install the plugin runtime dependencies.' }
}

$installed = omp plugin list --json | ConvertFrom-Json
if ($installed.npm | Where-Object name -eq $legacyName) {
    Write-Output "Removing the outdated $legacyName plugin link."
    omp plugin uninstall $legacyName
    if ($LASTEXITCODE -ne 0) { throw "Could not uninstall the outdated $legacyName plugin." }
}

omp plugin install $PSScriptRoot
if ($LASTEXITCODE -ne 0) { throw "OMP could not install the local $packageName plugin." }

omp config set extensionRenderers.assistantText true
if ($LASTEXITCODE -ne 0) { throw 'Could not enable OMP assistant text renderers.' }

$pluginList = omp plugin list --json | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or -not ($pluginList.npm | Where-Object name -eq $packageName)) {
    throw "OMP did not report $packageName as an installed npm/link plugin."
}

# Keep a legacy standalone source recoverable after the package link is confirmed.
$agentDir = (& omp config path).Trim()
if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($agentDir)) {
    foreach ($legacyFile in @('karavi-opm-rtl.ts', 'karavi-omp-rtl.ts')) {
        $legacyExtension = Join-Path $agentDir "extensions\$legacyFile"
        if (Test-Path -LiteralPath $legacyExtension -PathType Leaf) {
            $backupName = $legacyFile + '.' + [Guid]::NewGuid().ToString('N') + '.bak'
            Rename-Item -LiteralPath $legacyExtension -NewName $backupName
            Write-Output "Backed up the legacy standalone extension to $backupName"
        }
    }
}

$sourceHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $extensionSource).Hash
Write-Output "Installed OMP plugin $packageName from $PSScriptRoot"
Write-Output "Source hash: $sourceHash"
Write-Output "extensionRenderers.assistantText=$((& omp config get extensionRenderers.assistantText).Trim())"
Write-Output 'Restart OMP, then run /rtl-read or ask a Persian question.'
