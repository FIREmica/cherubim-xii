param([string]$VerificationDirectory = '', [switch]$CouncilCoverage)
$ErrorActionPreference = 'Stop'
$chxRepo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$chxVerify = $chxRepo
if ($VerificationDirectory) {
  $chxVerify = [IO.Path]::GetFullPath($VerificationDirectory)
  $chxAllowed = [IO.Path]::GetFullPath('C:\Users\micahael\.codex\worktrees\chx005-experiment\cherubim-xii')
  if ($chxVerify -ne $chxRepo -and $chxVerify -ne $chxAllowed) { throw 'Destino de verificación no autorizado' }
  $chxCommon = git -C $chxVerify rev-parse --path-format=absolute --git-common-dir
  if ($LASTEXITCODE -ne 0 -or [IO.Path]::GetFullPath($chxCommon) -ne (Join-Path $chxRepo '.git')) { throw 'Worktree ajeno al repositorio' }
}
$chxCluster = Join-Path $chxRepo 'var/custodia-postgres'
$chxData = Join-Path $chxCluster 'data'
$chxReceipt = Join-Path $chxCluster 'ownership.json'
if (-not (Test-Path -LiteralPath $chxReceipt)) { throw 'Preparar un clúster nuevo aislado según docs/PERSISTENCE_ARCHITECTURE.md; no adoptar bases existentes.' }
$chxOwner = Get-Content -LiteralPath $chxReceipt -Raw | ConvertFrom-Json
if ($chxOwner.project -ne 'CHERUBIM XII' -or $chxOwner.directory -ne $chxCluster -or $chxOwner.port -ne 55492) { throw 'Propiedad del clúster no confirmada' }
Push-Location $chxVerify
$chxPreviousUrl = $env:CHX_TEST_PG_URL
try {
  pg_ctl -D $chxData status *> $null
  if ($LASTEXITCODE -ne 0) {
    if (Get-NetTCPConnection -LocalPort 55492 -State Listen -ErrorAction SilentlyContinue) { throw 'Puerto ocupado; no intervenir otro proceso' }
    pg_ctl -D $chxData -l (Join-Path $chxCluster 'server.log') -o '-h 127.0.0.1 -p 55492 -c max_connections=20' -w start
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar PostgreSQL temporal' }
  }
  $chxPassword = [IO.File]::ReadAllText((Join-Path $chxCluster 'password'))
  $env:CHX_TEST_PG_URL = 'postgres://chx_custodia:' + $chxPassword + '@127.0.0.1:55492/chx_custodia'
  npm run verify
  if ($LASTEXITCODE -ne 0) { throw 'Suite local fallida' }
  if ($CouncilCoverage) {
    node --test --experimental-test-coverage --test-coverage-include=dist/src/council/*.js --test-coverage-include=dist/src/console/council.js dist/tests/council*.test.js
    if ($LASTEXITCODE -ne 0) { throw 'Cobertura focalizada del Consejo fallida' }
  }
} finally {
  $env:CHX_TEST_PG_URL = $chxPreviousUrl
  pg_ctl -D $chxData -m fast -w stop
  Pop-Location
}
