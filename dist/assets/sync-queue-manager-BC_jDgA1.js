var ke=Object.defineProperty;var De=(t,e,s)=>e in t?ke(t,e,{enumerable:!0,configurable:!0,writable:!0,value:s}):t[e]=s;var O=(t,e,s)=>De(t,typeof e!="symbol"?e+"":e,s);import{t as z,s as x,a as Re,m as ee}from"./chrome-storage-BQB44hJd.js";import{s as ue,j as U,e as de,f as Q,k as W,l as te,m as Te,n as Le,d as se,g as ne,S as oe,R as ie,a as Ne,P as Ie,G as Me}from"./profile-validator-D3F7aaaQ.js";import{n as _e,g as F,b as He}from"./languages-C13mc9CV.js";import{g as Ee,c as Oe,a as je,b as Ue}from"./streak-D7lyAwl7.js";function Fe(t){var e;return((e=t.reviewHistory[t.reviewHistory.length-1])==null?void 0:e.intervalDays)||0}function ze(t,e=new Date){if(Object.keys(t.solutions||{}).length===0&&t.reviewHistory.length===0)return"solve";const n=z(e);if(t.reviewHistory.some(i=>i.date===n))return"none";if(!t.nextReviewDate)return"review";const o=Ee(t.nextReviewDate,e);return o.isOverdue||o.isDueToday?"review":"none"}function B(t,e,s,n=new Date){const o=s==="solve"?0:Math.max(t.reviewsCount,t.reviewHistory.length),i=Oe(e,o,s==="solve"?0:Fe(t),n),u={...i.newReviewRecord,kind:s,recordedAt:n.toISOString()};return{...t,confidenceRating:i.newReviewRecord.rating,nextReviewDate:i.nextReviewDate,reviewsCount:t.reviewsCount+(s==="review"?1:0),failedRecallCount:t.failedRecallCount+(s==="review"&&!i.recalled?1:0),reviewHistory:[...t.reviewHistory,u]}}function ft(t,e,s=new Date){const n=z(s),o=t.reviewHistory.length-1,i=t.reviewHistory[o];if(!i||i.date!==n)return B(t,e,"review",s);const u=i.kind==="solve"?"solve":"review",l={...t,reviewHistory:t.reviewHistory.slice(0,o),reviewsCount:t.reviewsCount-(u==="review"?1:0),failedRecallCount:t.failedRecallCount-(u==="review"&&!i.recalled?1:0)};return B(l,e,u,s)}function ae(t){const e=(t==null?void 0:t.reviewHistory)||[],s=e[e.length-1];return s?`${s.recordedAt||s.date}#${String(e.length).padStart(6,"0")}`:""}function qe(t,e){return!e||ae(e)<=ae(t)?t:{...t,confidenceRating:e.confidenceRating,nextReviewDate:e.nextReviewDate,reviewsCount:e.reviewsCount,failedRecallCount:e.failedRecallCount,reviewHistory:e.reviewHistory}}function Qe(t,e){return!(e!=null&&e.lastReviewedAt)||t.lastReviewedAt&&t.lastReviewedAt>=e.lastReviewedAt?t:{...t,confidenceRating:e.confidenceRating,nextReviewDate:e.nextReviewDate,lastReviewedAt:e.lastReviewedAt}}const me={intuition:"",keyObservation:"",approach:"",whyItWorks:"",complexityAnalysis:"",edgeCases:"",mistakes:"",simplifiedExplanation:""};function re(t,e){const s={...me,...e};return`# ${t.title||"Problem Notes"}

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
`}function We(t){const e={...me};if(!t)return e;const s=[{key:"intuition",title:"1. Problem Intuition"},{key:"keyObservation",title:"2. Key Observation"},{key:"approach",title:"3. Algorithm or Approach"},{key:"whyItWorks",title:"4. Why the Approach Works"},{key:"complexityAnalysis",title:"5. Complexity Analysis"},{key:"edgeCases",title:"6. Edge Cases"},{key:"mistakes",title:"7. Mistakes Made During Initial Attempt"},{key:"simplifiedExplanation",title:"8. Simpler Explanation for Future Revision"}];for(let n=0;n<s.length;n++){const o=s[n],i=new RegExp(`##\\s+${ce(o.title)}`,"i"),u=t.match(i);if(u&&u.index!==void 0){const l=u.index+u[0].length;let a=t.length;if(n+1<s.length){const f=new RegExp(`##\\s+${ce(s[n+1].title)}`,"i"),p=t.slice(l).match(f);p&&p.index!==void 0&&(a=l+p.index)}const d=t.slice(l,a).trim();d&&!d.startsWith("_No notes")&&!d.startsWith("_No mistakes")&&(e[o.key]=d)}}return e}function ce(t){return t.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")}function Be(t){return t?t.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(`
`).map(e=>e.trimEnd()).join(`
`).trim():""}async function Ge(t){var n;const e=Be(t),s=typeof globalThis<"u"&&((n=globalThis.crypto)!=null&&n.subtle)?globalThis.crypto.subtle:typeof crypto<"u"&&crypto.subtle?crypto.subtle:null;if(s&&typeof s.digest=="function"){const i=new TextEncoder().encode(e),u=await s.digest("SHA-256",i);return Array.from(new Uint8Array(u)).map(a=>a.toString(16).padStart(2,"0")).join("")}return Ke(e)}function Ke(t){let e=-559038737,s=1103515245;for(let i=0;i<t.length;i++){const u=t.charCodeAt(i);e=Math.imul(e^u,2654435761),s=Math.imul(s^u,1597334677)}e=Math.imul(e^e>>>16,2246822507)^Math.imul(s^s>>>13,3266489909),s=Math.imul(s^s>>>16,2246822507)^Math.imul(e^e>>>13,3266489909);const n=(e>>>0).toString(16).padStart(8,"0"),o=(s>>>0).toString(16).padStart(8,"0");return(n+o).repeat(4).slice(0,64)}async function fe(t,e,s){const n=await Ge(t.code),o=ue(e);if(!s||!s.submissions)return{isDuplicate:!1,contentHash:n,isUpdateToExistingProblem:!1};if(t.submissionId){const u=s.submissions[t.submissionId];if(u)return{isDuplicate:!0,reason:"SUBMISSION_ID_EXISTS",existingFilePath:u.filePath,matchedKey:t.submissionId}}for(const[u,l]of Object.entries(s.submissions))if(l.slug===t.problemSlug&&l.language===t.language&&l.approachName===o&&l.contentHash===n)return{isDuplicate:!0,reason:"CONTENT_HASH_EXISTS",existingFilePath:l.filePath,matchedKey:u};const i=!!(t.problemId&&s.problems[t.problemId]||s.problems[t.problemSlug]);return{isDuplicate:!1,contentHash:n,isUpdateToExistingProblem:i,existingProblemId:i?t.problemId:void 0}}class Je{constructor(){O(this,"queue",new Map)}async acquire(e,s,n=45e3){const o=this.queue.get(e)||Promise.resolve();let i;const u=async()=>Promise.race([s(),new Promise((a,d)=>{i=setTimeout(()=>{d(new U(`Lock timeout after ${n/1e3}s waiting for branch write lock (${e})`,408))},n)})]).finally(()=>{clearTimeout(i)}),l=o.then(()=>u(),()=>u());this.queue.set(e,l);try{return await l}finally{this.queue.get(e)===l&&this.queue.delete(e)}}}const Ye=new Je;async function j(t,e,s,n){var u,l,a,d,f,p;const o=Date.now(),i={"Cache-Control":"no-cache, no-store, max-age=0, must-revalidate",Pragma:"no-cache"};try{const g=await t.rawRequest(`/repos/${e}/${s}/git/ref/heads/${encodeURIComponent(n)}?_ts=${o}`,{headers:i});if((u=g==null?void 0:g.object)!=null&&u.sha)return g.object.sha;if(Array.isArray(g)&&((a=(l=g[0])==null?void 0:l.object)!=null&&a.sha))return g[0].object.sha}catch(g){if(g.status!==404)try{const m=await t.rawRequest(`/repos/${e}/${s}/git/refs/heads/${encodeURIComponent(n)}?_ts=${o}`,{headers:i});if(Array.isArray(m)&&((f=(d=m[0])==null?void 0:d.object)!=null&&f.sha))return m[0].object.sha;if((p=m==null?void 0:m.object)!=null&&p.sha)return m.object.sha}catch{}if(g.status===404)return null;throw g}return null}async function Ve(t,e){const{owner:s,repo:n,branch:o="main"}=t.rawSettings,i=`${s}/${n}/${o}`;return Ye.acquire(i,async()=>Xe(t,e,s,n,o))}async function Xe(t,e,s,n,o){var u;const i=e.maxRetries??5;for(let l=1;l<=i;l++)try{let a=await j(t,s,n,o);if(!a)try{const $=(await t.rawRequest(`/repos/${s}/${n}`)).default_branch;if($&&$!==o){const v=await j(t,s,n,$);v&&(a=v,await t.rawRequest(`/repos/${s}/${n}/git/refs`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ref:`refs/heads/${o}`,sha:a})}))}}catch(S){if(S.status!==404)throw S}if(!a)if(e.files.length>0){const S=e.files[0],$=await t.putSingleFile(S.path,S.content,"chore(init): initial commit for LC-Sync");if(e.files.length===1)return $;if(a=await j(t,s,n,o),!a)throw new U("Failed to initialize branch head for empty repository.",500)}else throw new U("No files provided for commit.",400);const f=(await t.rawRequest(`/repos/${s}/${n}/git/commits/${a}`)).tree.sha,p=[];for(const S of e.files){const $=await t.rawRequest(`/repos/${s}/${n}/git/blobs`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({content:S.content,encoding:"utf-8"})});p.push({path:S.path,mode:"100644",type:"blob",sha:$.sha})}const g=await t.rawRequest(`/repos/${s}/${n}/git/trees`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({base_tree:f,tree:p})}),m={message:e.message,tree:g.sha,parents:[a]};e.author&&(m.author={name:e.author.name,email:e.author.email,date:e.author.date||new Date().toISOString()}),e.committer?m.committer={name:e.committer.name,email:e.committer.email,date:e.committer.date||new Date().toISOString()}:(u=e.author)!=null&&u.date&&(m.committer={name:e.author.name,email:e.author.email,date:e.author.date});const D=await t.rawRequest(`/repos/${s}/${n}/git/commits`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(m)});try{await t.rawRequest(`/repos/${s}/${n}/git/refs/heads/${encodeURIComponent(o)}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({sha:D.sha,force:!1})})}catch(S){if(await j(t,s,n,o)===D.sha)return D.sha;throw S}return D.sha}catch(a){const d=(a==null?void 0:a.status)===422||(a==null?void 0:a.message)&&a.message.toLowerCase().includes("not a fast forward");if(((a==null?void 0:a.status)===409||d)&&l<i){const p=Math.min(1e3*Math.pow(2,l-1),8e3);console.warn(`[createAtomicCommit] Attempt ${l} failed with non-fast-forward conflict. Retrying in ${p}ms with refreshed branch HEAD...`),await new Promise(g=>setTimeout(g,p));continue}throw a}throw new U(`Failed to complete atomic commit on '${o}' after ${i} attempts due to non-fast-forward conflicts.`,409)}const M="<!-- lc-sync:start -->",_="<!-- lc-sync:end -->";function Ze(t,e={}){const s=e.basePrefix||"solutions",n=de(e.leetcodeUsername),o=e.cacheBuster||Math.floor(Date.now()/1e3),i=Object.values(t.problems||{}).sort((c,w)=>{const h=parseInt(c.id,10),C=parseInt(w.id,10);return!isNaN(h)&&!isNaN(C)?h-C:c.id.localeCompare(w.id)});let u=0,l=0,a=0;const d={},f={};for(const c of i){c.difficulty==="Easy"?u++:c.difficulty==="Medium"?l++:c.difficulty==="Hard"&&a++;for(const w of c.languages||[]){const h=_e(w),C=h!=="unknown"?h:w;d[C]=(d[C]||0)+1}for(const w of c.tags||[])f[w]=(f[w]||0)+1}const p=Object.entries(d).sort((c,w)=>w[1]-c[1]).map(([c,w])=>`| ${F(c).name} | \`${w}\` |`).join(`
`),g=Object.entries(f).sort((c,w)=>w[1]-c[1]).slice(0,15).map(([c,w])=>`\`${c} (${w})\``).join(" • "),m=i.map(c=>{const w=Q(c.id),h=W(c.id,c.slug),C=`[${c.title}](./${s}/${h})`,P=`[Notes](./${s}/${h}/notes.md)`,R=(c.languages||[]).map(A=>`[\`${F(A).name}\`](./${s}/${h}/${A})`).join(", "),N=(c.tags||[]).slice(0,3).join(", ")||"-",T=c.nextReviewDate?`\`${c.nextReviewDate}\``:"-",I=c.lastSyncedAt?c.lastSyncedAt.split("T")[0]:"-";return`| ${w} | ${C} | ${c.difficulty} | ${R} | ${N} | ${P} | ${I} | ${T} |`}),S=[...i].sort((c,w)=>new Date(w.lastSyncedAt||0).getTime()-new Date(c.lastSyncedAt||0).getTime()).slice(0,8).map(c=>{var I;const w=Q(c.id),h=W(c.id,c.slug),C=((I=c.languages)==null?void 0:I[0])||"cpp",P=He(C),R=`[${w}. ${c.title}](./${s}/${h})`,N=(c.languages||[]).map(A=>F(A).name).join(", ")||"C++",T=`[solution.${P}](./${s}/${h}/${C}/solution.${P})`;return`| ${R} | ${c.difficulty} | ${N} | ${T} |`}),$=[`[![Problems Tracked](https://img.shields.io/badge/Problems%20Tracked-${i.length}-blue)]()`],v=e.leetcodeSite||"us";n&&$.push(`[![LeetCode](https://img.shields.io/badge/LeetCode-Profile-orange?logo=leetcode)](${te(n,v)})`),e.githubUsername&&$.push(`[![GitHub](https://img.shields.io/badge/GitHub-Profile-181717?logo=github)](https://github.com/${e.githubUsername})`);let r="";if(n){const c=te(n,v);if(e.leetcodeVerified!==!1){const w=Te(n,v,o),h=Le(n,v,o);let C="";if(e.leetcodeAccountStats){const P=e.leetcodeAccountStats,R=P.ranking?` • Ranking: \`#${P.ranking}\``:"";C=`
- **Total Solved on LeetCode**: **${P.totalSolved}** (🟢 Easy: **${P.easySolved}** • 🟡 Medium: **${P.mediumSolved}** • 🔴 Hard: **${P.hardSolved}**)${R}
`.trim()}r=`
## 🌐 LeetCode Account

### 🔗 LeetCode Profile
[${n}](${c})
${C?`
${C}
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
`:""}- **Distinct Problems Tracked**: **${i.length}**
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
<summary><strong>View All Tracked Problems (${i.length})</strong></summary>

| # | Title | Difficulty | Languages | Topics | Notes | Date Solved | Next Revision |
| :-: | :--- | :-: | :--- | :--- | :-: | :-: | :-: |
${m.length>0?m.join(`
`):"| - | No problems tracked yet | - | - | - | - | - | - |"}

</details>

---

_Last synchronized via LC-Sync: \`${t.lastUpdated||new Date().toISOString()}\`_
`}function et(t,e,s={}){const n=s.basePrefix||"solutions",o=Ze(e,s),i=`# ⚡ LeetCode Daily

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
`;if(!t||!t.includes(M))return`${i}
${M}
${o.trim()}
${_}
${u}`.trim()+`
`;const l=t.indexOf(M),a=t.indexOf(_);if(l===-1||a===-1||a<l)return`${t}

${M}
${o.trim()}
${_}
`;let d=t.slice(0,l);const f=t.slice(a+_.length);return d=d.replace(/##\s*📈?\s*LeetCode Stats[\s\S]*?(?=(?:##\s|<!--\s*lc-sync|$))/gi,""),d=d.replace(/##\s*📅?\s*Submission Activity[\s\S]*?(?=(?:##\s|<!--\s*lc-sync|$))/gi,""),d=d.replace(/\[!\[LeetCode.*?\]\(https:\/\/leetcard\.jacoblin\.cool\/.*?\)\]\(.*?\)\s*/gi,""),d=d.trimEnd()+`

`,`${d}${M}
${o.trim()}
${_}${f}`}function tt(t){const{totalTracked:e,easyCount:s,mediumCount:n,hardCount:o}=t,i=Math.max(1,e),u=Math.round(s/i*100),l=Math.round(n/i*100),a=Math.round(o/i*100),d=380,f=Math.round(s/i*d),p=Math.round(n/i*d),g=Math.round(o/i*d);return`<svg width="450" height="200" viewBox="0 0 450 200" fill="none" xmlns="http://www.w3.org/2000/svg">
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
    <text x="100" y="70" fill="#f0f6fc" font-size="13" font-weight="600">${o}</text>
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
</svg>`}function ge(t=new Date){const e=new Date(Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())),s=e.getUTCDay()||7;e.setUTCDate(e.getUTCDate()+4-s);const n=new Date(Date.UTC(e.getUTCFullYear(),0,1)),o=Math.ceil(((e.getTime()-n.getTime())/864e5+1)/7);return`${e.getUTCFullYear()}-W${String(o).padStart(2,"0")}`}function st(t=new Date){const e=new Date(t.getFullYear(),t.getMonth(),t.getDate(),12);return e.setDate(e.getDate()-(e.getDay()+6)%7),Array.from({length:7},(s,n)=>{const o=new Date(e);return o.setDate(e.getDate()+n),z(o)})}function nt(t=new Date){return`weekly/${ge(t)}.md`}function le(t){const e=Math.floor(t/3600),s=Math.round(t%3600/60);return e>0?`${e}h ${s}m`:`${s}m`}function ot(t,e=new Date,s="solutions"){var v;const n=st(e),o=new Set(n),i=ge(e),u=new Map,l=new Map;for(const r of Object.values(t.submissions||{})){const y=z(je(r));if(!o.has(y))continue;const c=r.problemId||r.slug;l.has(y)||l.set(y,new Set),l.get(y).add(c);const w=u.get(c)||{id:r.problemId,title:r.title,slug:r.slug,difficulty:r.difficulty,languages:new Set,seconds:0,day:y};w.languages.add(r.language),w.seconds+=r.solveSeconds||0,y<w.day&&(w.day=y),u.set(c,w)}const a=Array.from(u.values()).sort((r,y)=>r.day.localeCompare(y.day)||r.id.localeCompare(y.id)),d=a.reduce((r,y)=>r+y.seconds,0),f={Easy:0,Medium:0,Hard:0};for(const r of a)r.difficulty in f&&f[r.difficulty]++;const p=new Map;for(const r of a)for(const y of((v=t.problems[r.id])==null?void 0:v.tags)||[])p.set(y,(p.get(y)||0)+1);const g=new Map;for(const r of Object.values(t.problems||{}))for(const y of r.tags||[]){const c=g.get(y)||{sum:0,n:0};c.sum+=r.confidenceRating||3,c.n++,g.set(y,c)}const m=Array.from(g.entries()).filter(([,r])=>r.n>=2&&r.sum/r.n<3).map(([r,y])=>({t:r,avg:y.sum/y.n,n:y.n})).sort((r,y)=>r.avg-y.avg).slice(0,5),D=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],S=n.map((r,y)=>{var c;return`${D[y]} ${(((c=l.get(r))==null?void 0:c.size)||0)>0?"🟩":"⬜"}`}).join(" · "),$=a.map(r=>{const y=W(r.id,r.slug),c=Array.from(r.languages).map(w=>F(w).name).join(", ");return`| ${r.day} | [${r.title}](../${s}/${y}) | ${r.difficulty} | ${c} | ${r.seconds?le(r.seconds):"-"} |`});return`# 📅 Weekly Summary — ${i}

_${n[0]} → ${n[6]}_

${S}

- **Problems solved**: **${a.length}** (🟢 ${f.Easy} • 🟡 ${f.Medium} • 🔴 ${f.Hard})
- **Active days**: **${l.size}/7**
- **Time spent (measured)**: **${d?le(d):"-"}**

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
`}async function it(t,e){var V,X,Z;const s=e.rawSettings,n=t.submission,o=ue(t.approachName||"solution"),i=s.defaultPathPrefix||"solutions",u=se(n.problemId,n.problemSlug,i),l=ne(n.problemId,n.problemSlug,i),[a,d,f,p]=await Promise.all([e.getFileContent(oe),e.getFileContent(u),e.getFileContent(l),e.getFileContent(ie)]),g=await x.getSyncIndex();let m=g;if(a!=null&&a.content){try{m=Re(JSON.parse(a.content))}catch{throw new Error("data/sync-index.json in the repository is not valid JSON. Fix or delete it, then retry.")}for(const[k,E]of Object.entries(m.problems))m.problems[k]=Qe(E,g.problems[k])}const D=await fe(n,o,m);if(D.isDuplicate)return{success:!0,isDuplicate:!0,filesUpdated:[],error:`Skipped commit: Identical submission already synced at ${D.existingFilePath}`};const S=D.contentHash,$=new Date().toISOString(),v=s.defaultPathPrefix||"solutions",r=Q(n.problemId),y=Ne(n.problemId,n.problemSlug,n.language,o,v),c=se(n.problemId,n.problemSlug,v),w=ne(n.problemId,n.problemSlug,v);let h=null;try{d!=null&&d.content&&(h=ee(JSON.parse(d.content),r,n.problemSlug))}catch{}const C=await x.getProblemMetadata(r);h?h=qe(h,C):h=C||ee(null,r,n.problemSlug);const P=n.timestamp?new Date(n.timestamp).toISOString():$,R={language:n.language,approachName:o,filePath:y,submissionId:n.submissionId,contentHash:S,syncedAt:$,runtime:n.runtime,memory:n.memory,solveSeconds:n.solveSeconds,complexity:{time:t.timeComplexity||h.estimatedTimeComplexity||"O(?)",space:t.spaceComplexity||h.estimatedSpaceComplexity||"O(?)"}},N=`${n.language}/${o}`,T=ze(h),A={...T==="none"?h:B(h,t.confidence||h.confidenceRating||3,T),id:r,title:n.problemTitle||h.title,slug:n.problemSlug,url:n.url||h.url,difficulty:n.difficulty!=="Unknown"?n.difficulty:h.difficulty,tags:Array.from(new Set([...h.tags,...t.tags||[]])),patterns:Array.from(new Set([...h.patterns,...t.patterns||[]])),lastSyncedAt:$,solutions:{...h.solutions,[N]:R},estimatedTimeComplexity:t.timeComplexity||h.estimatedTimeComplexity,estimatedSpaceComplexity:t.spaceComplexity||h.estimatedSpaceComplexity,verifiedComplexity:!1};let H="";try{if(f!=null&&f.content){const E={...We(f.content),...t.notes||{}};H=re(A,E)}}catch{}H||(H=re(A,t.notes||{}));const ye=n.submissionId||`${n.problemSlug}-${S.slice(0,12)}`,he={problemId:r,slug:n.problemSlug,title:n.problemTitle,difficulty:A.difficulty,language:n.language,approachName:o,submissionId:n.submissionId,contentHash:S,syncedAt:$,filePath:y,solvedAt:P,solveSeconds:n.solveSeconds},L=m.problems[r]||m.problems[n.problemSlug],pe=Array.from(new Set([...(L==null?void 0:L.languages)||[],n.language])),we={id:r,title:n.problemTitle,slug:n.problemSlug,difficulty:A.difficulty,languages:pe,approachesCount:Object.keys(A.solutions).length,lastSyncedAt:$,confidenceRating:A.confidenceRating,nextReviewDate:A.nextReviewDate,lastReviewedAt:T==="none"?L==null?void 0:L.lastReviewedAt:$,tags:A.tags,patterns:A.patterns};m.submissions[ye]=he,m.problems[r]=we,m.totalProblems=Object.keys(m.problems).length,m.totalSubmissions=Object.keys(m.submissions).length,m.lastUpdated=$;const Se=(p==null?void 0:p.content)||null;for(const k of Object.values(m.submissions))k.filePath&&k.filePath.startsWith("problems/")&&(k.filePath=k.filePath.replace(/^problems\//,`${v}/`));const b=await x.getSettings(),$e=de(b==null?void 0:b.leetcodeProfileUsername),be=Math.floor(new Date($).getTime()/1e3),q=Ue(m,((V=b==null?void 0:b.preferences)==null?void 0:V.dailyGoal)??1),xe=et(Se,m,{streak:{current:q.currentStreak,longest:q.longestStreak,dailyGoal:q.dailyGoal},repoName:s.repo,githubUsername:s.owner,leetcodeUsername:$e||void 0,leetcodeSite:(b==null?void 0:b.leetcodeSite)||"us",leetcodeVerified:(b==null?void 0:b.leetcodeVerified)===!0,leetcodeAccountStats:b==null?void 0:b.leetcodeAccountStats,basePrefix:v,cacheBuster:be});let G=0,K=0,J=0;for(const k of Object.values(m.problems)){k.difficulty==="Easy"?G++:k.difficulty==="Medium"?K++:k.difficulty==="Hard"&&J++;for(const E of k.languages);}const ve={totalTracked:m.totalProblems,totalSubmissions:m.totalSubmissions,easyCount:G,mediumCount:K,hardCount:J,reviewsCompleted:A.reviewsCount},Ce=tt(ve),Y=[{path:y,content:n.code??""},{path:c,content:JSON.stringify(A,null,2)},{path:w,content:H},{path:oe,content:JSON.stringify(m,null,2)},...((X=b==null?void 0:b.preferences)==null?void 0:X.generateReadme)===!1?[]:[{path:ie,content:xe}],...((Z=b==null?void 0:b.preferences)==null?void 0:Z.generateProgressSvg)===!1?[]:[{path:Ie,content:Ce}],{path:nt(new Date(P)),content:ot(m,new Date(P),v)}],Ae=`feat(leetcode): sync ${n.problemTitle||n.problemSlug} (${n.language.toUpperCase()})`,Pe=await Ve(e,{message:Ae,files:Y,author:s.authorName&&s.authorEmail?{name:s.authorName,email:s.authorEmail}:void 0});return await x.saveSyncIndex(m),await x.saveProblemMetadata(A),{success:!0,isDuplicate:!1,commitSha:Pe,filesUpdated:Y.map(k=>k.path)}}const at=120*1e3;class rt{constructor(){O(this,"chain",Promise.resolve());O(this,"writeLock",Promise.resolve())}withQueueLock(e){const s=this.writeLock.catch(()=>{}).then(e);return this.writeLock=s,s}async enqueue(e,s={}){return this.withQueueLock(async()=>{const n=await x.getSyncQueue(),o=await x.getSyncIndex(),i=s.approachName||"solution",u=await fe(e,i,o);let l="Pending",a;u.isDuplicate&&(l="Synced",a=`Duplicate detected: already synced at ${u.existingFilePath}`);const d={id:`queue-${Date.now()}-${Math.random().toString(36).substring(2,7)}`,submission:e,approachName:i,notes:s.notes,confidence:s.confidence??3,tags:s.tags||[],patterns:s.patterns||[],timeComplexity:s.timeComplexity,spaceComplexity:s.spaceComplexity,status:l,attemptCount:0,maxAttempts:3,error:a,createdAt:new Date().toISOString()};n.unshift(d);let f=n;if(n.length>50){let p=n.length-50;f=[];for(let g=n.length-1;g>=0;g--){if(p>0&&n[g].status==="Synced"){p--;continue}f.unshift(n[g])}}return await x.saveSyncQueue(f),d})}async processQueue(e,s){const n=this.chain.catch(()=>{}).then(()=>this._executeQueue(e,s));return this.chain=n,n}async _executeQueue(e,s){const n=e||new Me((await x.getSettings()).github),o=n.rawSettings;if(!o.token||!o.owner||!o.repo)return;const i=Date.now();let u=await x.getSyncQueue();for(const a of u)a.status==="Syncing"&&(!a.lastAttempt||i-new Date(a.lastAttempt).getTime()>at)&&await this.patchItem(a.id,{status:a.attemptCount>=a.maxAttempts?"Needs Attention":"Failed",error:a.error||"Sync was interrupted (browser suspended the background worker)."});u=await x.getSyncQueue();const l=u.filter(a=>a.status==="Pending"||a.status==="Failed").map(a=>a.id);s&&l.includes(s)&&(l.splice(l.indexOf(s),1),l.unshift(s));for(const a of l){const d=(await x.getSyncQueue()).find(g=>g.id===a);if(!d||d.status!=="Pending"&&d.status!=="Failed")continue;const f=await this.patchItem(a,{status:"Syncing",lastAttempt:new Date().toISOString(),attemptCount:d.attemptCount+1});if(!f)continue;let p;try{let g;const m=it(f,n),D=new Promise(($,v)=>{g=setTimeout(()=>{v(new Error("Sync operation timed out after 30 seconds"))},3e4)}),S=await Promise.race([m,D]).finally(()=>{clearTimeout(g)});S.success?p={status:"Synced",commitSha:S.commitSha,error:S.isDuplicate?S.error:void 0}:p={status:f.attemptCount>=f.maxAttempts?"Needs Attention":"Failed",error:S.error||"Unknown sync error"}}catch(g){p={status:f.attemptCount>=f.maxAttempts?"Needs Attention":"Failed",error:g.message||"Execution error"}}await this.patchItem(a,p)}}patchItem(e,s){return this.withQueueLock(async()=>{const n=await x.getSyncQueue(),o=n.findIndex(i=>i.id===e);return o===-1?null:(n[o]={...n[o],...s},await x.saveSyncQueue(n),n[o])})}async retryItem(e,s){(await x.getSyncQueue()).find(i=>i.id===e)&&(await this.patchItem(e,{status:"Pending",error:void 0}),await this.processQueue(s))}async retryAll(e){const s=await this.withQueueLock(async()=>{const n=await x.getSyncQueue();let o=0;for(const i of n)(i.status==="Failed"||i.status==="Needs Attention")&&(i.status="Pending",i.error=void 0,i.attemptCount=0,o++);return o>0&&await x.saveSyncQueue(n),o});return await this.processQueue(e),s}async getSummary(){const e=await x.getSyncQueue();return{pending:e.filter(s=>s.status==="Pending"||s.status==="Syncing").length,failed:e.filter(s=>s.status==="Failed").length,needsAttention:e.filter(s=>s.status==="Needs Attention").length}}async removeItem(e){await this.withQueueLock(async()=>{const s=await x.getSyncQueue();await x.saveSyncQueue(s.filter(n=>n.id!==e))})}}const gt=new rt;export{me as E,B as a,et as b,fe as c,Ve as d,Ge as e,re as f,tt as g,Qe as h,qe as m,We as p,ft as r,gt as s};
