var Ae=Object.defineProperty;var ke=(t,e,s)=>e in t?Ae(t,e,{enumerable:!0,configurable:!0,writable:!0,value:s}):t[e]=s;var O=(t,e,s)=>ke(t,typeof e!="symbol"?e+"":e,s);import{t as z,s as b,a as Pe,m as X}from"./chrome-storage-BQB44hJd.js";import{s as ce,j as U,e as le,f as Q,k as W,l as Z,m as De,n as Re,d as ee,g as te,S as se,R as ne,a as Te,P as Le,G as Ne}from"./profile-validator-D3F7aaaQ.js";import{n as Ie,g as F,b as Me}from"./languages-C13mc9CV.js";import{g as _e,c as He,s as Ee,a as Oe}from"./streak-CRYSkCoC.js";function je(t){var e;return((e=t.reviewHistory[t.reviewHistory.length-1])==null?void 0:e.intervalDays)||0}function Ue(t,e=new Date){if(Object.keys(t.solutions||{}).length===0&&t.reviewHistory.length===0)return"solve";const n=z(e);if(t.reviewHistory.some(o=>o.date===n))return"none";if(!t.nextReviewDate)return"review";const i=_e(t.nextReviewDate,e);return i.isOverdue||i.isDueToday?"review":"none"}function B(t,e,s,n=new Date){const i=s==="solve"?0:Math.max(t.reviewsCount,t.reviewHistory.length),o=He(e,i,s==="solve"?0:je(t),n),u={...o.newReviewRecord,kind:s,recordedAt:n.toISOString()};return{...t,confidenceRating:o.newReviewRecord.rating,nextReviewDate:o.nextReviewDate,reviewsCount:t.reviewsCount+(s==="review"?1:0),failedRecallCount:t.failedRecallCount+(s==="review"&&!o.recalled?1:0),reviewHistory:[...t.reviewHistory,u]}}function dt(t,e,s=new Date){const n=z(s),i=t.reviewHistory.length-1,o=t.reviewHistory[i];if(!o||o.date!==n)return B(t,e,"review",s);const u=o.kind==="solve"?"solve":"review",l={...t,reviewHistory:t.reviewHistory.slice(0,i),reviewsCount:t.reviewsCount-(u==="review"?1:0),failedRecallCount:t.failedRecallCount-(u==="review"&&!o.recalled?1:0)};return B(l,e,u,s)}function ie(t){const e=(t==null?void 0:t.reviewHistory)||[],s=e[e.length-1];return s?`${s.recordedAt||s.date}#${String(e.length).padStart(6,"0")}`:""}function Fe(t,e){return!e||ie(e)<=ie(t)?t:{...t,confidenceRating:e.confidenceRating,nextReviewDate:e.nextReviewDate,reviewsCount:e.reviewsCount,failedRecallCount:e.failedRecallCount,reviewHistory:e.reviewHistory}}function ze(t,e){return!(e!=null&&e.lastReviewedAt)||t.lastReviewedAt&&t.lastReviewedAt>=e.lastReviewedAt?t:{...t,confidenceRating:e.confidenceRating,nextReviewDate:e.nextReviewDate,lastReviewedAt:e.lastReviewedAt}}const ue={intuition:"",keyObservation:"",approach:"",whyItWorks:"",complexityAnalysis:"",edgeCases:"",mistakes:"",simplifiedExplanation:""};function oe(t,e){const s={...ue,...e};return`# ${t.title||"Problem Notes"}

- **Problem ID**: ${t.id||"N/A"}
- **Difficulty**: ${t.difficulty||"Unknown"}
- **LeetCode URL**: [${t.title||"Problem"}](${t.url||"#"})
- **Tags**: ${(t.tags||[]).join(", ")||"None"}
- **Patterns**: ${(t.patterns||[]).join(", ")||"None"}

---

## 1. Problem Intuition
${s.intuition.trim()||"_No notes recorded yet._"}

## 2. Key Observation
${s.keyObservation.trim()||"_No notes recorded yet._"}

## 3. Algorithm or Approach
${s.approach.trim()||"_No notes recorded yet._"}

## 4. Why the Approach Works
${s.whyItWorks.trim()||"_No notes recorded yet._"}

## 5. Complexity Analysis
${s.complexityAnalysis.trim()||`- **Time Complexity**: ${t.estimatedTimeComplexity||"O(?) (unverified)"}
- **Space Complexity**: ${t.estimatedSpaceComplexity||"O(?) (unverified)"}`}

## 6. Edge Cases
${s.edgeCases.trim()||"_No notes recorded yet._"}

## 7. Mistakes Made During Initial Attempt
${s.mistakes.trim()||"_No mistakes recorded._"}

## 8. Simpler Explanation for Future Revision
${s.simplifiedExplanation.trim()||"_No revision summary recorded._"}
`}function qe(t){const e={...ue};if(!t)return e;const s=[{key:"intuition",title:"1. Problem Intuition"},{key:"keyObservation",title:"2. Key Observation"},{key:"approach",title:"3. Algorithm or Approach"},{key:"whyItWorks",title:"4. Why the Approach Works"},{key:"complexityAnalysis",title:"5. Complexity Analysis"},{key:"edgeCases",title:"6. Edge Cases"},{key:"mistakes",title:"7. Mistakes Made During Initial Attempt"},{key:"simplifiedExplanation",title:"8. Simpler Explanation for Future Revision"}];for(let n=0;n<s.length;n++){const i=s[n],o=new RegExp(`##\\s+${ae(i.title)}`,"i"),u=t.match(o);if(u&&u.index!==void 0){const l=u.index+u[0].length;let a=t.length;if(n+1<s.length){const f=new RegExp(`##\\s+${ae(s[n+1].title)}`,"i"),p=t.slice(l).match(f);p&&p.index!==void 0&&(a=l+p.index)}const d=t.slice(l,a).trim();d&&!d.startsWith("_No notes")&&!d.startsWith("_No mistakes")&&(e[i.key]=d)}}return e}function ae(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function Qe(t){return t?t.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`).map(e=>e.trimEnd()).join(`
`).trim():""}async function We(t){var n;const e=Qe(t),s=typeof globalThis<"u"&&((n=globalThis.crypto)!=null&&n.subtle)?globalThis.crypto.subtle:typeof crypto<"u"&&crypto.subtle?crypto.subtle:null;if(s&&typeof s.digest=="function"){const o=new TextEncoder().encode(e),u=await s.digest("SHA-256",o);return Array.from(new Uint8Array(u)).map(a=>a.toString(16).padStart(2,"0")).join("")}return Be(e)}function Be(t){let e=-559038737,s=1103515245;for(let o=0;o<t.length;o++){const u=t.charCodeAt(o);e=Math.imul(e^u,2654435761),s=Math.imul(s^u,1597334677)}e=Math.imul(e^e>>>16,2246822507)^Math.imul(s^s>>>13,3266489909),s=Math.imul(s^s>>>16,2246822507)^Math.imul(e^e>>>13,3266489909);const n=(e>>>0).toString(16).padStart(8,"0"),i=(s>>>0).toString(16).padStart(8,"0");return(n+i).repeat(4).slice(0,64)}async function de(t,e,s){const n=await We(t.code),i=ce(e);if(!s||!s.submissions)return{isDuplicate:!1,contentHash:n,isUpdateToExistingProblem:!1};if(t.submissionId){const u=s.submissions[t.submissionId];if(u)return{isDuplicate:!0,reason:"SUBMISSION_ID_EXISTS",existingFilePath:u.filePath,matchedKey:t.submissionId}}for(const[u,l]of Object.entries(s.submissions))if(l.slug===t.problemSlug&&l.language===t.language&&l.approachName===i&&l.contentHash===n)return{isDuplicate:!0,reason:"CONTENT_HASH_EXISTS",existingFilePath:l.filePath,matchedKey:u};const o=!!(t.problemId&&s.problems[t.problemId]||s.problems[t.problemSlug]);return{isDuplicate:!1,contentHash:n,isUpdateToExistingProblem:o,existingProblemId:o?t.problemId:void 0}}class Ge{constructor(){O(this,"queue",new Map)}async acquire(e,s,n=45e3){const i=this.queue.get(e)||Promise.resolve();let o;const u=async()=>Promise.race([s(),new Promise((a,d)=>{o=setTimeout(()=>{d(new U(`Lock timeout after ${n/1e3}s waiting for branch write lock (${e})`,408))},n)})]).finally(()=>{clearTimeout(o)}),l=i.then(()=>u(),()=>u());this.queue.set(e,l);try{return await l}finally{this.queue.get(e)===l&&this.queue.delete(e)}}}const Ke=new Ge;async function j(t,e,s,n){var u,l,a,d,f,p;const i=Date.now(),o={"Cache-Control":"no-cache, no-store, max-age=0, must-revalidate",Pragma:"no-cache"};try{const g=await t.rawRequest(`/repos/${e}/${s}/git/ref/heads/${encodeURIComponent(n)}?_ts=${i}`,{headers:o});if((u=g==null?void 0:g.object)!=null&&u.sha)return g.object.sha;if(Array.isArray(g)&&((a=(l=g[0])==null?void 0:l.object)!=null&&a.sha))return g[0].object.sha}catch(g){if(g.status!==404)try{const m=await t.rawRequest(`/repos/${e}/${s}/git/refs/heads/${encodeURIComponent(n)}?_ts=${i}`,{headers:o});if(Array.isArray(m)&&((f=(d=m[0])==null?void 0:d.object)!=null&&f.sha))return m[0].object.sha;if((p=m==null?void 0:m.object)!=null&&p.sha)return m.object.sha}catch{}if(g.status===404)return null;throw g}return null}async function Je(t,e){const{owner:s,repo:n,branch:i="main"}=t.rawSettings,o=`${s}/${n}/${i}`;return Ke.acquire(o,async()=>Ye(t,e,s,n,i))}async function Ye(t,e,s,n,i){var u;const o=e.maxRetries??5;for(let l=1;l<=o;l++)try{let a=await j(t,s,n,i);if(!a)try{const $=(await t.rawRequest(`/repos/${s}/${n}`)).default_branch;if($&&$!==i){const x=await j(t,s,n,$);x&&(a=x,await t.rawRequest(`/repos/${s}/${n}/git/refs`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ref:`refs/heads/${i}`,sha:a})}))}}catch(S){if(S.status!==404)throw S}if(!a)if(e.files.length>0){const S=e.files[0],$=await t.putSingleFile(S.path,S.content,"chore(init): initial commit for LC-Sync");if(e.files.length===1)return $;if(a=await j(t,s,n,i),!a)throw new U("Failed to initialize branch head for empty repository.",500)}else throw new U("No files provided for commit.",400);const f=(await t.rawRequest(`/repos/${s}/${n}/git/commits/${a}`)).tree.sha,p=[];for(const S of e.files){const $=await t.rawRequest(`/repos/${s}/${n}/git/blobs`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:S.content,encoding:"utf-8"})});p.push({path:S.path,mode:"100644",type:"blob",sha:$.sha})}const g=await t.rawRequest(`/repos/${s}/${n}/git/trees`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({base_tree:f,tree:p})}),m={message:e.message,tree:g.sha,parents:[a]};e.author&&(m.author={name:e.author.name,email:e.author.email,date:e.author.date||new Date().toISOString()}),e.committer?m.committer={name:e.committer.name,email:e.committer.email,date:e.committer.date||new Date().toISOString()}:(u=e.author)!=null&&u.date&&(m.committer={name:e.author.name,email:e.author.email,date:e.author.date});const D=await t.rawRequest(`/repos/${s}/${n}/git/commits`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(m)});try{await t.rawRequest(`/repos/${s}/${n}/git/refs/heads/${encodeURIComponent(i)}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({sha:D.sha,force:!1})})}catch(S){if(await j(t,s,n,i)===D.sha)return D.sha;throw S}return D.sha}catch(a){const d=(a==null?void 0:a.status)===422||(a==null?void 0:a.message)&&a.message.toLowerCase().includes("not a fast forward");if(((a==null?void 0:a.status)===409||d)&&l<o){const p=Math.min(1e3*Math.pow(2,l-1),8e3);console.warn(`[createAtomicCommit] Attempt ${l} failed with non-fast-forward conflict. Retrying in ${p}ms with refreshed branch HEAD...`),await new Promise(g=>setTimeout(g,p));continue}throw a}throw new U(`Failed to complete atomic commit on '${i}' after ${o} attempts due to non-fast-forward conflicts.`,409)}const M="<!-- lc-sync:start -->",_="<!-- lc-sync:end -->";function Ve(t,e={}){const s=e.basePrefix||"solutions",n=le(e.leetcodeUsername),i=e.cacheBuster||Math.floor(Date.now()/1e3),o=Object.values(t.problems||{}).sort((c,w)=>{const h=parseInt(c.id,10),v=parseInt(w.id,10);return!isNaN(h)&&!isNaN(v)?h-v:c.id.localeCompare(w.id)});let u=0,l=0,a=0;const d={},f={};for(const c of o){c.difficulty==="Easy"?u++:c.difficulty==="Medium"?l++:c.difficulty==="Hard"&&a++;for(const w of c.languages||[]){const h=Ie(w),v=h!=="unknown"?h:w;d[v]=(d[v]||0)+1}for(const w of c.tags||[])f[w]=(f[w]||0)+1}const p=Object.entries(d).sort((c,w)=>w[1]-c[1]).map(([c,w])=>`| ${F(c).name} | \`${w}\` |`).join(`
`),g=Object.entries(f).sort((c,w)=>w[1]-c[1]).slice(0,15).map(([c,w])=>`\`${c} (${w})\``).join(" • "),m=o.map(c=>{const w=Q(c.id),h=W(c.id,c.slug),v=`[${c.title}](./${s}/${h})`,A=`[Notes](./${s}/${h}/notes.md)`,R=(c.languages||[]).map(C=>`[\`${F(C).name}\`](./${s}/${h}/${C})`).join(", "),N=(c.tags||[]).slice(0,3).join(", ")||"-",T=c.nextReviewDate?`\`${c.nextReviewDate}\``:"-",I=c.lastSyncedAt?c.lastSyncedAt.split("T")[0]:"-";return`| ${w} | ${v} | ${c.difficulty} | ${R} | ${N} | ${A} | ${I} | ${T} |`}),S=[...o].sort((c,w)=>new Date(w.lastSyncedAt||0).getTime()-new Date(c.lastSyncedAt||0).getTime()).slice(0,8).map(c=>{var I;const w=Q(c.id),h=W(c.id,c.slug),v=((I=c.languages)==null?void 0:I[0])||"cpp",A=Me(v),R=`[${w}. ${c.title}](./${s}/${h})`,N=(c.languages||[]).map(C=>F(C).name).join(", ")||"C++",T=`[solution.${A}](./${s}/${h}/${v}/solution.${A})`;return`| ${R} | ${c.difficulty} | ${N} | ${T} |`}),$=[`[![Problems Tracked](https://img.shields.io/badge/Problems%20Tracked-${o.length}-blue)]()`],x=e.leetcodeSite||"us";n&&$.push(`[![LeetCode](https://img.shields.io/badge/LeetCode-Profile-orange?logo=leetcode)](${Z(n,x)})`),e.githubUsername&&$.push(`[![GitHub](https://img.shields.io/badge/GitHub-Profile-181717?logo=github)](https://github.com/${e.githubUsername})`);let r="";if(n){const c=Z(n,x);if(e.leetcodeVerified!==!1){const w=De(n,x,i),h=Re(n,x,i);let v="";if(e.leetcodeAccountStats){const A=e.leetcodeAccountStats,R=A.ranking?` • Ranking: \`#${A.ranking}\``:"";v=`
- **Total Solved on LeetCode**: **${A.totalSolved}** (🟢 Easy: **${A.easySolved}** • 🟡 Medium: **${A.mediumSolved}** • 🔴 Hard: **${A.hardSolved}**)${R}
`.trim()}r=`
## 🌐 LeetCode Account

### 🔗 LeetCode Profile
[${n}](${c})
${v?`
${v}
`:""}
### 📈 Account Statistics
[![LeetCode Stats](${w})](${c})

### 🔥 Submission Activity Heatmap
[![LeetCode Heatmap](${h})](${c})

_External card caching notice: JacobLinCool and GitHub Camo cache card graphics for 1–4 hours. Local repository records below are updated immediately upon every sync._
`.trim()}else r=`
## 🌐 LeetCode Account

### 🔗 LeetCode Profile
[${n}](${c})

_External LeetCode statistics cards are unverified. Connect your active LeetCode session or verify your account in LC-Sync Settings._
`.trim()}else r=`
## 🌐 LeetCode Account

### 🔗 LeetCode Profile
[LeetCode](https://leetcode.com) — _Connect your active LeetCode session in LC-Sync Settings to view live account statistics and activity heatmap._
`.trim();const y=e.githubUsername&&e.repoName?` • [GitHub Solutions Repo](https://github.com/${e.githubUsername}/${e.repoName})`:"";return`
${r}

## 📊 LC-Sync Repository

<p align="center">
  <img src="./assets/progress.svg" alt="LC-Sync Progress" width="450" />
</p>

${$.join(" ")}

${e.streak?`- **🔥 Current Streak**: **${e.streak.current} day${e.streak.current===1?"":"s"}** • 🏆 Longest: **${e.streak.longest}** • 🎯 Daily goal: **${e.streak.dailyGoal}** problem${e.streak.dailyGoal===1?"":"s"}/day
`:""}- **Distinct Problems Tracked**: **${o.length}**
- **Total Accepted Submissions**: **${t.totalSubmissions}**
- **Repository Solutions & Historical Versions**: **${t.totalSubmissions}**${y}

### 🎯 Difficulty Breakdown
| Difficulty | Solved |
| :--- | :--- |
| 🟢 Easy | **${u}** |
| 🟡 Medium | **${l}** |
| 🔴 Hard | **${a}** |

### 💻 Language Distribution
| Language | Solved Problems |
| :--- | :--- |
${p||"| None | 0 |"}

### 🏷️ Topic Tags
${g||"_No topic tags recorded yet._"}

---

## 📚 Solution Directory

👉 **[Browse All Solutions → ${s}/](./${s}/)**

### Recently Synchronized Problems

| Problem | Difficulty | Language | Solution |
| :--- | :-: | :--- | :--- |
${S.length>0?S.join(`
`):"| No solutions synchronized yet | - | - | - |"}

<details>
<summary><strong>View All Tracked Problems (${o.length})</strong></summary>

| # | Title | Difficulty | Languages | Topics | Notes | Date Solved | Next Revision |
| :-: | :--- | :-: | :--- | :--- | :-: | :-: | :-: |
${m.length>0?m.join(`
`):"| - | No problems tracked yet | - | - | - | - | - | - |"}

</details>

---

_Last synchronized via LC-Sync: \`${t.lastUpdated||new Date().toISOString()}\`_
`}function Xe(t,e,s={}){const n=s.basePrefix||"solutions",i=Ve(e,s),o=`# ⚡ LeetCode Daily

> My LeetCode problem-solving journey — automatically synchronized to GitHub using LC-Sync.
`,u=`
### 📂 Repository Layout

\`\`\`text
├── README.md                # Progress summary & solution index
├── ${n}/               # All problem solutions by question number & title
│   └── 0013-roman-to-integer/
│       ├── cpp/
│       │   └── solution.cpp # Source code by language
│       ├── metadata.json    # Problem metadata and revision schedule
│       └── notes.md         # Learning journal & approach notes
├── weekly/
│   └── 2026-W49.md          # Weekly summary: problems, time spent, weak topics
├── data/
│   └── sync-index.json      # Durable sync index and deduplication records
└── assets/
    └── progress.svg         # Locally generated SVG progress summary
\`\`\`

_Automatically synchronized using [LC-Sync](https://github.com/prishabh3/leetcode-daily)._
`;if(!t||!t.includes(M))return`${o}
${M}
${i.trim()}
${_}
${u}`.trim()+`
`;const l=t.indexOf(M),a=t.indexOf(_);if(l===-1||a===-1||a<l)return`${t}

${M}
${i.trim()}
${_}
`;let d=t.slice(0,l);const f=t.slice(a+_.length);return d=d.replace(/##\s*📈?\s*LeetCode Stats[\s\S]*?(?=(?:##\s|<!--\s*lc-sync|$))/gi,""),d=d.replace(/##\s*📅?\s*Submission Activity[\s\S]*?(?=(?:##\s|<!--\s*lc-sync|$))/gi,""),d=d.replace(/\[!\[LeetCode.*?\]\(https:\/\/leetcard\.jacoblin\.cool\/.*?\)\]\(.*?\)\s*/gi,""),d=d.trimEnd()+`

`,`${d}${M}
${i.trim()}
${_}${f}`}function Ze(t){const{totalTracked:e,easyCount:s,mediumCount:n,hardCount:i}=t,o=Math.max(1,e),u=Math.round(s/o*100),l=Math.round(n/o*100),a=Math.round(i/o*100),d=380,f=Math.round(s/o*d),p=Math.round(n/o*d),g=Math.round(i/o*d);return`<svg width="450" height="200" viewBox="0 0 450 200" fill="none" xmlns="http://www.w3.org/2000/svg">
  <rect width="450" height="200" rx="10" fill="#0d1117" stroke="#30363d" stroke-width="1"/>
  
  <!-- Header -->
  <text x="24" y="36" fill="#f0f6fc" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="16" font-weight="600">LC-Sync Progress Tracker</text>
  <text x="426" y="36" text-anchor="end" fill="#8b949e" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="12">Tracked: ${e}</text>
  
  <!-- Stacked Progress Bar -->
  <g transform="translate(24, 55)">
    <rect width="${d}" height="10" rx="5" fill="#21262d" />
    <rect x="0" y="0" width="${f}" height="10" rx="5" fill="#238636" />
    <rect x="${f}" y="0" width="${p}" height="10" fill="#d29922" />
    <rect x="${f+p}" y="0" width="${g}" height="10" rx="5" fill="#da3633" />
  </g>
  
  <!-- Statistics Table -->
  <g transform="translate(24, 90)" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif">
    <!-- Easy -->
    <circle cx="6" cy="6" r="5" fill="#238636" />
    <text x="20" y="10" fill="#c9d1d9" font-size="13">Easy</text>
    <text x="100" y="10" fill="#f0f6fc" font-size="13" font-weight="600">${s}</text>
    <text x="130" y="10" fill="#8b949e" font-size="12">(${u}%)</text>
    
    <!-- Medium -->
    <circle cx="6" cy="36" r="5" fill="#d29922" />
    <text x="20" y="40" fill="#c9d1d9" font-size="13">Medium</text>
    <text x="100" y="40" fill="#f0f6fc" font-size="13" font-weight="600">${n}</text>
    <text x="130" y="40" fill="#8b949e" font-size="12">(${l}%)</text>
    
    <!-- Hard -->
    <circle cx="6" cy="66" r="5" fill="#da3633" />
    <text x="20" y="70" fill="#c9d1d9" font-size="13">Hard</text>
    <text x="100" y="70" fill="#f0f6fc" font-size="13" font-weight="600">${i}</text>
    <text x="130" y="70" fill="#8b949e" font-size="12">(${a}%)</text>
    
    <!-- Summary Divider & Stats -->
    <line x1="220" y1="0" x2="220" y2="76" stroke="#30363d" stroke-width="1" />
    
    <text x="240" y="20" fill="#8b949e" font-size="12">Total Solutions</text>
    <text x="240" y="40" fill="#58a6ff" font-size="18" font-weight="600">${t.totalSubmissions}</text>
    
    <text x="340" y="20" fill="#8b949e" font-size="12">Reviews Completed</text>
    <text x="340" y="40" fill="#3fb950" font-size="18" font-weight="600">${t.reviewsCompleted}</text>
  </g>
  
  <!-- Footer Note -->
  <text x="24" y="185" fill="#6e7681" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="10">Autogenerated by LC-Sync • Personal DSA Archive</text>
</svg>`}function me(t=new Date){const e=new Date(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())),s=e.getUTCDay()||7;e.setUTCDate(e.getUTCDate()+4-s);const n=new Date(Date.UTC(e.getUTCFullYear(),0,1)),i=Math.ceil(((e.getTime()-n.getTime())/864e5+1)/7);return`${e.getUTCFullYear()}-W${String(i).padStart(2,"0")}`}function et(t=new Date){const e=new Date(t.getFullYear(),t.getMonth(),t.getDate(),12);return e.setDate(e.getDate()-(e.getDay()+6)%7),Array.from({length:7},(s,n)=>{const i=new Date(e);return i.setDate(e.getDate()+n),z(i)})}function tt(t=new Date){return`weekly/${me(t)}.md`}function re(t){const e=Math.floor(t/3600),s=Math.round(t%3600/60);return e>0?`${e}h ${s}m`:`${s}m`}function st(t,e=new Date,s="solutions"){var x;const n=et(e),i=new Set(n),o=me(e),u=new Map,l=new Map;for(const r of Object.values(t.submissions||{})){const y=z(Ee(r));if(!i.has(y))continue;const c=r.problemId||r.slug;l.has(y)||l.set(y,new Set),l.get(y).add(c);const w=u.get(c)||{id:r.problemId,title:r.title,slug:r.slug,difficulty:r.difficulty,languages:new Set,seconds:0,day:y};w.languages.add(r.language),w.seconds+=r.solveSeconds||0,y<w.day&&(w.day=y),u.set(c,w)}const a=Array.from(u.values()).sort((r,y)=>r.day.localeCompare(y.day)||r.id.localeCompare(y.id)),d=a.reduce((r,y)=>r+y.seconds,0),f={Easy:0,Medium:0,Hard:0};for(const r of a)r.difficulty in f&&f[r.difficulty]++;const p=new Map;for(const r of a)for(const y of((x=t.problems[r.id])==null?void 0:x.tags)||[])p.set(y,(p.get(y)||0)+1);const g=new Map;for(const r of Object.values(t.problems||{}))for(const y of r.tags||[]){const c=g.get(y)||{sum:0,n:0};c.sum+=r.confidenceRating||3,c.n++,g.set(y,c)}const m=Array.from(g.entries()).filter(([,r])=>r.n>=2&&r.sum/r.n<3).map(([r,y])=>({t:r,avg:y.sum/y.n,n:y.n})).sort((r,y)=>r.avg-y.avg).slice(0,5),D=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],S=n.map((r,y)=>{var c;return`${D[y]} ${(((c=l.get(r))==null?void 0:c.size)||0)>0?"🟩":"⬜"}`}).join(" · "),$=a.map(r=>{const y=W(r.id,r.slug),c=Array.from(r.languages).map(w=>F(w).name).join(", ");return`| ${r.day} | [${r.title}](../${s}/${y}) | ${r.difficulty} | ${c} | ${r.seconds?re(r.seconds):"-"} |`});return`# 📅 Weekly Summary — ${o}

_${n[0]} → ${n[6]}_

${S}

- **Problems solved**: **${a.length}** (🟢 ${f.Easy} • 🟡 ${f.Medium} • 🔴 ${f.Hard})
- **Active days**: **${l.size}/7**
- **Time spent (measured)**: **${d?re(d):"-"}**

## Problems

| Day | Problem | Difficulty | Language | Time |
| :-: | :--- | :-: | :--- | :-: |
${$.length?$.join(`
`):"| - | No problems solved yet this week | - | - | - |"}

## Topics practiced
${p.size?Array.from(p.entries()).sort((r,y)=>y[1]-r[1]).map(([r,y])=>`\`${r} (${y})\``).join(" • "):"_No topic tags recorded this week._"}

## Weak topics to revisit
${m.length?m.map(r=>`- **${r.t}** — avg confidence ${r.avg.toFixed(1)}/5 across ${r.n} problems`).join(`
`):"_No weak topics detected 🎉_"}

_Generated by LC-Sync._
`}async function nt(t,e){var V;const s=e.rawSettings,n=t.submission,i=ce(t.approachName||"solution"),o=s.defaultPathPrefix||"solutions",u=ee(n.problemId,n.problemSlug,o),l=te(n.problemId,n.problemSlug,o),[a,d,f,p]=await Promise.all([e.getFileContent(se),e.getFileContent(u),e.getFileContent(l),e.getFileContent(ne)]),g=await b.getSyncIndex();let m=g;if(a!=null&&a.content){try{m=Pe(JSON.parse(a.content))}catch{throw new Error("data/sync-index.json in the repository is not valid JSON. Fix or delete it, then retry.")}for(const[P,E]of Object.entries(m.problems))m.problems[P]=ze(E,g.problems[P])}const D=await de(n,i,m);if(D.isDuplicate)return{success:!0,isDuplicate:!0,filesUpdated:[],error:`Skipped commit: Identical submission already synced at ${D.existingFilePath}`};const S=D.contentHash,$=new Date().toISOString(),x=s.defaultPathPrefix||"solutions",r=Q(n.problemId),y=Te(n.problemId,n.problemSlug,n.language,i,x),c=ee(n.problemId,n.problemSlug,x),w=te(n.problemId,n.problemSlug,x);let h=null;try{d!=null&&d.content&&(h=X(JSON.parse(d.content),r,n.problemSlug))}catch{}const v=await b.getProblemMetadata(r);h?h=Fe(h,v):h=v||X(null,r,n.problemSlug);const A=n.timestamp?new Date(n.timestamp).toISOString():$,R={language:n.language,approachName:i,filePath:y,submissionId:n.submissionId,contentHash:S,syncedAt:$,runtime:n.runtime,memory:n.memory,solveSeconds:n.solveSeconds,complexity:{time:t.timeComplexity||h.estimatedTimeComplexity||"O(?)",space:t.spaceComplexity||h.estimatedSpaceComplexity||"O(?)"}},N=`${n.language}/${i}`,T=Ue(h),C={...T==="none"?h:B(h,t.confidence||h.confidenceRating||3,T),id:r,title:n.problemTitle||h.title,slug:n.problemSlug,url:n.url||h.url,difficulty:n.difficulty!=="Unknown"?n.difficulty:h.difficulty,tags:Array.from(new Set([...h.tags,...t.tags||[]])),patterns:Array.from(new Set([...h.patterns,...t.patterns||[]])),lastSyncedAt:$,solutions:{...h.solutions,[N]:R},estimatedTimeComplexity:t.timeComplexity||h.estimatedTimeComplexity,estimatedSpaceComplexity:t.spaceComplexity||h.estimatedSpaceComplexity,verifiedComplexity:!1};let H="";try{if(f!=null&&f.content){const E={...qe(f.content),...t.notes||{}};H=oe(C,E)}}catch{}H||(H=oe(C,t.notes||{}));const fe=n.submissionId||`${n.problemSlug}-${S.slice(0,12)}`,ge={problemId:r,slug:n.problemSlug,title:n.problemTitle,difficulty:C.difficulty,language:n.language,approachName:i,submissionId:n.submissionId,contentHash:S,syncedAt:$,filePath:y,solvedAt:A,solveSeconds:n.solveSeconds},L=m.problems[r]||m.problems[n.problemSlug],ye=Array.from(new Set([...(L==null?void 0:L.languages)||[],n.language])),he={id:r,title:n.problemTitle,slug:n.problemSlug,difficulty:C.difficulty,languages:ye,approachesCount:Object.keys(C.solutions).length,lastSyncedAt:$,confidenceRating:C.confidenceRating,nextReviewDate:C.nextReviewDate,lastReviewedAt:T==="none"?L==null?void 0:L.lastReviewedAt:$,tags:C.tags,patterns:C.patterns};m.submissions[fe]=ge,m.problems[r]=he,m.totalProblems=Object.keys(m.problems).length,m.totalSubmissions=Object.keys(m.submissions).length,m.lastUpdated=$;const pe=(p==null?void 0:p.content)||null;for(const P of Object.values(m.submissions))P.filePath&&P.filePath.startsWith("problems/")&&(P.filePath=P.filePath.replace(/^problems\//,`${x}/`));const k=await b.getSettings(),we=le(k==null?void 0:k.leetcodeProfileUsername),Se=Math.floor(new Date($).getTime()/1e3),q=Oe(m,((V=k==null?void 0:k.preferences)==null?void 0:V.dailyGoal)??1),$e=Xe(pe,m,{streak:{current:q.currentStreak,longest:q.longestStreak,dailyGoal:q.dailyGoal},repoName:s.repo,githubUsername:s.owner,leetcodeUsername:we||void 0,leetcodeSite:(k==null?void 0:k.leetcodeSite)||"us",leetcodeVerified:(k==null?void 0:k.leetcodeVerified)===!0,leetcodeAccountStats:k==null?void 0:k.leetcodeAccountStats,basePrefix:x,cacheBuster:Se});let G=0,K=0,J=0;for(const P of Object.values(m.problems)){P.difficulty==="Easy"?G++:P.difficulty==="Medium"?K++:P.difficulty==="Hard"&&J++;for(const E of P.languages);}const be={totalTracked:m.totalProblems,totalSubmissions:m.totalSubmissions,easyCount:G,mediumCount:K,hardCount:J,reviewsCompleted:C.reviewsCount},xe=Ze(be),Y=[{path:y,content:n.code??""},{path:c,content:JSON.stringify(C,null,2)},{path:w,content:H},{path:se,content:JSON.stringify(m,null,2)},{path:ne,content:$e},{path:Le,content:xe},{path:tt(new Date(A)),content:st(m,new Date(A),x)}],ve=`feat(leetcode): sync ${n.problemTitle||n.problemSlug} (${n.language.toUpperCase()})`,Ce=await Je(e,{message:ve,files:Y,author:s.authorName&&s.authorEmail?{name:s.authorName,email:s.authorEmail}:void 0});return await b.saveSyncIndex(m),await b.saveProblemMetadata(C),{success:!0,isDuplicate:!1,commitSha:Ce,filesUpdated:Y.map(P=>P.path)}}const it=120*1e3;class ot{constructor(){O(this,"chain",Promise.resolve());O(this,"writeLock",Promise.resolve())}withQueueLock(e){const s=this.writeLock.catch(()=>{}).then(e);return this.writeLock=s,s}async enqueue(e,s={}){return this.withQueueLock(async()=>{const n=await b.getSyncQueue(),i=await b.getSyncIndex(),o=s.approachName||"solution",u=await de(e,o,i);let l="Pending",a;u.isDuplicate&&(l="Synced",a=`Duplicate detected: already synced at ${u.existingFilePath}`);const d={id:`queue-${Date.now()}-${Math.random().toString(36).substring(2,7)}`,submission:e,approachName:o,notes:s.notes,confidence:s.confidence??3,tags:s.tags||[],patterns:s.patterns||[],timeComplexity:s.timeComplexity,spaceComplexity:s.spaceComplexity,status:l,attemptCount:0,maxAttempts:3,error:a,createdAt:new Date().toISOString()};n.unshift(d);let f=n;if(n.length>50){let p=n.length-50;f=[];for(let g=n.length-1;g>=0;g--){if(p>0&&n[g].status==="Synced"){p--;continue}f.unshift(n[g])}}return await b.saveSyncQueue(f),d})}async processQueue(e,s){const n=this.chain.catch(()=>{}).then(()=>this._executeQueue(e,s));return this.chain=n,n}async _executeQueue(e,s){const n=e||new Ne((await b.getSettings()).github),i=n.rawSettings;if(!i.token||!i.owner||!i.repo)return;const o=Date.now();let u=await b.getSyncQueue();for(const a of u)a.status==="Syncing"&&(!a.lastAttempt||o-new Date(a.lastAttempt).getTime()>it)&&await this.patchItem(a.id,{status:a.attemptCount>=a.maxAttempts?"Needs Attention":"Failed",error:a.error||"Sync was interrupted (browser suspended the background worker)."});u=await b.getSyncQueue();const l=u.filter(a=>a.status==="Pending"||a.status==="Failed").map(a=>a.id);s&&l.includes(s)&&(l.splice(l.indexOf(s),1),l.unshift(s));for(const a of l){const d=(await b.getSyncQueue()).find(g=>g.id===a);if(!d||d.status!=="Pending"&&d.status!=="Failed")continue;const f=await this.patchItem(a,{status:"Syncing",lastAttempt:new Date().toISOString(),attemptCount:d.attemptCount+1});if(!f)continue;let p;try{let g;const m=nt(f,n),D=new Promise(($,x)=>{g=setTimeout(()=>{x(new Error("Sync operation timed out after 30 seconds"))},3e4)}),S=await Promise.race([m,D]).finally(()=>{clearTimeout(g)});S.success?p={status:"Synced",commitSha:S.commitSha,error:S.isDuplicate?S.error:void 0}:p={status:f.attemptCount>=f.maxAttempts?"Needs Attention":"Failed",error:S.error||"Unknown sync error"}}catch(g){p={status:f.attemptCount>=f.maxAttempts?"Needs Attention":"Failed",error:g.message||"Execution error"}}await this.patchItem(a,p)}}patchItem(e,s){return this.withQueueLock(async()=>{const n=await b.getSyncQueue(),i=n.findIndex(o=>o.id===e);return i===-1?null:(n[i]={...n[i],...s},await b.saveSyncQueue(n),n[i])})}async retryItem(e,s){(await b.getSyncQueue()).find(o=>o.id===e)&&(await this.patchItem(e,{status:"Pending",error:void 0}),await this.processQueue(s))}async retryAll(e){const s=await this.withQueueLock(async()=>{const n=await b.getSyncQueue();let i=0;for(const o of n)(o.status==="Failed"||o.status==="Needs Attention")&&(o.status="Pending",o.error=void 0,o.attemptCount=0,i++);return i>0&&await b.saveSyncQueue(n),i});return await this.processQueue(e),s}async getSummary(){const e=await b.getSyncQueue();return{pending:e.filter(s=>s.status==="Pending"||s.status==="Syncing").length,failed:e.filter(s=>s.status==="Failed").length,needsAttention:e.filter(s=>s.status==="Needs Attention").length}}async removeItem(e){await this.withQueueLock(async()=>{const s=await b.getSyncQueue();await b.saveSyncQueue(s.filter(n=>n.id!==e))})}}const mt=new ot;export{ue as E,B as a,Xe as b,de as c,Je as d,We as e,oe as f,Ze as g,ze as h,Fe as m,qe as p,dt as r,mt as s};
