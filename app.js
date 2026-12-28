import { titles,categories,featuredId,safeHttps,hasPlayback,findTitles,resolveTitle,resolveSource } from './catalog.js';
const $=id=>document.getElementById(id);
const els={rows:$('rows'),search:$('search'),hero:$('hero'),count:$('result-count'),title:$('collection-title'),watch:$('watch'),player:$('player')};
let view='Home',active=null,episode=null,previousFocus=null;
let saved=[];try{const value=JSON.parse(localStorage.getItem('zeoz-list')||'[]');saved=Array.isArray(value)?value.filter(x=>typeof x==='string'):[]}catch{}
function element(tag, className='', text){const e=document.createElement(tag);if(className)e.className=className;if(text!==undefined)e.textContent=text;return e;}
function button(label,cls,fn){const b=element('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;}
function updateSaved(){try{localStorage.setItem('zeoz-list',JSON.stringify(saved))}catch{}}
function toggleSave(id){saved=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];updateSaved();render();if(active)updateWatchlist();}
function updateWatchlist(){if(active)$('watchlist-toggle').textContent=saved.includes(active.id)?'✓ Remove from My List':'+ Add to My List';}
function makeCard(t){
 const card=element('article','card'),cover=button('','card-cover',()=>navigateWatch(t.id));cover.setAttribute('aria-label','View '+t.title);
 cover.style.setProperty('--c1',t.colors[0]);cover.style.setProperty('--c2',t.colors[1]);
 const art=element('div','cover-art'),fallback=element('span','cover-title',t.title);art.append(fallback);cover.append(art);
 if(safeHttps(t.poster)){const img=element('img');img.alt='';img.decoding='async';img.loading='lazy';img.src=safeHttps(t.poster);img.addEventListener('load',()=>fallback.hidden=true);img.addEventListener('error',()=>img.remove());cover.append(img);}
 cover.append(element('span','pill',t.category==='TV Series'?'SERIES':t.category==='Movies'?'MOVIE':'ANIME'));
 const ready=hasPlayback(t);const status=element('span','cover-status');status.append(element('span','',ready?'●':'○'),document.createTextNode(ready?' AVAILABLE':' SOURCE PENDING'));cover.append(status);card.append(cover);
 const save=button(saved.includes(t.id)?'✓':'+','save',()=>toggleSave(t.id));save.setAttribute('aria-pressed',String(saved.includes(t.id)));save.setAttribute('aria-label',(saved.includes(t.id)?'Remove ':'Save ')+t.title+' to My List');card.append(save);
 const info=element('div','card-info');info.append(button(t.title,'card-title',()=>navigateWatch(t.id)));info.append(element('div','card-meta',[t.year,t.genre].join(' · ')));info.append(button(ready?'▶  Watch now':'View details','card-action',()=>navigateWatch(t.id)));card.append(info);return card;
}
function render(){
 const query=els.search.value;const list=findTitles(titles,query,view,saved);
 els.hero.hidden=view!=='Home'||!!query.trim();
 document.querySelectorAll('nav [data-view]').forEach(b=>{b.classList.toggle('selected',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false')});
 els.title.textContent=query.trim()?'Search results':view==='Home'?'Discover something new':view==='My List'?'Your watchlist':view;
 els.count.textContent=list.length+' '+(list.length===1?'title':'titles');
 els.rows.replaceChildren();
 if(!list.length){const empty=element('div','empty');const inner=element('div');inner.append(element('strong','',view==='My List'?'Your list is empty':'No matching titles'),element('span','',view==='My List'?'Save your favorites using the + button.':'Try a different title or clear your search.'));empty.append(inner);els.rows.append(empty);return;}
 const groups=view==='Home'&&!query.trim()?categories:[null];for(const cat of groups){const group=cat?list.filter(t=>t.category===cat):list;if(!group.length)continue;
 const shelf=element('section','shelf');if(cat){const heading=element('div','shelf-heading');heading.append(element('h3','',cat),button('View all ↗','text-btn',()=>setView(cat)));shelf.append(heading)}const grid=element('div','cards');group.forEach(t=>grid.append(makeCard(t)));shelf.append(grid);els.rows.append(shelf);}
}
function setView(next){view=next;els.search.value='';if(els.watch.open)closeWatch();render();if(next!=='Home')$('collection').scrollIntoView({behavior:'smooth'});else window.scrollTo({top:0,behavior:'smooth'});}
function navigateWatch(id,ep){previousFocus=document.activeElement;location.hash='watch/'+encodeURIComponent(id)+(ep?'/'+encodeURIComponent(ep):'');}
function showWatch(id,ep){
 const t=resolveTitle(id);if(!t){location.hash='home';return;}active=t;episode=t.episodes?.find(e=>e.id===ep)||t.episodes?.[0]||null;
 $('watch-title').textContent=t.title;$('watch-category').textContent=t.category.toUpperCase();$('watch-year').textContent=t.year;$('watch-description').textContent=t.synopsis;updateWatchlist();
 els.player.replaceChildren();
 const source=resolveSource(t,episode?.id),url=safeHttps(source?.url);
 if(url&&source?.type==='video'){
  const video=element('video');video.controls=true;video.playsInline=true;video.preload='none';video.src=url;video.setAttribute('aria-label',t.title+' video');
  video.addEventListener('error',()=>{els.player.replaceChildren(unavailable('Playback could not load','Please try again later or check the authorized source.'));});els.player.append(video);
 }else if(url&&source?.type==='embed'){
  const frame=element('iframe');frame.src=url;frame.title=t.title+' video player';frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='no-referrer';frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation');els.player.append(frame);
 }else els.player.append(unavailable('Playback not available yet','This title is cataloged. An authorized streaming source has not been linked.'));
 const episodeWrap=$('episodes');episodeWrap.replaceChildren();if(t.episodes?.length){episodeWrap.className='episodes';episodeWrap.append(element('h3','','Episodes'));t.episodes.forEach(e=>{const b=button(e.title,'episode'+(episode?.id===e.id?' active':''),()=>navigateWatch(t.id,e.id));b.setAttribute('aria-pressed',String(episode?.id===e.id));episodeWrap.append(b);});}
 const credit=$('source');credit.replaceChildren(document.createTextNode(source?.credit||'Source pending'));if(safeHttps(source?.reference)){const ref=element('a','','  View source and rights');ref.href=safeHttps(source.reference);ref.target='_blank';ref.rel='noopener noreferrer';credit.append(ref);}
 if(!els.watch.open){els.watch.showModal();document.body.style.overflow='hidden';}
}
function unavailable(title,description){const wrap=element('div','unavailable');wrap.append(element('strong','',title),element('p','',description));return wrap;}
function cleanupWatch(){els.player.replaceChildren();document.body.style.overflow='';active=null;episode=null;if(previousFocus?.isConnected)previousFocus.focus();previousFocus=null;}
function closeWatch(){if(els.watch.open)els.watch.close();cleanupWatch();if(location.hash.startsWith('#watch/'))location.hash='home';}
function syncRoute(){const parts=location.hash.slice(1).split('/');if(parts[0]==='watch'&&parts[1]){try{showWatch(decodeURIComponent(parts[1]),parts[2]?decodeURIComponent(parts[2]):null)}catch{location.hash='home'}}else if(els.watch.open){els.watch.close();cleanupWatch();}}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setView(b.dataset.view)));
document.querySelectorAll('a[href="#home"]').forEach(a=>a.addEventListener('click',()=>setView('Home')));
els.search.addEventListener('input',()=>{if(view!=='My List')view='Home';render();});
$('hero-play').addEventListener('click',()=>navigateWatch(featuredId));$('hero-info').addEventListener('click',()=>$('collection').scrollIntoView({behavior:'smooth'}));
$('featured-caption').textContent='FEATURED CLASSIC · '+resolveTitle(featuredId).title+' · '+resolveTitle(featuredId).year;
$('close-watch').addEventListener('click',closeWatch);$('watchlist-toggle').addEventListener('click',()=>{if(active)toggleSave(active.id)});
els.watch.addEventListener('cancel',e=>{e.preventDefault();closeWatch()});els.watch.addEventListener('click',e=>{if(e.target===els.watch)closeWatch()});
window.addEventListener('hashchange',syncRoute);render();syncRoute();
