"use strict";
const E=require("../salary-v4.js");
function runSalaryTests(E) {
 const checks=[];
 function check(name,test){if(!test())throw Error("FAILED: "+name);checks.push(name)}
 function throws(f){try{f();return false}catch{return true}}
 const d=E.empty(),p=E.emptyProfile();Object.assign(p,{base:1800,agreement:200,improvement:300,extraPay:400,kind:2,irpf:20,ssRate:6.5,mapExtra:"productivity",mapNight:"sat",satRate:50,dietRate:30});
 p.rules.sat={tax:false,ss:true};p.rules.diets={tax:false,ss:false};d.profiles["2026-01"]=p;
 check("no profile before effective month",()=>!E.predict(d,"2025-12").configured);
 check("empty legacy data migration",()=>JSON.stringify(E.normalize(undefined))===JSON.stringify(E.empty()));
 check("profile JSON roundtrip",()=>JSON.stringify(E.normalize(JSON.parse(JSON.stringify(d))))===JSON.stringify(d));
 let q=E.predict(d,"2026-01");
 check("fixed gross and bases",()=>q.gross===2702&&q.taxBase===2700&&q.ssBase===2702);
 check("fixed net and deductions",()=>q.tax===540&&q.ss===175.63&&q.deductions===717.63&&q.net===1984.37);
 const m=E.emptyMonth();Object.assign(m,{productivity:100,satDays:2,dietDays:3,extraDeduction:10});d.months["2026-02"]=m;
 q=E.predict(d,"2026-02",{extra:150,overnight:60});
 check("automatic extras + manual additions + SAT/diets",()=>q.values.productivity===250&&q.values.sat===160&&q.values.diets===90&&q.gross===3202);
 check("tax and contribution treatment",()=>q.taxBase===2950&&q.ssBase===3112&&q.tax===590&&q.ss===202.28&&q.net===2397.72);
 m.ssOverride=200;m.taxBaseOverride=2500;m.ssBaseOverride=3000;
 q=E.predict(d,"2026-02",{extra:150,overnight:60});
 check("monthly overrides",()=>q.tax===500&&q.ss===200&&q.ssBase===3000&&q.net===2490);
 const p2={...p,ssCap:2000};d.profiles["2026-03"]=p2;
 check("effective profile and contribution cap",()=>E.predict(d,"2026-03").ssBase===2000&&E.predict(d,"2026-02").active==="2026-01");
 d.profiles["2026-04"]={...p,mapExtra:"unassigned"};
 check("unallocated extras block final forecast",()=>E.predict(d,"2026-04",{extra:100}).net===null);
 check("missing/example tariffs block final forecast",()=>E.predict(d,"2026-03",{unknown:1}).net===null&&E.predict(d,"2026-03",{example:true}).net===null);
 d.profiles["2026-05"]={...p,ssRate:null,irpf:null};
 check("unknown deduction rates block net",()=>E.predict(d,"2026-05").net===null);
 d.profiles["2026-06"]={...p,satRate:null};d.months["2026-06"]={...E.emptyMonth(),satDays:2};
 check("unknown SAT rate blocks net",()=>E.predict(d,"2026-06").net===null);
 Object.assign(m.actual,{gross:3202,tax:500,ss:200,deductions:712,net:2490,kind:2});
 check("actual partial details and reconciliation",()=>E.actualSummary(m.actual).componentTotal===null&&E.actualSummary(m.actual).netDifference===0&&E.actualSummary(m.actual).otherDeductions===10);
 check("compare actual forecast",()=>E.compare(q,m.actual).rows.find(r=>r.key==="net").diff===0);
 check("annual sums only entered amounts",()=>E.yearTotals(d,2026).totals.net.value===2490&&E.yearTotals(d,2026).totals.net.count===1);
 check("zero real amount counted",()=>{d.months["2026-07"]={...E.emptyMonth(),actual:{...E.emptyMonth().actual,net:0}};return E.yearTotals(d,2026).totals.net.count===2});
 check("invalid rates rejected",()=>throws(()=>E.normalizeProfile({...p,irpf:101})));
 check("negative/infinite values rejected",()=>throws(()=>E.normalizeMonth({...m,sat:-1}))&&throws(()=>E.normalizeMonth({...m,sat:Infinity})));
 check("invalid month rejected",()=>throws(()=>E.normalize({version:1,profiles:{"2026-13":p},months:{}})));
 check("unknown salary schema rejected",()=>throws(()=>E.normalize({version:2,profiles:{},months:{}})));
 return checks;
}
for(const name of runSalaryTests(E))console.log("PASS "+name);
