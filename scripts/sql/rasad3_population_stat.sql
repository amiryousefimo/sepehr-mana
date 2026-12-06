/* ============================================================================
   Rasad 3 — statistical population series for the governance cockpit.

   The transaction ledger (dw.Ledger, dw.Premium, dw.Benefit ...) is a demo
   warehouse: it carries a small person-level sample. Population questions
   ("how many people do we cover, how many pensioners per insured") need the
   official statistical series, so the warehouse keeps it in its own fact
   table, exactly like a real DW separates transactional facts from survey
   aggregates.

   Grain   : one row per (PeriodKey, ProvinceCode)
   Source  : yearbook totals distributed with a fixed provincial weight set
   Rebuild : drop the table and run this script again; the export is
             idempotent because the load deletes the target first.
   ========================================================================== */

IF OBJECT_ID('dw.PopulationStat') IS NULL
BEGIN
    CREATE TABLE dw.PopulationStat
    (
        PeriodKey    int          NOT NULL,
        ProvinceCode varchar(2)   NOT NULL,
        Insured      int          NOT NULL,   -- بیمه‌شدگان اصلی
        Pensioners   int          NOT NULL,   -- مستمری‌بگیران
        Dependents   int          NOT NULL,   -- افراد تبعی
        Contributors int          NOT NULL,   -- بیمه‌شدگان فعال (شاغل)
        Employers    int          NOT NULL,   -- کارگاه‌های فعال
        Entrants     int          NOT NULL,   -- ورودی ماه
        Exits        int          NOT NULL,   -- خروج ماه
        SourceKey    int          NOT NULL,
        CONSTRAINT PK_dw_PopulationStat PRIMARY KEY (PeriodKey, ProvinceCode)
    );
    PRINT 'dw.PopulationStat created.';
END;
GO

DELETE FROM dw.PopulationStat;

;WITH w AS
(
    SELECT * FROM (VALUES
        ('01', 0.045), ('02', 0.038), ('03', 0.016), ('04', 0.072), ('05', 0.008),
        ('06', 0.013), ('08', 0.011), ('09', 0.074), ('10', 0.060), ('11', 0.014),
        ('12', 0.011), ('13', 0.029), ('15', 0.049), ('16', 0.016), ('17', 0.017),
        ('18', 0.018), ('19', 0.032), ('20', 0.024), ('21', 0.009), ('22', 0.023),
        ('23', 0.032), ('24', 0.020), ('25', 0.039), ('26', 0.021), ('27', 0.021),
        ('28', 0.021), ('29', 0.014), ('30', 0.011), ('31', 0.010), ('32', 0.031),
        ('34', 0.215)
    ) v (ProvinceCode, Weight)
), norm AS
(
    SELECT ProvinceCode, Weight / SUM(Weight) OVER () AS Share FROM w
), p AS
(
    SELECT PeriodKey, Year, Month,
           ROW_NUMBER() OVER (ORDER BY PeriodKey) - 1 AS Step,
           DATEDIFF(month, DATEFROMPARTS(1401, 1, 1), DATEFROMPARTS(1401, 1, 1)) AS Anchor
    FROM dw.Period
    WHERE IsActual = 1
)
INSERT INTO dw.PopulationStat
(
    PeriodKey, ProvinceCode, Insured, Pensioners, Dependents,
    Contributors, Employers, Entrants, Exits, SourceKey
)
SELECT
    p.PeriodKey,
    n.ProvinceCode,
    CONVERT(int, ROUND(15200000.0 * n.Share * POWER(1.009, p.Step / 12.0), 0)),
    CONVERT(int, ROUND( 3450000.0 * n.Share * POWER(1.026, p.Step / 12.0), 0)),
    CONVERT(int, ROUND(11000000.0 * n.Share * POWER(1.003, p.Step / 12.0), 0)),
    CONVERT(int, ROUND(15200000.0 * n.Share * POWER(1.009, p.Step / 12.0) * 0.92, 0)),
    CONVERT(int, ROUND( 1100000.0 * n.Share * POWER(1.006, p.Step / 12.0), 0)),
    CONVERT(int, ROUND(15200000.0 * n.Share * POWER(1.009, p.Step / 12.0) * 0.009
             * (1 + 0.35 * CASE WHEN p.Month IN (4, 5, 6, 7) THEN 1 ELSE 0 END), 0)),
    CONVERT(int, ROUND(15200000.0 * n.Share * POWER(1.009, p.Step / 12.0) * 0.007, 0)),
    4
FROM p
CROSS JOIN norm n;

PRINT CONCAT('dw.PopulationStat loaded: ', @@ROWCOUNT, ' rows.');
GO
