---
name: rasad-dashboard-4
description: ساخت، تغییر و استقرار داشبورد ۴ رصد تأمین اجتماعی از انبار دادهٔ SS_GOV_DW_1 تا مدل و اندازه‌های Power BI و انتشار روی tgsepma. برای کار روی دادهٔ داشبورد ۴، فایل خودبسندهٔ reports/rasad4، راهنمای سه‌سطحی، آزمون سیستم و دیپلوی بدون داکر استفاده شود.
---

# داشبورد ۴ رصد — از انبار داده تا انتشار

این فایل تنها مرجع لازم برای کار روی داشبورد ۴ است: چه جدولی داده را نگه می‌دارد، چطور به مدل Power BI و اندازه‌ها تبدیل می‌شود، چطور در سایت نمایش داده می‌شود و چطور بدون داکر منتشر می‌شود.

## نقشهٔ سریع

| موضوع | محل |
| --- | --- |
| انبار داده | `SS_GOV_DW_1` روی `Server=lpc:localhost;Integrated Security=True;TrustServerCertificate=True` |
| استخراج بستهٔ داده | `scripts/export-rasad3-bundle.ps1` (همان الگو برای داشبورد ۴) |
| صفحهٔ گزارش (خودبسنده) | `reports/rasad4/index.html` |
| استایل افزوده | `reports/rasad4/rasad4.css` |
| راهنمای سه‌سطحی | `reports/rasad4/rasad4-help.js` + `reports/rasad4/guide4.html` |
| مسیر محافظت‌شده | `app/dashboard_4/report/[[...path]]/route.ts` |
| صفحهٔ سایت | `app/dashboard_4/page.tsx` + `report-frame.tsx` |
| نشست | `app/dashboard_4/session/route.ts` |
| فهرست مجاز داشبوردها | `lib/dashboards-nav.ts` و `app/dashboards/select/page.tsx` |
| آزمون سیستم | `tests/rasad4/system.cjs` (پورت ۳۳۱۵) |
| مستند | `docs/tgsepma/DASHBOARD_4.md` |

## ۱. لایهٔ داده

انبار ۳۰ جدول دارد: `dw.Ledger`, `dw.Premium`, `dw.Claim`, `dw.Budget`, `dw.Cash`, `dw.CashForecast`, `dw.CompanyFlow`, `dw.Population`, `dw.PopulationStat`, `dw.Person`, `dw.Party`, `dw.Membership`, `dw.Benefit`, `dw.ShortTermBenefitType`, `dw.ShortTermPayment`, `dw.Quality`, `dw.Rule`, `dw.Scenario`, `dw.ScenarioRun`, `dw.Source`, `dw.Followup`, `dw.RightSnapshot`, `dw.Audit`, `dw.Period`, `dw.Region`, `dw.Plan` و ابعاد `ref.Province`, `ref.City`, `ref.Branch`, `ref.HistoryType`.

دانهٔ مکعب مالی `Period × Region × Plan` با ۴۵ شاخص است. مرجع کامل ستون‌ها و کلیدهای خارجی در `docs/tgsepma/DASHBOARD3_DATA_DICTIONARY.md` و `reports/rasad3/erd.svg` است؛ همان مدل برای داشبورد ۴ استفاده می‌شود.

قواعدی که اگر رعایت نشوند عدد غلط می‌شود:

- همهٔ مبالغ در پایگاه به ریال ذخیره می‌شوند؛ فقط در نمایش به میلیارد ریال تبدیل شوند.
- نام سرفصل‌های فارسی نیم‌فاصله دارند (`حق‌بیمه`). تطبیق با `LIKE N'حق%بیمه'` انجام شود، نه برابری دقیق.
- جمعیت «موجودی» است: از آخرین ماه بازه خوانده شود. جمع‌زدن ماه‌ها عدد را چند برابر می‌کند. فقط ورودی/خروجی و پرداخت‌ها جمع‌پذیرند.
- بودجه دو نسخه دارد (`B-01` و `B-02`). فقط یک نسخهٔ مصوب خوانده شود تا دوباره‌شماری نشود.
- دادهٔ مفقود صفر فرض نشود؛ در `dw.Quality` ثبت و در صفحهٔ G-12 نشان داده شود.
- حمایت‌های کوتاه‌مدت ۹ نوع است: `UNEMPLOYMENT`, `SICK`, `MATERNITY`, `FUNERAL`, `MARRIAGE`, `LUMP_DISABILITY`, `ORTHOPROSTHESIS`, `COMPANION`, `TRAVEL`.

## ۲. از انبار به بستهٔ داده

داشبورد ۴ خودبسنده است؛ داده در زمان ساخت داخل فایل می‌نشیند و مرورگر به SQL Server وصل نمی‌شود. مسیر بازسازی:

1. `powershell -File scripts/export-rasad3-bundle.ps1` بستهٔ `reports/rasad3/gov3.json.gz` را از انبار می‌سازد.
2. اسکریپت تزریق، داده را داخل `reports/rasad4/index.html` می‌گذارد و سه بخش افزوده را دوباره می‌سازد: صفحهٔ بارگذاری، نوار ابزار و پنجرهٔ راهنما.
3. `node tests/rasad4/system.cjs` صحت را بررسی می‌کند.

اگر نسخهٔ تازه‌ای از فایل تحویلی رسید، جای `reports/rasad4/index.html` بگذارید و تزریق را تکرار کنید؛ سه نشانگر تزریق `id="boot4"`, `id="help4"`, `id="help4Modal"` هستند. اگر هر سه موجود بود، تزریق دوباره انجام نشود.

## ۳. مدل و اندازه‌های Power BI

### Power Query (M)

```m
// پارامترها
Server   = "lpc:localhost",
Database = "SS_GOV_DW_1",

// جدول واقعیت مکعب
FactCube = Sql.Database(Server, Database, [Query="
  SELECT PeriodKey, RegionKey, PlanKey,
         SUM(AmountBook) AS AmountBook, SUM(AmountCash) AS AmountCash,
         MetricKey
  FROM dw.CubeFact GROUP BY PeriodKey, RegionKey, PlanKey, MetricKey"]),

// ابعاد
DimPeriod = Sql.Database(Server, Database, [Query="SELECT PeriodKey, PeriodCode, YearNo, MonthNo FROM dw.Period"]),
DimRegion = Sql.Database(Server, Database, [Query="SELECT RegionKey, RegionName, ProvinceKey FROM dw.Region"]),
DimPlan   = Sql.Database(Server, Database, [Query="SELECT PlanKey, PlanName FROM dw.Plan"]),

// بودجه: فقط نسخهٔ مصوب
FactBudget = Sql.Database(Server, Database, [Query="
  SELECT PeriodKey, RegionKey, PlanKey, ApprovedRes, ApprovedUse
  FROM dw.Budget WHERE VersionCode = 'B-01'"]),

// جمعیت: موجودی ماهانه
FactPopulation = Sql.Database(Server, Database, [Query="
  SELECT PeriodKey, RegionKey, Insured, Pensioners, Dependents, Contributors, Employers
  FROM dw.PopulationStat"]),

// حمایت کوتاه‌مدت
FactShortTerm = Sql.Database(Server, Database, [Query="
  SELECT PeriodKey, RegionKey, BenefitTypeCode, PaidAmount, ClaimCount
  FROM dw.ShortTermPayment"]),

// کیفیت داده
FactQuality = Sql.Database(Server, Database, [Query="
  SELECT PeriodKey, RegionKey, IssueType, Severity, Amount, OwnerName, Status
  FROM dw.Quality"])
```

مدل ستاره‌ای: `DimPeriod` و `DimRegion` و `DimPlan` به همهٔ جدول‌های واقعیت با رابطهٔ یک‌به‌چند وصل شوند. `DimPeriod` را به‌عنوان جدول تاریخ علامت بزنید (`Mark as date table`) و ستون `PeriodCode` را برای اسلایسر استفاده کنید.

### اندازه‌ها (DAX)

```dax
منابع تعهدی   = CALCULATE(SUM(FactCube[AmountBook]), FactCube[MetricKey] = "res")
مصارف تعهدی   = CALCULATE(SUM(FactCube[AmountBook]), FactCube[MetricKey] = "use")
تراز تعهدی    = [منابع تعهدی] - [مصارف تعهدی]

منابع نقدی    = CALCULATE(SUM(FactCube[AmountCash]), FactCube[MetricKey] = "res")
مصارف نقدی    = CALCULATE(SUM(FactCube[AmountCash]), FactCube[MetricKey] = "use")
تراز نقدی     = [منابع نقدی] - [مصارف نقدی]

انتظار حق‌بیمه = CALCULATE(SUM(FactCube[AmountBook]), FactCube[MetricKey] = "premExpected")
وصول حق‌بیمه  = CALCULATE(SUM(FactCube[AmountCash]), FactCube[MetricKey] = "premCollected")
نرخ وصول      = DIVIDE([وصول حق‌بیمه], [انتظار حق‌بیمه])
شکاف وصول     = [انتظار حق‌بیمه] - [وصول حق‌بیمه]
پوشش با حق‌بیمه = DIVIDE([وصول حق‌بیمه], [مصارف تعهدی])

// جمعیت: موجودی آخرین ماه، نه جمع ماه‌ها
آخرین دوره    = CALCULATE(MAX(DimPeriod[PeriodKey]), ALLSELECTED(DimPeriod))
بیمه‌شدگان     = CALCULATE(SUM(FactPopulation[Insured]),    DimPeriod[PeriodKey] = [آخرین دوره])
مستمری‌بگیران  = CALCULATE(SUM(FactPopulation[Pensioners]), DimPeriod[PeriodKey] = [آخرین دوره])
افراد تبعی    = CALCULATE(SUM(FactPopulation[Dependents]), DimPeriod[PeriodKey] = [آخرین دوره])
نسبت حمایت    = DIVIDE([بیمه‌شدگان], [مستمری‌بگیران])

// نقدینگی
میانگین پرداخت ماهانه = DIVIDE([مصارف نقدی], DISTINCTCOUNT(DimPeriod[PeriodKey]))
پوشش نقدی (ماه)       = DIVIDE([تراز نقدی], [میانگین پرداخت ماهانه])

// حمایت کوتاه‌مدت
پرداخت کوتاه‌مدت = SUM(FactShortTerm[PaidAmount])
سهم از مصارف     = DIVIDE([پرداخت کوتاه‌مدت], [مصارف تعهدی])

// کیفیت داده
ایراد باز = CALCULATE(COUNTROWS(FactQuality), FactQuality[Status] <> "closed")
اثر ریالی ایراد = CALCULATE(SUM(FactQuality[Amount]), FactQuality[Status] <> "closed")

// سناریو (What-if)
ذخیرهٔ لازم = [شکاف وصول] * (1 - 'نرخ وصول فرضی'[نرخ وصول فرضی Value]) + [مصارف تعهدی] * 'رشد مصارف'[رشد مصارف Value]
```

فرمت نمایش: مبالغ با `#,0.0 "میلیارد ریال"` پس از تقسیم بر یک میلیارد، درصدها با یک رقم اعشار، جمعیت با جداکنندهٔ هزارگان فارسی.

### امنیت سطح ردیف (RLS)

```dax
// نقش «بینندهٔ استانی»
[ProvinceKey] = LOOKUPVALUE(UserProvince[ProvinceKey], UserProvince[UserPrincipal], USERPRINCIPALNAME())
```

نقش‌ها: `viewer-province` (فقط استان خود)، `viewer-national` (همه)، `analyst` (همه به‌علاوهٔ جزئیات پرونده)، `admin`.

### تازه‌سازی

بارگذاری شبانه پس از پایان بارگذاری انبار؛ اگر جدول کیفیت داده ایراد جدید دارد، گزارش صبح با همان ایرادها منتشر شود و پنهان نشود.

## ۴. لایهٔ وب

- گزارش در `iframe` هم‌مبدأ از `/dashboard_4/report/index.html` می‌آید؛ بدون نشست معتبر پاسخ `401` است.
- فهرست سفید فایل‌ها در `app/dashboard_4/report/[[...path]]/route.ts` است: `index.html`, `guide4.html`, `rasad4.css`, `rasad4-help.js` و دو لوگو. فایل تازه بدون افزودن به این فهرست سرو نمی‌شود.
- سیاست امنیتی: `default-src 'self'`, `frame-ancestors 'self'`, `script-src 'self' 'unsafe-inline'`, `img-src 'self' data:`, `font-src 'self' data:`.
- راهنما: ۱۸ موضوع سه‌سطحی در `rasad4-help.js`. حالت راهنما پیش‌فرض خاموش است و در `localStorage['rasad4-help-mode']` نگه داشته می‌شود.
- صفحهٔ بارگذاری با دو لوگو باید پیش از نمایش گزارش بسته شود؛ اگر بیش از ۱۵ ثانیه طول کشید پیام خطا نشان داده می‌شود.
- مسیریابی داخل گزارش با `location.hash` و الگوی `#G-00` تا `#G-12` است؛ برای پیوند مستقیم به یک صفحه از همان الگو استفاده کنید.

## ۵. استقرار بدون داکر

پیش‌نیاز سرور: Node.js، دسترسی SSH، سرویس systemd موجود سایت. داکر، Redis و سرویس تازه لازم نیست.

```powershell
# ۱) آزمون‌ها
npm.cmd run check
node tests/rasad4/system.cjs
node tests/rasad3/unit.cjs

# ۲) ساخت
$env:NEXT_TELEMETRY_DISABLED="1"; npm.cmd run build

# ۳) کامیت و انتشار
git add -A
git -c user.name="Amir" -c user.email="amir@tgsepma.com" commit -m "Amir: <توضیح کوتاه>"
git push gitea main
git push origin main
```

پوش شاخهٔ `main` به مخزن Gitea، استقرار خودکار روی `https://tgsepma.com` را راه می‌اندازد؛ معمولاً ۳ تا ۴ دقیقه طول می‌کشد. متغیرهای محیطی لازم روی سرویس: `ADMIN_SECRET`، `ADMIN_PASSWORD` و یکی از `RASAD_AUDIT_DIR` یا `RASAD_ACCOUNT_STORE_PATH` برای ذخیرهٔ پایدار گذرواژه‌ها.

بررسی پس از انتشار:

1. `https://tgsepma.com/dashboard_4` بدون نشست به `/dashboards?next=/dashboard_4` می‌رود.
2. `https://tgsepma.com/dashboard_4/report/index.html` بدون نشست `401` می‌دهد.
3. با `admin` یا `sara` گزارش باز می‌شود، ۱۴ صفحه در فهرست است و صفحهٔ بارگذاری بسته می‌شود.
4. `/dashboard_4/report/guide4.html` هجده موضوع و جست‌وجو دارد.
5. در عرض ۳۹۰ پیکسل سرریز افقی وجود ندارد.

## ۶. آزمون‌ها

| سطح | فرمان | انتظار |
| --- | --- | --- |
| واحد | `node tests/rasad3/unit.cjs` | ۳۱ قبول |
| یکپارچگی | `powershell -File tests/rasad3/sql-totals.ps1` سپس `node tests/rasad3/integration.cjs` | ۱۵ قبول |
| پذیرش | `node tests/rasad3/acceptance.cjs` | ۴۱ قبول |
| سیستم ۳ | `node tests/rasad3/system.cjs` | ۲۵ قبول |
| سیستم ۴ | `node tests/rasad4/system.cjs` | ۲۲ قبول |

پیش از اجرای آزمون سیستم مطمئن شوید پورت آزاد است؛ سرور جامانده روی پورت باعث `ChunkLoadError: Loading chunk ... failed` می‌شود.

## ۷. عیب‌یابی

| نشانه | علت رایج | درمان |
| --- | --- | --- |
| `ChunkLoadError` یا ۴۰۴ برای فایل `_next` | سرور قدیمی روی همان پورت یا بیلد نیمه‌کاره | پروسهٔ قدیمی را ببندید و دوباره بیلد کنید |
| `401` روی گزارش | نشست منقضی شده | دوباره از `/dashboards` وارد شوید |
| `store_unavailable` هنگام تغییر گذرواژه | نبود مسیر پایدار | `RASAD_AUDIT_DIR` یا `RASAD_ACCOUNT_STORE_PATH` را روی سرویس تنظیم کنید |
| جمعیت چند ده برابر | جمع‌زدن موجودی ماه‌ها | موجودی را از آخرین ماه بازه بخوانید |
| عدد بودجه دو برابر | خواندن هر دو نسخهٔ بودجه | فقط `B-01` را بخوانید |
| شکاف در جمع سرفصل‌ها | برابری دقیق نام فارسی | از `LIKE` با الگوی نیم‌فاصله استفاده کنید |
| گزارش در موبایل سرریز می‌کند | جدول یا نمودار بدون عرض محدود | `max-width:100%` و اسکرول داخلی جدول |
| راهنما دیده نمی‌شود | حالت راهنما خاموش است | دکمهٔ «نیاز به راهنمایی دارم» یا `localStorage['rasad4-help-mode']="on"` |

## ۸. قواعد تغییر

- چیزهایی که نباید بشکنند: ورود واحد، `401` برای کاربر ناشناس، فهرست سفید فایل‌ها، دو لوگو در صفحهٔ بارگذاری، ۱۴ صفحهٔ تحلیلی، ۱۸ موضوع راهنما، و برچسب «دادهٔ نمایشی».
- فایل `reports/rasad4/index.html` را با ابزار متنی دقیق تغییر دهید؛ ساختار داده در آرایهٔ `pages` و تابع‌های `agg()` و `views[]` است و رندر با `renderView()` انجام می‌شود.
- هر عدد تازه باید برچسب منبع داشته باشد: مدل‌شده، سالنامهٔ رسمی، یا کنترل کیفیت.
- پیش از هر انتشار: `check`، آزمون سیستم ۴، بیلد، سپس پوش. اگر پوش Gitea با خطای احراز هویت برگشت، یک بار دیگر تلاش کنید؛ خطای گذرا است.
