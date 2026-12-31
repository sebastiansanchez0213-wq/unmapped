# Bakes the Puppet City (tools/city/bake.html) into assets/city/*.png and src/sim/citydata.js.
# Needs the game folder served at http://localhost:8771.
$root = Split-Path (Split-Path $PSScriptRoot)
$dom = "$env:TEMP\citybake.html"
$p = Start-Process 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' -ArgumentList '--headless=new', '--mute-audio', '--disable-gpu', '--virtual-time-budget=600000', "--user-data-dir=$env:TEMP\unmapped-shot", '--dump-dom', "http://localhost:8771/tools/city/bake.html?r=$(Get-Random)" -RedirectStandardOutput $dom -PassThru
if (-not $p.WaitForExit(600000)) { "TIMED OUT (process $($p.Id))"; return }
$t = [IO.File]::ReadAllText($dom)
function Get-Part($id) { $m = [regex]::Match($t, "<textarea id=`"$id`"[^>]*>([\s\S]*?)</textarea>"); $m.Groups[1].Value }
"info: $(Get-Part 'info')"
if (-not (Get-Part 'data')) { return }
foreach ($n in 'ground.webp', 'things.png') { [IO.File]::WriteAllBytes("$root\assets\city\$n", [Convert]::FromBase64String((Get-Part $n.Split('.')[0]).Split(',')[1])) }
$json = (Get-Part 'data').Replace('&amp;', '&')
[IO.File]::WriteAllText("$root\src\sim\citydata.js", "// Made by tools/city/bake.ps1: what stands where in the Puppet City. Do not edit by hand.`nexport default $json;`n")
Get-ChildItem "$root\assets\city", "$root\src\sim\citydata.js" -File | ForEach-Object { "$($_.Name) $([int]($_.Length / 1024)) KB" }
