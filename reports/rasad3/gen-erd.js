const fs=require("fs");
const T=[
["dw.Plan","بُعد","#0b7d78",["PlanKey ★PK","PlanName","GroupName","Funding"]],
["dw.Region","بُعد","#0b7d78",["RegionKey ★PK","ProvinceCode ⇢","Province","Branch","BranchCode"]],
["ref.Province","بُعد","#3f6f9e",["ProvinceCode ★PK","ProvinceName","MapName"]],
["dw.Period","بُعد","#0b7d78",["PeriodKey ★PK","Label","Year","Month","IsActual"]],
["dw.Person","بُعد","#6b5b95",["PersonKey ★PK","CaseCode","DisplayName","RegionKey ⇢","Status"]],
["dw.Scenario","بُعد","#b8862f",["ScenarioKey ★PK","ScenarioName","PremiumRate","PensionRate","HealthRate"]],
["dw.Ledger","واقعیت","#a84633",["LedgerKey ★PK","PeriodKey ⇢","RegionKey ⇢","PlanKey ⇢","Account","Direction","BookValue","CashValue"]],
["dw.Premium","واقعیت","#a84633",["PeriodKey ⇢","PersonKey ⇢","PlanKey ⇢","RegionKey ⇢","Wage","Expected","Assessed","Claimed","Collected","Cause"]],
["dw.Claim","واقعیت","#a84633",["PeriodKey ⇢","PlanKey ⇢","RegionKey ⇢","PartyKey ⇢","Calculated","Confirmed","Invoiced","Paid","Status"]],
["dw.Cash","واقعیت","#a84633",["PeriodKey ⇢","Bank","Opening","Inflow","Outflow","Closing","Floor","DueOutflow"]],
["dw.CashForecast","واقعیت","#a84633",["PeriodKey ⇢","ScenarioKey ⇢","Closing","Low","High","Floor"]],
["dw.Budget","واقعیت","#a84633",["PeriodKey ⇢","PlanKey ⇢","RegionKey ⇢","Account","Version","Approved","Revised","Actual","Forecast"]],
["dw.CompanyFlow","واقعیت","#a84633",["PeriodKey ⇢","PartyKey ⇢","Relation","Revenue","Expense","SocialOutput"]],
["dw.Quality","واقعیت","#a84633",["PeriodKey ⇢","SourceKey ⇢","PersonKey ⇢","Type","Severity","State"]],
["dw.PopulationStat","واقعیت","#a84633",["PeriodKey ⇢","ProvinceCode ⇢","Insured","Pensioners","Dependents","Contributors"]],
["dw.ShortTermPayment","واقعیت","#a84633",["PersonKey ⇢","RegionKey ⇢","BenefitTypeCode ⇢","PeriodKey ⇢","ClaimDate","Status","PaidAmount"]],
["dw.ShortTermBenefitType","بُعد","#b8862f",["BenefitTypeCode ★PK","BenefitTypeName","PaymentMode"]],
["dw.RightSnapshot","واقعیت","#a84633",["PersonKey ⇢","PeriodKey ⇢","EstimatedAmount","AcquiredPV","FuturePV","CreditedMonths"]]
];
const R=[["dw.Plan","dw.Ledger"],["dw.Plan","dw.Premium"],["dw.Plan","dw.Budget"],["dw.Region","dw.Ledger"],["dw.Region","dw.Premium"],["dw.Region","dw.Claim"],["dw.Region","dw.PopulationStat"],["dw.Region","dw.ShortTermPayment"],["dw.Period","dw.Ledger"],["dw.Period","dw.Premium"],["dw.Period","dw.Claim"],["dw.Period","dw.Cash"],["dw.Period","dw.CashForecast"],["dw.Period","dw.Budget"],["dw.Period","dw.CompanyFlow"],["dw.Period","dw.Quality"],["dw.Period","dw.PopulationStat"],["dw.Period","dw.ShortTermPayment"],["dw.Period","dw.RightSnapshot"],["dw.Person","dw.Premium"],["dw.Person","dw.RightSnapshot"],["dw.Person","dw.ShortTermPayment"],["dw.Person","dw.Quality"],["ref.Province","dw.PopulationStat"],["dw.Scenario","dw.CashForecast"],["dw.ShortTermBenefitType","dw.ShortTermPayment"]];
const W=250, colX=[20,320,620];
const col=i=>i<6?0:(i<12?1:2);
const H=t=>30+t[3].length*17+8;
const rows=[0,0,0];
const P={};
T.forEach((t,i)=>{const c=col(i); P[t[0]]={x:colX[c],y:22+rows[c],w:W,h:H(t)}; rows[c]+=H(t)+26;});
let maxY=0; Object.values(P).forEach(p=>{maxY=Math.max(maxY,p.y+p.h)}); maxY+=26;
let out=`<svg viewBox="0 0 ${colX[2]+W+30} ${maxY}" width="100%" role="img" aria-label="نمودار رابطهٔ موجودیت‌های انبار داده" font-family="Vazirmatn,Tahoma,sans-serif">`;
out+=`<rect x="0" y="0" width="100%" height="100%" fill="#f8fbfc"/>`;
const ct=["جدول‌های بُعد (توصیف‌کننده)","جدول‌های واقعیت (عدد و رخداد)","جدول‌های واقعیت و بُعد تکمیلی"];
ct.forEach((t,i)=>{out+=`<text x="${colX[i]+W/2}" y="14" font-size="12" fill="#0b7d78" text-anchor="middle" font-weight="700">${t}</text>`;});
R.forEach(r=>{const s=P[r[0]],d=P[r[1]];const x1=s.x+s.w,y1=s.y+s.h/2,x2=d.x,y2=d.y+d.h/2;const mx=(x1+x2)/2;
out+=`<path d="M${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" fill="none" stroke="#7bb6ae" stroke-width="1" opacity="0.3"/>`;});
T.forEach(t=>{const p=P[t[0]];
 out+=`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="11" fill="#fff" stroke="${t[2]}" stroke-width="1.4"/>`;
 out+=`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="26" rx="11" fill="${t[2]}"/>`;
 out+=`<rect x="${p.x}" y="${p.y+15}" width="${p.w}" height="11" fill="${t[2]}"/>`;
 out+=`<text x="${p.x+p.w-11}" y="${p.y+18}" font-size="12.5" fill="#fff" text-anchor="end" font-weight="700">${t[0]}</text>`;
 out+=`<text x="${p.x+11}" y="${p.y+18}" font-size="10.5" fill="#e6f5f3" text-anchor="start">${t[1]}</text>`;
 t[3].forEach((c,i)=>{out+=`<text x="${p.x+p.w-13}" y="${p.y+45+i*17}" font-size="11" fill="${c.includes("PK")?"#8a6520":(c.includes("⇢")?"#3f6f9e":"#24444c")}" text-anchor="end">${c}</text>`;});
});
out+="</svg>";
fs.writeFileSync("erd.svg",out,"utf8");
console.log("ok len="+out.length+" h="+maxY);
