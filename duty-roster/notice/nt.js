/* ======================================================================
   ประกาศงดจ่ายไฟ — แจ้งล่วงหน้า (แนบหนังสือประกาศ) / ดับไฟฉุกเฉิน
   โปสเตอร์สร้างในเบราว์เซอร์ (html2canvas) · QR สร้างจากลิงก์ในตั้งค่า · ไม่มีค่าใช้จ่าย
   ใช้ตัวแปร/ฟังก์ชันกลางจากหน้า index.html (S, $, esc, apiGet, apiPost, toast, msg, hmNorm …)
   ====================================================================== */
const NT_ART={heart:'notice/heart.svg',mascot:'notice/mascot.svg',badge:'notice/badge.svg'};
const NT_RS={
  plan:[['improve','ปรับปรุง ซ่อมแซมระบบจำหน่าย'],['tree','ตัดต้นไม้ใกล้แนวสายไฟ'],['tr','เปลี่ยน/เพิ่มขนาดหม้อแปลง'],['pole','ย้าย/เปลี่ยนเสาไฟฟ้า'],['other','อื่น ๆ']],
  emg:[['tree','ต้นไม้ล้มทับสายไฟ'],['equip','อุปกรณ์ชำรุด เสี่ยงอันตราย'],['fire','ไฟไหม้ / ช่วยเหลือผู้ประสบภัย'],['car','รถชนเสาไฟฟ้า'],['other','อื่น ๆ']]};
const NT_SAY={improve:'ขอปรับปรุงสายไฟ\nให้ไฟนิ่งขึ้นนะครับ 🙏',tree:'ขอตัดต้นไม้ใกล้สายไฟ\nกันไฟดับหน้าฝนครับ 🙏',tr:'ขอเปลี่ยนหม้อแปลงใหม่\nไฟจะได้ไม่ตกครับ 🙏',pole:'ขอปรับเสาไฟให้มั่นคง\nปลอดภัยขึ้นครับ 🙏',other:'ขออภัยในความไม่สะดวก\nนะครับ 🙏',emg:'ขออภัยที่แจ้งกะทันหัน\nรีบแก้ให้เร็วที่สุดครับ 🙏'};
const NT_SLOGANS=['รักอ่าวลึก ดูแลทุกดวงไฟ','ดับวันนี้ เพื่อไฟดีทุกวัน','ไฟฟ้าอ่าวลึก ดูแลเหมือนคนในบ้าน','ทุกบ้านอ่าวลึก ไฟฟ้าเราดูแล','มีเรื่องไฟ นึกถึง PEA อ่าวลึก','ไฟมั่นคง ใส่ใจทุกครัวเรือน','แจ้งก่อน ทำไว เพื่อไฟที่ดีกว่า','จากภูเขาถึงทะเล ไฟฟ้าอ่าวลึกดูแลทั่วถึง','ไฟดีทุกบ้าน ใส่ใจทุกครั้ง'];
function ntSlogans(){ const c=ntCfg(); return (Array.isArray(c.slogans)&&c.slogans.length?c.slogans:NT_SLOGANS).filter(Boolean); }
function ntPickSlogan(type){ const L=ntSlogans(), last=LS.get('ntLastSlogan'); const pool=L.filter(x=>x!==last); const pref=type==='plan'&&L.indexOf('ดับวันนี้ เพื่อไฟดีทุกวัน')>=0&&last!=='ดับวันนี้ เพื่อไฟดีทุกวัน'&&Math.random()<.35?'ดับวันนี้ เพื่อไฟดีทุกวัน':null;
  return pref||(pool.length?pool:L)[Math.floor(Math.random()*(pool.length||L.length))]||ntCfg().slogan; }
const NT_WD=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'], NT_MS=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function ntCfg(){ let c={}; try{ c=JSON.parse((S.boot&&S.boot.config&&S.boot.config.noticeCfg)||'{}'); }catch(e){}
  return Object.assign({unit:(S.boot&&S.boot.config&&S.boot.config.office)||'กฟส.อ่าวลึก',speaker:'heart',footer:'karst',phone:'0-7566-6925',
    qr:'https://line.me/ti/g2/kG8leDxLn2xEjQPvYMUB3R8BKqXoUhuj_Ocp8w',qrLabel:'ห้องแจ้งไฟฟ้าขัดข้อง',slogan:'รักอ่าวลึก ดูแลทุกดวงไฟ',sub:'อ.อ่าวลึก จ.กระบี่'},c); }
const ntT=x=>Date.parse(x+':00+07:00');
const ntNow=()=>new Date(Date.now()+7*36e5).toISOString().slice(0,16);
const ntHm=x=>String(x||'').slice(11,16).replace(':','.');
function ntDateTh(ymd,long){ const d=new Date(ymd+'T00:00:00Z'); return (long?NT_WD[d.getUTCDay()]+' ':'')+d.getUTCDate()+' '+NT_MS[d.getUTCMonth()]+' '+String(d.getUTCFullYear()+543).slice(2); }
function ntDaysTo(ymd){ return Math.round((Date.parse(ymd+'T00:00:00Z')-Date.parse(ntNow().slice(0,10)+'T00:00:00Z'))/864e5); }
function ntState(n){ const now=Date.now();
  if(n.status==='cancel') return 'cancel'; if(n.draft) return 'draft'; if(n.status==='done') return 'done'; if(n.status==='live') return 'live';
  if(n.type==='emg') return 'live'; if(ntT(n.startAt)<=now&&(!n.endAt||ntT(n.endAt)>now)) return 'due'; if(n.endAt&&ntT(n.endAt)<=now) return 'over'; return 'plan'; }
function ntIsAppr(){ return typeof isApprNow==='function'&&isApprNow(); }
function ntAuth(){ return (typeof tkAuthBody==='function'&&tkAuthBody(S.outPin))||null; }
async function loadNotices(force){
  if(!force&&S.nts&&Date.now()-(S.ntsAt||0)<60e3) return S.nts;
  if(!S.nts) S.nts=LS.get('nts')||[];
  try{ const j=await apiGet({action:'notices'}); S.nts=j.notices||[]; S.ntsAt=Date.now(); LS.set('nts',S.nts); }catch(e){}
  return S.nts;
}
/* ---------- สคริปต์ภายนอก (โหลดเมื่อใช้) ---------- */
const ntLibs={};
function ntLoad(src){ if(!ntLibs[src]) ntLibs[src]=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>{ delete ntLibs[src]; no(new Error('โหลดไม่สำเร็จ — ตรวจอินเทอร์เน็ต')); }; document.head.appendChild(s); }); return ntLibs[src]; }
const NT_QR='https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js', NT_H2C='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', NT_PDF='https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
async function ntQr(url){ S.ntQrC=S.ntQrC||{}; if(S.ntQrC[url]) return S.ntQrC[url]; await ntLoad(NT_QR); const q=qrcode(0,'M'); q.addData(url); q.make(); return S.ntQrC[url]=q.createDataURL(6,2); }
/* ไฟล์ใน Drive → data URL (ใช้กับโปสเตอร์/แชร์ได้ ไม่ติด CORS) */
async function ntFile(id,noLs){ S.ntFiles=S.ntFiles||{}; if(S.ntFiles[id]) return S.ntFiles[id]; const c=noLs?null:LS.get('ntf_'+id); if(c) return S.ntFiles[id]=c;
  const j=await apiGet({action:'noticeFile',f:id}); const u='data:'+j.mime+';base64,'+j.base64; S.ntFiles[id]=u; if(!noLs&&u.length<450e3) LS.set('ntf_'+id,u); return u; }
/* SVG → PNG (html2canvas วาด SVG ใน <img> ไม่ได้ทุกเครื่อง) */
async function ntRaster(src,px){ if(!/\.svg/.test(src)) return src; S.ntRas=S.ntRas||{}; if(S.ntRas[src]) return S.ntRas[src];
  const im=await new Promise((ok,no)=>{ const i=new Image(); i.onload=()=>ok(i); i.onerror=no; i.src=src; });
  const w=px||300, h=Math.round(w*(im.naturalHeight||im.height||w)/(im.naturalWidth||im.width||w)), c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(im,0,0,w,h);
  return S.ntRas[src]=c.toDataURL('image/png'); }
async function ntImgs(n){ const c=ntCfg();
  const sp=n.type==='emg'&&c.speaker!=='custom'?NT_ART.mascot:c.speaker==='custom'&&c.speakerFile?await ntFile(c.speakerFile).catch(()=>NT_ART.heart):NT_ART[c.speaker]||NT_ART.heart;
  const logo=c.logoFile?await ntFile(c.logoFile).catch(()=>'notice/pea.png'):'notice/pea.png';
  const qr=c.qr?await ntQr(c.qr).catch(()=>''):'';
  const map=await ntMapData(n).catch(()=>null);
  return {sp:await ntRaster(sp,300).catch(()=>sp),logo,qr,map}; }
/* ---------- แผนที่พื้นที่ไฟดับ (พิกัดจาก SLD + แผนที่ OSM) ---------- */
const NT_MW=350, NT_MH=166;
/* ---------- ข้อมูลจากแอป SLD: แนวสายแรงสูงจริง (mv-lines.json) + มิเตอร์แรงต่ำ (lvmeters.json) ---------- */
const NT_SLDB='../sld-ala/'; let NT_LN=null, NT_LV=null;
async function ntLines(){ if(NT_LN!==null) return NT_LN; try{ NT_LN=await fetch(NT_SLDB+'mv-lines.json').then(r=>{ if(!r.ok) throw 0; return r.json(); }); }catch(e){ NT_LN=false; } return NT_LN; }
async function ntLv(){ if(NT_LV) return NT_LV; NT_LV=await fetch(NT_SLDB+'lvmeters.json').then(r=>{ if(!r.ok) throw new Error('โหลดข้อมูลมิเตอร์ไม่สำเร็จ'); return r.json(); }); return NT_LV; }
const ntKm=(a,b,c,d)=>{ const k=Math.cos(a*Math.PI/180); return Math.hypot(a-c,(b-d)*k)*111.2; };
// แบ่งแนวสายจริงเป็นช่วงไฟดับ/ไฟปกติ: จุดบนสายเป็นของอุปกรณ์ที่ใกล้ที่สุดในฟีดเดอร์เดียวกัน
async function ntPolys(g){
  const LN=await ntLines(); if(!LN||!LN.lines) return null; const s=S.sld, [la0,la1,lo0,lo1]=g.bb, pa=(la1-la0)*.3, po=(lo1-lo0)*.3;
  const inB=x=>x[0]>=la0-pa&&x[0]<=la1+pa&&x[1]>=lo0-po&&x[1]<=lo1+po;
  const dv=s.dev.filter(d=>d[4]===g.fd&&+d[5]&&+d[6]); const cm=s.byId[g.id], cut=cm&&+cm[5]?[+cm[5],+cm[6]]:null;
  const cls=x=>{ let b1=null,b2=null,e1=1e9,e2=1e9; for(const d of dv){ const e=(d[5]-x[0])*(d[5]-x[0])+(d[6]-x[1])*(d[6]-x[1]); if(e<e1){ e2=e1;b2=b1;e1=e;b1=d; } else if(e<e2){ e2=e;b2=d; } } const d=b1&&b1[0]===g.id?b2:b1; return d&&g.A[d[0]]?1:0; };
  const own=(LN.lines[g.fd]||[]).filter(l=>(l.v||[]).length>1), ar=own.map(l=>l.v.map(cls));
  // ดรอปไลน์: จากจุดตัดไฟย้อนขึ้นตามแนวสายจนถึงจุดแยก (สามแยก) ให้เป็นสีแดงด้วย — ไม่เข้าสายเมน ไม่เกิน 2 กม.
  if(cut&&!/^(TRANSFORMER|MVMETER|MR)$/.test(cm[1])){ const near=(x,y)=>ntKm(x[0],x[1],y[0],y[1])<.015;
    const ends=(x,skip)=>{ const r=[]; own.forEach((l,j)=>{ if(j===skip) return; if(near(l.v[0],x)) r.push([j,0]); else if(near(l.v[l.v.length-1],x)) r.push([j,l.v.length-1]); }); return r; };
    let bl=-1,bi=-1,bd=1e9; own.forEach((l,j)=>{ let ci=-1,cd=1e9; l.v.forEach((x,i)=>{ const e=ntKm(x[0],x[1],cut[0],cut[1]); if(e<cd){cd=e;ci=i;} });
      const pen=(ci===0||ci===l.v.length-1)?.03:0; if(cd<.06&&cd+pen<bd){ bd=cd+pen; bl=j; bi=ci; } });   // เลือกสายที่ผ่านจุดตัดไฟ (ไม่ใช่สายที่เริ่มต้นจากจุดนั้น)
    if(bl>=0&&own[bl].m!==1){
      const walk=(j,i,st,L,hop)=>{ const v=own[j].v; for(let k=i+st;k>=0&&k<v.length;k+=st){ L+=ntKm(v[k][0],v[k][1],v[k-st][0],v[k-st][1]); if(L>2) return; ar[j][k]=1;
          const last=k===0||k===v.length-1, o=ends(v[k],j);
          if(!last&&o.length) return;                                  // มีสายอื่นมาต่อกลางทาง = จุดแยก
          if(last){ if(o.length===1&&own[o[0][0]].m!==1&&hop<6){ const [j2,i2]=o[0]; ar[j2][i2]=1; walk(j2,i2,i2===0?1:-1,L,hop+1); } return; } } };
      // ทิศต้นทาง = ปลายสายที่ใกล้อุปกรณ์ต้นทาง (parent) มากกว่า
      const pr=s.byId[cm[7]], v0=own[bl].v, vn=v0[v0.length-1], P=pr&&+pr[5]?[+pr[5],+pr[6]]:null;
      const up=P?(ntKm(v0[0][0],v0[0][1],P[0],P[1])<=ntKm(vn[0],vn[1],P[0],P[1])?-1:1):(ar[bl].slice(0,bi).includes(0)?-1:1);
      if((up===-1&&bi>0)||(up===1&&bi<v0.length-1)) walk(bl,bi,up,0,0);
      else { const o=ends(v0[bi],bl); if(o.length===1&&own[o[0][0]].m!==1){ const [j2,i2]=o[0]; ar[j2][i2]=1; walk(j2,i2,i2===0?1:-1,0,1); } } } }
  // จุดสิ้นสุด (อุปกรณ์ที่เปิดไว้): จากจุดนั้นไปทางปลายสาย ยังมีไฟ → เทา จนถึงจุดแยกถัดไป
  (g.stopIds||[]).forEach(sid=>{ const d=s.byId[sid]; if(!d||!+d[5]) return; const c=[+d[5],+d[6]];
    let bl=-1,bi=-1,bd=1e9; own.forEach((l,j)=>l.v.forEach((x,i)=>{ const e=ntKm(x[0],x[1],c[0],c[1]); if(e<bd){bd=e;bl=j;bi=i;} })); if(bl<0||bd>.06) return;
    const v=own[bl].v, pr=s.byId[d[7]], P=pr&&+pr[5]?[+pr[5],+pr[6]]:null; if(!P) return;
    const dn=ntKm(v[0][0],v[0][1],P[0],P[1])<=ntKm(v[v.length-1][0],v[v.length-1][1],P[0],P[1])?1:-1;
    const others=(x,j)=>own.some((l,k)=>k!==j&&(ntKm(l.v[0][0],l.v[0][1],x[0],x[1])<.015||ntKm(l.v[l.v.length-1][0],l.v[l.v.length-1][1],x[0],x[1])<.015));
    for(let k=bi;k>=0&&k<v.length;k+=dn){ ar[bl][k]=0; if(k!==bi&&others(v[k],bl)) break; } });
  const out=[]; let hit=0;
  Object.keys(LN.lines).forEach(f=>{ if(f===g.fd) return; LN.lines[f].forEach(l=>{ const v=l.v||[]; if(v.some(inB)) out.push({a:0,v}); }); });
  own.forEach((l,j)=>{ const v=l.v; if(!v.some(inB)) return;
    let cur=null; v.forEach((x,i)=>{ const a=ar[j][i]; if(!cur||cur.a!==a){ if(cur) cur.v.push(x); cur={a,v:i?[v[i-1],x]:[x]}; out.push(cur); } else cur.v.push(x); if(a) hit=1; }); });
  return out.length?out:null; }
function ntUpSw(id,n){ const s=S.sld; if(!s||!s.byId) return []; const r=[]; let d=s.byId[(s.byId[id]||[])[7]], g=0; while(d&&g++<80&&r.length<(n||2)){ if(/^(WF|WS|WR|SW|MR|WC)$/.test(d[1])) r.push(d); d=s.byId[d[7]]; } return r; }
function ntNearTr(fd,la,lo){ const s=S.sld; s._tr=s._tr||{}; const k=fd||'*'; if(!s._tr[k]) s._tr[k]=s.dev.filter(d=>d[1]==='TRANSFORMER'&&+d[5]&&(!fd||d[4]===fd)); let b=null,e=1e9; s._tr[k].forEach(d=>{ const x=ntKm(la,lo,+d[5],+d[6]); if(x<e){e=x;b=d;} }); return b?[b,Math.round(e*1000)]:null; }
function ntChainHtml(id,tr,m){ const s=S.sld, d=s.byId[id]; if(!d) return ''; const sw=ntUpSw(id,2);
  return `<span class="nt-chn">${tr?`<a data-pk="${esc(d[0])}">⚡ หม้อแปลง ${esc(d[0])}</a>${m!=null?(m>300?`<em class="far">≈${m} ม. ไกล ควรตรวจสอบ</em>`:`<em>≈${m} ม.</em>`):''}`:''}${sw.map(w=>`<i>›</i><a data-pk="${esc(w[0])}">แยก ${esc(w[0])}${ntPlace(w[3])?' '+esc(ntPlace(w[3])):''}</a>`).join('')}<i>›</i><b>${esc(d[4])}</b></span>`; }
function ntArea(n){ const p=String(n.area||'').split(/\s*→\s*/).map(x=>ntPlace(x)).filter(Boolean); return p.join(' → ')||String(n.area||''); }
function ntVil(n){ const o=[]; (n.villages||[]).forEach(v=>{ const p=ntPlace(v); if(p&&o.indexOf(p)<0) o.push(p); }); return o; }
function ntPlace(t){ t=String(t||'').replace(/\(นำเข้าจาก\s*GIS\)/gi,'').replace(/DCC_?/g,'').replace(/~?\s*\d+(\.\d+)?\s*ม\.?(?=\s|$)/g,'').replace(/\s+/g,' ').trim();
  const m=t.match(/^ใกล้\s*(.+)$/)||t.match(/ใกล้\s+(.+)$/); if(m&&t.replace(m[0],'').trim().length<3) t=m[1].trim();
  return /^[\s\-_.()]*$/.test(t)?'':t; }
function ntGeo(n){
  if(n&&n.cp&&n.cp.la) return ntGeoCp(n);
  const s=S.sld, id=n&&n.dev&&n.dev.id; if(!s||!s.dev||!s.dev.length||!id) return null;
  if(!s.kids){ s.kids={}; s.byId={}; s.dev.forEach(d=>{s.byId[d[0]]=d; if(d[7]) (s.kids[d[7]]=s.kids[d[7]]||[]).push(d[0]);}); }
  const me=s.byId[id]; if(!me) return null;
  // หม้อแปลง/มิเตอร์ MV ไม่จ่ายต่อให้อุปกรณ์ MV อื่น (ลูกที่ผูกไว้ใน SLD เป็นการประมาณ) — ดับเฉพาะตัวเอง
  const leaf=x=>/^(TRANSFORMER|MVMETER|MR)$/.test((s.byId[x]||[])[1]);
  // ช่วงที่ดับ: จุดเริ่ม (n.dev + n.more[]) ลงไปตามสาย จนถึงจุดสิ้นสุด (n.stops[] — อุปกรณ์ที่เปิดไว้ หลังจุดนั้นยังมีไฟ)
  const stops={}; (n.stops||[]).forEach(x=>{ if(x&&s.byId[x.id||x]) stops[x.id||x]=1; });
  const cuts=[id].concat((n.more||[]).map(x=>x.id||x).filter(x=>s.byId[x]&&x!==id));
  // มีจุด B ใต้จุด A → ดับเฉพาะแนวสายจาก A ไป B (+ หม้อแปลงที่ต่อตรงบนแนวนั้น) · กิ่งอื่นถือว่ามีไฟ (อาจรับไฟจากทางอื่น)
  //  ไม่มีจุด B → ดับจาก A ลงไปจนสุดสาย
  const A={}, under=(x,a)=>{ let d=s.byId[x], g=0; while(d&&g++<300){ if(d[0]===a) return true; d=s.byId[d[7]]; } return false; };
  cuts.forEach(a=>{ const bs=Object.keys(stops).filter(b=>b!==a&&under(b,a));
    if(!bs.length){ const st=[a]; while(st.length){ const x=st.pop(); if(A[x]||stops[x]) continue; A[x]=1; if(!leaf(x)) (s.kids[x]||[]).forEach(k=>st.push(k)); } return; }
    const path={}; bs.forEach(b=>{ let d=s.byId[s.byId[b][7]], g=0; while(d&&g++<300){ path[d[0]]=1; if(d[0]===a) break; d=s.byId[d[7]]; } });
    Object.keys(path).forEach(x=>{ A[x]=1; if(!leaf(x)) (s.kids[x]||[]).forEach(k=>{ if(!path[k]&&!stops[k]&&leaf(k)) A[k]=1; }); }); });
  const ok=d=>d&&+d[5]&&+d[6];
  const aff=Object.keys(A).map(k=>s.byId[k]).filter(ok); if(!aff.length) return null;
  let la0=1e9,la1=-1e9,lo0=1e9,lo1=-1e9; aff.forEach(d=>{la0=Math.min(la0,+d[5]);la1=Math.max(la1,+d[5]);lo0=Math.min(lo0,+d[6]);lo1=Math.max(lo1,+d[6]);});
  const pa=Math.max(.004,(la1-la0)*.18), po=Math.max(.004,(lo1-lo0)*.18); la0-=pa;la1+=pa;lo0-=po;lo1+=po;
  const inB=d=>ok(d)&&+d[5]>=la0-pa&&+d[5]<=la1+pa&&+d[6]>=lo0-po&&+d[6]<=lo1+po;
  const segs=[]; s.dev.forEach(d=>{ const p=s.byId[d[7]]; if(ok(d)&&ok(p)&&(inB(d)||inB(p))) segs.push([+p[5],+p[6],+d[5],+d[6],A[d[0]]&&d[0]!==id?1:0]); });
  // ป้ายชื่อ: จุดตัดไฟ + หม้อแปลงที่อยู่ไกลกันที่สุด (ไม่ซ้ำชื่อ)
  const tr=aff.filter(d=>d[1]==='TRANSFORMER'||d[1]==='MVMETER'); const lab=[]; const seen={};
  const far=(d)=>lab.reduce((m,l)=>Math.min(m,Math.hypot(l[0]-d[5],l[1]-d[6])),1e9);
  for(let k=0;k<3&&tr.length;k++){ let best=null,bd=-1; tr.forEach(d=>{ const t=ntPlace(d[3]); if(!t||seen[t]||!ntLabOk(t)) return; const f=lab.length?far(d):Math.hypot(d[5]-me[5],d[6]-me[6]); if(f>bd){bd=f;best=d;} }); if(!best||bd<(la1-la0)*.12) break; const bt=ntPlace(best[3]); seen[bt]=1; lab.push([+best[5],+best[6],bt]); }
  const cx=aff.reduce((a,d)=>a+ +d[5],0)/aff.length, cy=aff.reduce((a,d)=>a+ +d[6],0)/aff.length;
  return {A, cuts, stopIds:Object.keys(stops), fd:me[4], id, bb:[la0,la1,lo0,lo1], segs, cut:ok(me)?[+me[5],+me[6],ntPlace(me[3])]:null, lab, tr:aff.filter(d=>d[1]==='TRANSFORMER').map(d=>[+d[5],+d[6]]), ctr:[+cx.toFixed(5),+cy.toFixed(5)]};
}
/* ---------- ✂️ ตัดไฟที่จุดใดก็ได้บนสาย (ไม่ต้องเป็นอุปกรณ์): ไล่แนวสาย mv-lines จากจุดตัดไปปลายสาย ---------- */
const NT_G={}, ntEk=(a,b)=>a<b?a+'-'+b:b+'-'+a;
async function ntGraph(fd){ if(NT_G[fd]) return NT_G[fd]; const LN=await ntLines(); const ls=LN&&LN.lines&&LN.lines[fd]; if(!ls) throw new Error('ยังไม่มีแนวสาย '+fd+' ในข้อมูล SLD');
  if(!S.sld||!S.sld.dev.length) await sldData(); ntBelow((S.sld.dev[0]||[])[0]);
  const C=Math.cos(8.4*Math.PI/180), X=p=>p[1]*111.2*C, Y=p=>p[0]*111.2, V=[], adj=[], seg=[], EP=[];
  ls.forEach(l=>{ const v=l.v||[]; if(v.length<2) return; const i0=V.length; v.forEach(p=>{ V.push(p); adj.push([]); }); for(let i=i0;i<V.length-1;i++){ adj[i].push(i+1); adj[i+1].push(i); seg.push([i,i+1]); } EP.push(i0,V.length-1); });
  const sd=(p,a,b)=>{ const px=X(p),py=Y(p),ax=X(a),ay=Y(a),dx=X(b)-ax,dy=Y(b)-ay,L=dx*dx+dy*dy,t=L?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/L)):0; return [Math.hypot(px-ax-t*dx,py-ay-t*dy),t]; };
  const T=.0003; EP.forEach(i=>{ const p=V[i]; for(const [a,b] of seg){ if(a===i||b===i) continue; const A=V[a],B=V[b];
    if(Math.min(A[0],B[0])>p[0]+T||Math.max(A[0],B[0])<p[0]-T||Math.min(A[1],B[1])>p[1]+T||Math.max(A[1],B[1])<p[1]-T) continue;
    const [d,t]=sd(p,A,B); if(d<.015){ const j=t<.5?a:b; if(adj[i].indexOf(j)<0){ adj[i].push(j); adj[j].push(i); } } } });   // ปลายสายที่มาต่อกลางสายอื่น
  const s=S.sld, sub=s.dev.find(d=>d[4]===fd&&/^สถานีไฟฟ้า/.test(d[3]||'')&&+d[5])||s.dev.find(d=>d[4]===fd&&+d[5]&&!(s.byId[d[7]]&&s.byId[d[7]][4]===fd));
  let src=0, e=1e9; if(sub) V.forEach((p,i)=>{ const x=ntKm(p[0],p[1],+sub[5],+sub[6]); if(x<e){ e=x; src=i; } });
  return NT_G[fd]={fd,V,adj,seg,src,sd}; }
/* หม้อแปลงจาก GIS (ครบกว่า SLD) + มิเตอร์แรงต่ำ → นับผู้ใช้ไฟในช่วงที่ตัดเอง */
let NT_GT=null; async function ntGisTr(){ if(NT_GT) return NT_GT; const t=await fetch(NT_SLDB+'gis_transformers.csv').then(r=>{ if(!r.ok) throw 0; return r.text(); });
  const L=t.replace(/^\uFEFF/,'').split(/\r?\n/).slice(1).filter(Boolean).map(l=>{ const c=l.split(','); return {id:c[1],fd:c[0],loc:c.slice(4,c.length-3).join(',').replace(/^"|"$/g,''),la:+c[c.length-2],lo:+c[c.length-1]}; }).filter(x=>x.la&&x.lo);
  return NT_GT=L; }
async function ntCpCount(fd,inDead){ const T=(await ntGisTr()).filter(x=>x.fd===fd), J=await ntLv(), fi=J.feeder.indexOf(fd);
  const dt=T.filter(x=>inDead(x.la,x.lo)), set=new Set(dt.map(x=>x.id)), cell=.005, grid={};
  T.forEach(x=>{ const k=Math.floor(x.la/cell)+','+Math.floor(x.lo/cell); (grid[k]=grid[k]||[]).push(x); });
  let cust=0; if(fi>=0&&set.size) J.meters.forEach(m=>{ if(m[2]!==fi) return; const gx=Math.floor(m[0]/cell), gy=Math.floor(m[1]/cell); let b=null,e=1e9;
    for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++) (grid[(gx+dx)+','+(gy+dy)]||[]).forEach(x=>{ const d=ntKm(m[0],m[1],x.la,x.lo); if(d<e){ e=d; b=x; } });
    if(b&&e<=.6&&set.has(b.id)) cust++; });
  return {trn:dt.length, cust, places:dt.map(x=>ntPlace(x.loc)).filter(p=>p&&!/^\d+$/.test(p))}; }
function ntBfs(G,s0,ban){ const seen=new Uint8Array(G.V.length), st=[s0]; seen[s0]=1; while(st.length){ const x=st.pop(); for(const y of G.adj[x]){ if(seen[y]||ban.has(ntEk(x,y))) continue; seen[y]=1; st.push(y); } } return seen; }
function ntNearSeg(G,p){ let b=null; for(const [a,c] of G.seg){ const [d,t]=G.sd(p,G.V[a],G.V[c]); if(!b||d<b.d) b={a,b:c,d,t}; } return b; }
async function ntCpCalc(fd,pt,bPts){ const G=await ntGraph(fd), s=S.sld, c=ntNearSeg(G,pt);
  if(!c||c.d>.06) throw new Error('แตะให้ใกล้แนวสาย '+fd+' มากกว่านี้'+(c?' (ห่าง ~'+Math.round(c.d*1000)+' ม.)':''));
  const ban=new Set([ntEk(c.a,c.b)]), live=ntBfs(G,G.src,ban);
  if(live[c.a]&&live[c.b]) return {loop:1};                              // ยังมีไฟอีกทาง (สายวงรอบ)
  if(!live[c.a]&&!live[c.b]) throw new Error('แนวสายช่วงนี้ในข้อมูลยังไม่ต่อถึงสถานี — ลองแตะจุดอื่น หรือเลือกอุปกรณ์แทน');
  const down=live[c.a]?c.b:c.a, up=down===c.a?c.b:c.a, A=G.V[c.a], B=G.V[c.b], P=[+(A[0]+(B[0]-A[0])*c.t).toFixed(6),+(A[1]+(B[1]-A[1])*c.t).toFixed(6)];
  const bs=[]; (bPts||[]).forEach(q=>{ const n=ntNearSeg(G,q); if(n&&n.d<.06){ ban.add(ntEk(n.a,n.b)); bs.push(q); } });
  let dead=ntBfs(G,down,ban); if(dead[G.src]) return {loop:1};
  if(bs.length){ // ดับเฉพาะแนวจากจุดตัดไปจุด B (กิ่งอื่นถือว่ามีไฟ)
    const par=new Int32Array(G.V.length).fill(-1), q=[down], seen=new Uint8Array(G.V.length); seen[down]=1;
    while(q.length){ const x=q.shift(); for(const y of G.adj[x]){ if(seen[y]||ban.has(ntEk(x,y))) continue; seen[y]=1; par[y]=x; q.push(y); } }
    const keep=new Uint8Array(G.V.length); keep[down]=1;
    (bPts||[]).forEach(p=>{ const n=ntNearSeg(G,p); if(!n||n.d>=.06) return; let e=seen[n.a]?n.a:seen[n.b]?n.b:-1; let g=0; while(e>=0&&g++<1e5){ keep[e]=1; if(e===down) break; e=par[e]; } });
    dead=keep; }
  // อุปกรณ์ SLD ในช่วงที่ดับ = อุปกรณ์ของสายนี้ที่จุดบนสายที่ใกล้ที่สุด (≤150 ม.) อยู่ในช่วงดับ
  const cell=.002, grid={}; G.V.forEach((p,i)=>{ const k=Math.floor(p[0]/cell)+','+Math.floor(p[1]/cell); (grid[k]=grid[k]||[]).push(i); });
  const nv=(la,lo)=>{ const gx=Math.floor(la/cell), gy=Math.floor(lo/cell); let b=-1,e=1e9; for(let dx=-1;dx<=1;dx++) for(let dy=-1;dy<=1;dy++) (grid[(gx+dx)+','+(gy+dy)]||[]).forEach(i=>{ const x=ntKm(la,lo,G.V[i][0],G.V[i][1]); if(x<e){ e=x; b=i; } }); return e<=.15?b:-1; };
  const ids=s.dev.filter(d=>d[4]===fd&&+d[5]&&+d[6]).filter(d=>{ const i=nv(+d[5],+d[6]); return i>=0&&dead[i]; }).map(d=>d[0]);
  const nt=ntNearTr(fd,P[0],P[1]), lab=nt&&nt[1]<400?ntPlace(nt[0][3]):'';
  let cnt=null; try{ cnt=await ntCpCount(fd,(la,lo)=>{ const i=nv(la,lo); return i>=0&&!!dead[i]; }); }catch(e){}
  return {G,dead,up,down,P,ids,bs,lab,cnt}; }
function ntGeoCp(n){ const s=S.sld; if(!s||!s.dev||!s.dev.length) return null; if(!s.kids) ntBelow(s.dev[0][0]);
  const cp=n.cp, ok=d=>d&&+d[5]&&+d[6], A={}, aff=(cp.ids||[]).map(x=>s.byId[x]).filter(ok); aff.forEach(d=>A[d[0]]=1);
  let la0=cp.la,la1=cp.la,lo0=cp.lo,lo1=cp.lo; aff.forEach(d=>{la0=Math.min(la0,+d[5]);la1=Math.max(la1,+d[5]);lo0=Math.min(lo0,+d[6]);lo1=Math.max(lo1,+d[6]);});
  const pa=Math.max(.004,(la1-la0)*.18), po=Math.max(.004,(lo1-lo0)*.18); la0-=pa;la1+=pa;lo0-=po;lo1+=po;
  const tr=aff.filter(d=>d[1]==='TRANSFORMER'||d[1]==='MVMETER'), lab=[], seen={}; if(cp.lab) seen[cp.lab]=1;
  const far=d=>lab.reduce((m,l)=>Math.min(m,Math.hypot(l[0]-d[5],l[1]-d[6])),Math.hypot(cp.la-d[5],cp.lo-d[6]));
  for(let k=0;k<3&&tr.length;k++){ let best=null,bd=-1; tr.forEach(d=>{ const t=ntPlace(d[3]); if(!t||seen[t]||!ntLabOk(t)) return; const f=far(d); if(f>bd){bd=f;best=d;} }); if(!best||bd<(la1-la0)*.12) break; const bt=ntPlace(best[3]); seen[bt]=1; lab.push([+best[5],+best[6],bt]); }
  const all=aff.concat([[0,0,0,0,0,cp.la,cp.lo]]), cx=all.reduce((a,d)=>a+ +d[5],0)/all.length, cy=all.reduce((a,d)=>a+ +d[6],0)/all.length;
  return {cp:1, A, cuts:[], stopIds:[], stopPts:cp.b||[], fd:cp.fd, id:null, bb:[la0,la1,lo0,lo1], segs:[], cut:[cp.la,cp.lo,cp.lab?'ตัดไฟใกล้ '+cp.lab:'จุดตัดไฟ'], lab,
    tr:aff.filter(d=>d[1]==='TRANSFORMER').map(d=>[+d[5],+d[6]]), ctr:[+cx.toFixed(5),+cy.toFixed(5)]}; }
/* มีจุด B: วาดเส้นแดงตามแนวสายจริงจาก A ไป B (ทางที่สั้นที่สุดบนแนวสาย) แทนการเดาจากอุปกรณ์ที่ใกล้ที่สุด */
async function ntAbPolys(n,poly,g){ const s=S.sld, id=n.dev&&n.dev.id; if(!id||!(n.stops||[]).length) return poly;
  const starts=[id].concat((n.more||[]).map(x=>x.id||x)).filter(x=>s.byId[x]), stops=(n.stops||[]).map(x=>x.id||x).filter(x=>s.byId[x]), secs=[], fds={};
  starts.forEach(a=>{ const bs=stops.filter(b=>b!==a&&ntIsUnder(b,a)); secs.push([a,bs]); if(bs.length) fds[1]=1; }); if(!fds[1]) return poly;
  const out=poly.map(p=>({a:0,v:p.v}));   // มีจุด B → เส้นแดงทั้งหมดมาจากแนวสายจริง
  for(const [a,bs] of secs){ if(bs.length) continue; const d=s.byId[a]; if(!+d[5]) continue;   // จุด A ที่ไม่มี B: ดับจาก A ไปปลายสาย (ตามแนวสาย)
    try{ const r=await ntCpCalc(d[4],[+d[5],+d[6]],[]); if(r&&!r.loop){ r.G.seg.forEach(([x,y])=>{ if(r.dead[x]&&r.dead[y]) out.push({a:1,v:[r.G.V[x],r.G.V[y]]}); }); out.push({a:1,v:[r.P,r.G.V[r.down]]}); } else throw 0; }catch(e){   // สายวงรอบ/ข้อมูลไม่ต่อ → ระบายแดงตามอุปกรณ์ที่ใกล้สุด (เฉพาะสายของจุดนี้)
      const LN=await ntLines(), dv=s.dev.filter(x=>x[4]===d[4]&&+x[5]&&+x[6]), sub={}; const st=[a]; while(st.length){ const x=st.pop(); if(sub[x]||!g.A[x]) continue; sub[x]=1; (s.kids[x]||[]).forEach(k=>st.push(k)); }
      const red=q=>{ let b=null,e=1e9; for(const x of dv){ const t=(x[5]-q[0])*(x[5]-q[0])+(x[6]-q[1])*(x[6]-q[1]); if(t<e){ e=t; b=x; } } return b&&sub[b[0]]; };
      ((LN.lines||{})[d[4]]||[]).forEach(l=>{ const v=l.v||[]; for(let i=0;i<v.length-1;i++) if(red(v[i])&&red(v[i+1])) out.push({a:1,v:[v[i],v[i+1]]}); }); } }
  for(const [a,bs] of secs){ if(!bs.length) continue; const d=s.byId[a], G=await ntGraph(d[4]); if(!+d[5]) continue;
    const near=q=>{ let b=-1,e=1e9; G.V.forEach((v,i)=>{ const x=ntKm(+q[5],+q[6],v[0],v[1]); if(x<e){ e=x; b=i; } }); return e<.2?b:-1; }, va=near(d); if(va<0) continue;
    const par=new Int32Array(G.V.length).fill(-1), seen=new Uint8Array(G.V.length), q=[va]; seen[va]=1;
    while(q.length){ const x=q.shift(); for(const y of G.adj[x]) if(!seen[y]){ seen[y]=1; par[y]=x; q.push(y); } }
    bs.forEach(b=>{ let e=near(s.byId[b]); const pts=[]; let g=0; while(e>=0&&g++<1e5){ pts.push(G.V[e]); if(e===va) break; e=par[e]; } if(pts.length>1) out.push({a:1,v:pts}); }); }
  return out; }
async function ntCpPolys(n,g){ const r=await ntCpCalc(n.cp.fd,[n.cp.la,n.cp.lo],n.cp.b); if(!r||r.loop) return null; const {G,dead,up,down,P}=r, [la0,la1,lo0,lo1]=g.bb, pa=(la1-la0)*.3, po=(lo1-lo0)*.3;
  const inB=x=>x[0]>=la0-pa&&x[0]<=la1+pa&&x[1]>=lo0-po&&x[1]<=lo1+po, out=[], LN=await ntLines();
  Object.keys(LN.lines).forEach(f=>{ if(f===n.cp.fd) return; LN.lines[f].forEach(l=>{ const v=l.v||[]; if(v.some(inB)) out.push({a:0,v}); }); });
  const cutK=ntEk(up,down); G.seg.forEach(([a,b])=>{ const A=G.V[a],B=G.V[b]; if(!inB(A)&&!inB(B)) return; if(ntEk(a,b)===cutK) return; out.push({a:dead[a]&&dead[b]?1:0,v:[A,B]}); });
  out.push({a:0,v:[G.V[up],P]},{a:1,v:[P,G.V[down]]}); return out; }
function ntSumCp(F){ const s=S.sld; if(!F.cp||!s||!s.dev.length) return null; if(!s.kids) ntBelow(s.dev[0][0]);
  const tr=(F.cp.ids||[]).map(x=>s.byId[x]).filter(d=>d&&/^(TRANSFORMER|MVMETER|MR)$/.test(d[1])).sort((a,b)=>ntKm(F.cp.la,F.cp.lo,+a[5],+a[6])-ntKm(F.cp.la,F.cp.lo,+b[5],+b[6]));
  const places=[]; tr.forEach(d=>{ const p=ntPlace(d[3]); if(p&&places.indexOf(p)<0) places.push(p); });
  const c=F.cp.cnt, mvN=tr.filter(d=>d[1]!=='TRANSFORMER').length, t=c?c.trn:tr.length-mvN;
  const cust=c?c.cust+tr.filter(d=>d[1]!=='TRANSFORMER').reduce((a,d)=>a+(+d[8]||1),0):tr.reduce((a,d)=>a+(+d[8]||0),0);
  if(c) (c.places||[]).forEach(p=>{ if(places.indexOf(p)<0) places.push(p); });
  return {cp:1, per:[{tr:t,cust}], tr:t, mv:mvN, cust:cust||null, places, noname:tr.filter(d=>d[1]==='TRANSFORMER'&&!ntPlace(d[3])).map(d=>d[0])}; }
/* หน้าต่างแผนที่: แตะจุดตัด (A) + จุดที่ยังมีไฟ (B) บนแนวสาย */
async function ntCpPicker(F,done){
  const css='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; if(!document.querySelector('link[href="'+css+'"]')){ const l=document.createElement('link'); l.rel='stylesheet'; l.href=css; document.head.appendChild(l); }
  const ov=document.createElement('div'); ov.className='nt-cpov'; ov.innerHTML=`<div class="nt-cph"><b>✂️ แตะจุดตัดไฟบนแนวสาย</b><button type="button" class="btn ghost" id="cpX">ยกเลิก</button></div>
    <div class="nt-cpm ofm"><div class="chips" id="cpMode"><button type="button" class="ch on" data-m="a">✂️ จุดตัดไฟ (A)</button><button type="button" class="ch" data-m="b">■ จุดที่ยังมีไฟ (B)</button><button type="button" class="ch" id="cpBc">ล้างจุด B</button></div>
    <div class="chips" id="cpFd" style="margin-top:4px"></div></div><div id="cpMap" class="nt-cpmap"></div>
    <div class="nt-cpf"><div id="cpInfo" class="muted">กำลังโหลดแผนที่และแนวสาย…</div><button type="button" class="btn" id="cpOk" disabled style="width:100%;margin-top:8px">✓ ใช้จุดนี้</button></div>`;
  document.body.appendChild(ov); const close=()=>ov.remove(); $('cpX').onclick=close;
  try{ await ntLoad('https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'); if(!S.sld||!S.sld.dev.length) await sldData(); }catch(e){ $('cpInfo').textContent=e.message; return; }
  const LN=await ntLines(); if(!LN||!LN.lines){ $('cpInfo').textContent='โหลดแนวสายไม่สำเร็จ'; return; }
  const cp0=F.cp||null; let fd=(cp0&&cp0.fd)||F.feeder||'', A=cp0?[cp0.la,cp0.lo]:null, Bs=cp0&&cp0.b?cp0.b.slice():[], mode='a', res=null, seq=0;
  const map=L.map('cpMap',{zoomControl:true}); ov._map=map; L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
  const col=LN.colors||{}, base=L.layerGroup().addTo(map), hl=L.layerGroup().addTo(map), mk=L.layerGroup().addTo(map);
  Object.keys(LN.lines).forEach(f=>LN.lines[f].forEach(l=>{ if((l.v||[]).length>1) L.polyline(l.v,{color:col[f]||'#666',weight:f===fd?3:2,opacity:f===fd?.85:.45}).addTo(base); }));
  const all=[].concat(...Object.values(LN.lines).map(a=>a.flatMap(l=>l.v||[]))); map.fitBounds(A?L.latLngBounds([A]).pad(.02):L.latLngBounds(all)); if(A) map.setZoom(15);
  $('cpFd').innerHTML=Object.keys(LN.lines).map(f=>`<button type="button" class="ch ${f===fd?'on':''}" data-f="${f}"><span class="dot" style="background:${col[f]||'#666'}"></span>${f}</button>`).join('');
  const nearFd=p=>{ let b=null,e=1e9; Object.keys(LN.lines).forEach(f=>LN.lines[f].forEach(l=>(l.v||[]).forEach(x=>{ const d=ntKm(p[0],p[1],x[0],x[1]); if(d<e){ e=d; b=f; } }))); return e<.12?b:null; };
  const paint=async()=>{ const my=++seq; hl.clearLayers(); mk.clearLayers(); res=null; $('cpOk').disabled=true;
    ov.querySelectorAll('#cpFd [data-f]').forEach(b=>b.classList.toggle('on',b.dataset.f===fd));
    Bs.forEach(b=>L.marker(b,{icon:L.divIcon({className:'nt-cpb',html:'■',iconSize:[18,18]})}).addTo(mk));
    if(!A||!fd){ $('cpInfo').innerHTML='แตะบนแนวสายตรงจุดที่จะตัดไฟ (เช่น ปลดจั๊มเปอร์/ตัดเบรคที่เสา) · ซูมเข้าใกล้ ๆ จะแตะได้แม่นขึ้น'; return; }
    $('cpInfo').innerHTML='<span class="spin"></span>กำลังไล่แนวสาย…';
    try{ const r=await ntCpCalc(fd,A,Bs); if(my!==seq) return;
      if(r.loop){ $('cpInfo').innerHTML='⚠️ จุดนี้ยังมีไฟจ่ายมาอีกทาง (สายวงรอบ) — แตะจุด B ปิดอีกฝั่ง หรือเลือกจุดอื่น'; L.marker(A,{icon:L.divIcon({className:'nt-cpa',html:'✂️',iconSize:[26,26]})}).addTo(mk); return; }
      res=r; const {G,dead,up,down,P}=r; G.seg.forEach(([a,b])=>{ if(dead[a]&&dead[b]) L.polyline([G.V[a],G.V[b]],{color:'#E03131',weight:6,opacity:.9}).addTo(hl); });
      L.polyline([P,G.V[down]],{color:'#E03131',weight:6,opacity:.9}).addTo(hl);
      L.marker(P,{icon:L.divIcon({className:'nt-cpa',html:'✂️',iconSize:[26,26]})}).addTo(mk);
      const B=ntSumCp({cp:{la:P[0],lo:P[1],ids:r.ids,cnt:r.cnt}});
      $('cpInfo').innerHTML=`✂️ ตัดที่ ${esc(fd)}${r.lab?' ใกล้ '+esc(r.lab):''}${Bs.length?' · จุด B '+Bs.length+' จุด':''}<br><b>หม้อแปลง ${B?B.tr:0} ลูก${B&&B.mv?' · มิเตอร์แรงสูง '+B.mv:''} · ผู้ใช้ไฟ ~${B&&B.cust||0} ราย</b>${B&&B.places.length?'<br><small>'+esc(B.places.slice(0,5).join(', '))+(B.places.length>5?' …':'')+'</small>':''}`;
      $('cpOk').disabled=false; }
    catch(e){ if(my===seq) $('cpInfo').textContent=e.message; } };
  map.on('click',e=>{ const p=[+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)];
    if(mode==='a'){ const f=nearFd(p); if(!f){ toast('แตะให้ใกล้แนวสายกว่านี้'); return; } if(f!==fd){ fd=f; Bs=[]; } A=p; }
    else { if(!A){ toast('แตะจุดตัดไฟ (A) ก่อน'); return; } Bs.push(p); }
    paint(); });
  ov.querySelectorAll('#cpMode [data-m]').forEach(b=>b.onclick=()=>{ mode=b.dataset.m; ov.querySelectorAll('#cpMode [data-m]').forEach(x=>x.classList.toggle('on',x===b)); });
  $('cpBc').onclick=()=>{ Bs=[]; paint(); };
  ov.querySelectorAll('#cpFd [data-f]').forEach(b=>b.onclick=()=>{ fd=b.dataset.f; A=null; Bs=[]; const ln=LN.lines[fd].flatMap(l=>l.v||[]); if(ln.length) map.fitBounds(L.latLngBounds(ln)); paint(); });
  $('cpOk').onclick=()=>{ if(!res) return; done({la:res.P[0],lo:res.P[1],fd,ids:res.ids,b:Bs.slice(),lab:res.lab||'',cnt:res.cnt?{trn:res.cnt.trn,cust:res.cnt.cust,places:res.cnt.places.slice(0,12)}:null}); close(); };
  setTimeout(()=>map.invalidateSize(),100); paint(); }
const ntMx=(lo,z)=>(lo+180)/360*256*Math.pow(2,z), ntMy=(la,z)=>{ const r=la*Math.PI/180; return (1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*256*Math.pow(2,z); };
function ntHull(P){ if(P.length<3) return P; P=P.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]); const cr=(o,a,b)=>(a[1]-o[1])*(b[0]-o[0])-(a[0]-o[0])*(b[1]-o[1]), lo=[], up=[];
  P.forEach(p=>{ while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0) lo.pop(); lo.push(p); }); P.slice().reverse().forEach(p=>{ while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0) up.pop(); up.push(p); }); return lo.slice(0,-1).concat(up.slice(0,-1)); }
/* ---------- แผนที่ใหญ่ (ภาพที่ 2) + ลิงก์หน้าแผนที่ไฟดับ ---------- */
const ntMapUrl=n=>location.origin+'/duty-roster/ntmap.html?id='+encodeURIComponent(n.id);
const NT_TILE={road:{u:(z,x,y)=>'https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png',d:0},   // CARTO ต้องใช้คีย์แล้ว → OSM
  sat:{u:(z,x,y)=>'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/'+(z+1)+'/'+y+'/'+x,d:1,
    lab:[(z,x,y)=>'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/'+z+'/'+y+'/'+x,(z,x,y)=>'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/'+z+'/'+y+'/'+x]}};
const ntImg=u=>new Promise(ok=>{ const im=new Image(); im.crossOrigin='anonymous'; im.onload=()=>ok(im); im.onerror=()=>ok(null); im.src=u; setTimeout(()=>ok(null),15000); });
async function ntBigMapPng(n,sat){ const m=await ntMapData(n); if(!m||!m.g) throw new Error('ประกาศนี้ยังไม่มีแนวสาย/จุดตัดไฟ'); const g=m.g, emg=n.type==='emg', c=ntCfg();
  const W=540, H=675, HD=78, FT=63, MH=H-HD-FT, SC=2, cv=document.createElement('canvas'); cv.width=W*SC; cv.height=H*SC; const x=cv.getContext('2d'); x.scale(SC,SC);
  const pts=[]; (g.poly||[]).filter(p=>p.a).forEach(p=>p.v.forEach(v=>pts.push(v))); (g.lv||[]).forEach(v=>pts.push([v[0],v[1]])); if(g.cut) pts.push([g.cut[0],g.cut[1]]); if(pts.length<2){ const [a0,a1,b0,b1]=g.bb; pts.push([a0,b0],[a1,b1]); }
  let la0=Math.min(...pts.map(p=>p[0])), la1=Math.max(...pts.map(p=>p[0])), lo0=Math.min(...pts.map(p=>p[1])), lo1=Math.max(...pts.map(p=>p[1]));
  const pa=Math.max(.0015,(la1-la0)*.12), po=Math.max(.0015,(lo1-lo0)*.12); la0-=pa; la1+=pa; lo0-=po; lo1+=po;
  let z=18; while(z>9&&(ntMx(lo1,z)-ntMx(lo0,z)>W||ntMy(la0,z)-ntMy(la1,z)>MH)) z--;
  const cx=(ntMx(lo0,z)+ntMx(lo1,z))/2, cy=(ntMy(la0,z)+ntMy(la1,z))/2, ox=cx-W/2, oy=cy-MH/2, P=(la,lo)=>[ntMx(lo,z)-ox, ntMy(la,z)-oy+HD];
  x.fillStyle='#EEF1EC'; x.fillRect(0,HD,W,MH);
  const T=NT_TILE[sat?'sat':'road'], tx0=Math.floor(ox/256), ty0=Math.floor(oy/256), tx1=Math.floor((ox+W)/256), ty1=Math.floor((oy+MH)/256), jobs=[];
  for(let tx=tx0;tx<=tx1;tx++) for(let ty=ty0;ty<=ty1;ty++){ const X0=tx*256-ox, Y0=ty*256-oy+HD;
    if(T.d){ for(let i=0;i<2;i++) for(let j=0;j<2;j++) jobs.push(ntImg(T.u(z,tx*2+i,ty*2+j)).then(im=>({im,X:X0+i*128,Y:Y0+j*128,S:128,o:0}))); T.lab.forEach((f,k)=>jobs.push(ntImg(f(z,tx,ty)).then(im=>({im,X:X0,Y:Y0,S:256,o:1+k})))); }
    else jobs.push(ntImg(T.u(z,tx,ty)).then(im=>({im,X:X0,Y:Y0,S:256,o:0}))); }
  const tl=await Promise.all(jobs); x.save(); x.beginPath(); x.rect(0,HD,W,MH); x.clip();
  tl.filter(t=>t.im&&!t.o).forEach(t=>x.drawImage(t.im,t.X,t.Y,t.S,t.S)); tl.filter(t=>t.im&&t.o).sort((a,b)=>a.o-b.o).forEach(t=>x.drawImage(t.im,t.X,t.Y,t.S,t.S));
  if(sat){ x.fillStyle='rgba(0,0,0,.12)'; x.fillRect(0,HD,W,MH); }
  const line=(v,col,w)=>{ x.beginPath(); v.forEach((q,i)=>{ const [px,py]=P(q[0],q[1]); i?x.lineTo(px,py):x.moveTo(px,py); }); x.strokeStyle=col; x.lineWidth=w; x.lineCap='round'; x.lineJoin='round'; x.stroke(); };
  const ps=g.poly||[]; ps.filter(p=>!p.a).forEach(p=>line(p.v,'rgba(255,255,255,.85)',4.5)); ps.filter(p=>!p.a).forEach(p=>line(p.v,'#6B7A8C',2.2));
  ps.filter(p=>p.a).forEach(p=>line(p.v,'rgba(224,49,49,.16)',26));
  const hl=ntHull((g.lv||[]).map(v=>[v[0],v[1]])); if(hl.length>2){ x.beginPath(); hl.forEach((q,i)=>{ const [px,py]=P(q[0],q[1]); i?x.lineTo(px,py):x.moveTo(px,py); }); x.closePath(); x.fillStyle='rgba(240,140,0,.2)'; x.fill(); x.strokeStyle='rgba(240,140,0,.25)'; x.lineWidth=20; x.lineJoin='round'; x.stroke(); }
  ps.filter(p=>p.a).forEach(p=>line(p.v,'#fff',9)); ps.filter(p=>p.a).forEach(p=>line(p.v,'#E03131',5.5));
  (g.lv||[]).forEach(v=>{ const [px,py]=P(v[0],v[1]); x.beginPath(); x.arc(px,py,3.2,0,7); x.fillStyle='rgba(240,140,0,.9)'; x.fill(); x.lineWidth=1; x.strokeStyle='#fff'; x.stroke(); });
  (g.tr||[]).forEach(t=>{ const [px,py]=P(t[0],t[1]); x.beginPath(); x.arc(px,py,4,0,7); x.fillStyle='#C92A2A'; x.fill(); x.lineWidth=1.8; x.strokeStyle='#fff'; x.stroke(); });
  const F="'IBM Plex Sans Thai',sans-serif", tag=(la,lo,t,bg,fg)=>{ const [px,py]=P(la,lo); x.font='700 12px '+F; const w=x.measureText(t).width+12, X=Math.min(W-w-4,Math.max(4,px+7)); let Y=Math.min(HD+MH-22,Math.max(HD+4,py-10));
    const hit=yy=>tag.R.some(r=>X<r[0]+r[2]+4&&r[0]<X+w+4&&yy<r[1]+23&&r[1]<yy+23); if(hit(Y)){ if(!hit(Y+24)&&Y+24<HD+MH-22) Y+=24; else if(!hit(Y-24)&&Y-24>HD+4) Y-=24; else return; } tag.R.push([X,Y,w]);
    x.fillStyle=bg; x.strokeStyle='#C92A2A'; x.lineWidth=1.3; x.beginPath(); x.roundRect?x.roundRect(X,Y,w,19,6):x.rect(X,Y,w,19); x.fill(); x.stroke(); x.fillStyle=fg; x.fillText(t,X+6,Y+14); };
  tag.R=[]; const used={}; (g.lab||[]).filter(l=>ntLabOk(l[2])).forEach(l=>{ if(!used[l[2]]){ used[l[2]]=1; tag(l[0],l[1],ntLabCut(l[2]),'#fff','#8A1C1C'); } });
  (g.stopIds||[]).map(i=>S.sld.byId[i]).filter(d=>d&&+d[5]).map(d=>[+d[5],+d[6]]).concat(g.stopPts||[]).forEach(b=>{ const [px,py]=P(b[0],b[1]); x.fillStyle='#0B7A3B'; x.fillRect(px-6,py-6,12,12); x.strokeStyle='#fff'; x.lineWidth=2; x.strokeRect(px-6,py-6,12,12); });
  if(g.cut){ const [px,py]=P(g.cut[0],g.cut[1]); x.beginPath(); x.arc(px,py,13,0,7); x.fillStyle='#fff'; x.fill(); x.lineWidth=2.5; x.strokeStyle='#2B2238'; x.stroke(); x.font='15px sans-serif'; x.textAlign='center'; x.fillStyle='#000'; x.fillText('⚡',px,py+5); x.textAlign='left'; }
  x.restore();
  // หัว/ท้าย
  x.fillStyle=emg?'#A12A2A':'#5C1A63'; x.fillRect(0,0,W,HD); x.fillStyle='#fff'; x.font='700 21px '+F; x.fillText((emg?'⚠️ ดับไฟฉุกเฉิน':'📢 งดจ่ายไฟฟ้า')+' · แผนที่พื้นที่ไฟดับ',14,32);
  x.font='600 14px '+F; x.fillText(ntDateTh(n.date,true)+' · '+ntHm(n.startAt||n.date+'T'+n.start)+(emg?' น. เป็นต้นไป':'–'+ntHm(n.endAt||n.date+'T'+n.end)+' น.')+(g.fd?' · สาย '+g.fd:''),14,56);
  x.font='500 12.5px '+F; const ar=ntArea(n); x.fillText(ar.length>58?ar.slice(0,57)+'…':ar,14,72);
  x.fillStyle='#fff'; x.fillRect(0,HD+MH,W,FT); const y0=HD+MH; x.font='600 12.5px '+F;
  x.fillStyle='#E03131'; x.fillRect(14,y0+16,24,5); x.fillStyle='#2B2238'; x.fillText('ไฟดับ',43,y0+22); x.fillStyle='#6B7A8C'; x.fillRect(90,y0+16,24,5); x.fillStyle='#2B2238'; x.fillText('ไฟปกติ',119,y0+22); x.fillText('⚡ จุดเริ่มดับ',172,y0+22); if((g.lv||[]).length){ x.fillStyle='rgba(240,140,0,.9)'; x.beginPath(); x.arc(262,y0+18,4,0,7); x.fill(); x.fillStyle='#2B2238'; x.fillText('บ้านที่ไฟดับ',270,y0+22); }
  x.font='700 13.5px '+F; x.textAlign='right'; x.fillStyle='#C92A2A'; x.fillText(n.cust?'ผู้ใช้ไฟ ~'+n.cust+' ราย':'',W-14,y0+22); x.textAlign='left';
  x.font='500 11.5px '+F; x.fillStyle='#6B6478'; x.fillText(c.unit+' · โทร '+c.phone+' · ดูแผนที่ซูมได้จากลิงก์ในข้อความ',14,y0+42); x.fillText(sat?'© Esri, Maxar, OpenStreetMap':'© OpenStreetMap contributors',14,y0+57);
  return await new Promise(ok=>cv.toBlob(b=>ok(b),'image/jpeg',.9)); }
async function ntLvPts(g){
  const trs=Object.keys(g.A).map(k=>S.sld.byId[k]).filter(d=>d&&d[1]==='TRANSFORMER'&&+d[5]); if(!trs.length||trs.length>6) return null;
  const J=await ntLv(); const fi=J.feeder.indexOf(g.fd), set={}; trs.forEach(d=>set[d[0]]=1);
  const [a0,a1,b0,b1]=trs.reduce((r,d)=>[Math.min(r[0],+d[5]),Math.max(r[1],+d[5]),Math.min(r[2],+d[6]),Math.max(r[3],+d[6])],[90,-90,180,-180]);
  const out={}; J.meters.forEach(m=>{ if(fi>=0&&m[2]!==fi) return; if(m[0]<a0-.008||m[0]>a1+.008||m[1]<b0-.008||m[1]>b1+.008) return;
    const t=ntNearTr(fi>=0?g.fd:null,m[0],m[1]); if(t&&set[t[0][0]]&&t[1]<=600) (out[t[0][0]]=out[t[0][0]]||[]).push([m[0],m[1],t[1]]); });
  // เก็บเฉพาะมิเตอร์ที่ใกล้สุดไม่เกินจำนวนมิเตอร์ของหม้อแปลงนั้นใน SLD
  return trs.flatMap(d=>(out[d[0]]||[]).sort((a,b)=>a[2]-b[2]).slice(0,+d[8]>0?+d[8]:undefined)); }
async function ntMapData(n){
  if(!n||!((n.dev&&n.dev.id)||(n.cp&&n.cp.la))) return null; if(!S.sld||!S.sld.dev.length) await sldData();
  const g=ntGeo(n); if(!g) return null;
  // บ้านที่ไฟดับ: มิเตอร์แรงต่ำของหม้อแปลงที่ดับ (ประมาณจากหม้อแปลงที่ใกล้สุด) — เฉพาะจุดเล็ก ≤ 6 หม้อแปลง
  g.lv=await ntLvPts(g).catch(()=>null);
  if(g.lv&&g.lv.length){ let [a0,a1,b0,b1]=g.cut?[g.cut[0],g.cut[0],g.cut[1],g.cut[1]]:g.bb; const cx=(a0+a1)/2, cy=(b0+b1)/2; g.lv.forEach(m=>{ a0=Math.min(a0,m[0]);a1=Math.max(a1,m[0]);b0=Math.min(b0,m[1]);b1=Math.max(b1,m[1]); });
    const pa=Math.max(.0012,(a1-a0)*.12), po=Math.max(.0012,(b1-b0)*.12); g.bb=[Math.min(g.bb[0],a0-pa),Math.max(g.bb[1],a1+pa),Math.min(g.bb[2],b0-po),Math.max(g.bb[3],b1+po)];
    if(g.tr.length<=1){ g.bb=[a0-pa,a1+pa,b0-po,b1+po]; } }
  const [la0,la1,lo0,lo1]=g.bb;
  let z=17; while(z>9&&(ntMx(lo1,z)-ntMx(lo0,z)>NT_MW||ntMy(la0,z)-ntMy(la1,z)>NT_MH)) z--;
  let w=Math.max(1,ntMx(lo1,z)-ntMx(lo0,z)), h=Math.max(1,ntMy(la0,z)-ntMy(la1,z)), k0=Math.min(NT_MW/w,NT_MH/h,1.95), up=k0>1.05&&z<17?1:0; z+=up; const k=up?k0/2:k0;
  const cx=(ntMx(lo0,z)+ntMx(lo1,z))/2, cy=(ntMy(la0,z)+ntMy(la1,z))/2, ox=cx-NT_MW/2/k, oy=cy-NT_MH/2/k;
  const P=(la,lo)=>[+((ntMx(lo,z)-ox)*k).toFixed(1),+((ntMy(la,z)-oy)*k).toFixed(1)];
  const tiles=[]; for(let tx=Math.floor(ox/256);tx<=Math.floor((ox+NT_MW/k)/256);tx++) for(let ty=Math.floor(oy/256);ty<=Math.floor((oy+NT_MH/k)/256);ty++) tiles.push({x:(tx*256-ox)*k,y:(ty*256-oy)*k,s:256*k,u:`https://tile.openstreetmap.org/${z}/${tx}/${ty}.png`});
  const toData=u=>fetch(u,{mode:'cors'}).then(r=>{ if(!r.ok) throw 0; return r.blob(); }).then(b=>new Promise(r=>{const f=new FileReader(); f.onload=()=>r(f.result); f.readAsDataURL(b);}));
  g.poly=await (g.cp?ntCpPolys(n,g):ntPolys(g)).catch(()=>null); if(!g.cp&&g.poly) g.poly=await ntAbPolys(n,g.poly,g).catch(()=>g.poly);
  const got=await Promise.all(tiles.map(t=>Promise.race([toData(t.u),new Promise((_,j)=>setTimeout(j,6000))]).then(d=>(t.d=d,1)).catch(()=>0)));
  return {g,P,z,tiles:got.every(Boolean)?tiles:[],all:tiles};
}
let NT_CX=null; function ntTW(t,px){ try{ NT_CX=NT_CX||document.createElement('canvas').getContext('2d'); NT_CX.font=`700 ${px}px 'IBM Plex Sans Thai',sans-serif`; return NT_CX.measureText(t).width; }catch(e){ return String(t).length*px*.55; } }
/* ป้ายบนแผนที่: ไม่เอาชื่อบุคคล/ที่อยู่อาศัย · ตัดยาว */
const ntLabOk=t=>{ t=String(t||'').trim(); return t&&!/(^|\s)(นาย|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.)/.test(t)&&!/ที่อยู่อาศัย|หม้อแปลง|kva|riser/i.test(t)&&!/^[A-Z0-9_-]+$/i.test(t); };
const ntLabCut=t=>{ t=String(t); return t.length>30?t.slice(0,29)+'…':t; };
function ntMapHtml(m,emg){
  if(!m) return ''; const {g,P,tiles}=m, red=emg?'#E8590C':'#E03131';
  const L=(f)=>g.poly?g.poly.filter(q=>q.a===f).map(q=>q.v.map((x,i)=>{ const a=P(x[0],x[1]); return (i?'L':'M')+a[0]+' '+a[1]; }).join('')).join(''):g.segs.filter(s=>s[4]===f).map(s=>{ const a=P(s[0],s[1]), b=P(s[2],s[3]); return `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }).join('');
  const cut=g.cut&&P(g.cut[0],g.cut[1]), okd=d=>d&&+d[5]&&+d[6], xc=(g.cuts||[]).slice(1).map(x=>S.sld.byId[x]).filter(okd), sp=(g.stopIds||[]).map(x=>S.sld.byId[x]).filter(okd).concat((g.stopPts||[]).map(p=>['จุด B','','','',g.fd,p[0],p[1]]));
  const R=[], seen={}; const pin=(xy,t,cls,must)=>{ t=String(t); if(seen[t]&&!must) return ''; seen[t]=1; const tw=Math.ceil(ntTW(t,cls?8.5:8))+12, w=Math.min(124,tw), hgt=Math.ceil(tw/124)*10.5+4, l=xy[0]+7+w>NT_MW-4;
    let x=l?xy[0]-7-w:xy[0]+7, y=Math.max(2,Math.min(NT_MH-22-hgt,xy[1]-hgt/2));
    const hit=()=>R.some(r=>x<r[0]+r[2]+2&&r[0]<x+w+2&&y<r[1]+r[3]+2&&r[1]<y+hgt+2); const y0=y;
    for(let i=0;i<10&&hit();i++) y=Math.max(2,Math.min(NT_MH-22-hgt,y0+(i%2?-1:1)*(Math.floor(i/2)+1)*(hgt+3)));
    x=Math.max(3,Math.min(NT_MW-w-3,x)); if(hit()&&!must) return ''; R.push([x,y,w,hgt]);
    return `<span class="np-mpin ${cls||''}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;width:${w.toFixed(0)}px">${esc(t)}</span>`; };
  return `<div class="np-mapbox${tiles.length?'':' vec'}">${tiles.map(t=>`<img src="${t.d}" style="left:${t.x.toFixed(1)}px;top:${t.y.toFixed(1)}px;width:${t.s.toFixed(1)}px;height:${t.s.toFixed(1)}px" alt="">`).join('')}<i class="np-wash"></i>
   <svg viewBox="0 0 ${NT_MW} ${NT_MH}" width="${NT_MW}" height="${NT_MH}"><path d="${L(0)}" stroke="#6B5A78" stroke-width="2.2" stroke-opacity=".75" fill="none" stroke-linecap="round"/>
   <path d="${L(1)}" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${L(1)}" stroke="${red}" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
   ${(g.lv||[]).map(m=>{const p=P(m[0],m[1]);return `<circle cx="${p[0]}" cy="${p[1]}" r="2.3" fill="${red}" fill-opacity=".75" stroke="#fff" stroke-width=".7"/>`;}).join('')}
   ${g.tr.map(t=>{const p=P(t[0],t[1]);return `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="#fff" stroke="${red}" stroke-width="1.6"/>`;}).join('')}
   ${[cut].concat(xc.map(d=>P(+d[5],+d[6]))).filter(Boolean).map(c=>`<circle cx="${c[0]}" cy="${c[1]}" r="8" fill="#4A1B66" stroke="#EBD592" stroke-width="2.5"/><path d="M${c[0]+1.5} ${c[1]-5}l-4 5.5h3l-1.5 4.5 4.5-6h-3z" fill="#FFD43B"/>`).join('')}
   ${sp.map(d=>{const c=P(+d[5],+d[6]);return `<rect x="${c[0]-7}" y="${c[1]-7}" width="14" height="14" rx="3" fill="#0B7A3B" stroke="#fff" stroke-width="2"/>`;}).join('')}</svg>
   ${[cut].concat(xc.map(d=>P(+d[5],+d[6])),sp.map(d=>P(+d[5],+d[6]))).filter(Boolean).forEach(c=>R.push([c[0]-9,c[1]-9,18,18]))||''}${g.lab.filter(l=>ntLabOk(l[2])).map(l=>pin(P(l[0],l[1]),ntLabCut(l[2]))).join('')}
   <span class="np-mlg"><b style="background:${red}"></b>ไฟดับ <b style="background:#6B5A78;height:2px"></b>ไฟปกติ${(g.lv||[]).length?`<b style="background:${red};width:7px;height:7px;border-radius:50%"></b>บ้านที่ไฟดับ`:''}${cut||xc.length?'<b style="background:#4A1B66;width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1.5px #EBD592"></b>จุดเริ่มดับ':''}${sp.length?'<b style="background:#0B7A3B;width:8px;height:8px;border-radius:2px"></b>ไฟถึงแค่นี้':''}</span>${tiles.length?'<span class="np-osm">© OpenStreetMap</span>':''}</div>`;
}
/* ---------- โปสเตอร์ (กว้าง 400 · สูง 545) ---------- */
const NT_KARST='<svg viewBox="0 0 400 70" preserveAspectRatio="none" style="position:absolute;left:0;right:0;top:0;width:100%;height:50px"><path d="M0 70 L0 48 C18 46 22 20 34 18 C44 16 46 40 58 42 C66 30 70 8 84 6 C98 4 100 34 110 40 C122 44 128 26 140 28 C150 30 152 46 166 46 C176 30 182 12 196 10 C212 8 214 36 226 42 C238 46 246 30 258 32 C270 34 272 48 286 48 C296 36 300 20 314 18 C328 16 330 40 342 44 C354 46 362 34 374 36 C386 38 390 50 400 50 L400 70Z" fill="#4A1B66"/></svg>';
function ntPoster(n,im){
  const c=ntCfg(), st=ntState(n), emg=n.type==='emg', mv=n.moved&&st==='plan';
  const sm=x=>{ const h=+String(x).slice(11,13), m=+String(x).slice(14,16); return h*60+m; };
  const a=sm(n.actualOff||n.startAt), bEnd=n.endAt?sm(n.endAt):Math.min(1440,a+120), b=bEnd<=a?1440:bEnd;
  const dur=n.endAt?Math.round((ntT(n.endAt)-ntT(n.startAt))/6e4):0, durT=dur?(dur>=60?Math.floor(dur/60)+' ชั่วโมง'+(dur%60?' '+dur%60+' นาที':''):dur+' นาที'):'';
  const dd=ntDaysTo(n.date), cd=st==='plan'?(dd>1?'อีก '+dd+' วัน':dd===1?'พรุ่งนี้':'วันนี้'):'';
  const d=new Date(n.date+'T00:00:00Z'), nowM=sm(ntNow());
  const [fa,fb]=/\s·\s/.test(n.area||'')?[ntArea(n),'']:(x=>[x[0]||x[1],x[0]?x[1]:''])(String(n.area||'').split(/\s*(?:→|->)\s*|\s+ถึง\s+|\s+-\s+/).map(x=>ntPlace(x))); const vil=ntVil(n);
  const say=String(n.speech||(emg?NT_SAY.emg:NT_SAY[n.reasonKey]||NT_SAY.other)).split('\n').map(esc).join('<br>');
  const prep=emg?`<span class="np-lab np-red">⚠️ เพื่อความปลอดภัย</span><div class="np-g3"><span>🚫<br>อย่าเข้าใกล้สาย<br>ที่ขาด/ห้อย</span><span>🔌<br>ถอดปลั๊ก<br>เครื่องใช้ไฟฟ้า</span><span class="np-w">📞<br>เห็นจุดอันตราย<br><b>แจ้ง ${esc(c.phone)}</b></span></div>`
    :`<span class="np-lab">🔋 เตรียมตัวก่อนไฟดับ</span><div class="np-g4"><span>📱<br>ชาร์จมือถือ</span><span>🧊<br>ตู้เย็นปิดสนิท</span><span>💧<br>สำรองน้ำ</span><span class="np-w">🩺<br>มีผู้ป่วยใช้เครื่องมือแพทย์<br><b>โทรแจ้งเราก่อน</b></span></div>`;
  const stamp=st==='done'?(()=>{ const on=n.actualOn, early=n.endAt&&on?Math.round((ntT(n.endAt)-ntT(on))/6e4):0;
      return `<div class="np-stamp g">✅ ไฟมาแล้ว ${ntHm(on)} น.<small>${early>0?'เร็วกว่ากำหนด '+early+' นาที · ':''}ขอบคุณที่รอครับ</small></div>`; })()
    :st==='cancel'?`<div class="np-stamp x">ยกเลิกการงดจ่ายไฟ<small>ใช้ไฟได้ตามปกติ</small></div>`:'';
  return `<div class="np${im.map?' tall':''}"><div class="np-gl"></div>${emg?'<div class="np-emtop">⚠️ ด่วน · งดจ่ายไฟฉุกเฉิน</div>':''}
  <div class="np-top"><img class="np-logo" src="${im.logo}" alt=""></div>
  <div class="np-sp"><img src="${im.sp}" alt=""><div class="np-bub">${say}</div></div>
  <div class="np-hl">ประกาศ ${st==='live'?'<span class="np-live">● กำลังดับ</span>':cd?`<span class="np-cd">${cd}</span>`:''}<b class="${emg?'np-red':''}">${emg?'ดับไฟฉุกเฉิน':'งดจ่ายไฟฟ้า'}</b><small>${esc(n.reason||'')}</small></div>
  ${mv?`<div class="np-mv">⚠️ เลื่อนวัน — จากเดิม ${esc(ntDateTh(n.moved.from,true))} ${esc(n.moved.fromStart||'')}–${esc(n.moved.fromEnd||'')} น.</div>`:''}
  <div class="np-when"><div class="np-cal"><span>${emg&&dd===0?'วันนี้':NT_WD[d.getUTCDay()]}</span><b>${d.getUTCDate()}</b><span>${NT_MS[d.getUTCMonth()]} ${String(d.getUTCFullYear()+543).slice(2)}</span></div>
   <div class="np-tl ${emg?'em':''}"><div class="np-tlt"><div class="np-t1"><small>${emg?'ดับตั้งแต่':'เริ่มดับ'}</small><b>${ntHm(n.actualOff||n.startAt)}</b></div><span class="np-dur">${emg?(n.endAt?'คาดว่า ~'+durT:'กำลังเร่งแก้ไข'):'ดับ '+durT}</span><div class="np-t2"><small>${emg?'คาดว่าไฟมา':'ไฟมา'}</small><b>${n.endAt?(emg?'~':'')+ntHm(n.endAt):'—'}</b></div></div>
   <div class="np-bar">${[6,12,18].map(h=>`<u style="left:${(h*60/14.4).toFixed(1)}%"></u>`).join('')}${(()=>{ const w=Math.max(4,(b-a)/14.4); return `<i style="left:${Math.min(a/14.4,100-w).toFixed(1)}%;width:${w.toFixed(1)}%"></i>`; })()}${emg&&st==='live'&&dd===0?`<b class="np-now" style="left:${(nowM/14.4).toFixed(1)}%">ตอนนี้</b>`:''}</div>
   <div class="np-tlx"><span>🌙 0.00</span><span>6.00</span><span>☀️ 12.00</span><span>18.00</span><span>24.00</span></div></div></div>
  ${im.map?`<div class="np-area ${emg?'em':''}"><div class="np-at"><span class="np-lab">📍 พื้นที่ไฟดับ</span><b>${esc(fa||'')}${fb?' → '+esc(fb):''}</b><span class="np-sub">${esc(n.sub||c.sub||'')}${n.cust?` · <b class="np-cust">ผู้ใช้ไฟ ~${n.cust} ราย</b>`:''}</span></div>${ntMapHtml(im.map,emg)}
   ${vil.length?`<div class="np-tags">${vil.slice(0,6).map(v=>`<i>${esc(v)}</i>`).join('')}</div>`:''}</div>`
  :`<div class="np-where ${emg?'em':''}"><svg class="np-map" viewBox="0 0 120 90"><rect width="120" height="90" fill="${emg?'#F6ECEC':'#EEF4F2'}"/><path d="M0 72 C30 62 50 77 80 64 S120 57 120 57 L120 90 L0 90Z" fill="${emg?'#F3DADA':'#CFE6EA'}"/><path d="M6 24 L44 40 L100 26" stroke="#B9B2C0" stroke-width="3" fill="none"/>${fb?`<path d="M44 40 L62 70" stroke="${emg?'#D9480F':'#C92A2A'}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="62" cy="70" r="5" fill="${emg?'#D9480F':'#C92A2A'}"/>`:''}<circle cx="44" cy="40" r="5" fill="${emg?'#D9480F':'#C92A2A'}"/></svg>
   <div class="np-wt"><span class="np-lab">📍 พื้นที่ไฟดับ</span><b>${esc(fa||'')}${fb?' → '+esc(fb):''}</b><span>${esc(n.sub||c.sub||'')}</span><span class="np-tags">${vil.slice(0,3).map(v=>`<i>${esc(v)}</i>`).join('')}${n.cust?`<i>~${n.cust} ราย</i>`:''}</span></div></div>`}
  <div class="np-prep">${prep}</div>
  ${st==='draft'?'<div class="np-wm"><span>ร่าง</span></div>':''}${n.rev&&st!=='draft'&&st!=='done'&&st!=='cancel'?`<div class="np-rev">ฉบับแก้ไข${n.rev>1?' ครั้งที่ '+n.rev:''}</div>`:''}
  ${!emg&&n.doc?'<div class="np-dtag">📎 หนังสือประกาศ แนบภาพถัดไป</div>':''}
  <div class="np-foot">${NT_KARST}<div class="np-pf"><div><b>📞 ${esc(c.phone)}</b><span>${emg?'ติดตามสถานะในห้อง OpenChat<br>ไฟมาแล้วจะแจ้งทันที':'ไฟมาเร็วกว่ากำหนด — จ่ายไฟทันที<br>อย่าเข้าใกล้สายไฟ / ปฏิบัติงานเอง'}</span></div>${im.qr?`<div class="np-qr"><img src="${im.qr}" alt=""><span>${esc(c.qrLabel||'')}<br>สแกนเข้า<br>OpenChat</span></div>`:''}</div><div class="np-tag">${esc(c.unit)} · ${esc(n.slogan||c.slogan)}</div></div>
  ${stamp}</div>`;
}
async function ntPosterPng(n){
  const im=await ntImgs(n); await ntLoad(NT_H2C);
  const box=document.createElement('div'); box.style.cssText='position:fixed;left:-2000px;top:0;width:400px;z-index:-1'; box.innerHTML=ntPoster(n,im); document.body.appendChild(box);
  await Promise.all([...box.querySelectorAll('img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r;})));
  try{ await document.fonts.ready; }catch(e){}
  const cv=await html2canvas(box.firstElementChild,{scale:2.7,backgroundColor:'#ffffff',useCORS:true,logging:false,ignoreElements:e=>/^(IMG|IFRAME|VIDEO|CANVAS)$/.test(e.tagName)&&!box.contains(e)});   // ไม่โหลดภาพอื่นในหน้า (ภาพย่อ Drive ทำ iPhone ค้าง) แต่ต้องเก็บ <style> ไว้
  box.remove();
  return await new Promise(r=>cv.toBlob(r,'image/png'));
}
const ntB64Blob=(u)=>{ const [h,b]=u.split(','), mime=(h.match(/data:([^;]+)/)||[])[1]||'image/jpeg', bin=atob(b), a=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) a[i]=bin.charCodeAt(i); return new Blob([a],{type:mime}); };
function ntFname(n,x){ return (n.type==='emg'?'ดับไฟฉุกเฉิน':'งดจ่ายไฟ')+' '+n.date+' '+String(n.area||'').replace(/[\\/:*?"<>|→]/g,'-').slice(0,40)+x; }
function ntText(n){ const c=ntCfg(), st=ntState(n), emg=n.type==='emg';
  const L=[(st==='done'?'✅ ไฟมาแล้ว '+ntHm(n.actualOn)+' น. — ':st==='cancel'?'❎ ยกเลิก — ':'')+(emg?'⚠️ ดับไฟฉุกเฉิน':'📢 ประกาศงดจ่ายไฟฟ้า')+' '+ntDateTh(n.date,true)+' เวลา '+ntHm(n.actualOff||n.startAt)+(n.endAt?'–'+(emg?'~':'')+ntHm(n.endAt):'')+' น.',
    '📍 '+ntArea(n)+(n.sub?' '+n.sub:''), n.reason?'🔧 '+n.reason:'', n.cust?'🏠 ผู้ใช้ไฟประมาณ '+n.cust+' ราย':'', (n.dev||n.cp)&&n.id?'🗺️ ดูแผนที่ไฟดับ (ซูมได้ · เช็กว่าบ้านอยู่ในพื้นที่ไหม): '+ntMapUrl(n):'', !emg&&n.doc?'📎 หนังสือประกาศ (ภาพที่ 2)':'',
    emg?'⚠️ อย่าเข้าใกล้สายไฟที่ขาด/ห้อย · เห็นจุดอันตรายแจ้ง '+c.phone:'ไฟมาเร็วกว่ากำหนดจะจ่ายไฟทันที · สอบถาม '+c.phone, c.unit+' ขออภัยในความไม่สะดวก 🙏'];
  return L.filter(Boolean).join('\n'); }
async function ntFiles(n,all){ const files=[new File([await ntPosterPng(n)],ntFname(n,'.png'),{type:'image/png'})];
  if((n.dev||n.cp)&&(all||!(S.ntBigOff||{})[n.id])){ try{ const bl=await ntTimeout(ntBigMapPng(n,LS.get('ntBigSat')===1),30e3,'แผนที่ใหญ่นานเกินไป'); files.push(new File([bl],ntFname(n,' (แผนที่).jpg'),{type:'image/jpeg'})); }catch(e){ toast('ทำภาพแผนที่ใหญ่ไม่สำเร็จ — ส่งโปสเตอร์ไปก่อน'); } }
  if(n.type!=='emg'&&n.doc&&n.doc.fileId){ try{ const u=await ntFile(n.doc.fileId), bl=ntB64Blob(u); files.push(new File([bl],ntFname(n,' (หนังสือ)'+(bl.type==='application/pdf'?'.pdf':'.jpg')),{type:bl.type})); }catch(e){ toast('ดึงหนังสือประกาศไม่สำเร็จ — ส่งเฉพาะโปสเตอร์'); } }
  const P=ntPhSel(n,all); let bad=0;
  for(let i=0;i<P.length;i++){ try{ const bl=ntB64Blob(await ntFile(P[i].fileId,true)); files.push(new File([bl],ntFname(n,' ภาพ '+(i+1)+'.jpg'),{type:bl.type})); }catch(e){ bad++; } }
  if(bad) toast('ดึงภาพประกอบไม่สำเร็จ '+bad+' ภาพ');
  return files; }
function ntDl(f){ const a=document.createElement('a'); a.href=URL.createObjectURL(f); a.download=f.name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},2000); }
const ntTimeout=(p,ms,m)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(new Error(m)),ms))]);
/* iPhone: ถ้าเตรียมไฟล์นานเกิน ระบบจะไม่ยอมเปิดหน้าแชร์ → เตรียมไว้ก่อน แล้วให้แตะอีกครั้ง (แชร์ทันที) */
async function ntShare(n,b){ const sk=n.id+'|'+(n.tl||[]).length+'|'+ntPhSel(n).map(p=>p.fileId).join(',')+'|'+!!(S.ntBigOff||{})[n.id]+LS.get('ntBigSat'), P=S.ntPrep;
  const send=async(files,text)=>{ if(navigator.canShare&&navigator.canShare({files})){ try{ await navigator.share({files,text}); }catch(e){ if(e.name==='NotAllowedError') return false; if(e.name!=='AbortError') throw e; } }
    else { files.forEach(ntDl); try{ await navigator.clipboard.writeText(text); toast('ดาวน์โหลด '+files.length+' ไฟล์ · คัดลอกข้อความแล้ว'); }catch(e){ toast('ดาวน์โหลด '+files.length+' ไฟล์แล้ว'); } } return true; };
  if(P&&P.k===sk&&Date.now()-P.t<5*60e3){ S.ntPrep=null; b.innerHTML=ntShareLbl(n); try{ await send(P.files,P.text); }catch(e){ alert(e.message); } return; }
  b.disabled=true; b.innerHTML='<span class="spin"></span>กำลังเตรียม…';
  try{ const files=await ntTimeout(ntFiles(n),45e3,'เตรียมภาพนานเกินไป — ลองกดใหม่อีกครั้ง (หรือเอาติ๊กภาพประกอบออกบางภาพ)'), text=ntText(n);
    const act=navigator.userActivation?navigator.userActivation.isActive:true;
    if(!act||!(await send(files,text))){ S.ntPrep={k:sk,files,text,t:Date.now()}; b.disabled=false; b.innerHTML='📤 พร้อมแล้ว — แตะอีกครั้งเพื่อแชร์'; return; }
  }catch(e){ alert(e.message); } b.disabled=false; b.innerHTML=ntShareLbl(n); }
async function ntPdf(n,b){ const t=b.innerHTML; b.disabled=true; b.innerHTML='<span class="spin"></span>กำลังทำ PDF…';
  try{ const files=await ntFiles(n,true); await ntLoad(NT_PDF); const {jsPDF}=window.jspdf, pdf=new jsPDF({unit:'mm',format:'a4'});
    const add=async(f,first)=>{ const u=await new Promise(r=>{const fr=new FileReader(); fr.onload=()=>r(fr.result); fr.readAsDataURL(f);}); const im=await new Promise(r=>{const i=new Image(); i.onload=()=>r(i); i.src=u;});
      if(!first) pdf.addPage(); const W=210,H=297,m=8, s=Math.min((W-2*m)/im.width,(H-2*m)/im.height); pdf.addImage(u,f.type==='image/png'?'PNG':'JPEG',(W-im.width*s)/2,(H-im.height*s)/2,im.width*s,im.height*s); };
    await add(files[0],true); const extra=[];
    for(const f of files.slice(1)){ if(f.type==='application/pdf') extra.push(f); else await add(f,false); }
    ntDl(new File([pdf.output('blob')],ntFname(n,'.pdf'),{type:'application/pdf'})); extra.forEach(ntDl);
    if(extra.length) toast('หนังสือเป็นไฟล์ PDF อยู่แล้ว — ดาวน์โหลดแยกให้อีกไฟล์');
  }catch(e){ alert(e.message); } b.disabled=false; b.innerHTML=t; }
/* ---------- ภาพประกอบ (ไม่จำกัดจำนวน · ส่งขึ้นทีละภาพ · แสดงผ่านภาพย่อของ Drive) ---------- */
const ntPh=n=>Array.isArray(n&&n.photos)?n.photos:[];
const ntThumb=(id,w)=>'https://drive.google.com/thumbnail?id='+encodeURIComponent(id)+'&sz=w'+(w||400);
function ntImgFix(img){ img.onerror=null; ntFile(img.dataset.fid,true).then(u=>{ img.src=u; }).catch(()=>{ img.alt='โหลดภาพไม่ได้'; }); }
function ntPhSel(n,all){ const ex=(S.ntPhEx||{})[n.id]||[]; return ntPh(n).filter(p=>all||ex.indexOf(p.fileId)<0); }
/* อัปโหลดเบื้องหลังทีละภาพ — ปิดหน้าไปก็ยังส่งต่อ (ตราบที่แอปยังเปิด) */
async function ntPhotoQueue(id,files){ const a=ntAuth(); if(!a||!files.length) return; S.ntUp=S.ntUp||{}; const U=S.ntUp[id]=S.ntUp[id]&&S.ntUp[id].left?S.ntUp[id]:{i:0,n:0,fail:0,left:0};
  U.n+=files.length; U.left+=files.length; ntPhPaint(id);
  for(const f of files){ try{ const x=await ntReadFile(f,1600,.8); const j=await apiPost(Object.assign({action:'noticePhoto',id,a:'add',base64:x.base64,mime:x.mime},a));
      const ph=ntPh(j.notice).slice(-1)[0]; if(ph) (S.ntFiles=S.ntFiles||{})[ph.fileId]=x.url; ntPutNotice(j.notice);
    }catch(e){ U.fail++; U.err=e.message; } U.i++; U.left--; ntPhPaint(id); }
  if(!U.left){ toast(U.fail?'แนบภาพไม่สำเร็จ '+U.fail+' ภาพ — '+(U.err||''):'แนบภาพประกอบครบ '+U.n+' ภาพแล้ว'); delete S.ntUp[id]; ntPhPaint(id); } }
function ntPutNotice(nn){ if(!nn) return; S.nts=(S.nts||[]).map(x=>x.id===nn.id?nn:x); try{ LS.set('nts',S.nts); }catch(e){} }
function ntBigHtml(n){ if(!(n.dev||n.cp)) return ''; const off=(S.ntBigOff||{})[n.id], sat=LS.get('ntBigSat')===1;
  return `<div class="nt-ph"><div class="lb" style="margin-top:0">🗺️ แผนที่ใหญ่ <i>ส่งเป็นภาพที่ 2 ต่อจากโปสเตอร์</i></div>
    <label class="nt-chk"><input type="checkbox" id="ntBigOn" ${off?'':'checked'}>ส่งภาพแผนที่ใหญ่ด้วย</label>
    <div class="chips" style="margin-top:6px"><button type="button" class="ch ${sat?'':'on'}" data-bg="0">🗺️ แผนที่ถนน</button><button type="button" class="ch ${sat?'on':''}" data-bg="1">🛰️ ดาวเทียม</button><button type="button" class="ch" id="ntBigPv">👁 ดูตัวอย่าง</button><a class="ch" href="${esc(ntMapUrl(n))}" target="_blank" rel="noopener">🔗 หน้าแผนที่ (ลิงก์)</a></div><div id="ntBigImg"></div></div>`; }
function ntPhHtml(n,can){ const P=ntPh(n), U=(S.ntUp||{})[n.id], add=can&&n.type==='emg'; if(!P.length&&!add&&!U) return '';
  const ex=(S.ntPhEx||{})[n.id]||[], last=P[P.length-1];
  return `<div class="nt-ph"><div class="lb" style="margin-top:0">📷 ภาพประกอบ ${P.length?P.length+' ภาพ <i>แตะเพื่อดูเต็มจอ</i>':'<i>ยังไม่มี · แนบได้ไม่จำกัด</i>'}</div>
    <div class="nt-phg">${P.map((p,i)=>`<button type="button" class="nt-th" data-phv="${i}"><img src="${ntThumb(p.fileId)}" data-fid="${esc(p.fileId)}" onerror="ntImgFix(this)" alt="ภาพ ${i+1}"><span class="n">${i+1}</span></button>`).join('')}
    ${U&&U.left?Array.from({length:U.left},()=>'<div class="nt-th up"><span class="spin"></span></div>').join(''):''}
    ${add?'<label class="nt-add">＋<span>ถ่ายรูป /<br>เลือกหลายรูป</span><input type="file" accept="image/*" multiple hidden data-phadd="1"></label>':''}</div>
    ${U&&U.left?`<div class="nt-prog"><i style="width:${Math.round(100*U.i/U.n)}%"></i></div><div class="muted" style="font-size:12px">กำลังอัปโหลดภาพ ${U.i+1}/${U.n} … ใช้งานหน้าอื่นต่อได้ ภาพจะตามไปเอง</div>`:''}
    ${last?`<div class="muted" style="font-size:12px;margin-top:4px">ล่าสุด: ภาพที่ ${P.length} โดย ${esc(last.by||'-')} · ${esc(String(last.at).slice(11))} น.${add?' — เพิ่มได้ระหว่างแก้ไฟ เช่น ภาพหลังซ่อมเสร็จ':''}</div>`:''}
    ${P.length?`<div class="lb">เลือกภาพที่จะแชร์ลงกลุ่ม</div><div class="nt-chk"><span class="bx on">✓</span>โปสเตอร์ประกาศ <span class="ntp o">ภาพหลัก</span></div>
      ${P.map((p,i)=>`<label class="nt-chk"><input type="checkbox" data-phs="${esc(p.fileId)}" ${ex.indexOf(p.fileId)<0?'checked':''}><img src="${ntThumb(p.fileId,120)}" data-fid="${esc(p.fileId)}" onerror="ntImgFix(this)" alt="">ภาพ ${i+1} <small>${esc(p.by||'')}</small></label>`).join('')}`:''}</div>`; }
function ntShareLbl(n){ const k=ntPhSel(n).length, d=n.type!=='emg'&&n.doc, m=(n.dev||n.cp)&&!(S.ntBigOff||{})[n.id]; return '📤 แชร์ โปสเตอร์'+(m?' + แผนที่':'')+(d?' + หนังสือ':'')+(k?' + ภาพประกอบ '+k+' ภาพ':''); }
function ntPhPaint(id){ const box=$('ntPhBox'); if(!box||box.dataset.id!==id) return; const n=(S.nts||[]).find(x=>x.id===id); if(!n) return; box.innerHTML=ntPhHtml(n,!!ntAuth()); ntPhBind(n); const b=$('ntShare'); if(b&&!b.disabled) b.innerHTML=ntShareLbl(n); }
function ntPhBind(n){ const box=$('ntPhBox'); if(!box) return;
  box.querySelectorAll('[data-phv]').forEach(b=>b.onclick=()=>ntViewer(n.id,+b.dataset.phv));
  box.querySelectorAll('[data-phadd]').forEach(i=>i.onchange=()=>{ const F=[...i.files]; i.value=''; ntPhotoQueue(n.id,F); });
  box.querySelectorAll('[data-phs]').forEach(c=>c.onchange=()=>{ S.ntPhEx=S.ntPhEx||{}; const L=S.ntPhEx[n.id]=(S.ntPhEx[n.id]||[]).filter(x=>x!==c.dataset.phs); if(!c.checked) L.push(c.dataset.phs); const b=$('ntShare'); if(b) b.innerHTML=ntShareLbl(n); }); }
/* ดูภาพเต็มจอ: ปัดซ้าย-ขวา · ลบได้ (คนที่แนบ/ผู้อนุมัติ) */
function ntViewer(id,i){ const n=(S.nts||[]).find(x=>x.id===id); const P=ntPh(n); if(!P.length) return; i=Math.max(0,Math.min(P.length-1,i));
  let v=$('ntVw'); if(!v){ v=document.createElement('div'); v.id='ntVw'; v.className='nt-vw'; document.body.appendChild(v); }
  const p=P[i], can=!!ntAuth();
  v.innerHTML=`<div class="hd"><button type="button" id="vwX">✕</button><b>ภาพ ${i+1} / ${P.length}</b><span>${can?'<button type="button" id="vwDel" title="ลบภาพ">🗑</button>':''}</span></div>
    <div class="im"><img src="${ntThumb(p.fileId,1600)}" data-fid="${esc(p.fileId)}" onerror="ntImgFix(this)" alt="">${i>0?'<button type="button" class="ar l" id="vwP">‹</button>':''}${i<P.length-1?'<button type="button" class="ar r" id="vwN">›</button>':''}</div>
    <div class="dots">${P.length<=20?P.map((x,j)=>`<i class="${j===i?'on':''}"></i>`).join(''):''}</div>
    <div class="ft">📷 ${esc(p.by||'-')} · ${esc(ntDateTh?ntDateTh(String(p.at).slice(0,10),false):String(p.at).slice(0,10))} ${esc(String(p.at).slice(11))} น.${P.length>1?'<br>ปัดซ้าย-ขวาเพื่อดูภาพถัดไป':''}</div>`;
  const go=j=>ntViewer(id,j); $('vwX').onclick=()=>v.remove(); if($('vwP')) $('vwP').onclick=()=>go(i-1); if($('vwN')) $('vwN').onclick=()=>go(i+1);
  let x0=null; v.ontouchstart=e=>{ x0=e.touches[0].clientX; }; v.ontouchend=e=>{ if(x0==null) return; const dx=e.changedTouches[0].clientX-x0; x0=null; if(dx>50&&i>0) go(i-1); else if(dx<-50&&i<P.length-1) go(i+1); };
  v.onkeydown=null; document.onkeydown=e=>{ if(!$('ntVw')) { document.onkeydown=null; return; } if(e.key==='Escape') v.remove(); if(e.key==='ArrowLeft'&&i>0) go(i-1); if(e.key==='ArrowRight'&&i<P.length-1) go(i+1); };
  if($('vwDel')) $('vwDel').onclick=async()=>{ if(!confirm('ลบภาพที่ '+(i+1)+' ออกจากประกาศ?\n(ไฟล์ยังเก็บไว้ในระบบ กู้คืนได้)')) return;
    try{ const j=await apiPost(Object.assign({action:'noticePhoto',id,a:'del',fileId:p.fileId},ntAuth())); ntPutNotice(j.notice); toast('ลบภาพแล้ว'); const L=ntPh(j.notice); if(L.length) ntViewer(id,Math.min(i,L.length-1)); else v.remove(); ntPhPaint(id); const b=$('ntShare'); if(b) b.innerHTML=ntShareLbl(j.notice); }catch(e){ alert(e.message); } };
}
/* ---------- แถบในหน้าเวรรายวัน ---------- */
function renderNtBanner(){
  const el=$('dNt'); if(!el) return; const L=(S.nts||LS.get('nts')||[]);
  const td=ntNow().slice(0,10), lim=new Date(Date.parse(td+'T00:00:00Z')+7*864e5).toISOString().slice(0,10);
  const act=L.filter(n=>{ const s=ntState(n); return s==='live'||s==='due'||((s==='plan')&&n.date>=td&&n.date<=lim); }).sort((a,b)=>String(a.startAt).localeCompare(String(b.startAt)));
  if(!act.length){ el.classList.add('hide'); el.innerHTML=''; return; }
  const em=act.find(n=>n.type==='emg'&&ntState(n)==='live'), today=act.filter(n=>n.date===td);
  const c=ntCfg(), sp=c.speaker==='custom'?NT_ART.heart:(NT_ART[c.speaker]||NT_ART.heart);
  el.classList.remove('hide');
  if(em){ const mins=Math.max(0,Math.round((Date.now()-ntT(em.actualOff||em.startAt))/6e4));
    el.className='ntb em'; el.innerHTML=`<span class="ntb-ic">⚠️</span><div><b>ดับไฟฉุกเฉิน · กำลังดับ ${mins>=60?Math.floor(mins/60)+' ชม. ':''}${mins%60} นาที</b><small>${esc(em.area)}${em.cust?' · ~'+em.cust+' ราย':''}${em.endAt?' · คาดว่าไฟมา ~'+ntHm(em.endAt):''}</small></div><span class="ntb-go">อัปเดต ›</span>`;
    el.onclick=()=>ntDetail(em.id); return; }
  el.className='ntb'+(today.length?' td':''); el.innerHTML=`<img src="${sp}" alt=""><div><b>📢 งดจ่ายไฟ ${act.length} แผน${today.length?' · วันนี้':''}</b>${act.slice(0,2).map(n=>`<small>${n.date===td?'วันนี้':esc(ntDateTh(n.date,false))} ${ntHm(n.startAt)}–${ntHm(n.endAt)} · ${esc(ntArea(n))}</small>`).join('')}</div><span class="ntb-go">ดูทั้งหมด ›</span>`;
  el.onclick=()=>ntPage();
}
async function ntBannerRefresh(){ await loadNotices(); renderNtBanner(); if(S.ntOpen){ const id=S.ntOpen; S.ntOpen=null; ntDetail(id); } }
/* ---------- หน้าประกาศ (แผ่นเต็มจอ) ---------- */
function ntSheet(title,html,onBack){
  let ov=$('ntOv'); if(!ov){ ov=document.createElement('div'); ov.id='ntOv'; ov.className='ntov'; document.body.appendChild(ov); }
  const same=ov.dataset.t===title, y=ov.scrollTop, by=(ov.querySelector('.nt-bd')||{}).scrollTop||0; ov.dataset.t=title;
  ov.innerHTML=`<div class="nt-hd"><button type="button" class="lnk" id="ntBack">${onBack?'‹ กลับ':'✕ ปิด'}</button><b>${title}</b><span></span></div><div class="nt-bd ofm">${html}</div>`;
  $('ntBack').onclick=()=>{ if(onBack) onBack(); else { ov.remove(); renderNtBanner(); } };
  // วาดหน้าเดิมซ้ำ (กดตัวเลือก) → อยู่ตำแหน่งเดิม ไม่เด้งขึ้นบน
  ov.scrollTop=same?y:0; const bd=ov.querySelector('.nt-bd'); if(bd) bd.scrollTop=same?by:0; return ov; }
const NT_FL=[['all','ทั้งหมด'],['draft','📝 ร่าง'],['pub','📢 ประกาศแล้ว'],['past','ผ่านไปแล้ว'],['cancel','ยกเลิก'],['trash','🗑 ถังขยะ']];
function ntGroup(n){ const s=ntState(n); return s==='draft'?'draft':s==='cancel'?'cancel':s==='done'?'past':'pub'; }
async function ntPage(){
  const P=S.ntPg=S.ntPg||{f:'all',ty:'all',q:''};
  const draw=()=>{ const all=S.nts||[], td=ntNow().slice(0,10), can=!!ntAuth(), appr=!!((meInfo()||{}).appr||S.outPinAppr);
    const okTy=n=>P.ty==='all'||n.type===P.ty, okQ=n=>!P.q||(n.area+' '+(n.reason||'')+' '+(n.sub||'')+' '+(n.villages||[]).join(' ')).toLowerCase().includes(P.q.toLowerCase());
    const L=P.f==='trash'?(S.ntTrash||[]).filter(okTy).filter(okQ):all.filter(n=>okTy(n)&&okQ(n)&&(P.f==='all'||ntGroup(n)===P.f||(P.f==='pub'&&n.pend)));
    const up=L.filter(n=>{const s=ntState(n);return P.f!=='trash'&&s!=='done'&&s!=='cancel'&&(n.date>=td||s==='live'||s==='due');}), past=L.filter(n=>up.indexOf(n)<0).slice().reverse();
    const cnt=k=>all.filter(n=>okTy(n)&&(ntGroup(n)===k||(k==='pub'&&false))).length;
    const row=n=>{ const s=ntState(n), d=new Date(n.date+'T00:00:00Z'), dd=ntDaysTo(n.date);
      const pill=P.f==='trash'?`<span class="ntp x">🗑 ${esc(n.delBy||'')}</span>`:s==='draft'?'<span class="ntp dr">📝 ร่าง</span>':s==='live'?'<span class="ntp r">● กำลังดับ</span>':s==='due'?'<span class="ntp r">ถึงเวลาแล้ว</span>':s==='done'?'<span class="ntp g">✅ เสร็จ</span>':s==='cancel'?'<span class="ntp x">ยกเลิก</span>':s==='over'?'<span class="ntp o">ยังไม่ปิด</span>':`<span class="ntp o">${dd===0?'วันนี้':dd===1?'พรุ่งนี้':'อีก '+dd+' วัน'}</span>`;
      const sub=P.f==='trash'?'ลบ '+esc(String(n.delAt||'').slice(0,10))+(n.delWhy?' · "'+esc(n.delWhy)+'"':'')+' · เหลือ '+Math.max(0,30-Math.floor((Date.now()-Date.parse(n.delAt))/864e5))+' วัน'
        :`${esc(n.reason||'')}${n.cust?' · ~'+n.cust+' ราย':''}${n.type==='plan'&&!n.doc&&s!=='cancel'&&s!=='draft'?' · <em class="ntw">📎 รอแนบหนังสือ</em>':''}${n.rev?' · ฉบับแก้ไข'+(n.rev>1?' '+n.rev:''):''}${n.fixN?' · แก้บันทึก '+n.fixN+' ครั้ง':''}`;
      return `<button type="button" class="nt-row ${n.type==='emg'?'em':''}" data-n="${esc(n.id)}"><span class="nt-dt">${d.getUTCDate()}<small>${NT_MS[d.getUTCMonth()]}</small></span><span class="nt-mid"><b>${n.type==='emg'?'⚠️ ':''}${ntHm(n.actualOff||n.startAt)}–${n.endAt?ntHm(n.endAt):'?'} · ${esc(ntArea(n))}</b><small>${sub}</small>${n.pend&&P.f!=='trash'?'<em class="nt-pendp">✏️ ขอแก้ไข · รออนุมัติ</em>':''}</span>${pill}</button>`; };
    ntSheet('📢 ประกาศงดจ่ายไฟ',`${can?'<button type="button" class="btn" id="ntNew" style="width:100%">＋ สร้างประกาศ</button>':'<div class="note">ล็อกอินศูนย์รวมงาน (หรือเปิดจากลิงก์ LINE ของเวร) เพื่อสร้าง/อัปเดตประกาศ</div>'}
      <div class="chips nt-fl">${NT_FL.filter(x=>x[0]!=='trash'||can).map(([k,l])=>`<button type="button" class="ch ${P.f===k?'on':''}" data-fl="${k}">${l}${k!=='all'&&k!=='trash'&&cnt(k)?' '+cnt(k):''}</button>`).join('')}</div>
      <div class="chips nt-fl">${[['all','ทุกแบบ'],['plan','📅 ตามแผน'],['emg','⚠️ ฉุกเฉิน']].map(([k,l])=>`<button type="button" class="ch ${P.ty===k?'on':''}" data-ty="${k}">${l}</button>`).join('')}<input type="search" id="ntSq" value="${esc(P.q)}" placeholder="🔍 ค้นพื้นที่ / สาเหตุ" class="nt-sq"></div>
      ${P.f==='trash'?`<div class="nt-card"><h4>🗑 ถังขยะ <span class="muted" style="font-weight:400">· กู้คืนได้ภายใน 30 วัน (หัวหน้า/ผู้ช่วย)</span></h4>${S.ntTrash?past.map(row).join('')||'<div class="muted">ถังขยะว่าง</div>':'<div class="muted">กำลังโหลด…</div>'}</div>`
      :`${P.f==='all'||P.f==='pub'||P.f==='draft'?`<div class="nt-card"><h4>กำลังจะถึง / กำลังดับ</h4>${up.map(row).join('')||'<div class="muted">ไม่มี</div>'}</div>`:''}
      ${P.f!=='draft'&&P.f!=='pub'||past.length?`<div class="nt-card"><h4>ผ่านมาแล้ว</h4>${past.slice(0,P.f==='all'?20:60).map(row).join('')||'<div class="muted">—</div>'}</div>`:''}`}
      ${appr?'<button type="button" class="btn ghost" id="ntCfgB" style="width:100%;margin-top:8px">⚙️ ตั้งค่าประกาศของหน่วยงาน</button>':''}`);
    document.querySelectorAll('#ntOv [data-n]').forEach(b=>b.onclick=()=>P.f==='trash'?ntTrashItem(b.dataset.n):ntDetail(b.dataset.n));
    document.querySelectorAll('#ntOv [data-fl]').forEach(b=>b.onclick=async()=>{ P.f=b.dataset.fl; draw(); if(P.f==='trash'){ try{ const j=await apiPost(Object.assign({action:'noticeTrash'},ntAuth())); S.ntTrash=j.notices||[]; }catch(e){ S.ntTrash=[]; toast(e.message); } if(P.f==='trash') draw(); } });
    document.querySelectorAll('#ntOv [data-ty]').forEach(b=>b.onclick=()=>{ P.ty=b.dataset.ty; draw(); });
    if($('ntSq')) $('ntSq').oninput=e=>{ P.q=e.target.value; clearTimeout(S.ntSqT); S.ntSqT=setTimeout(()=>{ draw(); const i=$('ntSq'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } },350); };
    if($('ntNew')) $('ntNew').onclick=()=>ntForm(null);
    if($('ntCfgB')) $('ntCfgB').onclick=()=>ntSettings(); };
  draw(); await loadNotices(true); if($('ntOv')&&!$('ntF')&&!$('ntDet')) draw();
}
function ntTrashItem(id){ const n=(S.ntTrash||[]).find(x=>x.id===id); if(!n) return;
  ntSheet('🗑 ประกาศในถังขยะ',`<div id="ntDet"><div class="nt-prev"><div class="nt-scale" id="ntTPrev"><div class="muted">กำลังสร้างภาพ…</div></div></div>
    <div class="oiss" style="margin-top:8px">ลบโดย ${esc(n.delBy||'-')} · ${esc(String(n.delAt||'').slice(0,16).replace('T',' '))}${n.delWhy?'<br>เหตุผล: '+esc(n.delWhy):''}</div><div id="ntMsg"></div>
    ${ntIsAppr()?'<button type="button" class="btn" id="ntRes" style="width:100%;margin-top:8px">♻ กู้คืนประกาศนี้</button>':'<div class="muted" style="margin-top:8px">กู้คืนได้เฉพาะหัวหน้า/ผู้ช่วยหัวหน้าแผนก</div>'}</div>`,()=>ntPage());
  ntImgs(n).then(im=>{ const p=$('ntTPrev'); if(p) p.innerHTML=ntPoster(n,im); });
  if($('ntRes')) $('ntRes').onclick=async()=>{ $('ntRes').disabled=true; try{ await apiPost(Object.assign({action:'noticeAct',id:n.id,a:'restore'},ntAuth())); S.ntTrash=(S.ntTrash||[]).filter(x=>x.id!==id); await loadNotices(true); toast('กู้คืนแล้ว'); ntDetail(id); }catch(e){ $('ntRes').disabled=false; msg('ntMsg',e.message,'err'); } };
}
const NT_FLD={date:'วันที่',start:'เวลาเริ่ม',end:'เวลาสิ้นสุด',estMin:'คาดว่าใช้ (นาที)',reason:'สาเหตุ',reasonKey:'ประเภทสาเหตุ',feeder:'ฟีดเดอร์',dev:'จุดเริ่มดับ',stops:'จุดที่ยังมีไฟ',more:'ช่วงเพิ่มเติม',cust:'ผู้ใช้ไฟ (ราย)',area:'พื้นที่',sub:'ต./อ./จ.',villages:'หมู่บ้าน',speech:'คำพูดบนโปสเตอร์',note:'หมายเหตุ',slogan:'คำขวัญ',endAt:'เวลาไฟมา'};
function ntFv(k,v){ if(v==null||v==='') return '—'; if(k==='dev') return v.id||'—'; if(k==='stops'||k==='more') return (v||[]).map(x=>x.id).join(', ')||'—'; if(k==='villages') return (v||[]).join(', ')||'—'; if(k==='date') return ntDateTh(v); if(k==='endAt') return ntHm(v); return String(v); }
function ntPendHtml(n){ const p=n.pend; if(!p) return ''; const f=p.f||{}, ks=Object.keys(f).filter(k=>k!=='startAt'&&!(k==='endAt'&&('end' in f||'estMin' in f)));
  const me=meShort&&meShort(), mine=p.by===me, ap=ntIsAppr();
  return `<div class="nt-pend"><div class="nt-pendh">✏️ <b>ขอแก้ไขประกาศ — รออนุมัติ</b><span class="muted">โดย ${esc(p.by)} · ${esc(String(p.at).slice(8,10)+'/'+String(p.at).slice(5,7)+' '+String(p.at).slice(11))}</span></div>
    <div class="nt-pendw">เหตุผล: ${esc(p.why)}</div>
    <table class="nt-diff">${ks.map(k=>`<tr><td>${esc(NT_FLD[k]||k)}</td><td><s>${esc(ntFv(k,n[k]))}</s></td><td>→ <b>${esc(ntFv(k,f[k]))}</b></td></tr>`).join('')}</table>
    <div class="nt-pendb"><button type="button" class="btn ghost sm" id="ntPv">🖼 ดูภาพฉบับแก้ไข</button>${ap?'<button type="button" class="btn sm" id="ntPOk">✅ อนุมัติการแก้ไข</button><button type="button" class="btn ghost sm red" id="ntPNo">ไม่อนุมัติ</button>':mine?'<button type="button" class="btn ghost sm" id="ntPNo">ยกเลิกคำขอแก้</button>':'<span class="muted">รอหัวหน้า/ผู้ช่วยหัวหน้าแผนก</span>'}</div>
    <div class="muted" style="font-size:12px;margin-top:4px">ระหว่างรออนุมัติ ประกาศเดิมยังใช้อยู่ (แชร์/เริ่มดับ/ขยายเวลาได้ตามปกติ)</div></div>`; }
function ntFix(n){ const done=n.status==='done', a=ntAuth();
  ntSheet('✏️ แก้บันทึก (งานจบแล้ว)',`<div id="ntF"><div class="nt-info">ℹ️ งานนี้${done?'จบแล้ว':'ยกเลิกแล้ว'} — แก้เพื่อให้<b>บันทึกถูกต้อง</b> (รายงาน/สถิติ) · ไม่สร้างภาพประกาศใหม่</div>
    ${done?`<div class="grid2"><label class="tf">ดับจริง<input type="datetime-local" id="fxOff" value="${esc(n.actualOff||n.startAt||'')}"></label><label class="tf">ไฟมาจริง<input type="datetime-local" id="fxOn" value="${esc(n.actualOn||'')}"></label></div>`:''}
    <label class="tf" style="margin-top:6px">ผู้ใช้ไฟที่ได้รับผลกระทบ (ราย)<input type="number" id="fxC" min="0" value="${n.cust==null?'':n.cust}"></label>
    <label class="tf" style="margin-top:6px">สาเหตุ<input type="text" id="fxR" value="${esc(n.reason||'')}"></label>
    <label class="tf" style="margin-top:6px">หมายเหตุ (ภายใน)<input type="text" id="fxM" value="${esc(n.memo||'')}" placeholder="เช่น เปลี่ยนลูกถ้วย 3 ชุด"></label>
    ${n.outId?`<div class="muted" style="margin-top:6px;font-size:12.5px">⚡ ผูกกับรายการไฟดับ ${esc(n.outId)} — ถ้าแก้เวลา ให้แก้ในรายงานเวรให้ตรงกันด้วย</div>`:''}
    <label class="tf nt-why" style="margin-top:8px">เหตุผลที่แก้ *<input type="text" id="fxW" placeholder="เช่น ลงเวลาไฟมาผิด"></label>
    <div id="ntFMsg"></div><button type="button" class="btn" id="fxSave" style="width:100%;margin-top:10px">💾 บันทึก</button></div>`,()=>ntDetail(n.id));
  $('fxSave').onclick=async()=>{ const why=$('fxW').value.trim(); if(!why){ msg('ntFMsg','ใส่เหตุผลที่แก้','err'); return; }
    const body={action:'noticeAct',id:n.id,a:'fix',why,cust:$('fxC').value,reason:$('fxR').value,memo:$('fxM').value}; if(done){ body.actualOff=$('fxOff').value; body.actualOn=$('fxOn').value; }
    $('fxSave').disabled=true; try{ await apiPost(Object.assign(body,a)); await loadNotices(true); toast('แก้บันทึกแล้ว'); ntDetail(n.id); }catch(e){ $('fxSave').disabled=false; msg('ntFMsg',e.message,'err'); } };
}
async function ntDetail(id){
  await loadNotices(); const n=(S.nts||[]).find(x=>x.id===id); if(!n){ toast('ไม่พบประกาศ'); return ntPage(); }
  const s=ntState(n), can=!!ntAuth(), emg=n.type==='emg';
  const acts=!can?'':s==='draft'?(ntIsAppr()?`<button type="button" class="btn" data-a="publish" style="grid-column:1/-1">📢 ยืนยันประกาศจริง</button>`:`<div class="oiss" style="grid-column:1/-1">📝 ร่าง — รอหัวหน้า/ผู้ช่วยหัวหน้าแผนกกดยืนยันประกาศ</div>`):s==='plan'||s==='due'||s==='over'?`<button type="button" class="btn" data-a="start">⚡ เริ่มดับแล้ว</button><button type="button" class="btn ok" data-a="done">✅ ไฟมาแล้ว</button><button type="button" class="btn ghost" data-a="move">⚠️ เลื่อนวัน</button><button type="button" class="btn ghost red" data-a="cancel">ยกเลิก</button>`
    :s==='live'?`<button type="button" class="btn ok" data-a="done">✅ ไฟมาแล้ว</button><button type="button" class="btn ghost" data-a="extend">⏱ ขยายเวลา</button>`
    :s==='done'?(n.outId?`<div class="oiss g" style="grid-column:1/-1">⚡ ลงรายการไฟดับแล้ว (${esc(n.outId)})</div>`:`<button type="button" class="btn" data-a="out" style="grid-column:1/-1">⚡ ลงรายการไฟดับในรายงานเวร</button>`)+`<button type="button" class="btn ghost" data-a="reopen">↺ เปิดใหม่</button>`
    :`<button type="button" class="btn ghost" data-a="reopen">↺ เปิดใหม่</button>`;
  ntSheet(emg?'⚠️ ดับไฟฉุกเฉิน':'📢 ประกาศงดจ่ายไฟ',`<div id="ntDet">
    <div class="nt-prev" id="ntPrev"><div class="muted">กำลังสร้างโปสเตอร์…</div></div>
    ${!emg?`<div class="nt-doc">${n.doc?`<span>📎 <b>หนังสือประกาศ</b> แนบแล้ว · ส่งเป็นภาพที่ 2</span>${can?'<button type="button" class="lnk" id="ntDocX">เปลี่ยน</button>':''}`:`<span class="ntw">📎 ยังไม่ได้แนบหนังสือประกาศ (ลงนามแล้ว)</span>${can?'<label class="btn sm">แนบไฟล์<input type="file" id="ntDocF" accept="image/*,application/pdf" hidden></label>':''}`}<div id="ntDocM"></div></div>`:''}
    <div id="ntBigBox">${ntBigHtml(n)}</div>
    <div id="ntPhBox" data-id="${esc(n.id)}">${ntPhHtml(n,can)}</div>
    ${s==='draft'?`<div class="nt-drb"><span>📝 <b>ร่าง</b> · ยังไม่ประกาศ แชร์ออกไม่ได้</span><button type="button" class="btn ghost" id="ntDrImg">⬇️ ภาพร่าง (มีลายน้ำ)</button></div>`:''}
    <div class="nt-sh" ${s==='draft'?'style="display:none"':''}><button type="button" class="btn line" id="ntShare">${ntShareLbl(n)}</button><button type="button" class="btn ghost" id="ntPdfB">📄 PDF</button><button type="button" class="btn ghost" id="ntCopy">💬 คัดลอกข้อความ</button></div>
    ${ntPendHtml(n)}
    ${acts?`<div class="nt-acts">${acts}</div>`:''}<div id="ntMsg"></div>
    ${can&&s==='draft'?'<button type="button" class="lnk" id="ntEdit" style="margin-top:8px">✏️ แก้ไขร่าง</button>':''}${can&&s!=='draft'?`<div class="nt-lock">${s==='done'||s==='cancel'?(ntIsAppr()?'<button type="button" class="lnk" id="ntFixB">✏️ แก้บันทึก</button>':'🔒 งานจบแล้ว · แก้บันทึกได้เฉพาะหัวหน้า/ผู้ช่วย'):`<button type="button" class="lnk" id="ntEdit">✏️ ${n.pend?'แก้คำขอแก้ไข':'แก้ไขประกาศ'}</button> <span class="muted">· ต้องให้หัวหน้า/ผู้ช่วยอนุมัติใหม่</span>`} <button type="button" class="lnk" id="ntCopyNew">📋 คัดลอกเป็นร่างใหม่</button></div>`:''}
    <div class="nt-tl"><b>ไทม์ไลน์</b>${(n.tl||[]).slice().reverse().map(e=>`<div>${esc(String(e.at).slice(8,10)+'/'+String(e.at).slice(5,7)+' '+String(e.at).slice(11))} · ${esc({new:'สร้างร่าง',edit:'แก้ไข',publish:'ยืนยันประกาศจริง',start:'เริ่มดับ',done:'ไฟมาแล้ว',extend:'ขยายเวลาถึง',move:'เลื่อนเป็น',cancel:'ยกเลิก',reopen:'เปิดใหม่',doc:'แนบหนังสือ',docDel:'ลบหนังสือ',photo:'แนบภาพประกอบ',photoDel:'ลบภาพประกอบ',link:'ลงรายการไฟดับ',revReq:'ขอแก้ไข',rev:'อนุมัติฉบับแก้ไข',unpend:'ทิ้งคำขอแก้ไข',fix:'แก้บันทึก',del:'ลบ',restore:'กู้คืนจากถังขยะ'}[e.act]||e.act)} ${esc(e.txt||'')} <span class="muted">(${esc(e.by||'')})</span></div>`).join('')}</div>
    ${can&&s!=='live'&&s!=='due'&&(s==='draft'||ntIsAppr())?`<button type="button" class="lnk" id="ntDel" style="color:#A23434;margin-top:10px">🗑 ลบประกาศนี้ <span class="muted">(ย้ายไปถังขยะ · กู้คืนได้ 30 วัน)</span></button>`:''}${can&&(s==='live'||s==='due')?'<div class="muted" style="margin-top:10px;font-size:12.5px">กำลังดับอยู่ — ลบไม่ได้จนกว่าจะกด "ไฟมาแล้ว" หรือยกเลิก</div>':''}</div>`,()=>ntPage());
  ntImgs(n).then(im=>{ const p=$('ntPrev'); if(p) p.innerHTML=`<div class="nt-scale">${ntPoster(n,im)}</div>`; });
  ntPhBind(n);
  if($('ntBigOn')) $('ntBigOn').onchange=e=>{ S.ntBigOff=S.ntBigOff||{}; S.ntBigOff[n.id]=!e.target.checked; const b=$('ntShare'); if(b&&!b.disabled) b.innerHTML=ntShareLbl(n); };
  document.querySelectorAll('#ntBigBox [data-bg]').forEach(b=>b.onclick=()=>{ LS.set('ntBigSat',+b.dataset.bg); document.querySelectorAll('#ntBigBox [data-bg]').forEach(x=>x.classList.toggle('on',x===b)); if($('ntBigImg').innerHTML) $('ntBigPv').onclick(); });
  if($('ntBigPv')) $('ntBigPv').onclick=async()=>{ const el=$('ntBigImg'); el.innerHTML='<div class="muted" style="margin-top:6px"><span class="spin"></span>กำลังทำแผนที่…</div>';
    try{ const bl=await ntBigMapPng((S.nts||[]).find(x=>x.id===n.id)||n,LS.get('ntBigSat')===1); el.innerHTML='<img src="'+URL.createObjectURL(bl)+'" style="width:100%;border-radius:10px;margin-top:8px" alt="แผนที่ใหญ่">'; }catch(e){ el.innerHTML='<div class="nt-warn">'+esc(e.message)+'</div>'; } };
  $('ntShare').onclick=e=>ntShare((S.nts||[]).find(x=>x.id===n.id)||n,e.currentTarget); $('ntPdfB').onclick=e=>ntPdf((S.nts||[]).find(x=>x.id===n.id)||n,e.currentTarget); $('ntPdfB').onclick=e=>ntPdf(n,e.currentTarget);
  $('ntCopy').onclick=async()=>{ try{ await navigator.clipboard.writeText(ntText(n)); toast('คัดลอกข้อความแล้ว'); }catch(e){ prompt('คัดลอกข้อความนี้',ntText(n)); } };
  if($('ntEdit')) $('ntEdit').onclick=()=>ntForm(n);
  if($('ntFixB')) $('ntFixB').onclick=()=>ntFix(n);
  if($('ntPv')) $('ntPv').onclick=async()=>{ const r=Object.assign(JSON.parse(JSON.stringify(n)),n.pend.f,{rev:(n.rev||0)+1}); delete r.pend; if(r.status==='plan') delete r.moved; const im=await ntImgs(r); const p=$('ntPrev'); if(p){ p.innerHTML=`<div style="display:flex;flex-direction:column;align-items:center;width:100%"><div class="nt-pvt" style="align-self:stretch">ภาพฉบับแก้ไข (ยังไม่อนุมัติ) <button type="button" class="lnk" id="ntPvX">ดูฉบับปัจจุบัน</button></div><div class="nt-scale">${ntPoster(r,im)}</div></div>`; p.scrollIntoView({block:'start'}); $('ntPvX').onclick=()=>ntDetail(n.id); } };
  const pAct=async(a,b,txt)=>{ b.disabled=true; try{ await apiPost(Object.assign({action:'noticeAct',id:n.id,a},ntAuth())); await loadNotices(true); toast(txt); ntDetail(n.id); }catch(e){ b.disabled=false; msg('ntMsg',e.message,'err'); } };
  if($('ntPOk')) $('ntPOk').onclick=e=>{ if(confirm('อนุมัติการแก้ไข?\nภาพประกาศจะเปลี่ยนเป็น "ฉบับแก้ไข" — อย่าลืมแชร์ภาพใหม่ในกลุ่ม')) pAct('publish',e.currentTarget,'อนุมัติแล้ว — แชร์ภาพฉบับแก้ไขได้เลย'); };
  if($('ntPNo')) $('ntPNo').onclick=e=>{ if(confirm(ntIsAppr()?'ไม่อนุมัติ และทิ้งคำขอแก้ไขนี้?':'ยกเลิกคำขอแก้ไข?')) pAct('unpend',e.currentTarget,'ทิ้งคำขอแก้ไขแล้ว'); };
  if($('ntCopyNew')) $('ntCopyNew').onclick=()=>{ const c=JSON.parse(JSON.stringify(n)); ['id','status','tl','draft','pubBy','pubAt','actualOff','actualOn','moved','outId','doc','created','createdBy','updated','by','al4'].forEach(k=>delete c[k]); c._copy=1; ntForm(c); };
  if($('ntDrImg')) $('ntDrImg').onclick=async e=>{ const b=e.currentTarget; b.disabled=true; try{ const bl=await ntPosterPng(n); const a=document.createElement('a'); a.href=URL.createObjectURL(bl); a.download='ร่างประกาศ-'+n.date+'.png'; a.click(); }catch(x){ toast('สร้างภาพไม่สำเร็จ'); } b.disabled=false; };
  if($('ntDel')) $('ntDel').onclick=async()=>{ let why='';
    if(s==='draft'){ if(!confirm('ลบร่างนี้? (ย้ายไปถังขยะ กู้คืนได้ 30 วัน)')) return; }
    else { why=prompt((s==='plan'||s==='over'?'ประกาศที่ส่งลูกค้าไปแล้ว ควรใช้ "ยกเลิก" มากกว่า\nลบ = ใช้กับประกาศที่ทำผิด/ซ้ำ\n\n':'')+'เหตุผลที่ลบ (จำเป็น)',''); if(why===null) return; why=why.trim(); if(!why){ alert('ใส่เหตุผลที่ลบ'); return; } }
    try{ await apiPost(Object.assign({action:'noticeAct',id:n.id,a:'del',why},ntAuth())); S.ntTrash=null; await loadNotices(true); toast('ย้ายไปถังขยะแล้ว'); ntPage(); }catch(e){ msg('ntMsg',e.message,'err'); } };
  const docUp=async f=>{ if(!f) return; msg('ntDocM','กำลังอัปโหลด…'); try{ const x=await ntReadFile(f); const j=await apiPost(Object.assign({action:'noticeDoc',id:n.id,base64:x.base64,mime:x.mime},ntAuth())); if(j.notice.doc) S.ntFiles=Object.assign(S.ntFiles||{},{[j.notice.doc.fileId]:x.url}); await loadNotices(true); toast('แนบหนังสือแล้ว'); ntDetail(n.id); }catch(e){ msg('ntDocM',e.message,'err'); } };
  if($('ntDocF')) $('ntDocF').onchange=e=>docUp(e.target.files[0]);
  if($('ntDocX')) $('ntDocX').onclick=()=>{ const i=document.createElement('input'); i.type='file'; i.accept='image/*,application/pdf'; i.onchange=()=>docUp(i.files[0]); i.click(); };
  document.querySelectorAll('#ntOv [data-a]').forEach(b=>b.onclick=async()=>{ const a=b.dataset.a, body={action:'noticeAct',id:n.id,a};
    if(a==='out') return ntToOutage(n);
    if(a==='done'||a==='start'){ const t=prompt(a==='done'?'เวลาไฟมา (24 ชม.) — เว้นว่าง = ตอนนี้':'เวลาเริ่มดับ (24 ชม.) — เว้นว่าง = ตอนนี้',''); if(t===null) return; if(t.trim()){ const h=hmNorm(t); if(!h){ alert('เวลาไม่ถูกต้อง'); return; } body.at=h; } }
    if(a==='extend'){ const t=prompt('คาดว่าไฟมากี่โมง (24 ชม.)',ntHm(n.endAt).replace('.',':')); if(!t) return; const h=hmNorm(t); if(!h){ alert('เวลาไม่ถูกต้อง'); return; } body.to=h; }
    if(a==='move'){ const dt=prompt('เลื่อนเป็นวันที่ (ปปปป-ดด-วว ค.ศ.)',n.date); if(!dt) return; const st=hmNorm(prompt('เวลาเริ่ม',n.start)||''), en=hmNorm(prompt('เวลาสิ้นสุด',n.end)||''); if(!st||!en){ alert('เวลาไม่ถูกต้อง'); return; } Object.assign(body,{date:dt.trim(),start:st,end:en}); }
    if(a==='publish'&&!confirm('ยืนยันประกาศจริง?\nหลังยืนยัน ถ้าจะแก้ต้องขออนุมัติใหม่ (เลื่อนวัน / ยกเลิก ได้)')) return;
    if(a==='cancel'){ const r=prompt('เหตุผลที่ยกเลิก (ไม่บังคับ)',''); if(r===null) return; body.note=r; }
    b.disabled=true; msg('ntMsg','กำลังบันทึก…');
    try{ await apiPost(Object.assign(body,ntAuth())); await loadNotices(true); toast({publish:'ประกาศจริงแล้ว — แชร์ได้',start:'บันทึกเริ่มดับแล้ว',done:'ไฟมาแล้ว ✓ — โปสเตอร์เปลี่ยนให้แล้ว',extend:'ขยายเวลาแล้ว',move:'เลื่อนวันแล้ว',cancel:'ยกเลิกแล้ว',reopen:'เปิดใหม่แล้ว'}[a]||'บันทึกแล้ว'); ntDetail(n.id); }
    catch(e){ b.disabled=false; msg('ntMsg',e.message,'err'); } });
}
function ntReadFile(f,mx,q){ return new Promise((ok,no)=>{ if(f.type==='application/pdf'){ if(f.size>6e6) return no(new Error('PDF ใหญ่เกิน 6 MB')); const fr=new FileReader(); fr.onload=()=>ok({base64:fr.result.split(',')[1],mime:'application/pdf',url:fr.result}); fr.onerror=no; fr.readAsDataURL(f); return; }
  const im=new Image(), u=URL.createObjectURL(f); im.onload=()=>{ const s=Math.min(1,(mx||2000)/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*s); c.height=Math.round(im.height*s);
    const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(u); const url=c.toDataURL('image/jpeg',q||.82); ok({base64:url.split(',')[1],mime:'image/jpeg',url}); }; im.onerror=()=>no(new Error('เปิดไฟล์ไม่ได้')); im.src=u; }); }
/* ---------- ลงรายการไฟดับจากประกาศ (ไฟมาแล้ว) ---------- */
async function ntToOutage(n){
  const off=n.actualOff||n.startAt, k=outKeyOfOff(off), m=k.slice(0,7);
  if(!S.boot.months.some(x=>x.month===m)){ alert('ยังไม่มีตารางเวรเดือนนี้'); return; }
  const mo=await loadMonth(m); const d=+k.slice(8,10), I=sheetInfo(m,mo.data,d,k.slice(-2));
  const ov=$('ntOv'); if(ov) ov.remove();
  S.dMonth=m; S.dDay=d; S.repOpen=k; if($('dMonth')) $('dMonth').value=m; await renderDaily();
  outForm(k,I,null,mo.data,{nt:n});
}
/* ใต้อุปกรณ์ที่ตัดไฟ (SLD): หม้อแปลง/มิเตอร์ทั้งหมด → จำนวนผู้ใช้ไฟ + หมู่บ้าน */
function ntBelow(id){
  const s=S.sld; if(!s||!s.dev.length) return null;
  if(!s.kids){ s.kids={}; s.byId={}; s.dev.forEach(d=>{s.byId[d[0]]=d; if(d[7]) (s.kids[d[7]]=s.kids[d[7]]||[]).push(d[0]);}); }
  const me=s.byId[id]; if(!me) return null;
  const st=[id], vis={}, tr=[], places=[];
  while(st.length){ const x=st.pop(); if(vis[x]) continue; vis[x]=1; const d=s.byId[x]; if(!d) continue;
    if(d[1]==='TRANSFORMER'||d[1]==='MVMETER'||d[1]==='MR'){ tr.push(d); const p=ntPlace(d[3]); if(p&&places.indexOf(p)<0) places.push(p); }
    if(!(x===id&&/^(TRANSFORMER|MVMETER|MR)$/.test(d[1]))) (s.kids[x]||[]).forEach(k=>st.push(k)); }
  const sum=tr.reduce((a,d)=>a+(Number(d[8])||0),0);
  const noname=tr.filter(d=>d[1]==='TRANSFORMER'&&!ntPlace(d[3])).map(d=>d[0]);
  return {noname, dev:me, tr:tr.filter(d=>d[1]==='TRANSFORMER').length, mv:tr.filter(d=>d[1]!=='TRANSFORMER').length, cust:Number(me[9])||sum||null, places};
}
function ntPickDev(F,d){ F.cp=null; const B=ntBelow(d[0])||{places:[],cust:+d[8]||null,tr:0,mv:0};
  F.dev={id:d[0],type:d[1],desc:d[3],feeder:d[4],rating:d[2]}; F.feeder=d[4]; F._sld=B;
  if(B.cust) F.cust=B.cust;
  const nm=ntPlace(d[3]), pl=B.places.length?B.places:(nm?[nm]:[]);
  if(!F.area||F._autoArea){ F.area=nm&&pl.length&&pl[pl.length-1]!==nm?nm+' → '+pl[pl.length-1]:(nm||pl[0]||''); F._autoArea=1; }
  if(!(F.villages||[]).length||F._autoV){ F.villages=pl.slice(0,6); F._autoV=1; } }
const NT_AB=true;
/* ช่วงที่ดับหลายช่วง: A = F.dev + F.more[] · B (ไฟถึงแค่) = F.stops[] — หลัง B ยังมีไฟ */
function ntIsUnder(x,a){ const s=S.sld; let d=s.byId[x], g=0; while(d&&g++<200){ if(d[0]===a) return true; d=s.byId[d[7]]; } return false; }
function ntSecs(F){ const A=[F.dev].concat(F.more||[]).filter(Boolean), st=F.stops||[];
  return A.map(a=>({a, b:st.filter(b=>ntIsUnder(b.id,a.id)&&b.id!==a.id)})); }
function ntSum(F){ if(F.cp) return ntSumCp(F); const s=S.sld; if(!F.dev||!s||!s.dev.length) return null; ntBelow(F.dev.id);
  const g=ntGeo({dev:F.dev,more:F.more,stops:F.stops}); if(!g) return ntBelow(F.dev.id);
  const tr=[], places=[]; Object.keys(g.A).forEach(k=>{ const d=s.byId[k]; if(d&&/^(TRANSFORMER|MVMETER|MR)$/.test(d[1])){ tr.push(d); } });
  // ชื่อพื้นที่เรียงตามลำดับจากจุดเริ่ม (ใช้ลำดับแบบเดียวกับ ntBelow)
  ntSecs(F).forEach(x=>{ const B=ntBelow(x.a.id); (B?B.places:[]).forEach(p=>{ if(places.indexOf(p)<0&&tr.some(d=>ntPlace(d[3])===p)) places.push(p); }); });
  const SS=ntSecs(F), nest=x=>SS.filter(y=>y.a.id!==x.a.id&&ntIsUnder(y.a.id,x.a.id)).map(y=>y.a.id);   // จุดเริ่มที่ซ้อนอยู่ใต้จุดเริ่มอื่น — ไม่นับซ้ำ
  let cust=0; const per=SS.map(x=>{ const B=ntBelow(x.a.id)||{cust:0}, ns=nest(x), t=tr.filter(d=>(ntIsUnder(d[0],x.a.id)||d[0]===x.a.id)&&!ns.some(c=>ntIsUnder(d[0],c)||d[0]===c));
    let c=x.b.length?t.reduce((a,d)=>a+(+d[8]||0),0):(+B.cust||0); cust+=Math.max(0,c); return {tr:t.filter(d=>d[1]==='TRANSFORMER').length, cust:Math.max(0,c)}; });
  return {per, dev:s.byId[F.dev.id], tr:tr.filter(d=>d[1]==='TRANSFORMER').length, mv:tr.filter(d=>d[1]!=='TRANSFORMER').length, cust:cust||null, places,
    noname:tr.filter(d=>d[1]==='TRANSFORMER'&&!ntPlace(d[3])).map(d=>d[0])}; }
/* ประกาศเก่า: ตัวเลข/พื้นที่ที่บันทึกไว้ไม่ตรงกับที่คำนวณใหม่ → ปุ่มใช้ค่าใหม่ */
function ntRecalcHtml(F,B){ if(!B||!B.cust||!F.id) return ''; const old=+F.cust||0; if(Math.abs(old-B.cust)<=Math.max(2,B.cust*.02)) return '';
  return `<div class="nt-warn" style="background:#FFF8E8;border-color:#E8C27A;color:#5A3A00">ตัวเลขในประกาศ <b>~${old||'-'} ราย</b> ไม่ตรงกับที่คำนวณใหม่ <b>~${B.cust} ราย</b><br><button type="button" class="btn" id="ntRecalc" style="height:34px;margin-top:6px;font-size:13px">🔄 คำนวณใหม่ — ใช้ตัวเลขและพื้นที่ใหม่</button></div>`; }
function ntApplySum(F){ const B=ntSum(F); if(!B) return; F._sld=B; if(B.cust) F.cust=B.cust;
  if(F.cp){ const a=F.cp.lab||B.places[0]||'', z=B.places[B.places.length-1]||''; if(!F.area||F._autoArea){ F.area=a&&z&&z!==a?a+' → '+z:(a||z); F._autoArea=1; } if(!(F.villages||[]).length||F._autoV){ F.villages=B.places.filter(ntLabOk).slice(0,6); F._autoV=1; } return; }
  const secs=ntSecs(F), nm=x=>{ const p=ntPlace(x.desc); if(p&&ntLabOk(p)&&!/riser|^ala\d/i.test(p)) return p; const d=S.sld.byId[x.id]; const t=d&&+d[5]?ntNearTr(d[4],+d[5],+d[6]):null; const q=t&&t[1]<800?ntPlace(t[0][3]):''; return q&&ntLabOk(q)?'ใกล้'+q:''; };   // ชื่อสถานที่ ไม่ใช่ชื่ออุปกรณ์
  if(!F.area||F._autoArea){ F.area=secs.map(x=>{ const a=nm(x.a); if(!a) return ''; if(x.b.length){ const bb=x.b.map(nm).filter(Boolean); return bb.length?a+' → ก่อนถึง '+bb.join(', '):a; } const B=ntBelow(x.a.id), pl=B?B.places:[]; return pl.length&&pl[pl.length-1]!==a?a+' → '+pl[pl.length-1]:a; }).filter(Boolean).filter((v,i,A)=>A.indexOf(v)===i).join(' · ')||B.places.filter(ntLabOk).slice(0,3).join(', '); F._autoArea=1; }
  if(!(F.villages||[]).length||F._autoV){ F.villages=B.places.filter(ntLabOk).slice(0,6); F._autoV=1; } }
/* ---------- ฟอร์มสร้าง/แก้ประกาศ ---------- */
/* ดับไฟฉุกเฉิน: เวลาเริ่มจากปุ่ม (อีก N นาที) หรือพิมพ์เอง — พิมพ์เวลา: ย้อนหลังไม่เกิน 12 ชม. = ดับไปแล้ว (วันนี้/เมื่อวาน) · ที่เหลือ = ข้างหน้า (ข้ามเที่ยงคืนให้เอง) */
function ntEmgAt(F){
  if(F.startIn!=null) return Date.now()+F.startIn*6e4;
  if(!/^\d\d:\d\d$/.test(F.stHm||'')) return null;
  const now=Date.now(); let t=Date.parse(isoAt(now).slice(0,10)+'T'+F.stHm+':00+07:00');
  while(t-now>12*36e5) t-=864e5; while(now-t>12*36e5) t+=864e5;
  return t;
}
function ntEmgSum(F){
  const ms=ntEmgAt(F); if(ms==null) return '<span class="muted">เลือกปุ่มด้านบน หรือพิมพ์เวลาเริ่มดับ</span>';
  const now=Date.now(), iso=isoAt(ms), td=isoAt(now).slice(0,10), dl=iso.slice(0,10)!==td?' ('+ntDateTh(iso.slice(0,10))+')':'';
  const m=Math.round(Math.abs(ms-now)/6e4), dur=m>=60?Math.floor(m/60)+' ชม.'+(m%60?' '+(m%60)+' นาที':''):m+' นาที';
  const end=F.estMin?isoAt(ms+F.estMin*6e4):'', endTxt=end?' · คาดว่าไฟมา <b>~'+end.slice(11,16)+'</b>'+(end.slice(0,10)!==iso.slice(0,10)?' ('+ntDateTh(end.slice(0,10))+')':''):' · ยังไม่ทราบเวลาไฟมา';
  return '⏱ '+(ms<=now+6e4?(m<=1?'<b>ดับแล้ว ตอนนี้ '+iso.slice(11,16)+'</b>':'<b>ดับแล้วตั้งแต่ '+iso.slice(11,16)+'</b>'+dl+' ('+dur+'ก่อน) → ประกาศเป็น "กำลังดับ" ทันที'):'เริ่มดับ <b>'+iso.slice(11,16)+'</b>'+dl+' · อีก '+dur)+endTxt;
}
async function ntForm(n0){
  const c=ntCfg(), td=ntNow().slice(0,10);
  const REV=!!(n0&&!n0._copy&&!n0.draft), LIVE=REV&&ntState(n0)==='live';
  const F=n0?Object.assign(JSON.parse(JSON.stringify(n0)),REV&&n0.pend?JSON.parse(JSON.stringify(n0.pend.f||{})):{},REV?{why:''}:{}):{type:'plan',date:new Date(Date.parse(td+'T00:00:00Z')+3*864e5).toISOString().slice(0,10),start:'08:30',end:'16:30',reasonKey:'improve',reason:NT_RS.plan[0][1],slogan:ntPickSlogan('plan'),area:'',sub:c.sub,villages:[],feeder:'',dev:null,cust:null,estMin:120,startIn:0};
  let docFile=null, phFiles=[];
  sldData().then(()=>{ if($('ntF')) draw(); });
  const draw=()=>{ const emg=F.type==='emg', fd=(S.sld&&S.sld.fd&&S.sld.fd.length?S.sld.fd:FEEDERS0);
    ntSheet(REV?'✏️ แก้ไขประกาศจริง':n0&&!n0._copy?'✏️ แก้ไขร่างประกาศ':'📢 สร้างประกาศ',`<div id="ntF">
     ${REV?`<div class="nt-revb">⚠️ ประกาศนี้ส่งลูกค้าไปแล้ว — บันทึกแล้วเป็น <b>คำขอแก้ไข</b> รอหัวหน้า/ผู้ช่วยอนุมัติ · ระหว่างนี้ประกาศเดิมยังใช้อยู่ · อนุมัติแล้วภาพมีป้าย <b>"ฉบับแก้ไข"</b> ให้ส่งซ้ำ${LIVE?'<br>⏱ กำลังดับอยู่: แก้วัน/เวลาเริ่มไม่ได้ (ใช้ปุ่ม "ขยายเวลา" ถ้าไฟมาช้ากว่าเดิม)':''}</div>`:''}
     ${n0?'':`<div class="nt-typ"><button type="button" data-ty="plan" class="${!emg?'on':''}">📅 แจ้งล่วงหน้า<small>ปรับปรุง / บำรุงรักษา</small></button><button type="button" data-ty="emg" class="${emg?'on em':''}">⚠️ ฉุกเฉิน<small>ต้องดับเดี๋ยวนี้ / ภายในวันนี้</small></button></div>`}
     ${emg&&!n0?`<div class="lb">เริ่มดับ</div><div class="chips">${[[0,'ดับแล้ว (ตอนนี้)'],[15,'อีก 15 นาที'],[30,'อีก 30 นาที'],[60,'อีก 1 ชม.']].map(([v,l])=>`<button type="button" class="ch ${F.startIn===v?'on':''}" data-si="${v}">${l}</button>`).join('')}</div>
       <div class="nt-sthm">หรือระบุเวลา <input type="text" class="hm" inputmode="numeric" id="ntSt" maxlength="5" placeholder="--:--" value="${esc(F.startIn!=null?isoAt(Date.now()+F.startIn*6e4).slice(11,16):(F.stHm||''))}"> น.</div>
       <div class="lb">คาดว่าใช้เวลา</div><div class="chips">${[[60,'1 ชม.'],[120,'2 ชม.'],[180,'3 ชม.'],[240,'4 ชม.'],[0,'ยังไม่ทราบ']].map(([v,l])=>`<button type="button" class="ch ${F.estMin===v?'on':''}" data-es="${v}">${l}</button>`).join('')}</div>
       <div class="nt-stsum" id="ntStSum">${ntEmgSum(F)}</div>`
      :`<div class="grid3" style="margin-top:6px"><label class="tf">วันที่<input type="date" id="ntD" value="${esc(F.date)}" min="${emg?'':td}"></label><label class="tf">เริ่ม<input type="text" class="hm" inputmode="numeric" id="ntS" value="${esc(F.start||'')}" maxlength="5"></label>${emg?`<label class="tf">คาดว่าใช้ (นาที)<input type="number" id="ntE" value="${F.estMin||''}"></label>`:`<label class="tf">สิ้นสุด<input type="text" class="hm" inputmode="numeric" id="ntEn" value="${esc(F.end||'')}" maxlength="5"></label>`}</div>`}
     <div class="lb">สาเหตุ</div><div class="chips">${NT_RS[F.type].map(([k,l])=>`<button type="button" class="ch ${F.reasonKey===k?'on':''}" data-rk="${k}">${esc(l)}</button>`).join('')}</div>
     <input type="text" id="ntR" value="${esc(F.reason||'')}" placeholder="รายละเอียดสาเหตุ (แสดงบนโปสเตอร์)" style="margin-top:6px">
     <div class="lb" style="align-items:center"><span>ช่วงที่ดับ: จุดเริ่ม A → จุด B (SLD) <i>ไม่บังคับ</i></span><button type="button" class="nt-rl" id="ntSldR">↻ โหลด SLD ใหม่</button></div>
     <div class="chips">${fd.map(([id,col])=>`<button type="button" class="ch ${F.feeder===id?'on':''}" data-fd="${id}"><span class="dot" style="background:${col}"></span>${id}</button>`).join('')}</div>
     ${F.cp?(()=>{ const B=F._sld||ntSum(F)||{}; return `<div class="nt-sec"><div class="nt-pt"><span class="nt-ic a">✂️</span><div>ตัดไฟที่จุดบนสาย <b>${esc(F.cp.fd)}</b>${F.cp.lab?' ใกล้ '+esc(F.cp.lab):''}<small>${(F.cp.b||[]).length?'จุดที่ยังมีไฟ (B) '+F.cp.b.length+' จุด · ':''}ไล่แนวสายจากจุดตัดไปปลายสาย</small></div><button type="button" class="lnk" id="ntCpE">แก้จุด</button><button type="button" class="lnk" id="ntCpX">✕</button></div>
         <div class="nt-sld">📊 ${B.tr?'หม้อแปลง '+B.tr+' ลูก · ':''}${B.mv?'มิเตอร์แรงสูง '+B.mv+' ราย · ':''}<b>ผู้ใช้ไฟ ~${B.cust||0} ราย</b>${(B.places||[]).length?`<div class="muted" style="font-size:12px">${esc(B.places.slice(0,6).join(', '))}${B.places.length>6?' …':''}</div>`:''}</div>${ntRecalcHtml(F,B)}</div>`; })()
     :F.dev?(()=>{ const B=F._sld||ntSum(F), secs=ntSecs(F), dv=x=>`<b>${esc(x.id)}</b> ${esc(DEV_TH[x.type]||x.type||'')} · ${esc(ntPlace(x.desc)||x.desc||'')}`;
        return secs.map((x,i)=>`<div class="nt-sec"><div class="nt-sech"><span>ช่วงที่ ${i+1}</span>${i?`<button type="button" class="lnk" data-delsec="${i}">✕ ลบช่วง</button>`:''}</div>
          <div class="nt-pt"><span class="nt-ic a">A</span><div>⚡ เริ่มดับที่ ${dv(x.a)}<small>${esc(x.a.feeder||'')}</small></div>${i?'':'<button type="button" class="lnk" id="ntDevX">เปลี่ยน</button>'}</div>
          ${x.b.map(b=>`<div class="nt-pt"><span class="nt-ic b">B</span><div>■ ไฟถึงแค่ ${dv(b)}<small>หลังจุดนี้ยังมีไฟ</small></div><button type="button" class="lnk" data-delb="${esc(b.id)}">✕</button></div>`).join('')}
          ${F._pick==='b'+i||!NT_AB?'':`<button type="button" class="nt-addb" data-addb="${i}">＋ ใส่จุดที่ยังมีไฟ (B) ไม่บังคับ</button>`}
          ${B&&B.per&&B.per[i]?`<div class="nt-secs">หม้อแปลง ${B.per[i].tr} ลูก · ผู้ใช้ไฟ ~${B.per[i].cust} ราย</div>`:''}
          ${F._pick==='b'+i?`<div class="nt-pk">ค้นจุด B — เฉพาะอุปกรณ์ที่อยู่หลัง ${esc(x.a.id)} <button type="button" class="lnk" data-pkx="1">ยกเลิก</button></div><input type="search" id="ntQ" placeholder="รหัส / ชื่อสถานที่ ของจุดที่ยังมีไฟ" autocomplete="off"><div id="ntHits"></div>`:''}</div>`).join('')
         +(F._pick==='more'?`<div class="nt-pk">ค้นจุดเริ่มดับของช่วงใหม่ <button type="button" class="lnk" data-pkx="1">ยกเลิก</button></div><input type="search" id="ntQ" placeholder="ค้นอุปกรณ์ทุกชนิด: รหัส / หม้อแปลง / มิเตอร์ / ชื่อสถานที่" autocomplete="off"><div id="ntHits"></div>`:NT_AB?`<button type="button" class="nt-addsec" id="ntAddSec">＋ เพิ่มช่วง / จุดตัดไฟ</button>`:'')
         +(B?`<div class="nt-sld">📊 ${secs.length>1?'รวม '+secs.length+' ช่วง · ':''}${B.tr?'หม้อแปลง '+B.tr+' ลูก · ':''}${B.mv?'มิเตอร์แรงสูง '+B.mv+' ราย · ':''}<b>ผู้ใช้ไฟ ~${B.cust||0} ราย</b>${(B.noname||[]).length?`<div class="nt-warn">⚠️ หม้อแปลง ${B.noname.length} ลูกยังไม่มีชื่อใน SLD (มีแต่ DCC_) — ใส่ชื่อสถานที่ใน SLD ก่อน แล้วกด ↻ โหลด SLD ใหม่<br><small>${esc(B.noname.slice(0,12).join(', '))}${B.noname.length>12?' …':''}</small></div>`:''}${B.places.length?'<br>พื้นที่: '+esc(B.places.slice(0,8).join(', '))+(B.places.length>8?' และอีก '+(B.places.length-8)+' จุด':''):''}</div>${ntRecalcHtml(F,B)}`:''); })()
      :`<div class="nt-pt" style="margin-top:6px"><span class="nt-ic a">A</span><div>ค้นจุดเริ่มดับ (A) ก่อน<small>เลือกแล้วจะใส่จุดที่ยังมีไฟ (B) และเพิ่มช่วงอื่นได้</small></div></div><input type="search" id="ntQ" placeholder="ค้นอุปกรณ์ทุกชนิด: รหัส / หม้อแปลง / มิเตอร์ / ชื่อสถานที่" style="margin-top:6px" autocomplete="off"><div id="ntHits"></div>`}
     ${F.cp?'':`<button type="button" class="nt-addsec" id="ntCpGo" style="margin-top:6px">✂️ ${F.dev?'เปลี่ยนเป็น ':'หรือ '}แตะจุดตัดไฟบนแผนที่ <small style="font-weight:400">(ตัดเบรค/ปลดจั๊มเปอร์ที่เสา ไม่ต้องเป็นอุปกรณ์)</small></button>`}
     <div class="lb">พื้นที่ไฟดับ <i>ชื่อที่ชาวบ้านรู้จัก · ใช้ → แบ่ง จาก/ถึง</i></div>
     <input type="text" id="ntA" value="${esc(F.area||'')}" placeholder="เช่น สามแยก ศพด.แหลมสัก → หัวแหลม">
     <div class="grid2" style="margin-top:6px"><input type="text" id="ntSub" value="${esc(F.sub||'')}" placeholder="ต./อ./จ."><input type="text" id="ntV" value="${esc((F.villages||[]).join(', '))}" placeholder="หมู่บ้าน/จุดสังเกต (คั่นด้วย ,)"></div>
     <label class="tf" style="margin-top:6px">ผู้ใช้ไฟประมาณ (ราย) ${F.dev?'<span class="muted" style="font-weight:400">· คำนวณจาก SLD แก้ได้</span>':''}<input type="number" id="ntC" value="${F.cust||''}" min="0"></label>
     <div class="lb">คำพูดของตัวพูดบนโปสเตอร์ <i>ไม่บังคับ</i></div><textarea id="ntSay" rows="2" placeholder="${esc((emg?NT_SAY.emg:NT_SAY[F.reasonKey]||NT_SAY.other))}">${esc(F.speech||'')}</textarea>
     <div class="lb">คำขวัญท้ายโปสเตอร์ <i>เปลี่ยนได้ทุกประกาศ</i></div><div class="chips nt-slg">${ntSlogans().map((x,i)=>`<button type="button" class="ch ${F.slogan===x?'on':''}" data-sl="${i}">${esc(x)}</button>`).join('')}<button type="button" class="ch" data-sl="rnd">🎲 สุ่ม</button></div>
     ${!emg&&!n0?`<div class="lb">📎 หนังสือประกาศ ${esc(c.unit)} (ลงนามแล้ว) <i>แนบทีหลังได้</i></div><label class="nt-drop">📷 ถ่ายรูป / 📄 เลือกไฟล์ (รูป หรือ PDF)<input type="file" id="ntDocIn" accept="image/*,application/pdf" hidden></label><div id="ntDocN" class="muted">${docFile?'✓ '+esc(docFile.name):''}</div>`:''}
     ${emg&&!n0?`<div class="lb">📷 ภาพประกอบ <i>ไม่บังคับ · ไม่จำกัดจำนวน</i></div><div class="nt-phg" id="ntPhG"></div><div class="note" style="margin-top:6px">เลือกจากอัลบั้มได้ทีละหลายรูป · ระบบย่อรูปให้เอง · กด ✕ เพื่อเอาออก · กดประกาศได้เลย ภาพจะอัปโหลดตามไปเอง</div>`:''}
     ${REV?`<label class="tf nt-why" style="margin-top:10px">เหตุผลที่แก้ไข *<input type="text" id="ntWhy" value="${esc(F.why||'')}" placeholder="เช่น ผู้รับเหมาขอเวลาเพิ่ม 1 ชม."></label>`:''}
     <div id="ntFMsg"></div>
     <button type="button" class="btn ${ntIsAppr()?'ghost':emg?'redf':''}" id="ntSave" style="width:100%;margin-top:10px">${REV?'📨 ส่งขออนุมัติการแก้ไข':'💾 '+(n0&&!n0._copy?'บันทึกร่าง':'บันทึกเป็นร่าง')}</button>
     ${REV?(ntIsAppr()?`<button type="button" class="btn" id="ntSavePub" style="width:100%;margin-top:8px">✅ บันทึกและอนุมัติการแก้ไขเลย</button>`:''):ntIsAppr()?`<button type="button" class="btn ${emg?'redf':''}" id="ntSavePub" style="width:100%;margin-top:8px">📢 บันทึกและประกาศจริง</button>`:`<div class="muted" style="margin-top:6px;font-size:12.5px">ร่างจะประกาศจริงเมื่อหัวหน้า/ผู้ช่วยหัวหน้าแผนกกดยืนยัน${emg?' — ระบบแจ้ง LINE ให้หัวหน้าทันที':''}</div>`}
     ${emg&&!n0?'<div class="note" style="margin-top:6px">กดแล้วระบบแจ้ง LINE ผู้อนุมัติและเวรตอนนี้ · ได้โปสเตอร์ด่วนทันที</div>':''}</div>`,()=>n0?ntDetail(n0.id):ntPage());
    bind(); };
  const keep=()=>{ const v=id=>{const e=$(id);return e?e.value:null;};
    if(v('ntD')!=null) F.date=v('ntD'); if(v('ntS')!=null){ const h=hmNorm(v('ntS')); if(h) F.start=h; } if(v('ntEn')!=null){ const h=hmNorm(v('ntEn')); if(h) F.end=h; } if(v('ntE')!=null) F.estMin=+v('ntE')||0;
    F.reason=v('ntR')??F.reason; if(v('ntA')!=null&&v('ntA')!==F.area){ F.area=v('ntA'); F._autoArea=0; } F.sub=v('ntSub')??F.sub; if(v('ntV')!=null){ const nv=v('ntV').split(/[,،]/).map(x=>x.trim()).filter(Boolean); if(nv.join(',')!==(F.villages||[]).join(',')){ F.villages=nv; F._autoV=0; } } if(v('ntC')!=null) F.cust=+v('ntC')||null; if(v('ntSay')!=null) F.speech=v('ntSay').trim(); };
  const bind=()=>{
    document.querySelectorAll('#ntF [data-ty]').forEach(b=>b.onclick=()=>{ keep(); F.type=b.dataset.ty; F.reasonKey=NT_RS[F.type][0][0]; F.reason=NT_RS[F.type][0][1]; if(F.type==='emg'){ F.startIn=0; F.estMin=120; } else { F.date=new Date(Date.parse(td+'T00:00:00Z')+3*864e5).toISOString().slice(0,10); F.start='08:30'; F.end='16:30'; } draw(); });
    document.querySelectorAll('#ntF [data-sl]').forEach(b=>b.onclick=()=>{ keep(); const L=ntSlogans(); F.slogan=b.dataset.sl==='rnd'?(()=>{ const p=L.filter(x=>x!==F.slogan); return p[Math.floor(Math.random()*p.length)]||L[0]; })():L[+b.dataset.sl]; draw(); });
    document.querySelectorAll('#ntF [data-si]').forEach(b=>b.onclick=()=>{ keep(); F.startIn=+b.dataset.si; F.stHm=''; draw(); });
    if($('ntSt')){ const st=$('ntSt'); st.addEventListener('input',()=>{ const h=hmNorm(st.value); if(h&&st.value.length>=4){ F.stHm=h; F.startIn=null; document.querySelectorAll('#ntF [data-si]').forEach(b=>b.classList.remove('on')); $('ntStSum').innerHTML=ntEmgSum(F); } });
      st.addEventListener('change',()=>{ const h=hmNorm(st.value); if(h){ F.stHm=h; F.startIn=null; } keep(); draw(); }); }
    document.querySelectorAll('#ntF [data-es]').forEach(b=>b.onclick=()=>{ keep(); F.estMin=+b.dataset.es; draw(); });
    document.querySelectorAll('#ntF [data-rk]').forEach(b=>b.onclick=()=>{ keep(); const r=NT_RS[F.type].find(x=>x[0]===b.dataset.rk); F.reasonKey=r[0]; F.reason=r[0]==='other'?'':r[1]; draw(); });
    document.querySelectorAll('#ntF [data-fd]').forEach(b=>b.onclick=()=>{ keep(); F.feeder=F.feeder===b.dataset.fd?'':b.dataset.fd; if(F.dev&&F.dev.feeder!==F.feeder) F.dev=null; if(F.cp&&F.cp.fd!==F.feeder) F.cp=null; draw(); });
    document.querySelectorAll('#ntF input.hm').forEach(x=>x.oninput=hmTyping);
    const cpGo=()=>{ keep(); ntCpPicker(F,cp=>{ F.cp=cp; F.dev=null; F.more=[]; F.stops=[]; F._pick=''; F.feeder=cp.fd; F._sld=null; ntApplySum(F); draw(); }); };
    if($('ntCpGo')) $('ntCpGo').onclick=cpGo;
    if($('ntRecalc')) $('ntRecalc').onclick=()=>{ keep(); F._sld=null; F._autoArea=1; F._autoV=1; F.area=''; F.villages=[]; ntApplySum(F); draw(); toast('ใส่ตัวเลขผู้ใช้ไฟและพื้นที่ใหม่แล้ว — ตรวจแล้วกดบันทึก'); }; if($('ntCpE')) $('ntCpE').onclick=cpGo;
    if($('ntCpX')) $('ntCpX').onclick=()=>{ keep(); F.cp=null; F._sld=null; draw(); };
    if($('ntDevX')) $('ntDevX').onclick=()=>{ keep(); F.dev=null; F.stops=[]; F.more=[]; F._pick=''; draw(); };
    document.querySelectorAll('#ntF [data-addb]').forEach(b=>b.onclick=()=>{ keep(); F._pick='b'+b.dataset.addb; draw(); setTimeout(()=>$('ntQ')&&$('ntQ').focus(),50); });
    document.querySelectorAll('#ntF [data-pkx]').forEach(b=>b.onclick=()=>{ keep(); F._pick=''; draw(); });
    document.querySelectorAll('#ntF [data-delb]').forEach(b=>b.onclick=()=>{ keep(); F.stops=(F.stops||[]).filter(x=>x.id!==b.dataset.delb); ntApplySum(F); draw(); });
    document.querySelectorAll('#ntF [data-delsec]').forEach(b=>b.onclick=()=>{ keep(); const x=ntSecs(F)[+b.dataset.delsec]; if(!x) return; F.more=(F.more||[]).filter(m=>m.id!==x.a.id); F.stops=(F.stops||[]).filter(t=>!x.b.some(y=>y.id===t.id)); ntApplySum(F); draw(); });
    if($('ntAddSec')) $('ntAddSec').onclick=()=>{ keep(); F._pick='more'; draw(); setTimeout(()=>$('ntQ')&&$('ntQ').focus(),50); };
    const pick=d=>{ const o={id:d[0],type:d[1],desc:d[3],feeder:d[4],rating:d[2]};
      if(F.dev&&/^b\d+$/.test(F._pick||'')){ const a=ntSecs(F)[+F._pick.slice(1)].a; if(d[0]===a.id||!ntIsUnder(d[0],a.id)){ toast(d[0]+' ไม่ได้อยู่หลัง '+a.id+' — เลือกอุปกรณ์ที่อยู่ปลายสาย'); return false; }
        F.stops=(F.stops||[]).filter(x=>x.id!==d[0]).concat([o]); }
      else if(F.dev&&F._pick==='more'){ if(d[0]===F.dev.id||(F.more||[]).some(x=>x.id===d[0])){ toast('เลือกไว้แล้ว'); return false; } F.more=(F.more||[]).concat([o]); }
      else { F.stops=[]; F.more=[]; ntPickDev(F,d); }
      F._pick=''; ntApplySum(F); return true; };
    const q=$('ntQ'); if(q) q.oninput=()=>{ const s=S.sld, raw=q.value.trim(); if(!s||!s.dev.length){ $('ntHits').innerHTML='<div class="muted">กำลังโหลดข้อมูลอุปกรณ์จาก SLD…</div>'; sldData().then(()=>q.oninput()); return; }
      const N=x=>String(x||'').toLowerCase().replace(/[\s\-_.\/]/g,''), v=N(raw); if(v.length<2){ $('ntHits').innerHTML=''; return; }
      const rank=d=>{ const id=N(d[0]), ds=N(d[3]), ty=N(DEV_TH[d[1]]||d[1]); return id===v?0:id.startsWith(v)?1:id.includes(v)?2:ds.includes(v)?3:ty.includes(v)?4:9; };
      let L=s.dev.map(d=>[d,rank(d)]).filter(x=>x[1]<9);
      if(F.dev&&/^b\d+$/.test(F._pick||'')){ const a=ntSecs(F)[+F._pick.slice(1)].a.id; L=L.filter(x=>x[0][0]!==a&&ntIsUnder(x[0][0],a)); }
      const inF=F.feeder?L.filter(x=>x[0][4]===F.feeder):L; if(inF.length) L=inF;
      const tot=L.length; L=L.sort((a,b)=>a[1]-b[1]||String(a[0][0]).localeCompare(String(b[0][0]))).slice(0,20).map(x=>x[0]);
      if(!s.byId) ntBelow((s.dev[0]||[])[0]);
      const up=d=>{ const w=ntUpSw(d[0],1)[0]; return w?`<small class="nt-up">อยู่หลัง แยก ${esc(w[0])}${ntPlace(w[3])?' '+esc(ntPlace(w[3])):''}</small>`:''; };
      $('ntHits').innerHTML=L.map((d,i)=>`<button type="button" class="hit" data-h="${i}"><span><b>${esc(d[0])}</b> ${esc(DEV_TH[d[1]]||d[1])}${d[2]?' '+esc(d[2]):''} · ${esc(ntPlace(d[3])||d[3])}${up(d)}</span><span class="muted" style="white-space:nowrap">${esc(d[4])}${d[8]?' · '+d[8]+' ราย':''}</span></button>`).join('')
        +(tot>L.length?`<div class="muted">พบ ${tot} รายการ — พิมพ์ให้เจาะจงขึ้นเพื่อดูที่เหลือ</div>`:'')+(L.length?'':`<div class="muted nt-nf">ไม่พบ "${esc(raw)}"${F.feeder?' (ค้นทุกฟีดเดอร์แล้ว)':''} — ลองพิมพ์บางส่วนของรหัส เช่น เลข 4 หลักท้าย</div>`);
      $('ntHits').querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{ keep(); if(pick(L[+b.dataset.h])){ draw(); toast('เติมข้อมูลจาก SLD แล้ว — ตรวจ/แก้ได้'); } });
      if(/^\d{4,}$/.test(v)) ntMeterHits(v,raw); };
    const ntMeterHits=async(v,raw)=>{ const box=document.createElement('div'); box.className='nt-lvb'; box.innerHTML='<div class="muted">🏠 กำลังค้นมิเตอร์…</div>'; $('ntHits').prepend(box);
      let J; try{ J=await ntLv(); }catch(e){ box.innerHTML='<div class="muted">'+esc(e.message)+'</div>'; return; }
      if(!$('ntQ')||$('ntQ').value.trim()!==raw) return;
      const ca=m=>J.caPrefix+String(m[6]).padStart(8,'0'), M=[]; for(const m of J.meters){ if(String(m[7]).includes(v)||ca(m).includes(v)||String(m[8]||'')===v){ M.push(m); if(M.length>=6) break; } }
      if(!M.length){ box.remove(); return; }
      const nf=$('ntHits').querySelector('.nt-nf'); if(nf) nf.remove();
      box.innerHTML='<div class="nt-lvh">🏠 มิเตอร์ผู้ใช้ไฟ <i>หม้อแปลงประมาณจากพิกัด · แตะชื่อเพื่อเลือก</i></div>'+M.map(m=>{ const fd=J.feeder[m[2]], nt=ntNearTr(S.sld.fd.some(x=>x[0]===fd)?fd:null,m[0],m[1]);
        return `<div class="hit lv"><div><b>มิเตอร์ ${esc(m[7])}</b> <span class="muted">CA ${esc(ca(m))} · ${esc(fd||'')}${J.office[m[3]]==='PPY'?' · ปลายพระยา':''}</span>${nt?ntChainHtml(nt[0][0],1,nt[1]):''}</div></div>`; }).join('');
      box.querySelectorAll('[data-pk]').forEach(a=>a.onclick=e=>{ e.stopPropagation(); const d=S.sld.byId[a.dataset.pk]; if(!d) return; keep(); if(pick(d)){ draw(); toast('เลือก '+d[0]+' แล้ว — เติมข้อมูลจาก SLD'); } }); };
    if($('ntSldR')) $('ntSldR').onclick=async()=>{ keep(); LS.del('sld'); S.sld=null; $('ntSldR').textContent='กำลังโหลด…'; await sldData(); if(F.dev){ const d=(S.sld.dev||[]).find(x=>x[0]===F.dev.id); if(d){ const st=F.stops, mo=F.more; ntPickDev(F,d); F.stops=st; F.more=mo; ntApplySum(F); } } toast('โหลดข้อมูล SLD ใหม่แล้ว ('+((S.sld&&S.sld.dev.length)||0)+' อุปกรณ์)'); draw(); };
    const phDraw=()=>{ const g=$('ntPhG'); if(!g) return; (g._u||[]).forEach(u=>URL.revokeObjectURL(u)); g._u=phFiles.map(f=>URL.createObjectURL(f));
      g.innerHTML=g._u.map((u,i)=>`<div class="nt-th"><img src="${u}" alt=""><span class="n">${i+1}</span><button type="button" class="x" data-phx="${i}">✕</button></div>`).join('')+'<label class="nt-add">＋<span>ถ่ายรูป /<br>เลือกหลายรูป</span><input type="file" id="ntPhIn" accept="image/*" multiple hidden></label>';
      $('ntPhIn').onchange=e=>{ phFiles=phFiles.concat([...e.target.files].filter(f=>/^image\//.test(f.type)||!f.type)); phDraw(); };
      g.querySelectorAll('[data-phx]').forEach(b=>b.onclick=()=>{ phFiles.splice(+b.dataset.phx,1); phDraw(); }); };
    phDraw();
    if($('ntDocIn')) $('ntDocIn').onchange=e=>{ docFile=e.target.files[0]||null; $('ntDocN').textContent=docFile?'✓ '+docFile.name:''; };
    if($('ntSavePub')) $('ntSavePub').onclick=()=>{ if(!confirm(REV?'บันทึกและอนุมัติการแก้ไขเลย?\nภาพประกาศจะเปลี่ยนเป็น "ฉบับแก้ไข"':'บันทึกและประกาศจริง?\nหลังประกาศ ถ้าจะแก้ต้องขออนุมัติใหม่')) return; F._pub=1; $('ntSave').onclick(); };
    $('ntSave').onclick=async()=>{ keep(); const a=ntAuth(); if(!a){ msg('ntFMsg','ล็อกอินศูนย์รวมงาน หรือใส่ PIN ผู้อนุมัติก่อน','err'); return; }
      if(!String(F.area||'').trim()){ msg('ntFMsg','ใส่พื้นที่ไฟดับ','err'); return; }
      if(REV){ F.why=($('ntWhy')||{}).value||''; if(!F.why.trim()){ msg('ntFMsg','ใส่เหตุผลที่แก้ไข','err'); return; } }
      const o={type:F.type,slogan:F.slogan||'',reason:F.reason,reasonKey:F.reasonKey,feeder:F.feeder,dev:F.cp?null:F.dev,stops:F.dev&&!F.cp?(F.stops||[]):[],more:F.dev&&!F.cp?(F.more||[]):[],cp:F.cp||null,cust:F.cust,area:F.area.trim(),sub:F.sub,villages:F.villages,speech:F.speech};
      if(n0&&!n0._copy) Object.assign(o,{id:n0.id,date:F.date,start:F.start,end:F.end,estMin:F.estMin},REV?{why:F.why.trim()}:{});
      else if(n0&&n0._copy&&F.type!=='emg'){ if(!F.date||!F.start||!F.end){ msg('ntFMsg','ใส่วันและเวลาให้ครบ','err'); return; } Object.assign(o,{date:F.date,start:F.start,end:F.end}); }
      else if(F.type==='emg'){ const ms=ntEmgAt(F); if(ms==null){ msg('ntFMsg','เลือกเวลาเริ่มดับ หรือพิมพ์เวลา เช่น 23:55','err'); return; } const at=isoAt(ms); Object.assign(o,{date:at.slice(0,10),start:at.slice(11,16),estMin:F.estMin,live:ms<=Date.now()+6e4}); }
      else { if(!F.date||!F.start||!F.end){ msg('ntFMsg','ใส่วันและเวลาให้ครบ','err'); return; } Object.assign(o,{date:F.date,start:F.start,end:F.end}); }
      if(F.slogan) LS.set('ntLastSlogan',F.slogan);
      $('ntSave').disabled=true; $('ntSave').innerHTML='<span class="spin"></span>กำลังบันทึก…';
      try{ const j=await apiPost(Object.assign({action:'saveNotice',n:o},a)); let nn=j.notice;
        if(docFile){ $('ntSave').innerHTML='<span class="spin"></span>กำลังแนบหนังสือ…'; try{ const x=await ntReadFile(docFile); const k=await apiPost(Object.assign({action:'noticeDoc',id:nn.id,base64:x.base64,mime:x.mime},a)); nn=k.notice; if(nn.doc) (S.ntFiles=S.ntFiles||{})[nn.doc.fileId]=x.url; }catch(e){ toast('สร้างประกาศแล้ว แต่แนบหนังสือไม่สำเร็จ: '+e.message); } }
        if(F._pub){ try{ await apiPost(Object.assign({action:'noticeAct',id:nn.id,a:'publish'},a)); }catch(e){ toast('บันทึกร่างแล้ว แต่ยืนยันประกาศไม่สำเร็จ: '+e.message); } }
        await loadNotices(true); renderNtBanner(); if(phFiles.length){ const P=phFiles; phFiles=[]; ntPhotoQueue(nn.id,P); } toast(REV?(F._pub?'อนุมัติฉบับแก้ไขแล้ว — แชร์ภาพใหม่ได้เลย':'ส่งขออนุมัติการแก้ไขแล้ว'):F._pub?'ประกาศจริงแล้ว':'บันทึกร่างแล้ว'); ntDetail(nn.id);
      }catch(e){ $('ntSave').disabled=false; $('ntSave').textContent=n0?'บันทึก':'ลองอีกครั้ง'; msg('ntFMsg',e.message,'err'); } };
  };
  draw();
}
/* ---------- ตั้งค่าประกาศของหน่วยงาน ---------- */
function ntSettings(){
  const c=ntCfg(); let spImg=null, lgImg=null;
  const draw=()=>{ ntSheet('⚙️ ตั้งค่าประกาศงดจ่ายไฟ',`<div id="ntSet">
    <label class="tf">ชื่อหน่วยงาน<input type="text" id="nsU" value="${esc(c.unit)}"></label>
    <div class="lb">ภาพตัวพูด</div><div class="nt-art">${[['heart','หัวใจอ่าวลึก'],['mascot','น้องช่างไฟ'],['badge','ตราอ่าวลึก']].map(([k,l])=>`<button type="button" data-sp="${k}" class="${c.speaker===k?'on':''}"><img src="${NT_ART[k]}" alt=""><span>${l}</span></button>`).join('')}<button type="button" data-sp="custom" class="${c.speaker==='custom'?'on':''}"><span style="font-size:24px">＋</span><span>${c.speakerFile||spImg?'ภาพของหน่วยงาน ✓':'อัปโหลดภาพเอง'}</span></button></div>
    <input type="file" id="nsSp" accept="image/*" hidden><div class="muted">ดับไฟฉุกเฉินใช้ "น้องช่างไฟ" เสมอ (ถ้าไม่ได้อัปโหลดภาพเอง) · PNG พื้นใสจะสวยที่สุด</div>
    <div class="lb">โลโก้</div><div class="row" style="gap:8px"><img src="${c.logoFile?'':'notice/pea.png'}" id="nsLgP" style="height:44px;background:#fff;border-radius:6px"><label class="btn ghost sm">เปลี่ยนโลโก้<input type="file" id="nsLg" accept="image/*" hidden></label>${c.logoFile?'<button type="button" class="lnk" id="nsLgX">ใช้โลโก้ กฟภ.</button>':''}</div>
    <div class="grid2" style="margin-top:8px"><label class="tf">เบอร์โทร<input type="text" id="nsP" value="${esc(c.phone)}"></label><label class="tf">ต./อ./จ. (ค่าเริ่มต้น)<input type="text" id="nsSub" value="${esc(c.sub)}"></label></div>
    <label class="tf" style="margin-top:6px">ลิงก์ QR (ห้อง OpenChat / LINE)<input type="url" id="nsQ" value="${esc(c.qr)}"></label>
    <label class="tf" style="margin-top:6px">ป้ายใต้ QR<input type="text" id="nsQL" value="${esc(c.qrLabel||'')}"></label>
    <label class="tf" style="margin-top:6px">คำขวัญ (ให้เลือกตอนสร้างประกาศ · บรรทัดละ 1 คำขวัญ · ประกาศใหม่จะสุ่มให้ไม่ซ้ำครั้งก่อน)<textarea id="nsS" rows="7" style="width:100%">${esc((Array.isArray(c.slogans)&&c.slogans.length?c.slogans:NT_SLOGANS).join('\n'))}</textarea></label>
    ${(meInfo()||{}).appr&&hubCreds().user?'':'<label class="tf" style="margin-top:6px">PIN ผู้อนุมัติ<input type="password" id="nsPin" inputmode="numeric" autocomplete="new-password"></label>'}
    <div id="nsMsg"></div><button type="button" class="btn" id="nsSave" style="width:100%;margin-top:10px">บันทึกตั้งค่า</button></div>`,()=>ntPage());
    document.querySelectorAll('#ntSet [data-sp]').forEach(b=>b.onclick=()=>{ keep(); if(b.dataset.sp==='custom'&&!c.speakerFile&&!spImg){ $('nsSp').click(); return; } c.speaker=b.dataset.sp; draw(); });
    $('nsSp').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; keep(); spImg=await ntPng(f); c.speaker='custom'; draw(); };
    $('nsLg').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; keep(); lgImg=await ntPng(f); $('nsLgP').src=lgImg.url; };
    if($('nsLgX')) $('nsLgX').onclick=()=>{ keep(); c.logoFile=''; c.clearLogo=1; draw(); };
    $('nsSave').onclick=async()=>{ keep(); const cr=hubCreds(), m=meInfo()||{}, pin=($('nsPin')||{}).value||S.outPin||'';
      const body=Object.assign({action:'saveNoticeCfg',cfg:c},m.appr&&cr.user?{hubUser:cr.user,hubPass:cr.pass}:{pin});
      if(spImg){ body.speakerImg=spImg.base64; body.speakerMime='image/png'; } if(lgImg){ body.logoImg=lgImg.base64; body.logoMime='image/png'; }
      msg('nsMsg','กำลังบันทึก…'); try{ const j=await apiPost(body); S.boot.config.noticeCfg=JSON.stringify(j.cfg); msg('nsMsg','บันทึกแล้ว ✓'); }catch(e){ msg('nsMsg',e.message,'err'); } }; };
  const keep=()=>{ const v=id=>($(id)||{}).value; c.unit=v('nsU')??c.unit; c.phone=v('nsP')??c.phone; c.sub=v('nsSub')??c.sub; c.qr=v('nsQ')??c.qr; c.qrLabel=v('nsQL')??c.qrLabel; if(v('nsS')!=null){ c.slogans=v('nsS').split('\n').map(x=>x.trim()).filter(Boolean); c.slogan=c.slogans[0]||c.slogan; } };
  draw();
}
function ntPng(f){ return new Promise((ok,no)=>{ const im=new Image(), u=URL.createObjectURL(f); im.onload=()=>{ const s=Math.min(1,600/Math.max(im.width,im.height)), cv=document.createElement('canvas'); cv.width=Math.round(im.width*s); cv.height=Math.round(im.height*s); cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height); URL.revokeObjectURL(u); const url=cv.toDataURL('image/png'); ok({base64:url.split(',')[1],url}); }; im.onerror=()=>no(new Error('เปิดภาพไม่ได้')); im.src=u; }); }
