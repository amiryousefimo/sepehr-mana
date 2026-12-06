# دیکشنری دادهٔ داشبورد رصد ۳ (انبار SS_GOV_DW_1)

این سند از خود پایگاه داده ساخته شده است؛ نام جدول، نام ستون، نوع، اندازهٔ متن، امکان خالی‌بودن و شمار ردیف‌ها مستقیماً از SQL Server خوانده شده‌اند. تاریخ تولید: 2026-12-06 10:19.

## فهرست جدول‌ها و اندازه‌شان

| جدول | نقش | شمار ردیف |
| --- | --- | --- |
| `dw.Audit` | — | None |
| `dw.Benefit` | — | None |
| `dw.Budget` | بودجهٔ تصویب‌شده و اصلاح‌شده در کنار عملکرد و پیش‌بینی پایان سال. | None |
| `dw.Cash` | جریان نقدی بانکی؛ ماندهٔ شروع و پایان، ورود، خروج، کف و پرداخت معوق. | None |
| `dw.CashForecast` | پیش‌بینی نقدینگی در سناریوهای مختلف با بازهٔ کم و زیاد. | None |
| `dw.Claim` | مطالبات سازمان از دولت؛ چهار پلهٔ محاسبه، تأیید، صورت‌حساب و پرداخت. | None |
| `dw.CompanyFlow` | جریان مالی شرکت‌ها و سرمایه‌گذاری‌ها با معیار بازده و خروجی اجتماعی. | None |
| `dw.Followup` | — | None |
| `dw.Ledger` | دفتر کل مالی؛ هر ردیف یک سند درآمدی یا هزینه‌ای در یک دوره، استان، طرح و سرفصل است. | None |
| `dw.Membership` | — | None |
| `dw.Party` | طرف‌حساب‌ها و شرکت‌ها با نام فارسی و بخش اقتصادی. | None |
| `dw.Period` | دوره‌های ماهانه و پرچم دورهٔ واقعی در برابر پیش‌بینی. | None |
| `dw.Person` | پروندهٔ نمونهٔ افراد برای فصل پروفایل و مطالعات جمعیتی. | None |
| `dw.Plan` | طرح‌های بیمه‌ای و گروه و شیوهٔ تأمین مالی هر طرح. | None |
| `dw.Population` | — | None |
| `dw.PopulationStat` | جمعیت تحت پوشش هر استان در هر ماه: بیمه‌شده، مستمری‌بگیر، تبعی، کارفرما. | None |
| `dw.Premium` | حق‌بیمهٔ کارگاه و کارفرما؛ از انتظار تا وصول با علت شکاف. | None |
| `dw.Quality` | دفتر ایرادهای کیفیت داده در شش کلاس و سه سطح شدت. | None |
| `dw.Region` | استان و شعبه؛ پل میان مکعب مالی و نقشهٔ استانی. | None |
| `dw.RightSnapshot` | عکس لحظه‌ای حق و سابقهٔ فرد در مدل آموزشی محاسبهٔ مستمری. | None |
| `dw.Rule` | — | None |
| `dw.Scenario` | سناریوهای آمادهٔ ریسک با نرخ حق‌بیمه، مستمری و درمان. | None |
| `dw.ScenarioRun` | — | None |
| `dw.ShortTermBenefitType` | فهرست انواع حمایت کوتاه‌مدت و شیوهٔ پرداخت هر نوع. | None |
| `dw.ShortTermPayment` | پرداخت حمایت‌های کوتاه‌مدت (بیکاری، بیماری، زایمان، کفن‌ودفن و ...). | None |
| `dw.Source` | منشأ هر ردیف داده و سامانهٔ مالک آن. | None |
| `ref.Branch` | مرجع شعبه با کد شهر، شمارهٔ حساب و وضعیت منبع. | None |
| `ref.City` | مرجع شهر و مشخصات آن مانند کد استان و فاصلهٔ مرجع. | None |
| `ref.HistoryType` | مرجع نوع سابقهٔ بیمه‌ای (کارکرد عادی، بیماری، زایمان و ...). | None |
| `ref.Province` | مرجع استان با نام نقشه (MapName) برای ترسیم جغرافیایی. | None |

## ستون‌های هر جدول

### `dw.Audit`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `AuditKey` | int | 4 | خیر |
| 2 | `Actor` | nvarchar | 2000 | خیر |
| 3 | `ActionName` | nvarchar | 2000 | خیر |
| 4 | `PersonKey` | int | 4 | بله |
| 5 | `Outcome` | nvarchar | 2000 | خیر |
| 6 | `Logged` | nvarchar | 2000 | خیر |

### `dw.Benefit`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `BenefitKey` | int | 4 | خیر |
| 2 | `PersonKey` | int | 4 | خیر |
| 3 | `PlanKey` | int | 4 | خیر |
| 4 | `RegionKey` | int | 4 | خیر |
| 5 | `PartyKey` | int | 4 | خیر |
| 6 | `MembershipKey` | int | 4 | بله |
| 7 | `PeriodKey` | int | 4 | خیر |
| 8 | `Kind` | nvarchar | 2000 | خیر |
| 9 | `Service` | nvarchar | 2000 | خیر |
| 10 | `Diagnosis` | nvarchar | 2000 | خیر |
| 11 | `Volume` | int | 4 | خیر |
| 12 | `Total` | bigint | 8 | خیر |
| 13 | `Fund` | bigint | 8 | خیر |
| 14 | `MemberShare` | bigint | 8 | خیر |
| 15 | `OtherShare` | bigint | 8 | خیر |
| 16 | `EventDate` | date | 3 | خیر |
| 17 | `Paid` | date | 3 | خیر |
| 18 | `Status` | nvarchar | 2000 | خیر |
| 19 | `Attribution` | nvarchar | 2000 | خیر |
| 20 | `SourceKey` | int | 4 | خیر |
| 21 | `SourceRef` | nvarchar | 2000 | خیر |

### `dw.Budget`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PeriodKey` | int | 4 | خیر |
| 2 | `PlanKey` | int | 4 | خیر |
| 3 | `RegionKey` | int | 4 | خیر |
| 4 | `Account` | nvarchar | 180 | خیر |
| 5 | `Direction` | nvarchar | 2000 | خیر |
| 6 | `Version` | nvarchar | 180 | خیر |
| 7 | `Approved` | bigint | 8 | خیر |
| 8 | `Revised` | bigint | 8 | خیر |
| 9 | `Actual` | bigint | 8 | خیر |
| 10 | `Forecast` | bigint | 8 | خیر |
| 11 | `ForecastAsOf` | date | 3 | خیر |
| 12 | `SourceKey` | int | 4 | خیر |

### `dw.Cash`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PeriodKey` | int | 4 | خیر |
| 2 | `Bank` | nvarchar | 180 | خیر |
| 3 | `Opening` | bigint | 8 | خیر |
| 4 | `Inflow` | bigint | 8 | خیر |
| 5 | `Outflow` | bigint | 8 | خیر |
| 6 | `Closing` | bigint | 8 | خیر |
| 7 | `Floor` | bigint | 8 | خیر |
| 8 | `DueOutflow` | bigint | 8 | خیر |
| 9 | `SourceKey` | int | 4 | خیر |

### `dw.CashForecast`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PeriodKey` | int | 4 | خیر |
| 2 | `ScenarioKey` | int | 4 | خیر |
| 3 | `Bank` | nvarchar | 180 | خیر |
| 4 | `Inflow` | bigint | 8 | خیر |
| 5 | `Outflow` | bigint | 8 | خیر |
| 6 | `Closing` | bigint | 8 | خیر |
| 7 | `Low` | bigint | 8 | خیر |
| 8 | `High` | bigint | 8 | خیر |
| 9 | `Floor` | bigint | 8 | خیر |
| 10 | `Version` | nvarchar | 2000 | خیر |

### `dw.Claim`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `ClaimKey` | int | 4 | خیر |
| 2 | `PeriodKey` | int | 4 | خیر |
| 3 | `PlanKey` | int | 4 | خیر |
| 4 | `RegionKey` | int | 4 | خیر |
| 5 | `PartyKey` | int | 4 | خیر |
| 6 | `LegalBasis` | nvarchar | 2000 | خیر |
| 7 | `Calculated` | bigint | 8 | خیر |
| 8 | `Confirmed` | bigint | 8 | خیر |
| 9 | `Invoiced` | bigint | 8 | خیر |
| 10 | `Paid` | bigint | 8 | خیر |
| 11 | `Issued` | date | 3 | خیر |
| 12 | `Due` | date | 3 | خیر |
| 13 | `PaymentDate` | date | 3 | بله |
| 14 | `PaymentPeriodKey` | int | 4 | بله |
| 15 | `Status` | nvarchar | 2000 | خیر |
| 16 | `SourceKey` | int | 4 | خیر |
| 17 | `SourceRef` | nvarchar | 2000 | خیر |

### `dw.CompanyFlow`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `CompanyFlowKey` | int | 4 | خیر |
| 2 | `PeriodKey` | int | 4 | خیر |
| 3 | `PartyKey` | int | 4 | خیر |
| 4 | `Relation` | nvarchar | 2000 | خیر |
| 5 | `Inflow` | bigint | 8 | خیر |
| 6 | `Outflow` | bigint | 8 | خیر |
| 7 | `Revenue` | bigint | 8 | خیر |
| 8 | `Expense` | bigint | 8 | خیر |
| 9 | `Benchmark` | bigint | 8 | خیر |
| 10 | `SocialOutput` | int | 4 | خیر |
| 11 | `StatementStatus` | nvarchar | 2000 | خیر |
| 12 | `SourceKey` | int | 4 | خیر |
| 13 | `SourceRef` | nvarchar | 2000 | خیر |

### `dw.Followup`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `TicketKey` | int | 4 | خیر |
| 2 | `PersonKey` | int | 4 | بله |
| 3 | `Ref` | nvarchar | 2000 | خیر |
| 4 | `Category` | nvarchar | 2000 | خیر |
| 5 | `Detail` | nvarchar | 2000 | خیر |
| 6 | `State` | nvarchar | 2000 | خیر |
| 7 | `Created` | nvarchar | 2000 | خیر |
| 8 | `Actor` | nvarchar | 2000 | خیر |

### `dw.Ledger`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `LedgerKey` | int | 4 | خیر |
| 2 | `PeriodKey` | int | 4 | خیر |
| 3 | `CashPeriodKey` | int | 4 | بله |
| 4 | `PlanKey` | int | 4 | خیر |
| 5 | `RegionKey` | int | 4 | خیر |
| 6 | `SourceKey` | int | 4 | خیر |
| 7 | `SourceRef` | nvarchar | 2000 | خیر |
| 8 | `Account` | nvarchar | 2000 | خیر |
| 9 | `Direction` | nvarchar | 2000 | خیر |
| 10 | `Attribution` | nvarchar | 2000 | خیر |
| 11 | `Method` | nvarchar | 2000 | خیر |
| 12 | `BookValue` | bigint | 8 | خیر |
| 13 | `CashValue` | bigint | 8 | خیر |
| 14 | `ControlValue` | bigint | 8 | خیر |

### `dw.Membership`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `MembershipKey` | int | 4 | خیر |
| 2 | `PersonKey` | int | 4 | خیر |
| 3 | `PlanKey` | int | 4 | خیر |
| 4 | `RegionKey` | int | 4 | خیر |
| 5 | `PartyKey` | int | 4 | خیر |
| 6 | `PeriodKey` | int | 4 | خیر |
| 7 | `StartDate` | date | 3 | خیر |
| 8 | `EndDate` | date | 3 | بله |
| 9 | `EndLabel` | nvarchar | 2000 | خیر |
| 10 | `Status` | nvarchar | 2000 | خیر |
| 11 | `Coverage` | nvarchar | 2000 | خیر |
| 12 | `Reason` | nvarchar | 2000 | خیر |
| 13 | `SourceKey` | int | 4 | خیر |
| 14 | `SourceRef` | nvarchar | 2000 | خیر |
| 15 | `HistoryTypeCode` | varchar | 2 | بله |

### `dw.Party`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PartyKey` | int | 4 | خیر |
| 2 | `PartyName` | nvarchar | 2000 | خیر |
| 3 | `Sector` | nvarchar | 2000 | خیر |
| 4 | `Kind` | nvarchar | 2000 | خیر |

### `dw.Period`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PeriodKey` | int | 4 | خیر |
| 2 | `Label` | nvarchar | 2000 | خیر |
| 3 | `Year` | int | 4 | خیر |
| 4 | `Month` | int | 4 | خیر |
| 5 | `StartDate` | date | 3 | خیر |
| 6 | `EndDate` | date | 3 | خیر |
| 7 | `IsActual` | bit | 1 | خیر |

### `dw.Person`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PersonKey` | int | 4 | خیر |
| 2 | `DisplayName` | nvarchar | 2000 | خیر |
| 3 | `CaseCode` | nvarchar | 2000 | خیر |
| 4 | `Status` | nvarchar | 2000 | خیر |
| 5 | `Gender` | nvarchar | 2000 | خیر |
| 6 | `AgeBand` | nvarchar | 2000 | خیر |
| 7 | `EntryCohort` | nvarchar | 2000 | خیر |
| 8 | `RegionKey` | int | 4 | خیر |

### `dw.Plan`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PlanKey` | int | 4 | خیر |
| 2 | `PlanName` | nvarchar | 2000 | خیر |
| 3 | `GroupName` | nvarchar | 2000 | خیر |
| 4 | `Funding` | nvarchar | 2000 | خیر |

### `dw.Population`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PeriodKey` | int | 4 | خیر |
| 2 | `PersonKey` | int | 4 | خیر |
| 3 | `PlanKey` | int | 4 | خیر |
| 4 | `RegionKey` | int | 4 | خیر |
| 5 | `GroupStatus` | nvarchar | 2000 | خیر |
| 6 | `IsEntry` | bit | 1 | خیر |
| 7 | `IsExit` | bit | 1 | خیر |

### `dw.PopulationStat`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PeriodKey` | int | 4 | خیر |
| 2 | `ProvinceCode` | varchar | 2 | خیر |
| 3 | `Insured` | int | 4 | خیر |
| 4 | `Pensioners` | int | 4 | خیر |
| 5 | `Dependents` | int | 4 | خیر |
| 6 | `Contributors` | int | 4 | خیر |
| 7 | `Employers` | int | 4 | خیر |
| 8 | `Entrants` | int | 4 | خیر |
| 9 | `Exits` | int | 4 | خیر |
| 10 | `SourceKey` | int | 4 | خیر |

### `dw.Premium`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PremiumKey` | int | 4 | خیر |
| 2 | `PersonKey` | int | 4 | خیر |
| 3 | `PlanKey` | int | 4 | خیر |
| 4 | `RegionKey` | int | 4 | خیر |
| 5 | `PartyKey` | int | 4 | خیر |
| 6 | `MembershipKey` | int | 4 | خیر |
| 7 | `PeriodKey` | int | 4 | خیر |
| 8 | `Wage` | bigint | 8 | خیر |
| 9 | `Expected` | bigint | 8 | خیر |
| 10 | `Assessed` | bigint | 8 | خیر |
| 11 | `Claimed` | bigint | 8 | خیر |
| 12 | `Collected` | bigint | 8 | خیر |
| 13 | `MemberShare` | bigint | 8 | خیر |
| 14 | `EmployerShare` | bigint | 8 | خیر |
| 15 | `StateShare` | bigint | 8 | خیر |
| 16 | `OtherShare` | bigint | 8 | خیر |
| 17 | `Recorded` | date | 3 | خیر |
| 18 | `Paid` | date | 3 | بله |
| 19 | `Due` | date | 3 | خیر |
| 20 | `Status` | nvarchar | 2000 | خیر |
| 21 | `Cause` | nvarchar | 2000 | خیر |
| 22 | `Corrected` | bit | 1 | خیر |
| 23 | `SourceKey` | int | 4 | خیر |
| 24 | `SourceRef` | nvarchar | 2000 | خیر |
| 25 | `HistoryTypeCode` | varchar | 2 | بله |

### `dw.Quality`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `QualityKey` | int | 4 | خیر |
| 2 | `PeriodKey` | int | 4 | خیر |
| 3 | `SourceKey` | int | 4 | خیر |
| 4 | `PersonKey` | int | 4 | بله |
| 5 | `Type` | nvarchar | 2000 | خیر |
| 6 | `Severity` | nvarchar | 2000 | خیر |
| 7 | `State` | nvarchar | 2000 | خیر |
| 8 | `SourceRef` | nvarchar | 2000 | خیر |
| 9 | `Detail` | nvarchar | 2000 | خیر |

### `dw.Region`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `RegionKey` | int | 4 | خیر |
| 2 | `Province` | nvarchar | 2000 | خیر |
| 3 | `Branch` | nvarchar | 2000 | خیر |
| 4 | `ProvinceCode` | nvarchar | 2000 | خیر |
| 5 | `BranchCode` | varchar | 4 | بله |

### `dw.RightSnapshot`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `PersonKey` | int | 4 | خیر |
| 2 | `PeriodKey` | int | 4 | خیر |
| 3 | `RuleKey` | int | 4 | خیر |
| 4 | `RightStatus` | nvarchar | 2000 | خیر |
| 5 | `CurrentAmount` | bigint | 8 | بله |
| 6 | `EstimatedAmount` | bigint | 8 | بله |
| 7 | `AcquiredPV` | bigint | 8 | خیر |
| 8 | `FuturePV` | bigint | 8 | خیر |
| 9 | `Hypothetical` | bigint | 8 | خیر |
| 10 | `RealAsset` | bigint | 8 | بله |
| 11 | `WageBase` | bigint | 8 | خیر |
| 12 | `CreditedMonths` | int | 4 | خیر |
| 13 | `ModelType` | nvarchar | 2000 | خیر |
| 14 | `SourceKey` | int | 4 | خیر |
| 15 | `SourceRef` | nvarchar | 2000 | خیر |

### `dw.Rule`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `RuleKey` | int | 4 | خیر |
| 2 | `RuleName` | nvarchar | 2000 | خیر |
| 3 | `Version` | nvarchar | 2000 | خیر |
| 4 | `EffectiveDate` | date | 3 | خیر |
| 5 | `RuleStatus` | nvarchar | 2000 | خیر |
| 6 | `Assumption` | nvarchar | 2000 | خیر |
| 7 | `MinRate` | decimal | 5 | خیر |
| 8 | `MaxRate` | decimal | 5 | خیر |

### `dw.Scenario`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `ScenarioKey` | int | 4 | خیر |
| 2 | `ScenarioName` | nvarchar | 2000 | خیر |
| 3 | `PremiumRate` | decimal | 5 | خیر |
| 4 | `PensionRate` | decimal | 5 | خیر |
| 5 | `HealthRate` | decimal | 5 | خیر |
| 6 | `RuleKey` | int | 4 | خیر |

### `dw.ScenarioRun`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `RunKey` | int | 4 | خیر |
| 2 | `PersonKey` | int | 4 | بله |
| 3 | `RuleKey` | int | 4 | بله |
| 4 | `ScenarioName` | nvarchar | 2000 | خیر |
| 5 | `Parameters` | nvarchar | 2000 | خیر |
| 6 | `Result` | nvarchar | -1 | خیر |
| 7 | `Actor` | nvarchar | 2000 | خیر |
| 8 | `RunDate` | nvarchar | 2000 | خیر |
| 9 | `EffectiveDate` | nvarchar | 2000 | خیر |
| 10 | `BasisPeriod` | int | 4 | خیر |
| 11 | `Status` | nvarchar | 2000 | خیر |

### `dw.ShortTermBenefitType`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `BenefitTypeCode` | varchar | 32 | خیر |
| 2 | `BenefitTypeName` | nvarchar | 240 | خیر |
| 3 | `SortOrder` | smallint | 2 | خیر |
| 4 | `PaymentMode` | varchar | 16 | خیر |

### `dw.ShortTermPayment`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `ShortTermBenefitKey` | bigint | 8 | خیر |
| 2 | `PersonKey` | int | 4 | خیر |
| 3 | `RegionKey` | int | 4 | خیر |
| 4 | `BenefitTypeCode` | varchar | 32 | خیر |
| 5 | `ClaimDate` | date | 3 | خیر |
| 6 | `PaymentDate` | date | 3 | بله |
| 7 | `PeriodKey` | int | 4 | بله |
| 8 | `Status` | varchar | 8 | خیر |
| 9 | `PaidAmount` | bigint | 8 | خیر |
| 10 | `SourceKey` | int | 4 | خیر |
| 11 | `SourceRef` | nvarchar | 320 | خیر |
| 12 | `Origin` | varchar | 32 | خیر |
| 13 | `LegacyBenefitKey` | int | 4 | بله |
| 14 | `PlanKey` | int | 4 | بله |
| 15 | `PartyKey` | int | 4 | بله |
| 16 | `MembershipKey` | int | 4 | بله |

### `dw.Source`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `SourceKey` | int | 4 | خیر |
| 2 | `SystemName` | nvarchar | 2000 | خیر |
| 3 | `OwnerName` | nvarchar | 2000 | خیر |
| 4 | `Updated` | date | 3 | خیر |
| 5 | `Coverage` | nvarchar | 2000 | خیر |

### `ref.Branch`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `BranchCode` | varchar | 4 | خیر |
| 2 | `CityCode` | varchar | 4 | خیر |
| 3 | `BranchName` | nvarchar | 320 | خیر |
| 4 | `BankCode` | varchar | 12 | بله |
| 5 | `BankBranchCode` | varchar | 12 | بله |
| 6 | `BankAccount` | nvarchar | 80 | بله |
| 7 | `MinNumber` | varchar | 16 | بله |
| 8 | `MaxNumber` | varchar | 16 | بله |
| 9 | `Telephone` | nvarchar | 100 | بله |
| 10 | `AddressText` | nvarchar | 520 | بله |
| 11 | `SourceStatus` | varchar | 8 | بله |
| 12 | `SourceStatusDate` | varchar | 16 | بله |
| 13 | `KindCode` | varchar | 12 | بله |
| 14 | `PersonnelCode` | varchar | 12 | بله |

### `ref.City`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `CityCode` | varchar | 4 | خیر |
| 2 | `ProvinceCode` | varchar | 2 | خیر |
| 3 | `CityName` | nvarchar | 240 | خیر |
| 4 | `WageStatus` | varchar | 12 | بله |
| 5 | `CapitalFlag` | varchar | 12 | بله |
| 6 | `FacilityCount` | varchar | 12 | بله |
| 7 | `HarshClimateCount` | varchar | 12 | بله |
| 8 | `SectionCode` | varchar | 12 | بله |
| 9 | `GradeCode` | varchar | 12 | بله |
| 10 | `GroupCode` | varchar | 12 | بله |
| 11 | `ReferenceDistance` | varchar | 12 | بله |
| 12 | `SourceStatus` | varchar | 8 | بله |
| 13 | `SourceStatusDate` | varchar | 16 | بله |
| 14 | `LegacyCityCode` | varchar | 12 | بله |

### `ref.HistoryType`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `HistoryTypeCode` | varchar | 2 | خیر |
| 2 | `HistoryTypeName` | nvarchar | 360 | خیر |
| 3 | `SourceStatus` | varchar | 8 | بله |
| 4 | `SourceStatusDate` | varchar | 16 | بله |
| 5 | `UnemploymentUse` | varchar | 12 | بله |
| 6 | `PriorityCode` | varchar | 12 | بله |
| 7 | `IntervalCode` | varchar | 12 | بله |
| 8 | `HistoryFlags` | varchar | 32 | بله |
| 9 | `PermitFlags` | varchar | 32 | بله |

### `ref.Province`

| # | ستون | نوع | اندازه | خالی‌پذیر |
| --- | --- | --- | --- | --- |
| 1 | `ProvinceCode` | varchar | 2 | خیر |
| 2 | `ProvinceName` | nvarchar | 240 | خیر |
| 3 | `SourceStatus` | varchar | 8 | بله |
| 4 | `SourceStatusDate` | varchar | 16 | بله |
| 5 | `MapName` | varchar | 80 | بله |

## کلیدهای بیرونی

| جدول | ستون | ارجاع به | ستون مرجع |
| --- | --- | --- | --- |
| `dw.Audit` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Benefit` | `MembershipKey` | `dw.Membership` | `MembershipKey` |
| `dw.Benefit` | `PartyKey` | `dw.Party` | `PartyKey` |
| `dw.Benefit` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Benefit` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Benefit` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Benefit` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Benefit` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Budget` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Budget` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Budget` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Budget` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Cash` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Cash` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.CashForecast` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.CashForecast` | `ScenarioKey` | `dw.Scenario` | `ScenarioKey` |
| `dw.Claim` | `PartyKey` | `dw.Party` | `PartyKey` |
| `dw.Claim` | `PaymentPeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Claim` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Claim` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Claim` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Claim` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.CompanyFlow` | `PartyKey` | `dw.Party` | `PartyKey` |
| `dw.CompanyFlow` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.CompanyFlow` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Followup` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Ledger` | `CashPeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Ledger` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Ledger` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Ledger` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Ledger` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Membership` | `HistoryTypeCode` | `ref.HistoryType` | `HistoryTypeCode` |
| `dw.Membership` | `PartyKey` | `dw.Party` | `PartyKey` |
| `dw.Membership` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Membership` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Membership` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Membership` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Membership` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Person` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Population` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Population` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Population` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Population` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Premium` | `HistoryTypeCode` | `ref.HistoryType` | `HistoryTypeCode` |
| `dw.Premium` | `MembershipKey` | `dw.Membership` | `MembershipKey` |
| `dw.Premium` | `PartyKey` | `dw.Party` | `PartyKey` |
| `dw.Premium` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Premium` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Premium` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.Premium` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.Premium` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Quality` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.Quality` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.Quality` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Region` | `BranchCode` | `ref.Branch` | `BranchCode` |
| `dw.RightSnapshot` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.RightSnapshot` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.RightSnapshot` | `RuleKey` | `dw.Rule` | `RuleKey` |
| `dw.RightSnapshot` | `SourceKey` | `dw.Source` | `SourceKey` |
| `dw.Scenario` | `RuleKey` | `dw.Rule` | `RuleKey` |
| `dw.ScenarioRun` | `BasisPeriod` | `dw.Period` | `PeriodKey` |
| `dw.ScenarioRun` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.ScenarioRun` | `RuleKey` | `dw.Rule` | `RuleKey` |
| `dw.ShortTermPayment` | `BenefitTypeCode` | `dw.ShortTermBenefitType` | `BenefitTypeCode` |
| `dw.ShortTermPayment` | `LegacyBenefitKey` | `dw.Benefit` | `BenefitKey` |
| `dw.ShortTermPayment` | `MembershipKey` | `dw.Membership` | `MembershipKey` |
| `dw.ShortTermPayment` | `PartyKey` | `dw.Party` | `PartyKey` |
| `dw.ShortTermPayment` | `PeriodKey` | `dw.Period` | `PeriodKey` |
| `dw.ShortTermPayment` | `PersonKey` | `dw.Person` | `PersonKey` |
| `dw.ShortTermPayment` | `PlanKey` | `dw.Plan` | `PlanKey` |
| `dw.ShortTermPayment` | `RegionKey` | `dw.Region` | `RegionKey` |
| `dw.ShortTermPayment` | `SourceKey` | `dw.Source` | `SourceKey` |
| `ref.Branch` | `CityCode` | `ref.City` | `CityCode` |
| `ref.City` | `ProvinceCode` | `ref.Province` | `ProvinceCode` |

## مسیر رسیدن عدد از جدول به نمودار

| جدول پایه | ستون‌های کلید | مسیر تبدیل | محل نمایش در داشبورد |
| --- | --- | --- | --- |
| `dw.Ledger` | PeriodKey، RegionKey، PlanKey، Account، Direction | جمع BookValue/CashValue و pivot به ۴۵ شاخص | فصل ۰۰ و ۰۱ (تراز، ترکیب مصارف) |
| `dw.Premium` | PeriodKey، RegionKey، PlanKey، Cause | قیف انتظار تا وصول + تفکیک علت | فصل ۰۵ (قیف وصول) |
| `dw.Claim` | PeriodKey، RegionKey، PlanKey، Status | محاسبه، تأیید، صورت‌حساب، پرداخت | فصل ۰۸ (مطالبات دولت) |
| `dw.Cash` | PeriodKey، Bank | سری ماهانهٔ باز/بست + کف | فصل ۰۲ (نقدینگی) |
| `dw.Budget` | PeriodKey، Account، Direction، Version | مصوب/اصلاحی/عملکرد/پیش‌بینی | فصل ۰۹ (بودجه) |
| `dw.CompanyFlow` | PeriodKey، PartyKey | درآمد در برابر هزینه | فصل ۱۰ (شرکت‌ها) |
| `dw.Quality` | PeriodKey، Type، Severity، State | سری انباشته + دایرهٔ وضعیت | فصل ۱۲ (کیفیت داده) |
| `dw.PopulationStat` | PeriodKey، ProvinceCode | سری جمعیت + نسبت حمایت | فصل ۰۷ (مستمری و جمعیت) |
| `dw.ShortTermPayment` | PeriodKey، RegionKey، BenefitTypeCode، Status | جمع پرداخت به تفکیک نوع | فصل ۱۳ (حمایت کوتاه‌مدت) |
| `dw.Scenario` | ScenarioKey | بازهٔ کم/زیاد پیش‌بینی | فصل ۱۱ (سناریو) |

> نکته: در `dw.Budget` دو نسخهٔ بودجه ثبت شده است؛ بستهٔ داشبورد فقط نسخهٔ `B-01` را می‌خواند تا عدد دوباره‌شماری نشود.