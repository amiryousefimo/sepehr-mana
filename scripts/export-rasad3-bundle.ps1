# Rasad 3 bundle exporter
# Reads SS_GOV_DW_1 and writes reports/rasad3/gov3.json.gz for the static
# governance cockpit. The website never talks to SQL at runtime: the bundle is
# built here and shipped with the site, exactly like dashboard 2's data pack.
#
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\export-rasad3-bundle.ps1

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$Inv = [Globalization.CultureInfo]::InvariantCulture

$repo  = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $repo 'reports\rasad3'
$jsonPath = Join-Path $outDir 'gov3.json'
$gzPath   = Join-Path $outDir 'gov3.json.gz'
$db = 'SS_GOV_DW_1'
$cs = "Server=lpc:localhost;Database=$db;Integrated Security=True;TrustServerCertificate=True;Connect Timeout=20"

$conn = New-Object System.Data.SqlClient.SqlConnection($cs)
$conn.Open()

function Invoke-Query([string]$sql) {
    $cmd = $conn.CreateCommand()
    $cmd.CommandText = $sql
    $cmd.CommandTimeout = 300
    $table = New-Object System.Data.DataTable
    $table.Load($cmd.ExecuteReader())
    # `return ,$table` keeps PowerShell from unrolling the DataTable into rows.
    return ,$table
}

function Num($v) {
    if ($null -eq $v -or $v -is [DBNull]) { return [double]0 }
    return [double]$v
}

function J([double]$v) {
    if ([Math]::Abs($v) -lt 0.0005) { return '0' }
    return [string]::Format($Inv, '{0:0.###}', $v)
}

function I($v) {
    if ($null -eq $v -or $v -is [DBNull]) { return 0 }
    return [int]$v
}

function Txt($v) {
    if ($null -eq $v -or $v -is [DBNull]) { return '' }
    return ([string]$v).Replace('\', '\\').Replace('"', '\"').Replace("`r", ' ').Replace("`n", ' ')
}

# ---------------------------------------------------------------- metric order
$F = @(
    'resPremBook','resPremCash','resGovBook','resGovCash','resInvBook','resInvCash',
    'usePensionBook','usePensionCash','useTreatBook','useTreatCash','useCashBenBook','useCashBenCash',
    'useAdminBook','useAdminCash','useInvestBook','useInvestCash','ctrl',
    'premExpected','premAssessed','premClaimed','premCollected','premWage','premCount','premState','premMember','premEmployer',
    'claimCalc','claimConf','claimInv','claimPaid','claimCount',
    'budApprRes','budApprUse','budRevRes','budRevUse','budActRes','budActUse','budFcRes','budFcUse',
    'treatFund','treatTotal','treatVolume','treatCount',
    'stPaid','stCount'
)
$M = $F.Count
$slot = @{}
for ($i = 0; $i -lt $M; $i++) { $slot[$F[$i]] = $i }

$cube = @{}
function Cells([int]$p, [int]$r, [int]$pl) {
    $key = "$p|$r|$pl"
    if (-not $cube.ContainsKey($key)) { $cube[$key] = [double[]]::new($M) }
    # `,` stops PowerShell from unrolling the array into a fresh copy, so the
    # caller really mutates the row stored in the map.
    return ,$cube[$key]
}
function Add-Metric([int]$p, [int]$r, [int]$pl, [string]$name, $value) {
    $cell = Cells $p $r $pl
    $cell[$slot[$name]] += (Num $value)
}

Write-Output 'export: ledger'
$l = Invoke-Query @"
SELECT PeriodKey, RegionKey, PlanKey,
 SUM(CASE WHEN Direction=N'منبع' AND Account LIKE N'حق%بیمه' THEN BookValue ELSE 0 END) a0,
 SUM(CASE WHEN Direction=N'منبع' AND Account LIKE N'حق%بیمه' THEN CashValue ELSE 0 END) a1,
 SUM(CASE WHEN Direction=N'منبع' AND Account=N'سهم و حمایت دولت' THEN BookValue ELSE 0 END) a2,
 SUM(CASE WHEN Direction=N'منبع' AND Account=N'سهم و حمایت دولت' THEN CashValue ELSE 0 END) a3,
 SUM(CASE WHEN Direction=N'منبع' AND Account=N'عواید سرمایه‌گذاری' THEN BookValue ELSE 0 END) a4,
 SUM(CASE WHEN Direction=N'منبع' AND Account=N'عواید سرمایه‌گذاری' THEN CashValue ELSE 0 END) a5,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'مستمری' THEN BookValue ELSE 0 END) a6,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'مستمری' THEN CashValue ELSE 0 END) a7,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'درمان' THEN BookValue ELSE 0 END) a8,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'درمان' THEN CashValue ELSE 0 END) a9,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'مزایای نقدی' THEN BookValue ELSE 0 END) b0,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'مزایای نقدی' THEN CashValue ELSE 0 END) b1,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'هزینه مشترک اداری' THEN BookValue ELSE 0 END) b2,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'هزینه مشترک اداری' THEN CashValue ELSE 0 END) b3,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'سرمایه‌گذاری و شرکت‌ها' THEN BookValue ELSE 0 END) b4,
 SUM(CASE WHEN Direction=N'مصرف' AND Account=N'سرمایه‌گذاری و شرکت‌ها' THEN CashValue ELSE 0 END) b5,
 SUM(ControlValue) b6
FROM dw.Ledger GROUP BY PeriodKey, RegionKey, PlanKey
"@
foreach ($row in $l.Rows) {
    $p = [int]$row.PeriodKey; $r = [int]$row.RegionKey; $pl = [int]$row.PlanKey
    $cell = Cells $p $r $pl
    for ($i = 0; $i -lt 17; $i++) { $cell[$i] += (Num $row[$i + 3]) }
}

Write-Output 'export: premium'
$q = Invoke-Query @"
SELECT PeriodKey, RegionKey, PlanKey,
 SUM(Expected) p0, SUM(Assessed) p1, SUM(Claimed) p2, SUM(Collected) p3, SUM(Wage) p4,
 COUNT(*) p5, SUM(StateShare) p6, SUM(MemberShare) p7, SUM(EmployerShare) p8
FROM dw.Premium GROUP BY PeriodKey, RegionKey, PlanKey
"@
foreach ($row in $q.Rows) {
    $p = [int]$row.PeriodKey; $r = [int]$row.RegionKey; $pl = [int]$row.PlanKey
    $cell = Cells $p $r $pl
    for ($i = 0; $i -lt 9; $i++) { $cell[17 + $i] += (Num $row[$i + 3]) }
}

Write-Output 'export: claim'
$q = Invoke-Query @"
SELECT PeriodKey, RegionKey, PlanKey, SUM(Calculated) c0, SUM(Confirmed) c1,
       SUM(Invoiced) c2, SUM(Paid) c3, COUNT(*) c4
FROM dw.Claim GROUP BY PeriodKey, RegionKey, PlanKey
"@
foreach ($row in $q.Rows) {
    $p = [int]$row.PeriodKey; $r = [int]$row.RegionKey; $pl = [int]$row.PlanKey
    $cell = Cells $p $r $pl
    for ($i = 0; $i -lt 5; $i++) { $cell[26 + $i] += (Num $row[$i + 3]) }
}

Write-Output 'export: budget'
$q = Invoke-Query @"
SELECT PeriodKey, RegionKey, PlanKey,
 SUM(CASE WHEN Version='B-01' AND Direction=N'منبع' THEN Approved ELSE 0 END) d0,
 SUM(CASE WHEN Version='B-01' AND Direction=N'مصرف' THEN Approved ELSE 0 END) d1,
 SUM(CASE WHEN Version='B-02' AND Direction=N'منبع' THEN Revised ELSE 0 END) d2,
 SUM(CASE WHEN Version='B-02' AND Direction=N'مصرف' THEN Revised ELSE 0 END) d3,
 SUM(CASE WHEN Version='B-02' AND Direction=N'منبع' THEN Actual ELSE 0 END) d4,
 SUM(CASE WHEN Version='B-02' AND Direction=N'مصرف' THEN Actual ELSE 0 END) d5,
 SUM(CASE WHEN Version='B-02' AND Direction=N'منبع' THEN Forecast ELSE 0 END) d6,
 SUM(CASE WHEN Version='B-02' AND Direction=N'مصرف' THEN Forecast ELSE 0 END) d7
FROM dw.Budget GROUP BY PeriodKey, RegionKey, PlanKey
"@
foreach ($row in $q.Rows) {
    $p = [int]$row.PeriodKey; $r = [int]$row.RegionKey; $pl = [int]$row.PlanKey
    $cell = Cells $p $r $pl
    for ($i = 0; $i -lt 8; $i++) { $cell[31 + $i] += (Num $row[$i + 3]) }
}

Write-Output 'export: benefit / short-term'
$q = Invoke-Query @"
SELECT PeriodKey, RegionKey, PlanKey, SUM(Fund) e0, SUM(Total) e1, SUM(Volume) e2, COUNT(*) e3
FROM dw.Benefit WHERE Kind=N'درمان' GROUP BY PeriodKey, RegionKey, PlanKey
"@
foreach ($row in $q.Rows) {
    $p = [int]$row.PeriodKey; $r = [int]$row.RegionKey; $pl = [int]$row.PlanKey
    $cell = Cells $p $r $pl
    for ($i = 0; $i -lt 4; $i++) { $cell[39 + $i] += (Num $row[$i + 3]) }
}

$q = Invoke-Query @"
SELECT PeriodKey, RegionKey, PlanKey, SUM(PaidAmount) f0, COUNT(*) f1
FROM dw.ShortTermPayment GROUP BY PeriodKey, RegionKey, PlanKey
"@
foreach ($row in $q.Rows) {
    $p = I $row.PeriodKey; $r = I $row.RegionKey; $pl = I $row.PlanKey
    $cell = Cells $p $r $pl
    $cell[43] += (Num $row[3])
    $cell[44] += (Num $row[4])
}

# --------------------------------------------------------------- dimension lists
Write-Output 'export: dimensions'
$periods = Invoke-Query "SELECT PeriodKey, Year, Month, IsActual FROM dw.Period ORDER BY PeriodKey"
$regions = Invoke-Query @"
SELECT r.RegionKey, ISNULL(r.ProvinceCode,'00') ProvinceCode, ISNULL(r.Province,'') Province,
       ISNULL(r.Branch,'') Branch, ISNULL(r.BranchCode,'') BranchCode
FROM dw.Region r ORDER BY r.RegionKey
"@
$plans = Invoke-Query "SELECT PlanKey, PlanName, GroupName, Funding FROM [dw].[Plan] ORDER BY PlanKey"
$accounts = Invoke-Query "SELECT DISTINCT Account, Direction FROM dw.Ledger ORDER BY Direction, Account"
$provinces = Invoke-Query "SELECT ProvinceCode, ProvinceName, ISNULL(MapName,'') MapName FROM ref.Province ORDER BY ProvinceCode"
$types = Invoke-Query "SELECT BenefitTypeCode, BenefitTypeName, SortOrder FROM dw.ShortTermBenefitType ORDER BY SortOrder"
$causes = Invoke-Query "SELECT Cause FROM dw.Premium GROUP BY Cause ORDER BY COUNT(*) DESC"
$quality = Invoke-Query "SELECT DISTINCT Type FROM dw.Quality ORDER BY Type"
$severity = Invoke-Query "SELECT DISTINCT Severity FROM dw.Quality ORDER BY Severity"
$qstate = Invoke-Query "SELECT DISTINCT State FROM dw.Quality ORDER BY State"
$parties = Invoke-Query "SELECT PartyKey, PartyName, Sector, Kind FROM dw.Party ORDER BY PartyKey"
$relations = Invoke-Query "SELECT DISTINCT Relation FROM dw.CompanyFlow ORDER BY Relation"
$scenarios = Invoke-Query "SELECT ScenarioKey, ScenarioName, PremiumRate, PensionRate, HealthRate FROM dw.Scenario ORDER BY ScenarioKey"
$sources = Invoke-Query "SELECT SourceKey, SystemName, OwnerName, Coverage FROM dw.Source ORDER BY SourceKey"
$banks = Invoke-Query "SELECT DISTINCT Bank FROM dw.Cash ORDER BY Bank"
$ageBands = Invoke-Query "SELECT DISTINCT AgeBand FROM dw.Person ORDER BY AgeBand"
$genders = Invoke-Query "SELECT DISTINCT Gender FROM dw.Person ORDER BY Gender"
$history = Invoke-Query "SELECT HistoryTypeCode, HistoryTypeName FROM ref.HistoryType ORDER BY HistoryTypeCode"

# ------------------------------------------------------------------ other facts
Write-Output 'export: cash'
$cash = Invoke-Query "SELECT PeriodKey, Bank, Opening, Inflow, Outflow, Closing, Floor, DueOutflow FROM dw.Cash ORDER BY PeriodKey, Bank"
$fc = Invoke-Query "SELECT PeriodKey, ScenarioKey, Bank, Closing, Low, High, Floor FROM dw.CashForecast ORDER BY PeriodKey, ScenarioKey, Bank"

$st = Invoke-Query @"
SELECT PeriodKey, RegionKey, BenefitTypeCode, SUM(PaidAmount) Paid, COUNT(*) N
FROM dw.ShortTermPayment GROUP BY PeriodKey, RegionKey, BenefitTypeCode ORDER BY PeriodKey
"@
$stStatus = Invoke-Query @"
SELECT BenefitTypeCode, Status, COUNT(*) N, SUM(PaidAmount) Paid FROM dw.ShortTermPayment GROUP BY BenefitTypeCode, Status
"@
$stDetail = Invoke-Query @"
SELECT TOP 400 p.PeriodKey, p.RegionKey, p.BenefitTypeCode, p.PaidAmount, p.PaymentDate, p.Status,
       ISNULL(t.BenefitTypeName,'') BenefitTypeName, ISNULL(r.Branch,'') Branch, ISNULL(g.DisplayName,'') DisplayName,
       ISNULL(g.CaseCode,'') CaseCode
FROM dw.ShortTermPayment p
LEFT JOIN dw.ShortTermBenefitType t ON t.BenefitTypeCode=p.BenefitTypeCode
LEFT JOIN dw.Region r ON r.RegionKey=p.RegionKey
LEFT JOIN dw.Person g ON g.PersonKey=p.PersonKey
ORDER BY p.PaidAmount DESC
"@

$q = Invoke-Query @"
SELECT PeriodKey, Type, Severity, State, COUNT(*) N FROM dw.Quality
GROUP BY PeriodKey, Type, Severity, State ORDER BY PeriodKey
"@
$co = Invoke-Query @"
SELECT PeriodKey, PartyKey, Relation, SUM(Inflow) Inflow, SUM(Outflow) Outflow,
       SUM(Revenue) Revenue, SUM(Expense) Expense, SUM(Benchmark) Benchmark, SUM(SocialOutput) SocialOutput
FROM dw.CompanyFlow GROUP BY PeriodKey, PartyKey, Relation ORDER BY PeriodKey
"@
$rights = Invoke-Query @"
SELECT PeriodKey, SUM(EstimatedAmount) Est, SUM(AcquiredPV) Acq, SUM(FuturePV) Fut,
       SUM(WageBase) Wage, SUM(CreditedMonths) Months, COUNT(*) N
FROM dw.RightSnapshot GROUP BY PeriodKey ORDER BY PeriodKey
"@
$premCause = Invoke-Query @"
SELECT PeriodKey, Cause, SUM(Expected) Expected, SUM(Collected) Collected, COUNT(*) N
FROM dw.Premium GROUP BY PeriodKey, Cause ORDER BY PeriodKey
"@
$budgetAccount = Invoke-Query @"
SELECT PeriodKey, Account, Direction,
 SUM(CASE WHEN Version='B-01' THEN Approved ELSE 0 END) Appr,
 SUM(CASE WHEN Version='B-02' THEN Revised ELSE 0 END) Rev,
 SUM(CASE WHEN Version='B-02' THEN Actual ELSE 0 END) Act,
 SUM(CASE WHEN Version='B-02' THEN Forecast ELSE 0 END) Fc
FROM dw.Budget GROUP BY PeriodKey, Account, Direction ORDER BY PeriodKey
"@
$pop = Invoke-Query @"
SELECT PeriodKey, ProvinceCode, Insured, Pensioners, Dependents, Contributors, Employers, Entrants, Exits
FROM dw.PopulationStat ORDER BY PeriodKey, ProvinceCode
"@
$pyramid = Invoke-Query @"
SELECT AgeBand, Gender, COUNT(*) N FROM dw.Person GROUP BY AgeBand, Gender ORDER BY AgeBand
"@
$regStats = Invoke-Query @"
SELECT r.ProvinceCode, COUNT(DISTINCT r.RegionKey) Branches,
       COUNT(DISTINCT m.PersonKey) Members, COUNT(DISTINCT m.PartyKey) Parties
FROM dw.Region r LEFT JOIN dw.Membership m ON m.RegionKey=r.RegionKey
GROUP BY r.ProvinceCode
"@
$claimsStatus = Invoke-Query "SELECT Status, COUNT(*) N, SUM(Paid) Paid, SUM(Calculated) Calc FROM dw.Claim GROUP BY Status"

# ---------------------------------------------------------------------- payload
Write-Output 'export: writing json'
$sb = New-Object System.Text.StringBuilder
$now = (Get-Date).ToString('yyyy-MM-dd HH:mm')

function Append([string]$s) { [void]$sb.Append($s) }
function Arr-Num([System.Collections.IEnumerable]$values) {
    $parts = New-Object System.Collections.Generic.List[string]
    foreach ($v in $values) { $parts.Add((J (Num $v))) }
    return '[' + ($parts -join ',') + ']'
}
function Arr-Str([System.Collections.IEnumerable]$values) {
    $parts = New-Object System.Collections.Generic.List[string]
    foreach ($v in $values) { $parts.Add('"' + (Txt $v) + '"') }
    return '[' + ($parts -join ',') + ']'
}

Append '{"meta":{'
Append ('"db":"' + $db + '","generated":"' + $now + '","grain":"PeriodKey x RegionKey x PlanKey",')
Append ('"metrics":' + (Arr-Str $F) + ',')

Append '"provinces":['
Append ((($provinces.Rows | ForEach-Object { '["' + (Txt $_.ProvinceCode) + '","' + (Txt $_.ProvinceName) + '","' + (Txt $_.MapName) + '"]' }) -join ','))
Append '],'

Append '"regions":['
Append ((($regions.Rows | ForEach-Object { '[' + (I $_.RegionKey) + ',"' + (Txt $_.ProvinceCode) + '","' + (Txt $_.Branch) + '","' + (Txt $_.BranchCode) + '"]' }) -join ','))
Append '],'

Append '"plans":['
Append ((($plans.Rows | ForEach-Object { '[' + (I $_.PlanKey) + ',"' + (Txt $_.PlanName) + '","' + (Txt $_.GroupName) + '","' + (Txt $_.Funding) + '"]' }) -join ','))
Append '],'

Append '"accounts":['
Append ((($accounts.Rows | ForEach-Object { '["' + (Txt $_.Account) + '","' + (Txt $_.Direction) + '"]' }) -join ','))
Append '],'

Append '"benefitTypes":['
Append ((($types.Rows | ForEach-Object { '["' + (Txt $_.BenefitTypeCode) + '","' + (Txt $_.BenefitTypeName) + '"]' }) -join ','))
Append '],'

Append ('"causes":' + (Arr-Str ($causes.Rows | ForEach-Object { $_.Cause })) + ',')
Append ('"qualityTypes":' + (Arr-Str ($quality.Rows | ForEach-Object { $_.Type })) + ',')
Append ('"severities":' + (Arr-Str ($severity.Rows | ForEach-Object { $_.Severity })) + ',')
Append ('"states":' + (Arr-Str ($qstate.Rows | ForEach-Object { $_.State })) + ',')
Append ('"parties":[' + ((($parties.Rows | ForEach-Object { '["' + (I $_.PartyKey) + '","' + (Txt $_.PartyName) + '","' + (Txt $_.Sector) + '","' + (Txt $_.Kind) + '"]' }) -join ',')) + '],')
Append ('"relations":' + (Arr-Str ($relations.Rows | ForEach-Object { $_.Relation })) + ',')
Append ('"scenarios":[' + ((($scenarios.Rows | ForEach-Object { '[' + (I $_.ScenarioKey) + ',"' + (Txt $_.ScenarioName) + '",' + (J $_.PremiumRate) + ',' + (J $_.PensionRate) + ',' + (J $_.HealthRate) + ']' }) -join ',')) + '],')
Append ('"sources":[' + ((($sources.Rows | ForEach-Object { '[' + (I $_.SourceKey) + ',"' + (Txt $_.SystemName) + '","' + (Txt $_.OwnerName) + '","' + (Txt $_.Coverage) + '"]' }) -join ',')) + '],')
Append ('"banks":' + (Arr-Str ($banks.Rows | ForEach-Object { $_.Bank })) + ',')
Append ('"ageBands":' + (Arr-Str ($ageBands.Rows | ForEach-Object { $_.AgeBand })) + ',')
Append ('"genders":' + (Arr-Str ($genders.Rows | ForEach-Object { $_.Gender })) + ',')
Append ('"history":[' + ((($history.Rows | ForEach-Object { '["' + (Txt $_.HistoryTypeCode) + '","' + (Txt $_.HistoryTypeName) + '"]' }) -join ',')) + '],')
Append ('"regStats":[' + ((($regStats.Rows | ForEach-Object { '["' + (Txt $_.ProvinceCode) + '",' + (I $_.Branches) + ',' + (I $_.Members) + ',' + (I $_.Parties) + ']' }) -join ',')) + '],')
Append ('"claimStatus":[' + ((($claimsStatus.Rows | ForEach-Object { '["' + (Txt $_.Status) + '",' + (I $_.N) + ',' + (Num $_.Paid) + ',' + (Num $_.Calc) + ']' }) -join ',')) + ']')
Append '},'

Append ('"P":[' + (($periods.Rows | ForEach-Object { (I $_.PeriodKey) }) -join ',') + '],')
Append ('"PFlag":[' + (($periods.Rows | ForEach-Object { if ($_.IsActual) { 1 } else { 0 } }) -join ',') + '],')

Append '"C":['
$keys = $cube.Keys | Sort-Object
$first = $true
$written = 0
foreach ($key in $keys) {
    $cell = $cube[$key]
    $any = $false
    for ($i = 0; $i -lt $M; $i++) { if ($cell[$i] -ne 0) { $any = $true; break } }
    if (-not $any) { continue }
    $parts = $key.Split('|')
    $line = '[' + $parts[0] + ',' + $parts[1] + ',' + $parts[2] + ',' + (Arr-Num $cell) + ']'
    if (-not $first) { Append ',' }
    Append $line
    $first = $false
    $written++
}
Append '],'

Append ('"cash":[' + ((($cash.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',"' + (Txt $_.Bank) + '",' + (Num $_.Opening) + ',' + (Num $_.Inflow) + ',' + (Num $_.Outflow) + ',' + (Num $_.Closing) + ',' + (Num $_.Floor) + ',' + (Num $_.DueOutflow) + ']' }) -join ',')) + '],')
Append ('"fc":[' + ((($fc.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',' + (I $_.ScenarioKey) + ',"' + (Txt $_.Bank) + '",' + (Num $_.Closing) + ',' + (Num $_.Low) + ',' + (Num $_.High) + ',' + (Num $_.Floor) + ']' }) -join ',')) + '],')
Append ('"st":[' + ((($st.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',' + (I $_.RegionKey) + ',"' + (Txt $_.BenefitTypeCode) + '",' + (Num $_.Paid) + ',' + (I $_.N) + ']' }) -join ',')) + '],')
Append ('"stStatus":[' + ((($stStatus.Rows | ForEach-Object { '["' + (Txt $_.BenefitTypeCode) + '","' + (Txt $_.Status) + '",' + (I $_.N) + ',' + (Num $_.Paid) + ']' }) -join ',')) + '],')
Append ('"stDetail":[' + ((($stDetail.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',' + (I $_.RegionKey) + ',"' + (Txt $_.BenefitTypeCode) + '",' + (Num $_.PaidAmount) + ',"' + (Txt $_.PaymentDate) + '","' + (Txt $_.Status) + '","' + (Txt $_.Branch) + '","' + (Txt $_.DisplayName) + '","' + (Txt $_.CaseCode) + '"]' }) -join ',')) + '],')
Append ('"q":[' + ((($q.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',"' + (Txt $_.Type) + '","' + (Txt $_.Severity) + '","' + (Txt $_.State) + '",' + (I $_.N) + ']' }) -join ',')) + '],')
Append ('"co":[' + ((($co.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',' + (I $_.PartyKey) + ',"' + (Txt $_.Relation) + '",' + (Num $_.Inflow) + ',' + (Num $_.Outflow) + ',' + (Num $_.Revenue) + ',' + (Num $_.Expense) + ',' + (Num $_.Benchmark) + ',' + (I $_.SocialOutput) + ']' }) -join ',')) + '],')
Append ('"rights":[' + ((($rights.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',' + (Num $_.Est) + ',' + (Num $_.Acq) + ',' + (Num $_.Fut) + ',' + (Num $_.Wage) + ',' + (I $_.Months) + ',' + (I $_.N) + ']' }) -join ',')) + '],')
Append ('"premCause":[' + ((($premCause.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',"' + (Txt $_.Cause) + '",' + (Num $_.Expected) + ',' + (Num $_.Collected) + ',' + (I $_.N) + ']' }) -join ',')) + '],')
Append ('"budAcc":[' + ((($budgetAccount.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',"' + (Txt $_.Account) + '","' + (Txt $_.Direction) + '",' + (Num $_.Appr) + ',' + (Num $_.Rev) + ',' + (Num $_.Act) + ',' + (Num $_.Fc) + ']' }) -join ',')) + '],')
Append ('"pop":[' + ((($pop.Rows | ForEach-Object { '[' + (I $_.PeriodKey) + ',"' + (Txt $_.ProvinceCode) + '",' + (I $_.Insured) + ',' + (I $_.Pensioners) + ',' + (I $_.Dependents) + ',' + (I $_.Contributors) + ',' + (I $_.Employers) + ',' + (I $_.Entrants) + ',' + (I $_.Exits) + ']' }) -join ',')) + '],')
Append ('"pyramid":[' + ((($pyramid.Rows | ForEach-Object { '["' + (Txt $_.AgeBand) + '","' + (Txt $_.Gender) + '",' + (I $_.N) + ']' }) -join ',')) + ']')
Append '}'

$json = $sb.ToString()
[IO.File]::WriteAllText($jsonPath, $json, (New-Object Text.UTF8Encoding($false)))

if (Test-Path $gzPath) { Remove-Item -LiteralPath $gzPath -Force }
$in = [IO.File]::OpenRead($jsonPath)
$out = [IO.File]::Create($gzPath)
$gz = New-Object IO.Compression.GZipStream($out, [IO.Compression.CompressionLevel]::Optimal)
$in.CopyTo($gz)
$gz.Dispose(); $in.Dispose(); $out.Dispose()

$rawKb = [Math]::Round((Get-Item $jsonPath).Length / 1KB)
$gzKb  = [Math]::Round((Get-Item $gzPath).Length / 1KB)
Write-Output ("cube rows: $written of $($keys.Count) keys; metrics: $M")
Write-Output ("json: $rawKb KB -> gz: $gzKb KB")
$conn.Close()
