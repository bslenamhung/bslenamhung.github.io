const escPage=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
function articleIdPage(a){if(a&&a.id)return String(a.id);const t=String(a?.title||'').trim();let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return 'legacy-'+(h>>>0).toString(36)}
async function loadSite(){
  let remote=null;
  try{
    const c=window.supabase?.createClient?.(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY||window.SUPABASE_ANON_KEY);
    if(c){const r=await c.from('site_content_public').select('content').eq('id',1).maybeSingle();if(!r.error&&r.data?.content)remote=r.data.content;}
  }catch(e){}
  try{
    const r=await fetch('./data-home.json?v=4',{cache:'no-store'});
    if(r.ok){
      const local=await r.json();
      if(local&&typeof local==='object'){
        if(!remote)return local;
        // Combine published Supabase articles with the static fallback instead of
        // replacing remote articles with the older local snapshot.
        const remoteArticles=Array.isArray(remote.articles)?remote.articles:[];
        const localArticles=Array.isArray(local.articles)?local.articles:[];
        const byId=new Map();
        for(const a of localArticles) if(a) byId.set(articleIdPage(a),a);
        for(const a of remoteArticles) if(a) byId.set(articleIdPage(a),a);
        return {...local,...remote,articles:Array.from(byId.values())};
      }
    }
  }catch(e){}
  return remote||{articles:[]};
}
async function recordArticleViewPage(a){
  try{
    if(window.__BSHUNG_ARTICLE_VIEW_RECORDED__) return;
    const id=articleIdPage(a); if(!id || !window.supabase || !window.SUPABASE_URL) return;
    const c=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY||window.SUPABASE_ANON_KEY);
    const r=await c.rpc('record_article_view',{p_article_id:id,p_title:String(a?.title||'')});
    if(r?.error) throw r.error;
    window.__BSHUNG_ARTICLE_VIEW_RECORDED__=true;
  }catch(e){ console.warn('Không ghi được lượt xem bài viết:',e?.message||e); }
}
function upsertMeta(name,content,attr='name'){let m=document.head.querySelector(`meta[${attr}="${name}"]`);if(!m){m=document.createElement('meta');m.setAttribute(attr,name);document.head.appendChild(m)}m.setAttribute('content',content||'')}
function upsertLink(rel,href){let l=document.head.querySelector(`link[rel="${rel}"]`);if(!l){l=document.createElement('link');l.rel=rel;document.head.appendChild(l)}l.href=href}

function articleSlugPage(a){
 const raw=String(a?.slug||a?.title||'').trim();
 const slug=raw.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,120);
 return slug||articleIdPage(a);
}
function articleUrlPage(a){
 return `bai-viet/${encodeURIComponent(articleSlugPage(a))}.html`;
}
function normWords(s){
 return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').split(/[^a-z0-9]+/).filter(w=>w.length>=3);
}
function wordSet(s){ return new Set(normWords(s)); }
function overlapCount(a,b){ let n=0; for(const w of a) if(b.has(w)) n++; return n; }
function articleKeywords(a){ return `${a?.keywords||''} ${a?.specialty||''}`.trim(); }
function relatedArticlesPage(current,list){
 const currentId=articleIdPage(current);
 const curTitle=wordSet(current.title||'');
 const curKeywords=wordSet(articleKeywords(current));
 const curDesc=wordSet(String(current.desc||'').replace(/<[^>]+>/g,' '));
 const curAll=new Set([...curTitle,...curKeywords]);
 const curSpecialty=String(current.specialty||'').trim().toLowerCase();
 const candidates=list.filter(a=>a && articleIdPage(a)!==currentId && a.published!==false)
   .map(a=>{
     const titleWords=wordSet(a.title||'');
     const keywordWords=wordSet(articleKeywords(a));
     const descWords=wordSet(String(a.desc||'').replace(/<[^>]+>/g,' '));
     const sameSpecialty=curSpecialty && String(a.specialty||'').trim().toLowerCase()===curSpecialty;
     const keywordOverlap=overlapCount(curKeywords,keywordWords);
     const titleOverlap=overlapCount(curTitle,titleWords);
     const titleKeywordOverlap=overlapCount(curAll,titleWords);
     const descOverlap=overlapCount(curDesc,descWords);
     let score=0;
     if(sameSpecialty) score+=45;
     score += Math.min(keywordOverlap,8)*7;
     score += Math.min(titleOverlap,5)*5;
     score += Math.min(titleKeywordOverlap,6)*2;
     score += Math.min(descOverlap,4)*1;
     if(curSpecialty && String(a.specialty||'').trim()) {
       const aSpecWords=wordSet(a.specialty);
       const curSpecWords=wordSet(current.specialty||'');
       score += overlapCount(curSpecWords,aSpecWords)*3;
     }
     return {a,score,keywordOverlap,titleOverlap,sameSpecialty};
   })
   .sort((x,y)=>y.score-x.score || y.keywordOverlap-x.keywordOverlap || y.titleOverlap-x.titleOverlap || String(x.a.title||'').localeCompare(String(y.a.title||''),'vi'));

 // Chọn tối đa 4 bài theo điểm liên quan. Ưu tiên bài cùng chuyên môn và có giao nhau về từ khóa.
 const selected=[];
 for(const item of candidates){
   if(selected.length>=4) break;
   if(item.score<=0) continue;
   selected.push(item);
 }
 // Nếu danh sách quá ít, bổ sung bài còn lại để người đọc luôn có đường dẫn đọc tiếp.
 if(selected.length<Math.min(4,candidates.length)){
   for(const item of candidates){
     if(selected.length>=4) break;
     if(!selected.includes(item)) selected.push(item);
   }
 }
 return selected.map(x=>x.a);
}
function renderRelatedPage(current,list){
 const rel=relatedArticlesPage(current,list);
 if(!rel.length) return '';
 const cards=rel.map(a=>{const image=String(a.image||a.seoImage||'').trim();return `<a class="related-card" href="${escPage(articleUrlPage(a))}">${image?`<img class="related-card-image" src="${escPage(image)}" alt="${escPage(a.title||'')}" loading="lazy" decoding="async">`:''}<div class="related-tag">${escPage(a.specialty||'')}</div><h3>${escPage(a.title||'')}</h3><p>${escPage(String(a.desc||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,150))}</p><span>Đọc bài viết →</span></a>`}).join('');
 return `<section class="related-articles" aria-labelledby="relatedTitle"><div class="related-head"><div><p class="article-tag">GỢI Ý ĐỌC THÊM</p><h2 id="relatedTitle">Bài viết liên quan</h2></div><a class="text-link" href="index.html#articles">Xem tất cả bài viết →</a></div><div class="related-grid">${cards}</div></section>`;
}

function linkifyArticleContentPage(html){
  const host=document.createElement('div');
  host.innerHTML=String(html||'');
  const skip=new Set(['A','SCRIPT','STYLE','CODE','PRE','TEXTAREA']);
  const walker=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);
  const nodes=[];
  let node;
  while(node=walker.nextNode()){
    if(node.parentElement && !skip.has(node.parentElement.tagName)) nodes.push(node);
  }
  const urlRe=/\bhttps?:\/\/[^\s<>"']+/gi;
  const trimTrailing=/[.,!?;:)\]}]+$/;
  for(const textNode of nodes){
    const text=textNode.nodeValue||'';
    if(!urlRe.test(text)){urlRe.lastIndex=0;continue;}
    urlRe.lastIndex=0;
    const frag=document.createDocumentFragment();
    let last=0,m;
    while((m=urlRe.exec(text))){
      let raw=m[0], clean=raw, trailing='';
      while(trimTrailing.test(clean)){
        trailing=clean.slice(-1)+trailing; clean=clean.slice(0,-1);
      }
      if(!clean) continue;
      if(m.index>last) frag.appendChild(document.createTextNode(text.slice(last,m.index)));
      const a=document.createElement('a');
      a.href=clean;
      a.textContent=clean;
      a.className='article-inline-link';
      try{
        const u=new URL(clean,location.href);
        if(u.origin!==location.origin){
          a.target='_blank';
          a.rel='noopener noreferrer';
        }
      }catch(e){}
      frag.appendChild(a);
      if(trailing) frag.appendChild(document.createTextNode(trailing));
      last=m.index+raw.length;
    }
    if(last<text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    if(frag.childNodes.length) textNode.parentNode.replaceChild(frag,textNode);
  }
  return host.innerHTML;
}

  function normalizeNumberedArticleHeadings(container){
    if(!container) return;
    const bodies = container.matches?.('.article-full') ? [container] : Array.from(container.querySelectorAll?.('.article-full')||[]);
    for(const body of bodies){
      for(const p of body.querySelectorAll(':scope > p')){
        if(p.classList.contains('article-numbered-heading')) continue;
        const text=String(p.textContent||'').replace(/\s+/g,' ').trim();
        if(text.length<=180 && /^\d{1,2}(?:\.\d+)*[.)]\s+\S/.test(text)) p.classList.add('article-numbered-heading');
      }
    }
  }
function normalizeArticleTextPage(s){
 return String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim().toLowerCase();
}
function stripDuplicateLeadingTitlePage(content,title,seoTitle=''){
 let out=String(content||'');
 const targets=new Set([normalizeArticleTextPage(title),normalizeArticleTextPage(seoTitle)].filter(Boolean));
 // Ignore blank editor paragraphs before checking for a duplicated article title.
 for(let i=0;i<8;i++){
   const empty=out.match(/^\s*<p\b[^>]*>(?:\s|&nbsp;|&#160;|<br\s*\/?\s*>)*<\/p>\s*/i);
   if(empty){out=out.slice(empty[0].length);continue;}
   const m=out.match(/^\s*<(h[1-6]|p|div|section|article|strong|b)\b[^>]*>([\s\S]*?)<\/\1>\s*/i);
   if(!m) break;
   const text=normalizeArticleTextPage(m[2]);
   if(targets.has(text)){out=out.slice(m[0].length);continue;}
   break;
 }
 return out;
}

function formatPublishedDate(a){
 const raw=a?.publishedAt || a?.createdAt || a?.created_at || a?.date || '';
 if(!raw) return '';
 const d=new Date(raw);
 if(Number.isNaN(d.getTime())) return '';
 return new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'}).format(d);
}
function youtubeVideoIdPage(url){
 const raw=String(url||'').trim(); if(!raw)return '';
 try{const u=new URL(raw);const host=u.hostname.replace(/^www\./,'').toLowerCase();
  if(host==='youtu.be')return (u.pathname.split('/').filter(Boolean)[0]||'').slice(0,20);
  if(host==='youtube.com'||host==='m.youtube.com'||host==='youtube-nocookie.com'){
   if(u.pathname==='/watch')return (u.searchParams.get('v')||'').slice(0,20);
   const p=u.pathname.split('/').filter(Boolean);if(['shorts','embed','live'].includes(p[0]))return (p[1]||'').slice(0,20);
  }}catch(e){} return '';
}
function wrapArticleTables(root){
 root.querySelectorAll('.article-full table').forEach(table=>{
   let frame=table.parentElement;
   if(!frame?.classList.contains('article-table-wrap')){
     frame=document.createElement('div');
     frame.className='article-table-wrap';
     frame.setAttribute('role','region');
     frame.setAttribute('aria-label','Bảng dữ liệu, vuốt ngang để xem các cột còn lại');
     frame.setAttribute('tabindex','0');
     table.parentNode.insertBefore(frame,table);
     frame.appendChild(table);
   }
   const rows=Array.from(table.rows||[]);
   const columns=rows.reduce((max,row)=>Math.max(max,Array.from(row.cells||[]).reduce((sum,cell)=>sum+Math.max(1,Number(cell.colSpan)||1),0)),0);
   const minWidth=Math.max(300,Math.min(1100,columns*145));
   table.style.width='max-content';
   table.style.minWidth=minWidth+'px';
   table.style.maxWidth='none';
   table.style.tableLayout='auto';
 });
}
function renderArticleVideoPage(a){
 const id=youtubeVideoIdPage(a?.videoUrl||a?.video||''); if(!id)return '';
 return `<div class="article-video-wrap"><iframe src="https://www.youtube-nocookie.com/embed/${escPage(id)}" title="${escPage(a?.title||'Video bài viết')}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe></div>`;
}
function setMeta(a){
 const title=(a.seoTitle||a.title||'Bài viết') .trim(); document.title=title;
 const fallbackDesc=String(a.desc||a.content||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim().slice(0,160);
 const desc=String(a.seoDescription||fallbackDesc||'Kiến thức Sản Phụ khoa của Th.BSNT Lê Nam Hùng.').trim().slice(0,160);
 const canonical=new URL(articleUrlPage(a),location.href).href;
 upsertMeta('description',desc); upsertMeta('robots','index,follow');
 upsertMeta('og:title',title,'property'); upsertMeta('og:description',desc,'property'); upsertMeta('og:type','article','property'); upsertMeta('og:url',canonical,'property');
 const image=String(a.seoImage||a.image||'').trim(); if(image)upsertMeta('og:image',image,'property');
 if(a.keywords)upsertMeta('keywords',String(a.keywords).trim());
 upsertLink('canonical',canonical);
 const old=document.getElementById('articleStructuredData'); if(old)old.remove();
 const schema={"@context":"https://schema.org","@type":"BlogPosting","headline":String(a.title||'').trim(),"description":desc,"author":{"@type":"Person","name":"Th.BSNT Lê Nam Hùng","url":"https://bslenamhung.github.io/#about"},"mainEntityOfPage":{"@type":"WebPage","@id":canonical},"url":canonical};
 if(image)schema.image=[image];
 if(a.specialty)schema.articleSection=String(a.specialty);
 if(a.keywords)schema.keywords=String(a.keywords);
 const videoId=youtubeVideoIdPage(a?.videoUrl||a?.video||'');
 if(videoId){schema.video={"@type":"VideoObject","name":String(a.title||'Video bài viết'),"embedUrl":`https://www.youtube-nocookie.com/embed/${videoId}`};if(image)schema.video.thumbnailUrl=image;if(a.publishedAt)schema.video.uploadDate=a.publishedAt;}
 if(a.publishedAt)schema.datePublished=a.publishedAt; if(a.updatedAt)schema.dateModified=a.updatedAt;
 const sc=document.createElement('script');sc.type='application/ld+json';sc.id='articleStructuredData';sc.textContent=JSON.stringify(schema);document.head.appendChild(sc);
}
(async()=>{
 document.getElementById('year').textContent=new Date().getFullYear();
 const root=document.getElementById('articlePage'); const params=new URLSearchParams(location.search); const id=params.get('id')||''; const requestedSlug=params.get('slug')||((location.pathname.match(/\/bai-viet\/([^/]+)\.html$/)||[])[1]||'');
 const data=await loadSite(); const list=Array.isArray(data.articles)?data.articles:[];
 const normalizedRequestedSlug=decodeURIComponent(requestedSlug).toLowerCase();
 const a=list.find(x=>x&&x.published!==false&&(articleIdPage(x)===id||String(x.id||'')===id||(requestedSlug&&articleSlugPage(x).toLowerCase()===normalizedRequestedSlug)));
 if(!a){root.innerHTML='<div class="empty"><h2>Không tìm thấy bài viết</h2><p>Bài viết có thể đã được thay đổi hoặc đường dẫn không còn hợp lệ.</p><p><a class="btn primary" href="index.html#articles">← Quay lại bài viết</a></p></div>';return}
 const publishedDate=formatPublishedDate(a); const coverImage=String(a.image||a.seoImage||'').trim(); const cleanContent=linkifyArticleContentPage(stripDuplicateLeadingTitlePage(a.content,a.title,a.seoTitle)); setMeta(a); root.innerHTML=`<article><div class="article-tag">${escPage(a.specialty||'')}</div><h1>${escPage(a.title||'')}</h1>${coverImage?`<img class="article-page-cover" src="${escPage(coverImage)}" alt="${escPage(a.title||'')}" loading="eager">`:''}${renderArticleVideoPage(a)}<p class="article-page-desc">${escPage(a.desc||'')}</p><div class="article-full">${cleanContent}</div>${publishedDate?`<div class="article-published-date">📅 Ngày xuất bản: <strong>${publishedDate}</strong></div>`:''}<p style="margin-top:32px"><a class="btn secondary" href="index.html#articles">← Xem các bài viết khác</a></p>${renderRelatedPage(a,list)}</article>`; wrapArticleTables(root);
 normalizeNumberedArticleHeadings(root);
 recordArticleViewPage(a);
})();
