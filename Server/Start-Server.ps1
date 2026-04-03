<#
.SYNOPSIS
    Starts the Work OS Server as a background process.
    Intended for Task Scheduler (at logon) or manual launch.
#>
$ServerDir = "C:\Users\salmankhan\OneDrive - Microsoft\VSCode Projects\Work OS\Server"

# Check if already running
$existing = Get-NetTCPConnection -LocalPort 3005 -ErrorAction SilentlyContinue
if ($existing) {
    Write-Host "[*] Work OS Server already running on port 3005" -ForegroundColor Yellow
    exit 0
}

# Start detached
$proc = Start-Process -FilePath "node" -ArgumentList "server.mjs" -WorkingDirectory $ServerDir -WindowStyle Hidden -PassThru
Write-Host "[OK] Work OS Server started (PID $($proc.Id)) on http://localhost:3005" -ForegroundColor Green
