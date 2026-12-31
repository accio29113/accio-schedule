"use strict";
const AccioViewer=(()=>{
 const days=[["mon","月"],["tue","火"],["wed","水"],["thu","木"],["fri","金"],["sat","土"],["sun","日"]];
 const labels={ok:"空き",ng:"予約不可",info:"お知らせ",closed:"休業"};
 const $=id=>document.getElementById(id);
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 // 日付は既存JSONのメモからのみ読み取る。年や日付を勝手に補完しない。
 function parseNote(note){const t=String(note||"").trim(),m=t.match(/^(\d{1,2})\s*[\/／]\s*(\d{1,2})(?=\s|〔|【|$)/);if(!m||+m[1]<1||+m[1]>12||+m[2]<1||+m[2]>31)return {date:"",note:t};return {date:+m[1]+"/"+(+m[2]),note:t.slice(m[0].length).trim().replace(/^[〔【]\s*|\s*[〕】]$/g,"")}}
 function valid(data){return !!data&&days.every(([key])=>data[key]&&typeof data[key].dayNote==="string"&&Array.isArray(data[key].slots)&&data[key].slots.every(s=>s&&/^\d{2}:\d{2}$/.test(s.time)&&Object.prototype.hasOwnProperty.call(labels,s.status)&&(s.note===undefined||typeof s.note==="string")))}
 function summarize(data){if(!valid(data))throw new Error("スケジュール形式が不正");
 return days.map(([key,day])=>{const d=data[key],p=parseNote(d.dayNote),slots=d.slots,open=slots.filter(s=>s.status==="ok").length,closed=slots.length>0&&slots.every(s=>s.status==="closed"),unavailable=slots.length>0&&slots.every(s=>s.status==="ng");return {key,day,...p,slots,open,closed,unavailable}})}
 function formatPeriod(rows){return rows[0].date&&rows[6].date?rows[0].date+" 〜 "+rows[6].date:"曜日別スケジュール"}
 function notices(rows){const out=[];for(const r of rows){if(!r.note||!/(年末年始休業|臨時休講|臨時休業)/.test(r.note))continue;const last=out[out.length-1];if(last&&last.note===r.note&&last.endIndex===days.findIndex(d=>d[0]===r.key)-1){last.end=r.date||r.day+"曜";last.endIndex++}else out.push({note:r.note,start:r.date||r.day+"曜",end:r.date||r.day+"曜",endIndex:days.findIndex(d=>d[0]===r.key)})}return out}
 function render(data){const rows=summarize(data),container=$("schedule");container.replaceChildren();$("period").textContent=formatPeriod(rows);const n=rows.reduce((a,r)=>a+r.open,0);$("availability").textContent=n?"空き時間がある日："+rows.filter(r=>r.open).length+"日":"掲載期間内に空き枠の掲載はありません。";
 const announcementBox=$("announcements");announcementBox.replaceChildren();for(const a of notices(rows)){const card=make("div","announcement"),copy=make("div");card.append(make("span","mark","！"),copy);copy.append(make("strong","",a.note),make("span","",a.start===a.end?a.start:a.start+" 〜 "+a.end));announcementBox.append(card)}announcementBox.hidden=!announcementBox.children.length;
 for(const row of rows){const section=make("article","day"+(row.closed?" closed-day":"")+(row.closed&&/年末年始休業|臨時休業|臨時休講/.test(row.note)?" holiday":""));section.dataset.day=row.key;const head=make("div","day-header"),date=make("div","date"),copy=make("div","day-summary");date.append(make("strong","",row.date||row.day),make("span","",row.date?row.day+"曜日":"曜日"));head.append(date,copy);section.append(head);
 const cls=row.closed?"closed":row.open?"ok":row.slots.some(s=>s.status==="info")?"info":row.unavailable?"ng":"closed";
 const status=row.closed?(row.note&&/年末年始休業|定休日|臨時休業|臨時休講/.test(row.note)?row.note:"休業"):row.open?"空き "+row.open+"枠":row.unavailable?"予約不可":row.slots.length?"空きなし":"時間枠の掲載なし";
 copy.append(make("div","day-status "+cls,status));if(row.note&&row.note!==status)copy.append(make("p","day-note",row.note));
 if(row.closed){const extras=[...new Set(row.slots.map(s=>s.note).filter(Boolean))];if(extras.length){const list=make("ul","notes");for(const note of extras)list.append(make("li","",note));section.append(list)}}else if(row.slots.length){const slotList=make("div","slot-list");for(const s of row.slots){const item=make("div","slot "+s.status);item.append(make("strong","",s.time),make("span","",labels[s.status]));if(s.note)item.append(make("small","",s.note));slotList.append(item)}
 if(row.open){section.append(slotList)}else{const d=make("details","slot-details");d.append(make("summary","","時間別の状況・お知らせを見る"),slotList);section.append(d);const extras=[...new Set(row.slots.map(s=>s.note).filter(Boolean))];if(extras.length)for(const note of extras)copy.append(make("p","",note))}}
 container.append(section)}
 container.setAttribute("aria-busy","false");
 }
 function showError(){const c=$("schedule");c.replaceChildren();$("period").textContent="確認できません";$("availability").textContent="最新の空き状況を取得できませんでした。";$("announcements").replaceChildren();$("announcements").hidden=true;const e=make("div","error","時間をおいて再読み込みしてください。"),button=make("button","","再読み込み");button.addEventListener("click",init);e.append(button);c.append(e);c.setAttribute("aria-busy","false")}
 async function init(){const c=$("schedule");c.setAttribute("aria-busy","true");try{const res=await fetch("./accio_schedule.json",{cache:"no-store"});if(!res.ok)throw new Error("読み込み失敗");render(await res.json())}catch(e){console.warn(e);showError()}}
 return {init,render,summarize,formatPeriod,notices,valid};
})();
