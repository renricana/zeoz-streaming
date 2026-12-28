import { titles,categories,featuredId,safeHttps,hasPlayback,findTitles,resolveTitle,resolveSource,mergeCatalog } from './catalog.js';
const $=id=>document.getElementById(id);
const els={rows:$('rows'),search:$('search'),hero:$('hero'),count:$('result-count'),title:$('collection-title'),watch:$('watch'),player:$('player'),status:$('catalog-status')};
let view='Home',active=null,episode=null,previousFocus=null, remote=[],discovery=[],pending=false,failed=[],timer=null,controller=null,generation=0,watchGeneration=0,visibleCatalog=titles;
let saved=[],savedMetadata={};try{const value=JSON.parse(localStorage.getItem('zeoz-list')||'[]');saved=Array.isArray(value)?value.filter(x=>typeof x==='string').slice(0,150):[];const m=JSON.parse(localStorage.getItem('zeoz-saved-metadata-v1')||'{}');if(m&&typeof m==='object')savedMetadata=m}catch{}
const external=new Map();
function element(tag, className='', text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
function button(label,cls,fn){const b=element('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
function externalLink(label,value,cls='btn secondary'){const href=safeHttps(value);if(!href)return null;const a=element('a',cls,label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function updateSaved(){try{localStorage.setItem('zeoz-list',JSON.stringify(saved));localStorage.setItem('zeoz-saved-metadata-v1',JSON.stringify(savedMetadata))}catch{}}
function getTitle(id){return visibleCatalog.find(t=>t.id===id)||resolveTitle(id)||external.get(id)||savedMetadata[id]||null}
function toggleSave(id){if(saved.includes(id)){saved=saved.filter(x=>x!==id);delete savedMetadata[id]}else if(saved.length<150){saved=[...saved,id];const t=getTitle(id);if(t&&!resolveTitle(id))savedMetadata[id]={id:t.id,title:t.title,category:t.category,year:t.year,genre:t.genre,synopsis:t.synopsis,poster:t.poster,colors:t.colors,listing:t.listing,official:t.official,provider:t.provider};}updateSaved();render();if(active)updateWatchlist();}
function updateWatchlist(){if(active)$('watchlist-toggle').textContent=saved.includes(active.id)?'✓ Remove from My List':'+ Add to My List';}
function makeCard(t){
 const card=element('article','card'),cover=button('','card-cover',()=>navigateWatch(t.id));cover.setAttribute('aria-label','View '+t.title);
 cover.style.setProperty('--c1',t.colors?.[0]||'#3e5272');cover.style.setProperty('--c2',t.colors?.[1]||'#111b31');
 const art=element('div','cover-art'),fallback=element('span','cover-title',t.title);art.append(fallback);cover.append(art);
 if(safeHttps(t.poster)){const img=element('img');img.alt='';img.decoding='async';img.loading='lazy';img.src=safeHttps(t.poster);img.addEventListener('load',()=>fallback.hidden=true);img.addEventListener('error',()=>img.remove());cover.append(img);}
 cover.append(element('span','pill',t.category==='TV Series'?'SERIES':t.category==='Movies'?'MOVIE':'ANIME'));
 const ready=hasPlayback(t);const status=element('span','cover-status');status.append(element('span','',ready?'●':'○'),document.createTextNode(ready?' STREAM AVAILABLE':t.listing?' CATALOG LISTING':' SOURCE PENDING'));cover.append(status);card.append(cover);
 const save=button(saved.includes(t.id)?'✓':'+','save',()=>toggleSave(t.id));save.setAttribute('aria-pressed',String(saved.includes(t.id)));save.setAttribute('aria-label',(saved.includes(t.id)?'Remove ':'Save ')+t.title+' to My List');card.append(save);
 const info=element('div','card-info');info.append(button(t.title,'card-title',()=>navigateWatch(t.id)));info.append(element('div','card-meta',[t.year,t.genre].filter(Boolean).join(' · ')));if(t.provider)info.append(element('span','provider-label',t.provider));info.append(button(ready?'▶  Watch now':'View details','card-action',()=>navigateWatch(t.id)));card.append(info);return card;
}
function render(){
 const query=els.search.value.trim();
 const local=view==='My List'?mergeCatalog(titles,Object.values(savedMetadata)):mergeCatalog(titles,discovery);
 visibleCatalog=mergeCatalog(local,remote);
 // Providers match synonyms and transliterations as well as literal titles.
 const localMatches=findTitles(local,query,view,saved), ids=new Set(localMatches.map(t=>t.id));
 if(query&&view!=='My List')for(const t of remote)if(view==='Home'||t.category===view)ids.add(t.id);
 const list=visibleCatalog.filter(t=>(query&&view!=='My List'?(ids.has(t.id)||remote.some(r=>r.title===t.title&&r.category===t.category&&r.year===t.year)):findTitles([t],query,view,saved).length));
 els.hero.hidden=view!=='Home'||!!query;
 document.querySelectorAll('nav [data-view]').forEach(b=>{b.classList.toggle('selected',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false')});
 els.title.textContent=query?'Search results':view==='Home'?'Discover something new':view==='My List'?'Your watchlist':view;
 els.count.textContent=list.length+' '+(list.length===1?'title':'titles')+(pending?' · searching…':'');
 els.status.replaceChildren();
 if(pending)els.status.append(element('span','',query?'Searching live movie, anime and TV catalogs…':'Loading more titles…'));
 else if(failed.length){els.status.append(element('span','','Some live catalogs are temporarily unavailable: '+failed.join(', ')+'. '),button('Retry','text-btn',()=>loadCatalog(query,true)))}
 else if(view!=='My List')els.status.append(element('span','',query.length===1?'Enter at least two letters to search live catalogs.':'Search any title · live listings · no sign-up'));
 els.rows.replaceChildren();
 if(!list.length){const empty=element('div','empty');const inner=element('div');inner.append(element('strong','',pending?'Searching the catalogs…':view==='My List'?'Your list is empty':'No matching titles'),element('span','',pending?'More results will appear shortly.':view==='My List'?'Save your favorites using the + button.':'Try a different title or clear your search.'));empty.append(inner);els.rows.append(empty);return;}
 const groups=view==='Home'&&!query?categories:[null];for(const cat of groups){const group=cat?list.filter(t=>t.category===cat):list;if(!group.length)continue;
 const shelf=element('section','shelf');if(cat){const heading=element('div','shelf-heading');heading.append(element('h3','',cat),button('View all ↗','text-btn',()=>setView(cat)));shelf.append(heading)}
 const grid=element('div','cards');group.forEach(t=>grid.append(makeCard(t)));shelf.append(grid);els.rows.append(shelf);}
}
async function loadCatalog(query='',force=false){
 query=query.trim();if(view==='My List'||query.length===1){controller?.abort();generation++;pending=false;remote=[];failed=[];render();return}
 if(!force&&!query&&discovery.length){remote=[];pending=false;failed=[];render();return}
 controller?.abort();const req=new AbortController();controller=req;const current=++generation;
 pending=true;failed=[];remote=[];render();
 const params=new URLSearchParams({q:query,category:query&&view!=='Home'?view:'All'});
 try{const res=await fetch('./api/catalog?'+params,{signal:req.signal,headers:{Accept:'application/json'}});
 if(!res.ok)throw new Error('Search unavailable');const data=await res.json();if(current!==generation)return;
 if(!Array.isArray(data.results))throw new Error('Invalid response');data.results.forEach(t=>external.set(t.id,t));
 if(query)remote=data.results;else discovery=mergeCatalog(discovery,data.results);failed=Array.isArray(data.failed)?data.failed:[];
 }catch(e){if(current!==generation||e.name==='AbortError')return;failed=['online search'];}
 finally{if(current===generation){pending=false;render()}}
}
function queueSearch(){clearTimeout(timer);controller?.abort();generation++;pending=els.search.value.trim().length>=2&&view!=='My List';remote=[];failed=[];render();timer=setTimeout(()=>loadCatalog(els.search.value),420)}
function setView(next){view=next;clearTimeout(timer);controller?.abort();generation++;els.search.value='';remote=[];failed=[];pending=false;if(els.watch.open)closeWatch();render();if(view!=='My List')loadCatalog();if(next!=='Home')$('collection').scrollIntoView({behavior:'smooth'});else window.scrollTo({top:0,behavior:'smooth'});}
function navigateWatch(id,ep){previousFocus=document.activeElement;location.hash='watch/'+encodeURIComponent(id)+(ep?'/'+encodeURIComponent(ep):'');}
function openDialog(){if(!els.watch.open){els.watch.showModal();document.body.style.overflow='hidden';}}
async function showWatch(id,ep){
 let t=getTitle(id);const request=++watchGeneration;
 if(!t){$('watch-title').textContent='Loading title…';$('watch-category').textContent='CATALOG';$('watch-year').textContent='';$('watch-description').textContent='';$('source').textContent='';$('episodes').replaceChildren();els.player.replaceChildren(unavailable('Loading details','Please wait a moment.'));openDialog();
 try{const res=await fetch('./api/catalog?'+new URLSearchParams({id}));if(!res.ok)throw new Error();t=(await res.json()).item;if(!t)throw new Error();external.set(t.id,t)}catch{if(request===watchGeneration){$('watch-title').textContent='Title unavailable';els.player.replaceChildren(unavailable('Could not load this title','Return to the catalog and try again.'))}return}
 }
 if(request!==watchGeneration)return;
 active=t;episode=t.episodes?.find(e=>e.id===ep)||t.episodes?.[0]||null;
 $('watch-title').textContent=t.title;$('watch-category').textContent=t.category.toUpperCase();$('watch-year').textContent=t.year;$('watch-description').textContent=t.synopsis;updateWatchlist();
 els.player.replaceChildren();
 const source=resolveSource(t,episode?.id),url=safeHttps(source?.url);
 if(url&&source?.type==='video'){
  const video=element('video');video.controls=true;video.playsInline=true;video.preload='none';video.src=url;video.setAttribute('aria-label',t.title+' video');
  video.addEventListener('error',()=>{els.player.replaceChildren(unavailable('Playback could not load','Please try again later or check the authorized source.'));});els.player.append(video);
 }else if(url&&source?.type==='embed'){
  const frame=element('iframe');frame.src=url;frame.title=t.title+' video player';frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');els.player.append(frame);
 }else {const wrap=unavailable('Explore official availability','No authorized stream has been connected for this title. Check the official listing for viewing options.');const link=externalLink(t.official?'Visit official site ↗':'View catalog listing ↗',t.official||t.listing,'btn primary');if(link)wrap.append(link);els.player.append(wrap);}
 const episodeWrap=$('episodes');episodeWrap.replaceChildren();if(t.episodes?.length){episodeWrap.className='episodes';episodeWrap.append(element('h3','','Episodes'));t.episodes.forEach(e=>{const b=button(e.title,'episode'+(episode?.id===e.id?' active':''),()=>navigateWatch(t.id,e.id));b.setAttribute('aria-pressed',String(episode?.id===e.id));episodeWrap.append(b);});}
 const credit=$('source');credit.replaceChildren(document.createTextNode(source?.credit||('Catalog information: '+(t.provider||'local listing'))));const ref=externalLink(source?.reference?'View source and rights ↗':'View metadata listing ↗',source?.reference||t.listing,'source-link');if(ref)credit.append(document.createTextNode('  '),ref);
 openDialog();
}
function unavailable(title,description){const wrap=element('div','unavailable');wrap.append(element('strong','',title),element('p','',description));return wrap;}
function cleanupWatch(){watchGeneration++;els.player.replaceChildren();document.body.style.overflow='';active=null;episode=null;if(previousFocus?.isConnected)previousFocus.focus();previousFocus=null;}
function closeWatch(){if(els.watch.open)els.watch.close();cleanupWatch();if(location.hash.startsWith('#watch/'))location.hash='home';}
function syncRoute(){const parts=location.hash.slice(1).split('/');if(parts[0]==='watch'&&parts[1]){try{showWatch(decodeURIComponent(parts[1]),parts[2]?decodeURIComponent(parts[2]):null)}catch{location.hash='home'}}else if(els.watch.open){els.watch.close();cleanupWatch();}}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
document.querySelectorAll('a[href="#home"]').forEach(a=>a.addEventListener('click',()=>setView('Home')));
els.search.addEventListener('input',queueSearch);
$('hero-play').addEventListener('click',()=>navigateWatch(featuredId));$('hero-info').addEventListener('click',()=>$('collection').scrollIntoView({behavior:'smooth'}));
$('featured-caption').textContent='FEATURED CLASSIC · '+resolveTitle(featuredId).title+' · '+resolveTitle(featuredId).year;
$('close-watch').addEventListener('click',closeWatch);$('watchlist-toggle').addEventListener('click',()=>{if(active)toggleSave(active.id)});
els.watch.addEventListener('cancel',e=>{e.preventDefault();closeWatch()});els.watch.addEventListener('click',e=>{if(e.target===els.watch)closeWatch()});
window.addEventListener('hashchange',syncRoute);render();syncRoute();loadCatalog();
