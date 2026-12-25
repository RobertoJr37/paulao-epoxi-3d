param(
  [Parameter(Mandatory=$true)][string]$File,
  [string]$Pattern,
  [int]$Line = 0,
  [int]$Pad = 35,
  [switch]$Copy
)
$full = Resolve-Path $File
if ($Line -gt 0) {
  $lines = Get-Content $full
  $start = [Math]::Max(0, $Line - $Pad - 1)
  $end = [Math]::Min($lines.Count - 1, $Line + $Pad - 1)
  $out = ($start..$end | ForEach-Object { "{0,6}: {1}" -f ($_ + 1), $lines[$_] }) -join "`r`n"
} elseif ($Pattern) {
  $hits = Select-String -Path $full -Pattern $Pattern
  $out = ($hits | ForEach-Object { "{0,6}: {1}" -f $_.LineNumber, $_.Line.Trim() }) -join "`r`n"
} else {
  Write-Host "Use -Line N [-Pad 35] ou -Pattern 'termo'" -ForegroundColor Yellow
  exit 1
}
if ($Copy) { $out | Set-Clipboard; Write-Host "Copiado para o clipboard." -ForegroundColor Green }
else { Write-Output $out }