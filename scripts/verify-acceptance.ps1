$ErrorActionPreference = 'Stop'
$chxRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$chxCluster = Join-Path $chxRoot 'var/custodia-postgres'
$chxData = Join-Path $chxCluster 'data'
$chxOwner = Get-Content (Join-Path $chxCluster 'ownership.json') -Raw | ConvertFrom-Json
if ($chxOwner.project -ne 'CHERUBIM XII' -or $chxOwner.directory -ne $chxCluster -or $chxOwner.port -ne 55492) { throw 'Clúster ajeno' }
if (Get-NetTCPConnection -LocalPort 55492 -State Listen -ErrorAction SilentlyContinue) { throw 'Puerto ocupado' }
$chxOldUrl = $env:CHX_TEST_PG_URL
try {
 pg_ctl -D $chxData -l (Join-Path $chxCluster 'server.log') -o '-h 127.0.0.1 -p 55492 -c max_connections=20' -w start
 if ($LASTEXITCODE -ne 0) { throw 'Fallo al iniciar clúster propio' }
 $env:CHX_TEST_PG_URL = 'postgres://chx_custodia:' + [IO.File]::ReadAllText((Join-Path $chxCluster 'password')) + '@127.0.0.1:55492/chx_custodia'
 Push-Location (Join-Path $chxRoot 'var/chx008r-acceptance')
 try { npm run verify; if ($LASTEXITCODE -ne 0) { throw 'Verificación fallida' } } finally { Pop-Location }
} finally {
 $env:CHX_TEST_PG_URL = $chxOldUrl
 pg_ctl -D $chxData -m fast -w stop
}
