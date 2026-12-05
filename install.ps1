$ErrorActionPreference = 'Stop'

$manifest = Join-Path $PSScriptRoot 'package.json'
$extensionSource = Join-Path $PSScriptRoot 'karavi-opm-rtl.ts'
if (-not (Test-Path -LiteralPath $manifest -PathType Leaf) -or -not (Test-Path -LiteralPath $extensionSource -PathType Leaf)) {
	throw 'The OMP plugin manifest or extension source is missing.'
}

npm install --prefix $PSScriptRoot --no-audit --no-fund --ignore-scripts
if ($LASTEXITCODE -ne 0) { throw 'Could not prepare the karavi-opm-rtl plugin package.' }

$agentDir = (& omp config path).Trim()
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($agentDir)) {
	throw 'Could not resolve the active OMP agent directory with `omp config path`.'
}

omp plugin link $PSScriptRoot
if ($LASTEXITCODE -ne 0) { throw 'OMP could not link the local karavi-opm-rtl plugin.' }

omp config set extensionRenderers.assistantText true
if ($LASTEXITCODE -ne 0) { throw 'Could not enable OMP assistant text renderers.' }

$pluginList = omp plugin list --json | ConvertFrom-Json
if ($LASTEXITCODE -ne 0 -or -not ($pluginList.npm | Where-Object name -eq 'karavi-opm-rtl')) {
	throw 'OMP did not report karavi-opm-rtl as an installed npm/link plugin.'
}

# Keep the old standalone source recoverable after the package link is confirmed.
$legacyExtension = Join-Path $agentDir 'extensions\karavi-opm-rtl.ts'
if (Test-Path -LiteralPath $legacyExtension -PathType Leaf) {
    $backupName = 'karavi-opm-rtl.ts.' + [Guid]::NewGuid().ToString('N') + '.bak'
    Rename-Item -LiteralPath $legacyExtension -NewName $backupName
}
$sourceHash = (Get-FileHash -Algorithm SHA256 -LiteralPath $extensionSource).Hash
Write-Output "Linked OMP plugin karavi-opm-rtl from $PSScriptRoot"
Write-Output "Source hash: $sourceHash"
Write-Output "extensionRenderers.assistantText=$((& omp config get extensionRenderers.assistantText).Trim())"
