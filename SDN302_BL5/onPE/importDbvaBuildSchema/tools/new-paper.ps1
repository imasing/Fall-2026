# Tạo 1 đề ôn mới, giống trạng thái lúc vừa mở đề trong phòng thi.
#   .\tools\new-paper.ps1 01-ten-de                 -> resource = file đề phát (trắng, chưa nối DB)
#   .\tools\new-paper.ps1 01-ten-de -Starter        -> resource = starter đã nối DB + helpers
# Sau đó: bỏ JSON vào papers\<tên>\All, dán đề vào PAPER.md, rồi
#   node tools\import-db.js papers\<tên>\All <tenDB> --drop
param(
    [Parameter(Mandatory = $true)][string]$Name,
    [switch]$Starter
)
$ErrorActionPreference = 'Stop'
$root  = Split-Path -Parent $PSScriptRoot
$paper = Join-Path $root "papers\$Name"
if (Test-Path $paper) { throw "Đã có $paper" }

$res = Join-Path $paper 'resource'
New-Item -ItemType Directory -Force (Join-Path $paper 'All') | Out-Null
New-Item -ItemType Directory -Force (Join-Path $res 'dal') | Out-Null

$given = Join-Path $root '_given'
foreach ($f in 'package.json', 'package-lock.json', '.env', 'server.js') { Copy-Item (Join-Path $given $f) $res }
Copy-Item (Join-Path $given 'dal\database.js') (Join-Path $res 'dal')
if ($Starter) { Copy-Item (Join-Path $root '_template\server.js') $res -Force }

# node_modules: junction tới _given (không tải mạng, không tốn dung lượng)
cmd /c mklink /J "$res\node_modules" "$given\node_modules" | Out-Null

$tpl = @"
# $Name

> Nguồn: ...  ·  DB: ``...``  ·  Thời gian làm: 85'  ·  Bắt đầu: ....  Xong: ....

## Đề

(dán đề vào đây: schema các collection, Q1..Qn, business rules, response mẫu)

## Tự chấm

| Câu | Điểm | 200 | 400 | 404 | Ghi chú lỗi |
|---|---|---|---|---|---|
| Q1 | | | | | |
| Q2 | | | | | |
| Q3 | | | | | |
| Q4 | | | | | |
"@
Set-Content -Path (Join-Path $paper 'PAPER.md') -Value $tpl -Encoding utf8
Write-Host "OK: $paper"
Write-Host "  1) Bỏ *.json vào $paper\All"
Write-Host "  2) node tools\import-db.js papers\$Name\All <tenDB> --drop"
Write-Host "  3) Sửa MONGO_URI trong resource\.env, cd resource, npm start"
