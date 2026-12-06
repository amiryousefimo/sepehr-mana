# -*- coding: utf-8 -*-
"""ساخت مستندات رصد ۳: RFP ترکیبی و دیکشنری داده، در قالب Markdown، Word و PDF."""
import json, re, subprocess, sys
from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

root = Path(__file__).resolve().parents[1]
out = root / "docs" / "tgsepma"
out.mkdir(parents=True, exist_ok=True)
schema = json.loads((root / "tmp" / "schema.json").read_text(encoding="utf-8-sig"))

NOTES = {
 "dw.Ledger": "دفتر کل مالی؛ هر ردیف یک سند درآمدی یا هزینه‌ای در یک دوره، استان، طرح و سرفصل است.",
 "dw.Premium": "حق‌بیمهٔ کارگاه و کارفرما؛ از انتظار تا وصول با علت شکاف.",
 "dw.Claim": "مطالبات سازمان از دولت؛ چهار پلهٔ محاسبه، تأیید، صورت‌حساب و پرداخت.",
 "dw.Cash": "جریان نقدی بانکی؛ ماندهٔ شروع و پایان، ورود، خروج، کف و پرداخت معوق.",
 "dw.CashForecast": "پیش‌بینی نقدینگی در سناریوهای مختلف با بازهٔ کم و زیاد.",
 "dw.Budget": "بودجهٔ تصویب‌شده و اصلاح‌شده در کنار عملکرد و پیش‌بینی پایان سال.",
 "dw.CompanyFlow": "جریان مالی شرکت‌ها و سرمایه‌گذاری‌ها با معیار بازده و خروجی اجتماعی.",
 "dw.Quality": "دفتر ایرادهای کیفیت داده در شش کلاس و سه سطح شدت.",
 "dw.PopulationStat": "جمعیت تحت پوشش هر استان در هر ماه: بیمه‌شده، مستمری‌بگیر، تبعی، کارفرما.",
 "dw.ShortTermPayment": "پرداخت حمایت‌های کوتاه‌مدت (بیکاری، بیماری، زایمان، کفن‌ودفن و ...).",
 "dw.ShortTermBenefitType": "فهرست انواع حمایت کوتاه‌مدت و شیوهٔ پرداخت هر نوع.",
 "dw.Person": "پروندهٔ نمونهٔ افراد برای فصل پروفایل و مطالعات جمعیتی.",
 "dw.RightSnapshot": "عکس لحظه‌ای حق و سابقهٔ فرد در مدل آموزشی محاسبهٔ مستمری.",
 "dw.Plan": "طرح‌های بیمه‌ای و گروه و شیوهٔ تأمین مالی هر طرح.",
 "dw.Region": "استان و شعبه؛ پل میان مکعب مالی و نقشهٔ استانی.",
 "dw.Period": "دوره‌های ماهانه و پرچم دورهٔ واقعی در برابر پیش‌بینی.",
 "dw.Scenario": "سناریوهای آمادهٔ ریسک با نرخ حق‌بیمه، مستمری و درمان.",
 "dw.Source": "منشأ هر ردیف داده و سامانهٔ مالک آن.",
 "dw.Party": "طرف‌حساب‌ها و شرکت‌ها با نام فارسی و بخش اقتصادی.",
 "ref.Province": "مرجع استان با نام نقشه (MapName) برای ترسیم جغرافیایی.",
 "ref.City": "مرجع شهر و مشخصات آن مانند کد استان و فاصلهٔ مرجع.",
 "ref.Branch": "مرجع شعبه با کد شهر، شمارهٔ حساب و وضعیت منبع.",
 "ref.HistoryType": "مرجع نوع سابقهٔ بیمه‌ای (کارکرد عادی، بیماری، زایمان و ...).",
}

def md_from_schema():
 lines = ["# دیکشنری دادهٔ داشبورد رصد ۳ (انبار SS_GOV_DW_1)", "",
  "این سند از خود پایگاه داده ساخته شده است؛ نام جدول، نام ستون، نوع، اندازهٔ متن، امکان خالی‌بودن و شمار ردیف‌ها مستقیماً از SQL Server خوانده شده‌اند. تاریخ تولید: " + schema["generated"] + ".", "",
  "## فهرست جدول‌ها و اندازه‌شان", "",
  "| جدول | نقش | شمار ردیف |", "| --- | --- | --- |"]
 for t in schema["tables"]:
  lines.append("| `" + t["tbl"] + "` | " + NOTES.get(t["tbl"], "—") + " | " + str(schema["counts"].get(t["tbl"], "?")) + " |")
 lines += ["", "## ستون‌های هر جدول", ""]
 groups = {}
 for c in schema["columns"]:
  groups.setdefault(c["tbl"], []).append(c)
 for tbl, cols in groups.items():
  lines += ["### `" + tbl + "`", "", "| # | ستون | نوع | اندازه | خالی‌پذیر |", "| --- | --- | --- | --- | --- |"]
  for c in cols:
   lines.append("| " + str(c["pos"]) + " | `" + c["col"] + "` | " + c["typ"] + " | " + str(c["len"]) + " | " + ("بله" if c["nullable"] else "خیر") + " |")
  lines.append("")
 lines += ["## کلیدهای بیرونی", "", "| جدول | ستون | ارجاع به | ستون مرجع |", "| --- | --- | --- | --- |"]
 for f in schema["foreignKeys"]:
  lines.append("| `" + f["tbl"] + "` | `" + f["col"] + "` | `" + f["ref_tbl"] + "` | `" + f["ref_col"] + "` |")
 if not schema["foreignKeys"]:
  lines.append("| — | — | — | — |")
 lines += ["", "## مسیر رسیدن عدد از جدول به نمودار", "",
  "| جدول پایه | ستون‌های کلید | مسیر تبدیل | محل نمایش در داشبورد |", "| --- | --- | --- | --- |",
  "| `dw.Ledger` | PeriodKey، RegionKey، PlanKey، Account، Direction | جمع BookValue/CashValue و pivot به ۴۵ شاخص | فصل ۰۰ و ۰۱ (تراز، ترکیب مصارف) |",
  "| `dw.Premium` | PeriodKey، RegionKey، PlanKey، Cause | قیف انتظار تا وصول + تفکیک علت | فصل ۰۵ (قیف وصول) |",
  "| `dw.Claim` | PeriodKey، RegionKey، PlanKey، Status | محاسبه، تأیید، صورت‌حساب، پرداخت | فصل ۰۸ (مطالبات دولت) |",
  "| `dw.Cash` | PeriodKey، Bank | سری ماهانهٔ باز/بست + کف | فصل ۰۲ (نقدینگی) |",
  "| `dw.Budget` | PeriodKey، Account، Direction، Version | مصوب/اصلاحی/عملکرد/پیش‌بینی | فصل ۰۹ (بودجه) |",
  "| `dw.CompanyFlow` | PeriodKey، PartyKey | درآمد در برابر هزینه | فصل ۱۰ (شرکت‌ها) |",
  "| `dw.Quality` | PeriodKey، Type، Severity، State | سری انباشته + دایرهٔ وضعیت | فصل ۱۲ (کیفیت داده) |",
  "| `dw.PopulationStat` | PeriodKey، ProvinceCode | سری جمعیت + نسبت حمایت | فصل ۰۷ (مستمری و جمعیت) |",
  "| `dw.ShortTermPayment` | PeriodKey، RegionKey، BenefitTypeCode، Status | جمع پرداخت به تفکیک نوع | فصل ۱۳ (حمایت کوتاه‌مدت) |",
  "| `dw.Scenario` | ScenarioKey | بازهٔ کم/زیاد پیش‌بینی | فصل ۱۱ (سناریو) |",
  "", "> نکته: در `dw.Budget` دو نسخهٔ بودجه ثبت شده است؛ بستهٔ داشبورد فقط نسخهٔ `B-01` را می‌خواند تا عدد دوباره‌شماری نشود."]
 return "\n".join(lines)

RFP = """# RFP پیاده‌سازی سامانهٔ رصد بیمه‌ای و حکمرانی مالی
## سازمان تأمین اجتماعی — نسخهٔ ترکیبی داشبورد ۱، ۲ و ۳ با پشتهٔ اوراکل

**شمارهٔ سند:** RFP-RASAD-COMBINED-۰۰۱ · **تهیه:** Amir · **تاریخ:** ۱۴۰۵/۰۹/۱۵ · **وضعیت:** جهت انتشار

## ۱. چکیدهٔ مدیریتی
این سند، صورت‌الزامات فنی و اجرایی سامانهٔ «رصد» است که سه لایهٔ تحلیلی دارد: داشبورد حکمرانی مالی سازمان (سطح کلان، شعب و طرح‌ها)، پروفایل بیمه‌ای فرد (سطح پرونده) و رصد حمایت‌های کوتاه‌مدت. نسخهٔ فعلی با انبار دادهٔ `SS_GOV_DW_1` روی SQL Server و گزارش وب مستقل اجرا شده است؛ این سند مسیر بازطراحی همان محصول روی پشتهٔ اوراکل را برای واگذاری به پیمانکار تعریف می‌کند.

هدف: یک نقطهٔ ورود واحد برای همهٔ کاربران، تفکیک بخش‌های گزارش، گردش‌کار تأییدگذرواژه و مشاهدهٔ گزارش بدون ورود به سامانهٔ بیرونی تحلیل.

## ۲. دامنهٔ کار
- انتقال انبار داده از SQL Server به Oracle Database (نسخهٔ ۱۹c یا بالاتر) با حفظ همان دانهٔ داده: `Period × Region × Plan`.
- بازسازی گزارش‌های ۱۴ فصل با Oracle BI (OBIEE) یا Oracle Analytics، همراه با قابلیت جاسازی در وب‌سایت.
- سرویس احراز هویت و مدیریت حساب‌ها (کاربر ادمین و کاربران محدود) با ثبت کامل لاگ ورود.
- دفترچهٔ راهنمای سه‌سطحی (ساده، مالی، فنی) و علامت راهنمای درون‌برنامه‌ای برای هر منو، نمودار، ستون و شاخص.
- تحویل مستندات: RFP، دیکشنری داده، ERD، راهنمای استفاده و برنامهٔ آزمون.

## ۳. معماری پیشنهادی
| لایه | جزء | نقش |
| --- | --- | --- |
| ذخیره‌سازی | Oracle Database 19c | انبار داده با طرح‌واره‌های `dw` و `ref` |
| دریافت داده | Oracle Data Integrator یا SQL*Loader | بارگذاری CSV و APIهای عملیاتی |
| سرویس داده | ORDS روی Oracle REST Data Services | انتشار بستهٔ دادهٔ آماده به صورت JSON فشرده |
| تحلیل | Oracle BI Enterprise Edition / Oracle Analytics Server | ساخت گزارش‌ها، محاسبات و شاخص‌ها |
| وب | Next.js (نسخهٔ فعلی سایت) | صفحهٔ ورود، انتخاب داشبورد، نمایش امن گزارش |
| انتشار | سرور لینوکس با Nginx و SSH | استقرار بدون داکر و بدون سرویس واسط |

## ۴. الزامات کارکردی
| کد | الزام | معیار پذیرش |
| --- | --- | --- |
| FR-01 | ورود واحد به همهٔ داشبوردها | یک فرم ورود؛ پس از آن نمایش فهرست داشبوردها |
| FR-02 | تفکیک داشبوردها | صفحهٔ انتخاب، رفتن به داشبورد ۱، ۲ یا ۳ به‌صورت مستقل |
| FR-03 | مشاهدهٔ گزارش بدون حساب تحلیل | کاربر با حساب سایت گزارش را می‌بیند و به سامانهٔ بیرونی هدایت نمی‌شود |
| FR-04 | فیلترهای دوره، استان، طرح و مبنا | تغییر فیلتر، همهٔ کارت‌ها و نمودارها را هم‌زمان به‌روز کند |
| FR-05 | علامت راهنما روی همهٔ اجزا | هر منو، نمودار، ستون و شاخص یک راهنمای سه‌سطحی داشته باشد |
| FR-06 | مود راهنما | کلید سراسری روشن/خاموش که علامت‌ها را نمایان یا پنهان کند |
| FR-07 | دفترچهٔ راهنما | صفحهٔ مستقل با فهرست، جست‌وجو، پیوند به هر موضوع و نمودار ERD |
| FR-08 | مدیریت کاربران و گذرواژه | پنل مدیریتی تغییر گذرواژه با ذخیرهٔ پایدار و لاگ تغییرات |
| FR-09 | لاگ ورود | زمان، حساب، نشانی IP، مسیر، نتیجه و علت در هر تلاش ورود |
| FR-10 | حمایت‌های کوتاه‌مدت | نه نوع حمایت در گزارش مالی لحاظ و در فصلی جدا تفکیک شود |
| FR-11 | نمای موبایل | بدون سرریز افقی و با نوار فیلتر قابل استفاده در عرض ۳۹۰ پیکسل |
| FR-12 | بارگذاری | نمایش نشان سازمان و پیمانکار در صفحهٔ بارگذاری با نوار پیشرفت |

## ۵. الزامات داده
- دانهٔ مکعب مالی: `PeriodKey × RegionKey × PlanKey` با ۴۵ شاخص استاندارد (منابع، مصارف، حق‌بیمه، درمان، مستمری، اداری، سرمایه‌گذاری، بودجه، کیفیت، حمایت کوتاه‌مدت).
- واحد نمایش: میلیارد ریال؛ همهٔ مبالغ پایگاه به ریال ذخیره می‌شوند.
- نام سرفصل‌ها شامل نیم‌فاصله است؛ در شرط‌ها از الگوی `LIKE` استفاده شود.
- داده‌های مفقود «صفر» فرض نمی‌شوند؛ در فصل کیفیت داده ثبت و طبقه‌بندی می‌شوند.
- نسخه‌های تکراری بودجه (مثل `B-01` و `B-02`) باید در بستهٔ گزارش تنها یک‌بار خوانده شوند.

## ۶. الزامات امنیت و دسترسی
- گذرواژه‌ها با تابع مشتق‌سازی کلید و نمک یکتا ذخیره شوند؛ متن خام ذخیره نشود.
- نشست کاربر با کوکی `HttpOnly` و امضای سرور ساخته شود.
- سیاست امنیتی محتوا: `default-src 'self'`، `frame-ancestors 'self'` و اجازهٔ دریافت فقط هم‌مبدأ.
- دسترسی به فایل بستهٔ داده مشروط به نشست معتبر کاربر باشد (پاسخ ۴۰۱ برای کاربر ناشناس).
- هر تغییر گذرواژه در لاگ حسابرسی ثبت شود.

## ۷. الزامات عملکرد
- بارگذاری اول گزارش زیر سه ثانیه در شبکهٔ معمولی؛ بستهٔ فشردهٔ داده حدود ۵۵۰ کیلوبایت.
- عدم اتصال مرورگر به پایگاه داده؛ همهٔ محاسبات روی بستهٔ آماده انجام شود.
- هر تغییر فیلتر تنها بخش لازم را بازسازی کند و از درخواست تکراری به پایگاه جلوگیری شود.

## ۸. برنامهٔ آزمون و پذیرش
| سطح | آزمون | معیار قبولی |
| --- | --- | --- |
| واحد | یکپارچگی بستهٔ داده و پوشش راهنما | همهٔ ۳۶ موضوع راهنما و ۱۴ فصل موجود؛ ردیف مکعب ≥ ۹۰۰۰ |
| یکپارچگی | تطبیق بستهٔ داده با انبار | اختلاف کوچک‌تر از ۱۰۰۰ ریال در همهٔ شاخص‌های کنترل |
| پذیرش | دفترچه و راهنمای سه‌سطحی | ۳۹۶ بخش راهنما ترسیم؛ جست‌وجو و کلید مود راهنما کار کند |
| سیستم | ورود، نمایش گزارش، موبایل | ۱۴ فصل، بدون خطای اجرا، بدون سرریز افقی |

## ۹. تحویل‌دادنی‌ها
- انبار دادهٔ آماده روی Oracle + اسکریپت‌های بارگذاری و دیکشنری داده.
- گزارش‌های Oracle BI برای هر فصل و شاخص‌های محاسباتی.
- سرویس احراز هویت و پنل مدیریت کاربران با لاگ حسابرسی.
- دفترچهٔ راهنما و متن‌های سه‌سطحی به‌صورت دادهٔ قابل نگهداری در مخزن.
- مستند RFP، ERD، راهنمای استفاده و گزارش آزمون‌ها (این سند و پیوست‌های آن).

## ۱۰. برنامهٔ زمانی پیشنهادی
| مرحله | شرح | مدت |
| --- | --- | --- |
| ۱ | تحلیل و تثبیت دامنه و دانهٔ داده | ۲ هفته |
| ۲ | انتقال انبار داده و بارگذاری دادهٔ پایه | ۳ هفته |
| ۳ | ساخت گزارش‌ها و شاخص‌ها روی پشتهٔ اوراکل | ۵ هفته |
| ۴ | سرویس احراز هویت، لاگ و پنل مدیریت | ۳ هفته |
| ۵ | راهنما، مستندات و آزمون‌های چهارگانه | ۳ هفته |
| ۶ | استقرار، آموزش و تحویل نهایی | ۱ هفته |

## ۱۱. شاخص‌های موفقیت
- کاربر با یک ورود، همهٔ داشبوردها را تفکیک‌شده ببیند و به سامانهٔ بیرونی هدایت نشود.
- هر عدد در گزارش با یک مسیر روشن تا جدول و ستون منبع قابل ردیابی باشد.
- هیچ ایراد کیفیت داده‌ای بدون مسئول و مهلت رها نشود.
- آزمون‌های چهارگانه با نتیجهٔ قبولی در تحویل نهایی پیوست شوند.

## ۱۲. ریسک‌ها و راهکار
| ریسک | اثر | راهکار |
| --- | --- | --- |
| نبود فضای ذخیره‌سازی پایدار برای گذرواژه | کاربر نتواند ورود کند | تعیین مسیر پایدار روی سرور و جدا کردن آن از فایل‌های استقرار |
| تفاوت نام‌گذاری فارسی سرفصل‌ها | شکاف در گزارش | استفاده از الگوی `LIKE` و آزمون یکپارچگی داده |
| نسخه‌های چندگانهٔ بودجه | دوباره‌شماری عدد | خواندن یک نسخهٔ مصوب در بستهٔ گزارش |
| افت بارگذاری در شبکهٔ ضعیف | تأخیر در نمایش | فشرده‌سازی بستهٔ داده و صفحهٔ بارگذاری با نشان‌ها |
"""

def build_md():
 (out / "DASHBOARD3_DATA_DICTIONARY.md").write_text(md_from_schema(), encoding="utf-8")
 (out / "RFP_RASAD_COMBINED.md").write_text(RFP, encoding="utf-8")

# --- Word ---
def rtl(doc):
 s = doc.sections[0]
 s.page_width, s.page_height = Inches(8.27), Inches(11.7)
 s.left_margin = s.right_margin = Inches(.75)
 s.top_margin = s.bottom_margin = Inches(.7)
 for name, size, color, bold in (("Normal", 10.5, "1B3244", False), ("Title", 24, "14545A", True), ("Heading 1", 16, "0B7D78", True), ("Heading 2", 12.5, "2F5A86", True), ("Heading 3", 11, "8A6520", True)):
  st = doc.styles[name]
  st.font.name = "Tahoma"; st.font.size = Pt(size); st.font.bold = bold
  st.font.color.rgb = RGBColor.from_string(color)
  pr = st._element.get_or_add_rPr()
  for k in ("ascii", "hAnsi", "cs", "eastAsia"): pr.rFonts.set(qn("w:" + k), "Tahoma")
  lp = OxmlElement("w:lang"); lp.set(qn("w:val"), "fa-IR"); lp.set(qn("w:bidi"), "fa-IR"); pr.append(lp)
  sz = OxmlElement("w:szCs"); sz.set(qn("w:val"), str(size * 2)); pr.append(sz)
  pf = st.paragraph_format; pf.alignment = WD_ALIGN_PARAGRAPH.RIGHT; pf.space_after = Pt(6); pf.line_spacing = 1.3
  bp = OxmlElement("w:bidi"); bp.set(qn("w:val"), "1"); st._element.get_or_add_pPr().append(bp)

def md_to_docx(md, path, title):
 doc = Document(); rtl(doc)
 doc.core_properties.title = title
 doc.core_properties.author = "Amir"
 lines = md.split("\n")
 i = 0
 while i < len(lines):
  ln = lines[i]
  if ln.startswith("# "): doc.add_heading(ln[2:].strip(), level=0)
  elif ln.startswith("## "): doc.add_heading(ln[3:].strip(), level=1)
  elif ln.startswith("### "): doc.add_heading(ln[4:].strip(), level=2)
  elif ln.startswith("|"):
   rows = []
   while i < len(lines) and lines[i].startswith("|"):
    cells = [c.strip() for c in lines[i].strip("|").split("|")]
    if not re.match(r"^[-: ]+$", cells[0]): rows.append(cells)
    i += 1
   t = doc.add_table(rows=0, cols=len(rows[0]) if rows else 0); t.style = "Table Grid"
   for r in rows:
    cr = t.add_row().cells
    for j, v in enumerate(r[:len(cr)]): cr[j].text = v.replace("`", "")
   for r in t.rows:
    for c in r.cells:
     for p in c.paragraphs: p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
   continue
  elif ln.strip().startswith("- "):
   while i < len(lines) and lines[i].strip().startswith("- "):
    doc.add_paragraph(lines[i].strip()[2:], style="List Bullet")
    i += 1
   continue
  elif ln.strip().startswith("```"):
   pass
  elif ln.strip():
   doc.add_paragraph(ln.replace("**", "").replace("`", ""))
  i += 1
 doc.save(path)
 print("docx:", path.name)

# --- HTML for PDF ---
def md_to_html(md, title):
 body = []
 for ln in md.split("\n"):
  if ln.startswith("### "): body.append("<h3>" + ln[4:] + "</h3>")
  elif ln.startswith("## "): body.append("<h2>" + ln[3:] + "</h2>")
  elif ln.startswith("# "): body.append("<h1>" + ln[2:] + "</h1>")
  elif ln.startswith("|"):
   cells = [c.strip() for c in ln.strip("|").split("|")]
   if re.match(r"^[-: ]+$", cells[0]): continue
   body.append("<tr>" + "".join("<td>" + c.replace("`", "") + "</td>" for c in cells) + "</tr>")
  elif ln.strip().startswith("- "): body.append("<li>" + ln.strip()[2:] + "</li>")
  elif ln.startswith("> "): body.append('<p class="q">' + ln[2:] + "</p>")
  elif ln.strip().startswith("```"): continue
  elif ln.strip(): body.append("<p>" + ln.replace("**", "").replace("`", "") + "</p>")
  else: body.append("")
 html = "".join(("<table>" + p + "</table>") if p.startswith("<tr>") else p for p in body)
 # wrap consecutive rows in one table
 html = re.sub(r"</table><table>", "", html)
 return "<!doctype html><html lang='fa' dir='rtl'><head><meta charset='utf-8'><title>" + title + "</title><style>body{font:11.5px/1.9 Tahoma,sans-serif;color:#1b3244;margin:26px}@page{size:A4;margin:14mm}h1{font:20px Tahoma;color:#14545a;border-bottom:2px solid #0b7d78;padding-bottom:6px}h2{font:15px Tahoma;color:#0b7d78;margin-top:18px}h3{font:12.5px Tahoma;color:#8a6520}table{width:100%;border-collapse:collapse;margin:8px 0}td,th{border:1px solid #cfe0e2;padding:5px 7px;font-size:10.5px}tr:nth-child(even) td{background:#f5fafa}li{margin:2px 0}.q{background:#f3f8f8;border-inline-start:3px solid #b8862f;padding:7px 9px}</style></head><body>" + html + "</body></html>"

def main():
 build_md()
 rfp_md = (out / "RFP_RASAD_COMBINED.md").read_text(encoding="utf-8")
 dic_md = (out / "DASHBOARD3_DATA_DICTIONARY.md").read_text(encoding="utf-8")
 md_to_docx(rfp_md, out / "RFP_RASAD_COMBINED.docx", "RFP رصد ترکیبی")
 md_to_docx(dic_md, out / "DASHBOARD3_DATA_DICTIONARY.docx", "دیکشنری دادهٔ رصد ۳")
 (out / "RFP_RASAD_COMBINED.html").write_text(md_to_html(rfp_md, "RFP رصد ترکیبی"), encoding="utf-8")
 (out / "DASHBOARD3_DATA_DICTIONARY.html").write_text(md_to_html(dic_md, "دیکشنری داده"), encoding="utf-8")
 ug = out / "RASAD3_USAGE_GUIDE.md"
 if ug.exists():
  ug_md = ug.read_text(encoding="utf-8-sig")
  md_to_docx(ug_md, out / "RASAD3_USAGE_GUIDE.docx", "دفترچهٔ استفادهٔ رصد ۳")
  (out / "RASAD3_USAGE_GUIDE.html").write_text(md_to_html(ug_md, "دفترچهٔ استفادهٔ رصد ۳"), encoding="utf-8")
 print("md/html/docx ready")

main()
