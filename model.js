(function(root){
"use strict";
const clean=x=>String(x??"").trim();
const norm=x=>clean(x).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function rows(v){return Array.isArray(v)?v.slice(1).filter(r=>r.some(x=>clean(x))):[]}
function parseDay(x){x=clean(x);let m=x.match(/^(\d{4})-(\d\d)-(\d\d)/);if(m)return m[0];m=x.match(/^(\d\d)\/(\d\d)\/(\d{4})/);return m?m[3]+"-"+m[2]+"-"+m[1]:""}
function localDay(now=new Date()){const p=new Intl.DateTimeFormat("en-CA",{timeZone:"America/Maceio",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(now);const get=x=>p.find(y=>y.type===x)?.value;return [get("year"),get("month"),get("day")].join("-")}
function href(raw){const m=clean(raw).match(/https:\/\/[^\s|<>"]+/i);if(!m)return "";try{const u=new URL(m[0].replace(/[),;]+$/,""));return u.protocol==="https:"&&!u.username&&!u.password?u.href:""}catch{return ""}}
function ids(raw){const out=new Set(),s=norm(raw),url=href(raw);if(url){const u=new URL(url),p=u.pathname.replace(/\/$/,"");out.add("url:"+u.hostname+p.toLowerCase());if(u.hostname.endsWith(".gupy.io")){const m=p.match(/\/jobs\/(\d+)/);if(m)out.add("gupy:"+m[1])}if(u.hostname.includes("linkedin.")){const m=p.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)/);if(m)out.add("linkedin:"+m[1])}}const g=s.match(/\bgupy[:\s]+(\d+)/);if(g)out.add("gupy:"+g[1]);const opaque=s.match(/^[a-z][a-z0-9_-]*:[a-z0-9_-]+$/);if(opaque)out.add(opaque[0]);const ref=s.match(/\bkgf[0-9]+\b/);if(ref)out.add("ref:"+ref[0]);const num=s.match(/^\d+$/);if(num)out.add("number:"+num[0]);return out}
function sameTitle(a,b){return (!!a.company&&!!a.title&&norm(a.company)===norm(b.company)&&norm(a.title)===norm(b.title))}
function identityMatch(a,b){const x=ids(a.link||a.key),y=ids(b.link||b.key);return [...x].some(id=>y.has(id))}
function matchJob(job,entry,jobs){if(identityMatch(job,entry))return true;const a=ids(job.link),b=ids(entry.link||entry.key);if(a.size&&b.size)return false;return sameTitle(job,entry)&&jobs.filter(x=>sameTitle(x,entry)).length===1}
function exactTime(raw,precision=""){if(precision&&norm(precision)!=="data/hora")return null;const s=clean(raw);let m=s.match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?(Z|[+-]\d\d:\d\d)?$/);if(!m){const z=s.match(/^(\d\d)\/(\d\d)\/(\d{4})\s+(\d\d):(\d\d)(?::(\d\d))?$/);if(!z)return null;m=[null,z[3],z[2],z[1],z[4],z[5],z[6],"-03:00"]}const t=Date.parse(m[1]+"-"+m[2]+"-"+m[3]+"T"+m[4]+":"+m[5]+":"+(m[6]||"00")+(m[7]||"-03:00"));return Number.isFinite(t)?t:null}
function latency(pub,submitted){const a=pub?exactTime(pub.date,pub.precision):null,b=submitted?exactTime(submitted.date,submitted.precision):null;return a!==null&&b!==null&&b>=a?b-a:null}
function latest(list){return list.filter(Boolean).sort((a,b)=>(exactTime(a)??Date.parse(parseDay(a))??0)-(exactTime(b)??Date.parse(parseDay(b))??0)).at(-1)||""}
function makeModel(tabs,now=new Date()){
 const jobs=rows(tabs.Candidaturas).map(r=>({company:clean(r[0]),title:clean(r[1]),level:clean(r[2]),mode:clean(r[3]),requirements:clean(r[4]),link:clean(r[5]),discovered:clean(r[6]),submitted:clean(r[7]),status:clean(r[8]),stage:clean(r[9]),lastCheck:clean(r[10]),cv:clean(r[11]),agent:clean(r[12]),evidence:clean(r[13])}));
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
 return {jobs,ranks,ops,events,confirmed:unique.length,today:daily.get(today)||0,daily:[...daily.entries()].sort().slice(-14),lastCheck:latest(ops.map(o=>o.end)),lastSubmission:latest([...ops.map(o=>o.lastSubmission),...unique.map(e=>e.date)]),pending:jobs.filter(j=>["Etapa pendente","Submissão não confirmada","Em preparação"].includes(j.status)).length,funnel:[["Candidaturas",unique.length],["Triagens concluídas",countEvent("Triagem concluída")],["Convites RH",countEvent("Entrevista RH convocada")],["Convites técnicos",countEvent("Entrevista técnica convocada")],["Propostas",countEvent("Proposta real recebida")]],unknownDates:unique.filter(e=>!parseDay(e.date)).length};
}
function filterJobs(jobs,search,status,level){const q=norm(search);return jobs.filter(j=>(!status||j.status===status)&&(!level||j.level===level)&&(!q||norm([j.company,j.title,j.requirements,j.mode,j.stage,j.status].join(" ")).includes(q)))}
const api={makeModel,filterJobs,parseDay,localDay,norm,href,ids,exactTime,latency};if(typeof module!=="undefined")module.exports=api;else root.RadarModel=api;
})(globalThis);