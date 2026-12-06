param([string]$out)
$c = New-Object System.Data.SqlClient.SqlConnection("Server=lpc:localhost;Database=SS_GOV_DW_1;Integrated Security=True;TrustServerCertificate=True")
$c.Open()
function Q($sql){
  $cmd=$c.CreateCommand(); $cmd.CommandText=$sql
  $r=$cmd.ExecuteReader(); $rows=@()
  while($r.Read()){ $o=[ordered]@{}; for($i=0;$i -lt $r.FieldCount;$i++){ $o[$r.GetName($i)] = $r.GetValue($i) }; $rows += $o }
  $r.Close(); return $rows
}
$tables = Q "SELECT s.name+'.'+t.name AS tbl, SUM(CASE WHEN c.name IN ('PeriodKey','ProvinceCode','PlanKey','RegionKey') THEN 1 ELSE 0 END) AS keys_cnt FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.columns c ON c.object_id=t.object_id GROUP BY s.name, t.name ORDER BY 1"
$columns = Q "SELECT s.name+'.'+t.name AS tbl, c.column_id AS pos, c.name AS col, ty.name AS typ, c.max_length AS len, CASE WHEN c.is_nullable=1 THEN 1 ELSE 0 END AS nullable FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.columns c ON c.object_id=t.object_id JOIN sys.types ty ON ty.user_type_id=c.user_type_id ORDER BY s.name, t.name, c.column_id"
$counts = @{}
foreach($t in $tables.tbl){
  $n = (Q ("SELECT COUNT(*) AS n FROM " + $t))[0].n
  $counts[$t] = $n
}
$fk = Q "SELECT s.name+'.'+t.name AS tbl, c.name AS col, ps.name+'.'+pt.name AS ref_tbl, rc.name AS ref_col FROM sys.foreign_keys fk JOIN sys.tables t ON t.object_id=fk.parent_object_id JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.tables pt ON pt.object_id=fk.referenced_object_id JOIN sys.schemas ps ON ps.schema_id=pt.schema_id JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id=fk.object_id JOIN sys.columns c ON c.object_id=fkc.parent_object_id AND c.column_id=fkc.parent_column_id JOIN sys.columns rc ON rc.object_id=fkc.referenced_object_id AND rc.column_id=fkc.referenced_column_id ORDER BY 1,2"
$o = [ordered]@{ database="SS_GOV_DW_1"; generated=(Get-Date -Format "yyyy-MM-dd HH:mm"); tables=$tables; counts=$counts; columns=$columns; foreignKeys=$fk }
$o | ConvertTo-Json -Depth 6 | Set-Content -Encoding UTF8 -LiteralPath $out
"tables=" + $tables.Count + " columns=" + $columns.Count + " fk=" + $fk.Count
