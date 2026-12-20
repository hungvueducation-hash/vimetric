# Register (or remove with -Remove) the Windows scheduled tasks that fetch ad numbers.
#   powershell -ExecutionPolicy Bypass -File scripts\schedule-windows.ps1
# Hourly: last 7 days. Every night: last 30 days. Output goes to data\sync.log.
# Tasks run only while this user is logged on; missed runs start as soon as possible.
param([switch]$Remove)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$names = 'vimetric-sync-hourly', 'vimetric-sync-nightly'

if ($Remove) {
  foreach ($n in $names) { Unregister-ScheduledTask -TaskName $n -Confirm:$false -ErrorAction SilentlyContinue }
  return
}

$node = (Get-Command node).Source
New-Item -ItemType Directory -Force (Join-Path $root 'data') | Out-Null

function Register-Sync($name, $trigger, $extra) {
  # conhost --headless keeps a console window from popping up every hour.
  $arg = "--headless cmd /c `"`"$node`" --env-file=.env src\sync.ts $extra >> data\sync.log 2>&1`""
  $action = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument $arg -WorkingDirectory $root
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
  Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
}

$nextHour = (Get-Date).Date.AddHours((Get-Date).Hour + 1)
Register-Sync $names[0] (New-ScheduledTaskTrigger -Once -At $nextHour -RepetitionInterval (New-TimeSpan -Hours 1)) ''
Register-Sync $names[1] (New-ScheduledTaskTrigger -Daily -At '02:30') '--days=30'
Get-ScheduledTask -TaskName $names | Select-Object TaskName, State
