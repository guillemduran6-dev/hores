"use strict";
function createSalaryUI(){
 "use strict";
 const captions={base:"Salari base",agreement:"Plus conveni",improvement:"Millora voluntària",extraPay:"Prorrata pagues extres",kind:"Retribució en espècie",productivity:"Productivitat",sat:"Complement SAT",diets:"Dietes",other:"Altres meritacions",gross:"Total meritat",taxBase:"Base IRPF",ssBase:"Base cotització (estimada)",tax:"Retenció IRPF",ss:"Seguretat Social",deductions:"Total deduccions",net:"Net a percebre"};
 const fixed=["base","agreement","improvement","extraPay","kind"];
 const vars=SalaryV4.variableKeys;
 const moneyAttr='type="number" min="0" max="100000000" step="0.01" inputmode="decimal"';
 const numeric=(id,title,v,required=false,attrs=moneyAttr)=>field(id,title,v??"",attrs+(required?" required":""));
 const value=id=>{const el=document.getElementById(id);return el.value===""?null:Number(el.value);};
 const checked=id=>document.getElementById(id).checked;
 const form=(id,fn)=>{const f=document.getElementById(id);f.addEventListener("input",()=>modalDirty=true);f.addEventListener("submit",e=>{e.preventDefault();try{fn()}catch(err){toast(err.message)}});};
 const current=()=>db.salary.months[month]||SalaryV4.emptyMonth();
 const prediction=()=>SalaryV4.predict(db.salary,month,summary(month));
 const badge=(x)=>`<span class="pill ${x?'ok':'warn'}">${x?'Estimació disponible':'Pendent de configurar'}</span>`;
 const button=(action,label,klass="secondary",data="")=>`<button type="button" class="${klass}" data-action="${action}" ${data}>${esc(label)}</button>`;
 function checkbox(id,label,v){return `<label style="display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin:8px 0"><input type="checkbox" id="${id}" ${v?'checked':''}> ${esc(label)}</label>`;}
 function save(message){
   modalDirty=false;persist();closeModal(true);render();
   toast(storeError?"Canvis en memòria; exporta una còpia.":message);
 }
 function profileEditor(start){
   const old=start?db.salary.profiles[start]:null;
   const p=old||SalaryV4.profileFor(db.salary,month)?.profile||SalaryV4.emptyProfile();
   const destinations=[["unassigned","Pendent d'imputar"],["ignore","No sumar (ja inclòs / no correspon)"],...vars.map(k=>[k,captions[k]])];
   modal(old?"Editar condicions salarials":"Noves condicions salarials","Vigència per mes de nòmina. Només s'emmagatzemen al dispositiu.",`<form id="salary-profile-form"><div class="card">${field("salary-start","Vigent des del mes",start||month,'type="month" min="1900-01" max="9998-12" required '+(old?'readonly':''))}
   <h3>Retribució fixa mensual</h3><div class="form-grid">${fixed.map(k=>numeric("sp-"+k,captions[k]+" (€)",p[k],true)).join("")}</div>
   <h3>Retencions i cotització</h3><p class="muted">Introdueix les condicions aplicables a la teva nòmina. Si desconeixes la cotització, deixa-la buida i introdueix l'import mensual quan el coneguis.</p><div class="form-grid">${numeric("sp-irpf","IRPF (%)",p.irpf,false,'type="number" min="0" max="100" step="0.01" inputmode="decimal"')}${numeric("sp-ssRate","Cotització treballador estimada (%)",p.ssRate,false,'type="number" min="0" max="100" step="0.01" inputmode="decimal"')}${numeric("sp-ssCap","Topall base de cotització (€)",p.ssCap)}</div>${checkbox("sp-kindTax","Retribució en espècie inclosa a la base d'IRPF",p.kindTax)}${checkbox("sp-kindSS","Retribució en espècie inclosa a cotització",p.kindSS)}
   <h3>Imputació del registre d'hores</h3><p class="muted">Selecciona on correspon sumar els imports calculats pel motor V3.1. Si un import ja figura en un complement manual, tria No sumar per no duplicar-lo.</p>
   <div class="field"><label for="sp-mapExtra">Hores extres</label><select id="sp-mapExtra">${opts(destinations,p.mapExtra)}</select></div><div class="field"><label for="sp-mapNight">Pernoctacions</label><select id="sp-mapNight">${opts(destinations,p.mapNight)}</select></div>
   <h3>Tarifes diàries opcionals</h3><div class="form-grid">${numeric("sp-satRate","SAT addicional (€/dia)",p.satRate)}${numeric("sp-dietRate","Dietes addicionals (€/dia)",p.dietRate)}</div>
   <h3>Tractament dels complements</h3><p class="muted">Les opcions inicials inclouen els complements a ambdues bases; modifica-les només segons les condicions confirmades. No es determina cap exempció fiscal automàticament.</p>
   ${vars.map(k=>`<div class="line"><b>${captions[k]}</b>${checkbox("sp-tax-"+k,"Subjecte a IRPF",p.rules[k].tax)}${checkbox("sp-ss-"+k,"Subjecte a cotització",p.rules[k].ss)}</div>`).join("")}
   </div><div class="note">La previsió és orientativa; no substitueix el càlcul oficial de la nòmina. Canviar una configuració existent recalcula els mesos afectats.</div><div class="actions"><button type="submit" class="primary">Desar condicions</button>${old?button("salary-delete-profile","Eliminar condicions","danger",'data-date="'+esc(start)+'"'):""}</div></form>`);
   form("salary-profile-form",()=>{
     const key=document.getElementById("salary-start").value;
     if(!SalaryV4.monthOK(key))throw Error("Mes no vàlid");
     if(!old&&db.salary.profiles[key])throw Error("Ja existeixen condicions per a aquest mes. Edita-les.");
     const next=SalaryV4.emptyProfile();
     for(const k of [...fixed,"irpf","ssRate","ssCap","satRate","dietRate"])next[k]=value("sp-"+k);
     for(const k of ["kindTax","kindSS"])next[k]=checked("sp-"+k);
     for(const k of ["mapExtra","mapNight"])next[k]=document.getElementById("sp-"+k).value;
     for(const k of vars)next.rules[k]={tax:checked("sp-tax-"+k),ss:checked("sp-ss-"+k)};
     const normalized=SalaryV4.normalizeProfile(next);
     if(old&&!confirm("Editar aquestes condicions recalcularà l'històric afectat. Continuar?"))return;
     db.salary.profiles[key]=normalized;save("Condicions salarials desades");
   });
 }
 function monthEditor(){
   const r=current(),p=SalaryV4.profileFor(db.salary,month)?.profile;
   modal("Complements del mes",monthName(month),`<form id="salary-month-form"><div class="card"><h3>Imports manuals addicionals</h3><p class="muted">Aquests imports se sumen a les hores/pernoctacions imputades i a les tarifes diàries. No introdueixis dues vegades el mateix complement.</p><div class="form-grid">${vars.map(k=>numeric("sm-"+k,captions[k]+" (€)",r[k],true)).join("")}</div>
   <h3>Dies compensats addicionals</h3><div class="form-grid">${numeric("sm-satDays","Dies de SAT",r.satDays,true,'type="number" min="0" max="31" step="0.01" inputmode="decimal"')}${numeric("sm-dietDays","Dies de dietes",r.dietDays,true,'type="number" min="0" max="31" step="0.01" inputmode="decimal"')}</div><p class="muted">SAT: ${money(p?.satRate??null)} / dia · Dietes: ${money(p?.dietRate??null)} / dia. No es dedueixen automàticament dels dies registrats.</p>
   <h3>Ajustos de nòmina</h3>${numeric("sm-extraDeduction","Altres deduccions (€), sense IRPF, SS ni espècie",r.extraDeduction,true)}${numeric("sm-ssOverride","Seguretat Social del treballador (€) · import manual",r.ssOverride)}${numeric("sm-taxBaseOverride","Base IRPF manual (€)",r.taxBaseOverride)}${numeric("sm-ssBaseOverride","Base cotització manual (€), ja amb topalls",r.ssBaseOverride)}<p class="muted">Deixa buits els tres ajustos manuals si vols calcular-los amb la configuració vigent.</p></div><div class="actions"><button type="submit" class="primary">Desar complements</button></div></form>`);
   form("salary-month-form",()=>{const next={...r};for(const k of [...vars,"satDays","dietDays","extraDeduction","ssOverride","taxBaseOverride","ssBaseOverride"])next[k]=value("sm-"+k);db.salary.months[month]=SalaryV4.normalizeMonth(next);save("Complements desats");});
 }
 function actualEditor(){
   const r=current();
   modal("Nòmina real",monthName(month),`<form id="salary-actual-form"><div class="card"><p class="muted">Copia els imports de la nòmina real. Escriu 0 si no hi figura un concepte i deixa'l buit si no el coneixes. No s'envien dades a cap servidor.</p><h3>Meritacions</h3><div class="form-grid">${SalaryV4.components.map(k=>numeric("sa-"+k,captions[k]+" (€)",r.actual[k])).join("")}</div><h3>Totals, bases i deduccions</h3><div class="form-grid">${SalaryV4.actualKeys.filter(k=>!SalaryV4.components.includes(k)).map(k=>numeric("sa-"+k,captions[k].replace(" (estimada)","")+" (€)",r.actual[k])).join("")}</div><p class="muted">El total de deduccions ha d'incloure també l'espècie, si escau.</p></div><div class="actions"><button type="submit" class="primary">Desar nòmina real</button></div></form>`);
   form("salary-actual-form",()=>{const next={...r,actual:{}};for(const k of SalaryV4.actualKeys)next.actual[k]=value("sa-"+k);db.salary.months[month]=SalaryV4.normalizeMonth(next);save("Nòmina real desada");});
 }
 function homeCard(){
   const p=prediction(),a=current().actual;
   return `<div class="card"><div class="row spread"><h3 style="margin:0">Nòmina completa · V4</h3>${badge(p.complete)}</div><div class="month-summary top-space"><div><div class="muted">Net estimat</div><div class="val">${money(p.net??null)}</div></div><div><div class="muted">Net real</div><div class="val">${money(a.net)}</div></div></div><p class="muted">${p.complete?"Estimació segons la configuració salarial i el registre d'hores.":"Completa les condicions salarials per obtenir la previsió."}</p>${button("goto","Obrir nòmina completa","primary full",'data-page="salary"')}</div>`;
 }
 function satPanel(){
   const s=summary(month),groups=new Map();
   for(const [d,e] of entriesFor(month)){
     if(!e.country&&!e.client&&!e.machine&&!e.night)continue;
     const key=JSON.stringify([e.country,e.client,e.machine]);
     const g=groups.get(key)||{country:e.country,client:e.client,machine:e.machine,entries:[]};g.entries.push([d,e]);groups.set(key,g);
   }
   const list=[...groups.values()].map(g=>({...g,total:aggregate(g.entries)})).sort((a,b)=>b.total.nights-a.total.nights);
   return `<div class="card"><h3>SAT i desplaçaments registrats</h3><div class="month-summary"><div><div class="muted">Hores extres</div><div class="val">${num(s.hours)} h</div></div><div><div class="muted">Pernoctacions</div><div class="val">${s.nights}</div></div></div><p class="muted">Agrupació per país, client i màquina. Els dies registrats no equivalen necessàriament a dies de SAT indemnitzables.</p>${list.map(g=>`<div class="line"><b>${esc([g.country,g.client,g.machine].filter(Boolean).join(" · ")||"Sense projecte")}</b><div class="muted">${g.entries.length} registres · ${num(g.total.hours)} h extres · ${g.total.nights} nits</div><div class="row spread"><span class="muted">Complements V3.1</span><b>${money(g.total.total)}${g.total.unknown?" (parcial)":""}</b></div></div>`).join("")||'<p class="muted">No hi ha projectes o pernoctacions registrats en aquest període.</p>'}</div>`;
 }
 function pageView(){
   const p=prediction(),r=current(),a=SalaryV4.actualSummary(r.actual),c=SalaryV4.compare(p,r.actual);
   const detail=p.configured?`<p class="muted">Condicions vigents des de ${esc(monthName(p.active))}. Els complements del registre només se sumen si s'han imputat.</p>`:"";
   const diffClass=x=>x==null?"muted":Math.abs(x)>db.tolerance+1e-8?"diff":"muted";
   const issues=p.issues.map(x=>`<p style="margin:5px 0">${esc(x)}</p>`).join("");
   const arithmetic=[["Total meritat menys conceptes",a.grossDifference],["Net declarat menys brut − deduccions",a.netDifference]].filter(x=>x[1]!==null);
   return `${heading("Nòmina completa","Previsió salarial, complements i comprovació amb el document real.")}${periodControl()}<div class="card hero"><div class="eyebrow">${monthName(month)} · ${p.complete?"Previsió orientativa":"Previsió incompleta"}</div><div class="amount">${money(p.net??null)}</div><small>Net estimat</small><div class="split"><div><small>Brut ${p.complete?"estimat":"parcial"}</small><b>${money(p.gross??null)}</b></div><div><small>Net real</small><b>${money(a.net)}</b></div></div></div>${issues?`<div class="note">${issues}</div>`:""}
   <div class="actions noprint">${button("salary-profile",p.configured?"Nova configuració salarial":"Configurar salari","secondary")}${button("salary-month","Complements del mes","secondary")}${button("salary-actual","Introduir nòmina real","primary")}</div>
   <div class="card"><h3>Comparació de nòmina</h3>${detail}<p class="muted">Diferència = real − previst. No es calculen diferències quan la previsió és incompleta. Les deduccions es mostren en positiu.</p><div style="overflow:auto"><table class="list-table"><thead><tr><th>Concepte</th><th>Previst</th><th>Real</th><th>Dif.</th></tr></thead><tbody>${c.rows.map(x=>`<tr><td>${captions[x.key]}</td><td>${money(x.expected)}</td><td>${money(x.actual)}</td><td class="${diffClass(x.diff)}">${money(x.diff)}</td></tr>`).join("")}</tbody></table></div>${arithmetic.map(([label,n])=>`<p class="${diffClass(n)}">${esc(label)}: ${money(n)}</p>`).join("")}${a.otherDeductions!==null?`<p class="muted">Altres deduccions reals inferides: ${money(a.otherDeductions)}.</p>`:""}<p class="muted">La base de cotització és un model configurable, no el càlcul legal complet de contingències, hores extra o regularitzacions.</p>${button("salary-actual","Editar dades reals","secondary full")}</div>
   ${satPanel()}<div class="card"><h3>Conciliació detallada d'hores i nits</h3><p class="muted">Conservem la comprovació original dels set conceptes de la V3.1 i les seves exportacions.</p>${button("goto","Obrir conciliació V3.1","secondary full",'data-page="payroll"')}</div>`;
 }
 function settingsCard(){
   const profiles=Object.entries(db.salary.profiles).sort((a,b)=>b[0].localeCompare(a[0]));
   return `<div class="section-title"><h3>Condicions salarials V4</h3>${button("salary-profile","+ Nova","link")}</div><div class="card">${profiles.map(([m,p])=>`<div class="line"><div class="row spread"><b>Des de ${monthName(m)}</b>${button("salary-profile","Editar","link",'data-date="'+esc(m)+'"')}</div><div class="muted">Fix mensual: ${money(fixed.reduce((a,k)=>a+p[k],0))} · IRPF: ${p.irpf===null?"Pendent":num(p.irpf)+" %"}</div></div>`).join("")||'<p class="muted">No hi ha dades salarials predefinides. Crea les condicions a partir de la teva nòmina.</p>'}${button("salary-profile","Afegir condicions","secondary full")}</div><div class="section-title"><h3>Compatibilitat V3.1</h3></div><div class="card"><p>La V4 utilitza una base de dades independent. Per portar-hi les teves dades, restaura una còpia JSON de la V3.1 des del panell de còpies. Si les dues versions són al mateix origen web, també pots copiar les dades originals sense modificar-les.</p><div class="actions">${button("salary-import-v3","Copiar dades locals V3.1","secondary")}${button("salary-export-v3","Exportar format V3.1","secondary")}</div><p class="muted">L'exportació V3.1 inclou registres, tarifes, festius i conciliacions originals, però no els nous conceptes salarials. Conserva també una còpia completa de la V4.</p></div>`;
 }
 function statsCard(){
   const y=SalaryV4.yearTotals(db.salary,statsYear);
   return `<div class="section-title"><h3>Nòmines completes reals · ${statsYear}</h3></div><div class="card"><div class="month-summary"><div><div class="muted">Net declarat (${y.totals.net.count}/12 mesos)</div><div class="val">${money(y.totals.net.value)}</div></div><div><div class="muted">Brut declarat (${y.totals.gross.count}/12 mesos)</div><div class="val">${money(y.totals.gross.value)}</div></div></div><div class="line"><div class="row spread"><span>IRPF (${y.totals.tax.count}/12)</span><b>${money(y.totals.tax.value)}</b></div><div class="row spread"><span>SAT (${y.totals.sat.count}/12)</span><b>${money(y.totals.sat.value)}</b></div><div class="row spread"><span>Dietes (${y.totals.diets.count}/12)</span><b>${money(y.totals.diets.value)}</b></div></div>${y.records.length?`<div style="overflow:auto"><table class="list-table"><thead><tr><th>Mes</th><th>Brut</th><th>Net</th></tr></thead><tbody>${y.records.map(a=>`<tr><td><button class="link" data-action="salary-open-month" data-month="${a.month}">${monthName(a.month)}</button></td><td>${money(a.gross)}</td><td>${money(a.net)}</td></tr>`).join("")}</tbody></table></div>`:'<p class="muted">Encara no hi ha nòmines completes introduïdes.</p>'}<p class="muted">Totals dels imports reals introduïts. Els camps buits no es compten com a zero.</p></div>`;
 }
 function action(d){
   if(d.action==="salary-delete-profile"){
     if(!confirm("Eliminar aquestes condicions recalcularà les previsions afectades. Continuar?"))return;
     delete db.salary.profiles[d.date];save("Condicions eliminades");return;
   }
   if(!canLeave())return;
   switch(d.action){
     case "salary-profile":profileEditor(d.date||"");break;
     case "salary-month":monthEditor();break;
     case "salary-actual":actualEditor();break;
     case "salary-open-month":if(SalaryV4.monthOK(d.month)){month=d.month;statsYear=Number(month.slice(0,4));goto("salary");}break;
     case "salary-import-v3":{
       try{const raw=localStorage.getItem("hores.nomina.pwa.v1");if(!raw){toast("No hi ha dades V3.1 en aquest origen. Importa una còpia JSON.");break;}const old=JSON.parse(raw);if(old.salary!==undefined)throw Error("La clau V3.1 conté un format inesperat.");validate(old);androidRestore(raw);}
       catch(e){toast("No s'han pogut copiar les dades: "+e.message);}break;
     }
     case "salary-export-v3":{
       if(!confirm("Aquesta exportació exclou els nous conceptes salarials V4. Vols generar la còpia compatible amb V3.1?"))break;
       const {salary,...legacy}=db;download("Hores_V3_compatible_"+today()+".json",JSON.stringify(legacy,null,2),"application/json");toast("Còpia compatible exportada");break;
     }
   }
 }
 return {homeCard,pageView,settingsCard,statsCard,action};
}
const SalaryUI=createSalaryUI();
