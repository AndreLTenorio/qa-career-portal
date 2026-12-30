(function(root){
"use strict";
const clean=x=>String(x??"").trim();
const norm=x=>clean(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function rows(v){return Array.isArray(v)?v.slice(1).filter(r=>r.some(x=>clean(x))):[]}
function parseDay(x){x=clean(x);let m=x.match(/^(\d{4})-(\d\d)-(\d\d)/);if(m)return m[0];m=x.match(/^(\d\d)\/(\d\d)\/(\d{4})/);return m?m[3]+"-"+m[2]+"-"+m[1]:""}
function localDay(now=new Date()){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Maceio",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);const get=x=>p.find(y=>y.type===x)?.value;return [get("year"),get("month"),get("day")].join("-")}
function href(raw){const m=clean(raw).match(/https:\/\/[^\s|<>"]+/i);if(!m)return "";try{const u=new URL(m[0].replace(/[),;]+$/,""));return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}}
function ids(raw){const out=new Set(),s=norm(raw),url=href(raw);if(url){const u=new URL(url),p=u.pathname.replace(/\/$/,"");out.add("url:"+u.hostname+p.toLowerCase());if(u.hostname.endsWith(".gupy.io")){const m=p.match(/\/jobs\/(\d+)/);if(m)out.add("gupy:"+m[1])}const host=u.hostname.toLowerCase(),canonical=[
 [host==="vagas.jobii.com.br",/\/vagas\/(\d+)/,"jobii"],
 [host==="vagas.dbccompany.com.br",/\/vagas\/(\d+)/,"dbc"],
 [host==="applicants.bairesdev.com",/\/job\/\d+\/(\d+)/,"bairesdev"],
 [host.endsWith(".inhire.app"),/\/vagas\/([a-f0-9-]{36})/i,"inhire"],
 [host==="vagas.ilegra.com",/\/vacancy\/([\w-]+)/i,"recru"],
 [host==="jobs.recrutei.com.br",/\/vacancy\/(\d+)/,"recrutei"],
 [host==="jobs.smartrecruiters.com",/\/[^/]+\/(\d+)/,"smartrecruiters"],
 [host==="purecodeit.co",/\/careers\/([^/]+)/,"purecode"],
 [host==="purecodeit.co",/\/careers\/([^/]+)/,"purecodeit"]
 ];for(const [ok,regex,type] of canonical){const matched=ok&&p.match(regex);if(matched)out.add(type+":"+matched[1].toLowerCase())}
 if(u.hostname.endsWith(".solides.com.br")){const m=p.match(/\/vaga\/(\d+)/);if(m)out.add("solides:"+m[1])}if(u.hostname.includes("linkedin.")){const m=p.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)/);if(m)out.add("linkedin:"+m[1])}}const g=s.match(/\bgupy[:\s]+(\d+)/);if(g)out.add("gupy:"+g[1]);const opaque=s.match(/^[a-z][a-z0-9_-]*:[a-z0-9_-]+$/);if(opaque)out.add(opaque[0]);const ref=s.match(/\bkgf[0-9]+\b/);if(ref)out.add("ref:"+ref[0]);const num=s.match(/^\d+$/);if(num)out.add("number:"+num[0]);return out}
function sameTitle(a,b){return (!!a.company&&!!a.title&&norm(a.company)===norm(b.company)&&norm(a.title)===norm(b.title))}
function identityMatch(a,b){const x=ids(a.link||a.key),y=ids(b.link||b.key);if([...x].some(id=>y.has(id)))return true;
 const company=norm(a.company).replace(/[^a-z0-9]/g,""),other=norm(b.company).replace(/[^a-z0-9]/g,""),explicit=clean(a.title).match(/\bID\s*(\d+)\b/i),key=norm(b.key).match(/^([a-z0-9]+):(\d+)$/);return !!(company===other&&explicit&&key&&key[1]===company&&key[2]===explicit[1])}
function matchJob(job,entry,jobs){if(identityMatch(job,entry))return true;const a=ids(job.link),b=ids(entry.link||entry.key);if(a.size&&b.size)return false;return sameTitle(job,entry)&&jobs.filter(x=>sameTitle(x,entry)).length===1}
function exactTime(raw,precision=""){if(precision&&norm(precision)!=="data/hora")return null;const s=clean(raw);let m=s.match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?(Z|[+-]\d\d:\d\d)?$/);if(!m){const z=s.match(/^(\d\d)\/(\d\d)\/(\d{4})\s+(\d\d):(\d\d)(?::(\d\d))?$/);if(!z)return null;m=[null,z[3],z[2],z[1],z[4],z[5],z[6],"-03:00"]}const t=Date.parse(m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":"+(m[6]||"00")+(m[7]||"-03:00"));return Number.isFinite(t)?t:null}
function latency(pub,submitted){const a=pub?exactTime(pub.date,pub.precision):null,b=submitted?exactTime(submitted.date,submitted.precision):null;return a!==null&&b!==null&&b>=a?b-a:null}
function latest(list){return list.filter(Boolean).sort((a,b)=>(exactTime(a)??Date.parse(parseDay(a))??0)-(exactTime(b)??Date.parse(parseDay(b))??0)).at(-1)||""}
function makeModel(tabs,now=new Date()){
 const jobs=rows(tabs.Candidaturas).map(r=>({company:clean(r[0]),title:clean(r[1]),level:clean(r[2]),mode:clean(r[3]),requirements:clean(r[4]),link:clean(r[5]),discovered:clean(r[6]),submitted:clean(r[7]),status:clean(r[8]),stage:clean(r[9]),lastCheck:clean(r[10]),cv:clean(r[11]),agent:clean(r[12]),evidence:clean(r[13]),atsScore:clean(r[14])!==""&&Number.isFinite(Number(clean(r[14])))&&Number(clean(r[14]))>=0&&Number(clean(r[14]))<=100?Number(clean(r[14])):null,atsLink:clean(r[15])}));
 const ranks=rows(tabs.Priorização).filter(r=>clean(r[0])).map(r=>({company:clean(r[0]),title:clean(r[1]),link:clean(r[2]),score:clean(r[8]),coverage:clean(r[9]),gap:clean(r[10]),checked:clean(r[11]),action:clean(r[12])}));
 const ops=rows(tabs.Operação).map(r=>({start:clean(r[0]),end:clean(r[1]),sources:clean(r[2]),jobs:clean(r[3]),submissions:clean(r[4]),result:clean(r[7]),lastSubmission:clean(r[8]),note:clean(r[9])}));
 const events=rows(tabs.Eventos).map(r=>({key:clean(r[0]),company:clean(r[1]),title:clean(r[2]),event:clean(r[3]),date:clean(r[4]),precision:clean(r[5]),stage:clean(r[6]),feedback:clean(r[7]),cv:clean(r[8]),type:clean(r[9]),evidence:clean(r[10]),recorded:clean(r[11])}));
 const confirmed=events.filter(e=>e.event==="Candidatura confirmada"&&e.key);
 const distinct=list=>[...new Map(list.map(e=>[e.key,e])).values()];
 const unique=distinct(confirmed);
 const countEvent=type=>distinct(events.filter(e=>e.event===type&&e.key)).length;
 const today=localDay(now),daily=new Map();
 unique.forEach(e=>{let k=parseDay(e.date);if(k)daily.set(k,(daily.get(k)||0)+1)});
 const salaries=rows(tabs.Remuneração).map(r=>({company:clean(r[1]),title:clean(r[2]),link:clean(r[0]),reference:clean(r[3]),location:clean(r[5]),min:clean(r[6]),max:clean(r[7]),average:clean(r[8]),unit:clean(r[9]),regime:clean(r[4]),sample:clean(r[10]),reported:clean(r[11]),consulted:clean(r[12]),source:clean(r[13]),note:clean(r[14])}));
 jobs.forEach(j=>{j.rank=ranks.find(r=>matchJob(j,r,jobs));j.salaries=salaries.filter(r=>matchJob(j,r,jobs));j.events=events.filter(e=>matchJob(j,e,jobs));j.publication=j.events.find(e=>norm(e.event)==="publicacao");j.application=j.events.find(e=>e.event==="Candidatura confirmada"&&e.date);j.latencyMs=latency(j.publication,j.application);});
 return {jobs,ranks,ops,events,atsStats:atsStats(jobs),confirmed:unique.length,today:daily.get(today)||0,daily:[...daily.entries()].sort().slice(-14),lastCheck:latest(ops.map(o=>o.end)),lastSubmission:latest([...ops.map(o=>o.lastSubmission),...unique.map(e=>e.date)]),pending:jobs.filter(j=>["Etapa pendente","Submissão não confirmada","Em preparação"].includes(j.status)).length,funnel:[["Candidaturas",unique.length],["Triagens concluídas",countEvent("Triagem concluída")],["Convites RH",countEvent("Entrevista RH convocada")],["Convites técnicos",countEvent("Entrevista técnica convocada")],["Propostas",countEvent("Proposta real recebida")]],unknownDates:unique.filter(e=>!parseDay(e.date)).length};
}
function atsOutcome(j){
 const submitted=!!j.application||["Submetida confirmada","Rejeitada","Retorno"].includes(j.status)||(!!j.submitted&&j.status==="Etapa pendente");
 if(!submitted)return "Não enviada";
 if(j.status==="Rejeitada"||(j.events||[]).some(e=>e.event==="Rejeição"))return "Rejeitada";
 if((j.events||[]).some(e=>["Triagem concluída","Entrevista RH convocada","Entrevista técnica convocada","Proposta real recebida"].includes(e.event)))return "Avançou";
 return "Sem avanço confirmado";
}
function atsStats(jobs){
 const bands=[{label:"85–100",min:85,max:100},{label:"70–84",min:70,max:84},{label:"0–69",min:0,max:69}].map(b=>({...b,rejected:0,advanced:0,pending:0,total:0}));
 const unknown={rejected:0,advanced:0,pending:0,total:0};
 let scored=0,submitted=0;
 jobs.forEach(j=>{const outcome=atsOutcome(j);if(outcome==="Não enviada")return;submitted++;const valid=j.atsScore!==null&&/^Confirmado\s*—/.test(j.atsLink);const target=valid?bands.find(b=>j.atsScore>=b.min&&j.atsScore<=b.max):unknown;if(!target)return;if(valid)scored++;target.total++;target[outcome==="Rejeitada"?"rejected":outcome==="Avançou"?"advanced":"pending"]++});
 return {bands,unknown,scored,submitted};
}
function filterJobs(jobs,search,status,level){const q=norm(search);return jobs.filter(j=>(!status||j.status===status)&&(!level||j.level===level)&&(!q||norm([j.company,j.title,j.requirements,j.mode,j.stage,j.status].join(" ")).includes(q)))}

/* Timeline for the pipeline. Never use routine check timestamps to date a vacancy. */
function timelineStamp(raw,precision=""){
 const s=clean(raw), p=norm(precision);
 let m=s.match(/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?(?:\s|$)/i);
 if(!m){const b=s.match(/^(\d\d)\/(\d\d)\/(\d{4})(?:\s+(\d\d):(\d\d)(?::\d\d)?)?(?:\s|$)/);if(!b)return null;m=[null,b[3],b[2],b[1],b[4],b[5],"-03:00"]}
 let day=m[1]+"-"+m[2]+"-"+m[3], hour=m[4], minute=m[5];
 const check=new Date(day+"T00:00:00Z");if(!Number.isFinite(+check)||check.toISOString().slice(0,10)!==day)return null;
 let hasTime=!!hour&&p!=="data"&&+hour<24&&+minute<60;
 if(hasTime&&m[6]&&m[6]!=="-03:00"){const t=new Date(day+"T"+hour+":"+minute+":00"+m[6]);if(!Number.isFinite(+t))return null;const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Maceio",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(t);const take=k=>parts.find(x=>x.type===k)?.value;day=take("year")+"-"+take("month")+"-"+take("day");hour=take("hour");minute=take("minute")}
 const time=hasTime?hour+":"+minute:"", approx=hasTime&&p.includes("aproximad");
 return {day,time,approx,score:hasTime?+hour*60+ +minute:-1,text:day.slice(8,10)+"/"+day.slice(5,7)+"/"+day.slice(0,4)+(time?" · "+(approx?"≈ ":"")+time:"")};
}
function jobTimeline(j){
 const events=j.events||[], confirmed=events.some(e=>e.event==="Candidatura confirmada")||j.status==="Submetida confirmada";
 const submission=timelineStamp(j.application?.date,j.application?.precision)||timelineStamp(j.submitted);
 const registration=events.filter(e=>e.event==="Registro inicial confirmado").map(e=>timelineStamp(e.date,e.precision)).find(Boolean);
 const discovery=events.filter(e=>norm(e.event)==="descoberta").map(e=>timelineStamp(e.date,e.precision)).find(Boolean)||timelineStamp(j.discovered);
 if(submission)return {stamp:submission,label:confirmed?"Envio confirmado":"Candidatura registrada",submitted:confirmed};
 if(registration)return {stamp:registration,label:"Cadastro inicial",submitted:confirmed};
 if(discovery)return {stamp:discovery,label:"Vaga identificada",submitted:confirmed};
 return {stamp:null,label:confirmed?"Envio sem data registrada":"Data não registrada",submitted:confirmed};
}
function sortJobs(jobs,order="recent"){
 return jobs.map((job,index)=>({job,index,t:jobTimeline(job)})).sort((a,b)=>{
  if(order==="submitted"&&a.t.submitted!==b.t.submitted)return a.t.submitted?-1:1;
  const x=a.t.stamp,y=b.t.stamp;if(!x||!y)return x?-1:y?1:a.index-b.index;
  const day=x.day.localeCompare(y.day);if(day)return order==="oldest"?day:-day;
  if(!!x.time!==!!y.time)return x.time?-1:1;
  if(x.score!==y.score)return order==="oldest"?x.score-y.score:y.score-x.score;
  return b.index-a.index;
 }).map(x=>x.job);
}
const api={makeModel,atsOutcome,atsStats,filterJobs,sortJobs,jobTimeline,timelineStamp,parseDay,localDay,norm,href,ids,exactTime,latency};if(typeof module!=="undefined")module.exports=api;else root.RadarModel=api;
})(globalThis);