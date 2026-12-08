"use strict";
function createSalaryEngine() {
  "use strict";
  const fixedKeys = ["base","agreement","improvement","extraPay","kind"];
  const variableKeys = ["productivity","sat","diets","other"];
  const components = [...fixedKeys,...variableKeys];
  const actualKeys = [...components,"gross","taxBase","ssBase","tax","ss","deductions","net"];
  const money = n => Math.round((n + Number.EPSILON)*100)/100;
  const sum = a => money(a.reduce((s,n)=>s+n,0));
  const monthOK = m => typeof m==="string" && /^(?:19\d\d|[2-9]\d\d\d)-(0[1-9]|1[0-2])$/.test(m);
  const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  function number(v,label,max=1e8,nullable=false) {
    if(nullable && (v===null||v===undefined)) return null;
    if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>max) throw Error("Valor no vàlid: "+label);
    return money(v);
  }
  function object(v,label) {
    if(!v||typeof v!=="object"||Array.isArray(v))throw Error("Format no vàlid: "+label);
    return v;
  }
  const empty = () => ({version:1,profiles:{},months:{}});
  function emptyProfile() {
    return {base:0,agreement:0,improvement:0,extraPay:0,kind:0,
      irpf:null,ssRate:null,ssCap:null,satRate:null,dietRate:null,
      kindTax:false,kindSS:true,
      mapExtra:"unassigned",mapNight:"unassigned",
      rules:Object.fromEntries(variableKeys.map(k=>[k,{tax:true,ss:true}]))};
  }
  function emptyMonth() {
    return {productivity:0,sat:0,diets:0,other:0,satDays:0,dietDays:0,
      extraDeduction:0,ssOverride:null,taxBaseOverride:null,ssBaseOverride:null,
      actual:Object.fromEntries(actualKeys.map(k=>[k,null]))};
  }
  function flag(v,label) {if(typeof v!=="boolean")throw Error("Indicador no vàlid: "+label);return v;}
  function normalizeProfile(p) {
    object(p,"condicions salarials");
    const out=emptyProfile();
    for(const k of fixedKeys)out[k]=number(p[k],k);
    for(const k of ["irpf","ssRate"])out[k]=number(p[k],k,100,true);
    for(const k of ["ssCap","satRate","dietRate"])out[k]=number(p[k],k,1e8,true);
    for(const k of ["kindTax","kindSS"])out[k]=flag(p[k],k);
    for(const k of ["mapExtra","mapNight"]) {
      if(!["unassigned","ignore",...variableKeys].includes(p[k]))throw Error("Imputació no vàlida: "+k);
      out[k]=p[k];
    }
    object(p.rules,"regles fiscals");
    for(const k of variableKeys){object(p.rules[k],k);out.rules[k]={tax:flag(p.rules[k].tax,k+" IRPF"),ss:flag(p.rules[k].ss,k+" SS")};}
    return out;
  }
  function normalizeMonth(m) {
    object(m,"nòmina mensual");
    const out=emptyMonth();
    for(const k of [...variableKeys,"extraDeduction"])out[k]=number(m[k]??0,k);
    for(const k of ["satDays","dietDays"])out[k]=number(m[k]??0,k,31);
    for(const k of ["ssOverride","taxBaseOverride","ssBaseOverride"])out[k]=number(m[k],k,1e8,true);
    if(m.actual!=null) {
      object(m.actual,"nòmina real");
      for(const k of actualKeys)out.actual[k]=number(m.actual[k],k,1e8,true);
    }
    return out;
  }
  function normalize(data) {
    if(data===undefined)return empty();
    object(data,"mòdul salarial");
    if(data.version!==1)throw Error("Versió del mòdul salarial no compatible");
    const out=empty();
    for(const key of ["profiles","months"]){
      object(data[key],key);
      for(const [m,v] of Object.entries(data[key])){
        if(!monthOK(m))throw Error("Mes no vàlid: "+m);
        out[key][m]=key==="profiles"?normalizeProfile(v):normalizeMonth(v);
      }
    }
    return out;
  }
  function profileFor(data,m) {
    const start=Object.keys(data.profiles).filter(k=>k<=m).sort().pop();
    return start?{start,profile:data.profiles[start]}:null;
  }
  function predict(data,m,source={}) {
    const active=profileFor(data,m);
    if(!active)return {configured:false,complete:false,issues:["Configura les condicions salarials vigents."]};
    const p=active.profile,record=data.months[m]||emptyMonth(),issues=[];
    const values=Object.fromEntries(components.map(k=>[k,fixedKeys.includes(k)?p[k]:record[k]]));
    const allocations={extra:source.extra||0,overnight:source.overnight||0};
    for(const [k,map] of [["extra",p.mapExtra],["overnight",p.mapNight]]) {
      const n=allocations[k];
      if(map==="unassigned"&&n!==0)issues.push("Hi ha complements sense imputació ("+(k==="extra"?"hores extres":"pernoctacions")+").");
      if(variableKeys.includes(map))values[map]=sum([values[map],n]);
    }
    if(source.unknown&&(p.mapExtra!=="ignore"||p.mapNight!=="ignore"))issues.push("Hi ha registres sense tarifa vigent.");
    if(source.example&&(p.mapExtra!=="ignore"||p.mapNight!=="ignore"))issues.push("Hi ha tarifes d'exemple al registre.");
    for(const [k,days,rate] of [["sat",record.satDays,p.satRate],["diets",record.dietDays,p.dietRate]]) {
      if(days&&rate===null)issues.push("Falta la tarifa diària de "+(k==="sat"?"SAT":"dietes")+".");
      if(rate!==null)values[k]=sum([values[k],money(days*rate)]);
    }
    const gross=sum(Object.values(values));
    const regular=sum(fixedKeys.filter(k=>k!=="kind").map(k=>values[k]));
    const taxBase=record.taxBaseOverride??sum([regular,p.kindTax?values.kind:0,...variableKeys.filter(k=>p.rules[k].tax).map(k=>values[k])]);
    const uncappedSS=record.ssBaseOverride??sum([regular,p.kindSS?values.kind:0,...variableKeys.filter(k=>p.rules[k].ss).map(k=>values[k])]);
    const ssBase=record.ssBaseOverride??(p.ssCap===null?uncappedSS:Math.min(uncappedSS,p.ssCap));
    const tax=p.irpf===null?null:money(taxBase*p.irpf/100);
    const ss=record.ssOverride??(p.ssRate===null?null:money(ssBase*p.ssRate/100));
    if(tax===null)issues.push("Falta el tipus de retenció IRPF.");
    if(ss===null)issues.push("Falta la cotització estimada o l'import mensual de Seguretat Social.");
    const deductions=tax===null||ss===null?null:sum([tax,ss,values.kind,record.extraDeduction]);
    const net=deductions===null||issues.length?null:money(gross-deductions);
    return {configured:true,complete:issues.length===0,issues,values,gross,taxBase,ssBase,tax,ss,deductions,net,active:active.start,allocations};
  }
  function actualSummary(a) {
    const out={...emptyMonth().actual,...a};
    const itemsComplete=components.every(k=>out[k]!==null);
    const componentTotal=itemsComplete?sum(components.map(k=>out[k])):null;
    const grossDifference=componentTotal!==null&&out.gross!==null?money(out.gross-componentTotal):null;
    const netDifference=[out.gross,out.deductions,out.net].every(x=>x!==null)?money(out.net-(out.gross-out.deductions)):null;
    const otherDeductions=[out.deductions,out.tax,out.ss,out.kind].every(x=>x!==null)?money(out.deductions-out.tax-out.ss-out.kind):null;
    return {...out,componentTotal,grossDifference,netDifference,otherDeductions};
  }
  function compare(pred,actual) {
    const a=actualSummary(actual);
    const rows=[...components,"gross","taxBase","ssBase","tax","ss","deductions","net"].map(k=>{
      const expected=pred.configured?(components.includes(k)?pred.values[k]:pred[k]):null;
      const actualValue=a[k];
      return {key:k,expected:expected??null,actual:actualValue,diff:pred.complete&&expected!=null&&actualValue!=null?money(actualValue-expected):null};
    });
    return {rows,actual:a};
  }
  function yearTotals(data,year) {
    const records=Object.entries(data.months).filter(([m])=>m.startsWith(String(year)+"-")).map(([m,v])=>({month:m,...actualSummary(v.actual)})).filter(a=>actualKeys.some(k=>a[k]!==null)).sort((a,b)=>a.month.localeCompare(b.month));
    const totals={};for(const k of ["gross","net","tax","ss","productivity","sat","diets"]) {
      const vals=records.map(a=>a[k]).filter(v=>v!==null);
      totals[k]={value:vals.length?sum(vals):null,count:vals.length};
    }
    return {records,totals};
  }
  return {empty,emptyProfile,emptyMonth,normalize,normalizeProfile,normalizeMonth,profileFor,predict,actualSummary,compare,yearTotals,components,actualKeys,variableKeys,monthOK};
}
const SalaryV4=createSalaryEngine();
if(typeof module!=="undefined"&&module.exports)module.exports=SalaryV4;
