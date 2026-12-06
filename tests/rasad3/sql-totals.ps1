param([string]$out)
$c = New-Object System.Data.SqlClient.SqlConnection("Server=lpc:localhost;Database=SS_GOV_DW_1;Integrated Security=True;TrustServerCertificate=True")
$c.Open()
function Q($sql){
  $cmd=$c.CreateCommand(); $cmd.CommandText=$sql
  $r=$cmd.ExecuteReader(); $row=@()
  while($r.Read()){ $row += 1 }
  $r
  return $row
}
function Val($sql){
  $cmd=$c.CreateCommand(); $cmd.CommandText=$sql
  $r=$cmd.ExecuteReader()
  $vals=@()
  if($r.Read()){ for($i=0;$i -lt $r.FieldCount;$i++){ $vals += [double]$r.GetValue($i) } }
  $r.Close()
  return $vals
}
$o = [ordered]@{}
$o.ledgerRes = (Val "SELECT ISNULL(SUM(BookValue),0) FROM dw.Ledger WHERE Direction=N'منبع'")[0]
$o.ledgerUse = (Val "SELECT ISNULL(SUM(BookValue),0) FROM dw.Ledger WHERE Direction=N'مصرف'")[0]
$o.premExpected = (Val "SELECT ISNULL(SUM(Expected),0) FROM dw.Premium")[0]
$o.premCollected = (Val "SELECT ISNULL(SUM(Collected),0) FROM dw.Premium")[0]
$o.claimCalc = (Val "SELECT ISNULL(SUM(Calculated),0) FROM dw.Claim")[0]
$o.claimPaid = (Val "SELECT ISNULL(SUM(Paid),0) FROM dw.Claim")[0]
$o.stCount = (Val "SELECT COUNT(*) FROM dw.ShortTermPayment")[0]
$o.stPaid = (Val "SELECT ISNULL(SUM(PaidAmount),0) FROM dw.ShortTermPayment WHERE Status=N'Paid'")[0]
$o.qualityRows = (Val "SELECT COUNT(*) FROM dw.Quality")[0]
$lastPk = (Val "SELECT MAX(PeriodKey) FROM dw.Period WHERE IsActual=1")[0]
$o.lastPeriod = $lastPk
$o.cashClosing = (Val ("SELECT ISNULL(SUM(Closing),0) FROM dw.Cash WHERE PeriodKey=" + $lastPk))[0]
$o.popInsured = (Val ("SELECT ISNULL(SUM(Insured),0) FROM dw.PopulationStat WHERE PeriodKey=" + $lastPk))[0]
$o.popPensioners = (Val ("SELECT ISNULL(SUM(Pensioners),0) FROM dw.PopulationStat WHERE PeriodKey=" + $lastPk))[0]
$o.popDependents = (Val ("SELECT ISNULL(SUM(Dependents),0) FROM dw.PopulationStat WHERE PeriodKey=" + $lastPk))[0]
$o.budgetActualUse = (Val "SELECT ISNULL(SUM(Actual),0) FROM dw.Budget WHERE Direction=N'مصرف' AND Version=N'B-01'")[0]
$o.companyRevenue = (Val "SELECT ISNULL(SUM(Revenue),0) FROM dw.CompanyFlow")[0]
$c.Close()
$o | ConvertTo-Json -Depth 3 | Set-Content -Encoding UTF8 -LiteralPath $out
"written " + $out


