# ERD مدل Power BI — داشبورد ۴ رصد

نسخهٔ سند: ۱٫۰ · تهیه: Amir · منبع داده: انبار `SS_GOV_DW_1` · مخاطب: سازندهٔ مدل، تحلیلگر و مدیر مالی

این سند مدل معنایی Power BI داشبورد ۴ را توصیف می‌کند: چه جدول‌هایی در مدل هست، هر ستون چه نقشی دارد، کدام رابطه با چه جهت فیلتری برقرار است و اندازه‌ها (Measures) روی چه ستونی حساب می‌شوند. مدل، ستاره‌ای است: چند جدول واقعیت در مرکز و ابعاد مشترک در اطراف.

## ۱. اصول مدل

- **دانهٔ مکعب:** `PeriodKey × RegionKey × PlanKey` با ۴۵ شاخص؛ در Power BI به شکل جدول واقعیت بلند (Unpivoted) با ستون `MetricKey` و دو ستون مقدار تعهدی و نقدی مدل می‌شود.
- **تاریخ:** `DimPeriod` جدول تاریخ علامت‌خورده است؛ همهٔ فیلترهای زمانی از همین جدول می‌آیند، نه از ستون تاریخ جدول‌های واقعیت.
- **جهت فیلتر:** همهٔ روابط یک‌به‌چند و از بُعد به واقعیت (Single). فیلتر دوطرفه فقط برای `DimPerson` در صورت نیاز به شمارش تبعی استفاده شود و باید مستند بماند.
- **واحد:** مبالغ در مدل به ریال ذخیره می‌شوند؛ تقسیم بر یک میلیارد فقط در فرمت نمایش انجام می‌شود.
- **موجودی در برابر جریان:** جمعیت «موجودی» است و با اندازهٔ «آخرین دوره» خوانده می‌شود؛ جمع‌زدن ماه‌ها عدد را چند برابر می‌کند.
- **نسخهٔ بودجه:** فقط `VersionCode = 'B-01'` در Power Query فیلتر می‌شود.
- **دادهٔ نمونه:** همهٔ اعداد ساختگی‌اند؛ برچسب «دادهٔ نمایشی» روی همهٔ صفحات بماند.

## ۲. نمودار موجودیت‌ها

```mermaid
erDiagram
  DimPeriod ||--o{ FactCube : "دوره"
  DimPeriod ||--o{ FactPremium : "دوره"
  DimPeriod ||--o{ FactClaim : "دوره"
  DimPeriod ||--o{ FactBudget : "دوره"
  DimPeriod ||--o{ FactCash : "دوره"
  DimPeriod ||--o{ FactPopulation : "دوره"
  DimPeriod ||--o{ FactShortTerm : "دوره"
  DimPeriod ||--o{ FactQuality : "دوره"
  DimPeriod ||--o{ FactCompanyFlow : "دوره"
  DimPeriod ||--o{ FactCashForecast : "دوره"

  DimRegion ||--o{ FactCube : "منطقه"
  DimRegion ||--o{ FactPremium : "منطقه"
  DimRegion ||--o{ FactClaim : "منطقه"
  DimRegion ||--o{ FactBudget : "منطقه"
  DimRegion ||--o{ FactPopulation : "منطقه"
  DimRegion ||--o{ FactShortTerm : "منطقه"
  DimRegion ||--o{ FactQuality : "منطقه"

  DimPlan ||--o{ FactCube : "طرح"
  DimPlan ||--o{ FactPremium : "طرح"
  DimPlan ||--o{ FactClaim : "طرح"
  DimPlan ||--o{ FactBudget : "طرح"

  DimPerson ||--o{ FactPremium : "بیمه‌شده"
  DimPerson ||--o{ FactShortTerm : "دریافت‌کننده"
  DimPerson ||--o{ FactQuality : "پرونده"
  DimPerson ||--o{ DimDependent : "سرپرست"

  DimBenefitType ||--o{ FactShortTerm : "نوع حمایت"
  DimScenario ||--o{ FactCashForecast : "سناریو"
  DimSource ||--o{ FactQuality : "منبع"
  DimParty ||--o{ FactCompanyFlow : "طرف حساب"

  DimPeriod {
    int PeriodKey PK
    string PeriodCode "1402/01"
    int YearNo
    int MonthNo
    bool IsActual
    date GregorianDate
  }
  DimRegion {
    int RegionKey PK
    string ProvinceCode FK
    string ProvinceName
    string BranchName
    string BranchCode
  }
  DimPlan {
    int PlanKey PK
    string PlanName
    string GroupName
    string Funding
  }
  DimPerson {
    int PersonKey PK
    string CaseCode
    string DisplayName
    int RegionKey FK
    string Status
    int DependentCount
  }
  DimDependent {
    int DependentKey PK
    int PersonKey FK
    string Relation
    int AgeBand
  }
  DimBenefitType {
    string BenefitTypeCode PK
    string BenefitTypeName
    string PaymentMode
  }
  DimScenario {
    int ScenarioKey PK
    string ScenarioName
    decimal PremiumRate
    decimal PensionRate
    decimal HealthRate
  }
  DimSource {
    int SourceKey PK
    string SourceName
  }
  DimParty {
    int PartyKey PK
    string PartyName
    string Relation
  }

  FactCube {
    int PeriodKey FK
    int RegionKey FK
    int PlanKey FK
    string MetricKey
    decimal AmountBook
    decimal AmountCash
  }
  FactPremium {
    int PeriodKey FK
    int PersonKey FK
    int PlanKey FK
    int RegionKey FK
    decimal Expected
    decimal Assessed
    decimal Claimed
    decimal Collected
    string Cause
  }
  FactClaim {
    int PeriodKey FK
    int PlanKey FK
    int RegionKey FK
    int PartyKey FK
    decimal Calculated
    decimal Confirmed
    decimal Invoiced
    decimal Paid
    string Status
  }
  FactBudget {
    int PeriodKey FK
    int PlanKey FK
    int RegionKey FK
    string VersionCode
    decimal Approved
    decimal Revised
    decimal Actual
    decimal Forecast
  }
  FactCash {
    int PeriodKey FK
    string Bank
    decimal Opening
    decimal Inflow
    decimal Outflow
    decimal Closing
    decimal Floor
  }
  FactCashForecast {
    int PeriodKey FK
    int ScenarioKey FK
    decimal Closing
    decimal Low
    decimal High
  }
  FactPopulation {
    int PeriodKey FK
    int RegionKey FK
    int Insured
    int Pensioners
    int Dependents
    int Contributors
    int Employers
  }
  FactShortTerm {
    int PeriodKey FK
    int RegionKey FK
    int PersonKey FK
    string BenefitTypeCode FK
    decimal PaidAmount
    int ClaimCount
    string Status
  }
  FactQuality {
    int PeriodKey FK
    int RegionKey FK
    int PersonKey FK
    int SourceKey FK
    string IssueType
    string Severity
    decimal Amount
    string OwnerName
    string Status
  }
  FactCompanyFlow {
    int PeriodKey FK
    int PartyKey FK
    string Relation
    decimal Revenue
    decimal Expense
    decimal SocialOutput
  }
```

## ۳. ابعاد

| جدول | کلید | ستون‌های نمایشی | نقش و نکته |
| --- | --- | --- | --- |
| `DimPeriod` | `PeriodKey` | `PeriodCode`, `YearNo`, `MonthNo`, `IsActual` | جدول تاریخ علامت‌خورده؛ `PeriodCode` برای اسلایسر و `MonthNo` برای مرتب‌سازی ماه |
| `DimRegion` | `RegionKey` | `ProvinceCode`, `ProvinceName`, `BranchName` | سلسله‌مراتب استان ← شهرستان ← شعبه؛ مبنای نقشه و RLS |
| `DimPlan` | `PlanKey` | `PlanName`, `GroupName`, `Funding` | گروه‌بندی طرح‌ها (اجباری، خاص، توافقی و…) |
| `DimPerson` | `PersonKey` | `CaseCode`, `DisplayName`, `Status` | فقط برای صفحهٔ پروفایل و کیفیت داده؛ در نمای کلان پنهان شود |
| `DimDependent` | `DependentKey` | `Relation`, `AgeBand` | افراد تبعی؛ مبنای محاسبهٔ هزینهٔ خانوار |
| `DimBenefitType` | `BenefitTypeCode` | `BenefitTypeName`, `PaymentMode` | نه نوع حمایت کوتاه‌مدت |
| `DimScenario` | `ScenarioKey` | `ScenarioName`, نرخ‌ها | سناریوهای نقدینگی |
| `DimSource` | `SourceKey` | `SourceName` | منبع ایراد کیفیت داده |
| `DimParty` | `PartyKey` | `PartyName`, `Relation` | طرف حساب شرکت‌ها و پیمانکاران |

ستون‌هایی که باید پنهان شوند: همهٔ `*Key`ها، `VersionCode`، و ستون‌های کمکی مرتب‌سازی.

## ۴. جدول‌های واقعیت

| جدول | دانه | ستون‌های کلیدی مقدار | پشتیبان کدام صفحه |
| --- | --- | --- | --- |
| `FactCube` | دوره × منطقه × طرح × شاخص | `AmountBook`, `AmountCash` | G-00 تا G-05، G-09 |
| `FactPremium` | دوره × فرد × طرح × منطقه | `Expected`, `Assessed`, `Claimed`, `Collected` | G-05 قیف وصول |
| `FactClaim` | دوره × طرح × منطقه × طرف حساب | `Calculated`, `Confirmed`, `Invoiced`, `Paid` | G-06 درمان و مطالبات |
| `FactBudget` | دوره × طرح × منطقه × نسخه | `Approved`, `Revised`, `Actual`, `Forecast` | G-09 پل بودجه |
| `FactCash` | دوره × بانک | `Opening`, `Inflow`, `Outflow`, `Closing` | G-02 نقدینگی |
| `FactCashForecast` | دوره × سناریو | `Closing`, `Low`, `High` | G-11 سناریو |
| `FactPopulation` | دوره × منطقه | `Insured`, `Pensioners`, `Dependents` | G-07 جمعیت |
| `FactShortTerm` | دوره × منطقه × فرد × نوع حمایت | `PaidAmount`, `ClaimCount` | G-03 و بخش حمایت کوتاه‌مدت |
| `FactQuality` | دوره × منطقه × منبع × پرونده | `Amount`, `Severity` | G-12 کیفیت داده |
| `FactCompanyFlow` | دوره × طرف حساب | `Revenue`, `Expense` | G-10 شرکت‌ها |

## ۵. روابط

| از (یک) | به (چند) | ستون | کاردینالیتی | جهت فیلتر | فعال |
| --- | --- | --- | --- | --- | --- |
| `DimPeriod` | `FactCube` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactPremium` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactClaim` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactBudget` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactCash` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactPopulation` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactShortTerm` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactQuality` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimPeriod` | `FactCompanyFlow` | `PeriodKey` | ۱ به چند | Single | بله |
| `DimRegion` | `FactCube` | `RegionKey` | ۱ به چند | Single | بله |
| `DimRegion` | `FactPremium` | `RegionKey` | ۱ به چند | Single | بله |
| `DimRegion` | `FactClaim` | `RegionKey` | ۱ به چند | Single | بله |
| `DimRegion` | `FactBudget` | `RegionKey` | ۱ به چند | Single | بله |
| `DimRegion` | `FactPopulation` | `RegionKey` | ۱ به چند | Single | بله |
| `DimRegion` | `FactShortTerm` | `RegionKey` | ۱ به چند | Single | بله |
| `DimPlan` | `FactCube` | `PlanKey` | ۱ به چند | Single | بله |
| `DimPlan` | `FactPremium` | `PlanKey` | ۱ به چند | Single | بله |
| `DimPlan` | `FactBudget` | `PlanKey` | ۱ به چند | Single | بله |
| `DimPerson` | `FactPremium` | `PersonKey` | ۱ به چند | Single | بله |
| `DimPerson` | `FactShortTerm` | `PersonKey` | ۱ به چند | Single | بله |
| `DimPerson` | `FactQuality` | `PersonKey` | ۱ به چند | Single | بله |
| `DimPerson` | `DimDependent` | `PersonKey` | ۱ به چند | Single | بله |
| `DimBenefitType` | `FactShortTerm` | `BenefitTypeCode` | ۱ به چند | Single | بله |
| `DimScenario` | `FactCashForecast` | `ScenarioKey` | ۱ به چند | Single | بله |
| `DimSource` | `FactQuality` | `SourceKey` | ۱ به چند | Single | بله |
| `DimParty` | `FactCompanyFlow` | `PartyKey` | ۱ به چند | Single | بله |

قاعده: هیچ رابطهٔ چند‌به‌چند و هیچ فیلتر دوطرفه‌ای بدون مستندسازی اضافه نشود. اگر شمارش افراد تبعی لازم شد، از اندازهٔ `COUNTROWS(DimDependent)` روی رابطهٔ یک‌به‌چند استفاده کنید.

## ۶. اندازه‌ها

| اندازه | فرمول | واحد | صفحه |
| --- | --- | --- | --- |
| منابع تعهدی | `CALCULATE(SUM(FactCube[AmountBook]), FactCube[MetricKey]="res")` | میلیارد ریال | G-00 |
| مصارف تعهدی | `CALCULATE(SUM(FactCube[AmountBook]), FactCube[MetricKey]="use")` | میلیارد ریال | G-00 |
| تراز تعهدی | `[منابع تعهدی] - [مصارف تعهدی]` | میلیارد ریال | G-00، G-01 |
| تراز نقدی | `CALCULATE(SUM(FactCube[AmountCash]), FactCube[MetricKey]="res") - CALCULATE(SUM(FactCube[AmountCash]), FactCube[MetricKey]="use")` | میلیارد ریال | G-02 |
| نرخ وصول | `DIVIDE([وصول حق‌بیمه], [انتظار حق‌بیمه])` | درصد | G-05 |
| پوشش با حق‌بیمه | `DIVIDE([وصول حق‌بیمه], [مصارف تعهدی])` | درصد | G-00 |
| آخرین دوره | `CALCULATE(MAX(DimPeriod[PeriodKey]), ALLSELECTED(DimPeriod))` | عدد | G-07 |
| بیمه‌شدگان | `CALCULATE(SUM(FactPopulation[Insured]), DimPeriod[PeriodKey]=[آخرین دوره])` | نفر | G-07 |
| نسبت حمایت | `DIVIDE([بیمه‌شدگان], [مستمری‌بگیران])` | نسبت | G-07 |
| پوشش نقدی | `DIVIDE([تراز نقدی], DIVIDE([مصارف نقدی], DISTINCTCOUNT(DimPeriod[PeriodKey])))` | ماه | G-02 |
| پرداخت کوتاه‌مدت | `SUM(FactShortTerm[PaidAmount])` | میلیارد ریال | G-03 |
| سهم حمایت کوتاه‌مدت | `DIVIDE([پرداخت کوتاه‌مدت], [مصارف تعهدی])` | درصد | G-03 |
| ایراد باز کیفیت | `CALCULATE(COUNTROWS(FactQuality), FactQuality[Status]<>"closed")` | مورد | G-12 |
| اثر ریالی ایراد | `CALCULATE(SUM(FactQuality[Amount]), FactQuality[Status]<>"closed")` | میلیارد ریال | G-12 |
| ذخیرهٔ لازم سناریو | `[شکاف وصول] * (1 - 'نرخ وصول فرضی'[Value]) + [مصارف تعهدی] * 'رشد مصارف'[Value]` | میلیارد ریال | G-11 |

## ۷. نگاشت انبار داده به مدل

| جدول انبار | جدول مدل | تبدیل لازم |
| --- | --- | --- |
| `dw.Period` | `DimPeriod` | افزودن تاریخ میلادی معادل برای جدول تاریخ |
| `dw.Region` + `ref.Province` | `DimRegion` | ادغام نام استان و شهرستان |
| `dw.Plan` | `DimPlan` | بدون تغییر |
| `dw.Person` + `dw.Party` | `DimPerson`, `DimParty` | جدا کردن طرف حساب شرکتی |
| جدول مکعب مالی | `FactCube` | بلندکردن ۴۵ شاخص به `MetricKey` |
| `dw.Premium` | `FactPremium` | بدون تغییر |
| `dw.Claim` | `FactClaim` | بدون تغییر |
| `dw.Budget` | `FactBudget` | فیلتر `VersionCode='B-01'` |
| `dw.Cash` | `FactCash` | بدون تغییر |
| `dw.CashForecast` | `FactCashForecast` | بدون تغییر |
| `dw.PopulationStat` | `FactPopulation` | کلید استان به `RegionKey` نگاشت شود |
| `dw.ShortTermPayment` + `dw.ShortTermBenefitType` | `FactShortTerm` + `DimBenefitType` | جدا کردن بُعد نوع حمایت |
| `dw.Quality` + `dw.Source` | `FactQuality` + `DimSource` | نگاشت منبع |
| `dw.CompanyFlow` | `FactCompanyFlow` | بدون تغییر |

## ۸. چک‌لیست بازبینی مدل

- [ ] `DimPeriod` به‌عنوان جدول تاریخ علامت خورده و پیوسته است.
- [ ] همهٔ `*Key`ها پنهان‌اند و ستون‌های نمایشی فارسی و مرتب‌اند.
- [ ] هیچ رابطهٔ چند‌به‌چند یا فیلتر دوطرفهٔ بی‌مستند وجود ندارد.
- [ ] جمعیت با اندازهٔ «آخرین دوره» خوانده می‌شود، نه جمع ماه‌ها.
- [ ] فقط یک نسخهٔ بودجه در مدل بارگذاری شده است.
- [ ] جمع `FactCube` با جمع دفتر کل اختلاف کمتر از ۱٬۰۰۰ ریال دارد.
- [ ] نه نوع حمایت کوتاه‌مدت در `DimBenefitType` کامل است.
- [ ] نقش‌های RLS برای بینندهٔ استانی و ملی آزمون شده‌اند.
- [ ] برچسب «دادهٔ نمایشی» روی همهٔ صفحات دیده می‌شود.
