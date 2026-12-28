// Public metadata endpoints only. Playback never comes from a metadata provider.
const categories=['Movies','Anime','TV Series'];
const colors={Movies:['#3e5272','#111b31'],Anime:['#71345e','#211c38'],'TV Series':['#345d58','#172c37']};
const max=20;
const cache=new Map(), inflight=new Map();
const text=(value,limit=500)=>typeof value==='string'?value.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|amp|quot|lt|gt|#39);/g,m=>({'&nbsp;':' ','&amp;':'&','&quot;':'"','&lt;':'<','&gt;':'>','&#39;':"'"})[m]).replace(/\s+/g,' ').trim().slice(0,limit):'';
const url=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}};
const integer=value=>Number.isSafeInteger(Number(value))&&Number(value)>0?Number(value):null;
const year=value=>String(value??'').match(/^\d{4}/)?.[0]||'';
const list=value=>Array.isArray(value)?value:[];
const genre=(value)=>list(value).map(v=>text(typeof v==='string'?v:v?.name,50)).filter(Boolean).slice(0,3).join(' · ');
const record=(category,id,title,extra={})=>integer(id)&&text(title,180)?{id:extra.prefix+'-'+integer(id),title:text(title,180),category,year:extra.year||'',genre:extra.genre||category,synopsis:extra.synopsis||'No synopsis available.',colors:colors[category],...(extra.poster?{poster:extra.poster}:{}),...(extra.listing?{listing:extra.listing}:{}),...(extra.official?{official:extra.official}:{}),provider:extra.provider}:null;
export function mapMovie(m){
 if(m?.kind!=='feature-movie')return null;
 // Apple promo assets and previews are omitted; the listing links back to the store.
 return record('Movies',m.trackId,m.trackName,{prefix:'apple',provider:'Apple movie catalog',year:year(m.releaseDate),genre:text(m.primaryGenreName,80),synopsis:text(m.longDescription||m.shortDescription,650),listing:url(m.trackViewUrl),official:url(m.trackViewUrl)});
}
export function mapAnime(m){
 if(!m||['Rx - Hentai','Rx'].includes(m.rating)||list(m.explicit_genres).length)return null;
 return record('Anime',m.mal_id,m.title_english||m.title,{prefix:'mal',provider:'MyAnimeList via Jikan',year:year(m.year||m.aired?.from),genre:genre(m.genres),synopsis:text(m.synopsis,650),poster:url(m.images?.webp?.large_image_url||m.images?.jpg?.large_image_url||m.images?.jpg?.image_url),listing:url(m.url)});
}
export function mapSeries(m){
 if(!m)return null;
 return record('TV Series',m.id,m.name,{prefix:'tvmaze',provider:'TVmaze (CC BY-SA)',year:year(m.premiered),genre:genre(m.genres),synopsis:text(m.summary,650),poster:url(m.image?.original||m.image?.medium),listing:url(m.url),official:url(m.officialSite)});
}
const uniq=items=>Array.from(new Map(items.filter(Boolean).map(x=>[x.id,x])).values()).slice(0,max);
async function getJson(endpoint,fetcher){
 const response=await fetcher(endpoint,{headers:{accept:'application/json','user-agent':'ZeozCatalog/1.1'},signal:AbortSignal.timeout(6500),redirect:'error'});
 if(!response.ok)throw new Error('Catalog provider returned '+response.status);
 return response.json();
}
function endpoint(base,params){const u=new URL(base);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return u.href}
async function movies(q,fetcher){const data=await getJson(endpoint('https://itunes.apple.com/search',{term:q||'adventure',country:'us',media:'movie',entity:'movie',limit:max,explicit:'No',...(q?{attribute:'movieTerm'}:{})}),fetcher);return uniq(list(data.results).map(mapMovie))}
async function anime(q,fetcher){const u=q?endpoint('https://api.jikan.moe/v4/anime',{q,sfw:'true',limit:max,order_by:'members',sort:'desc'}):endpoint('https://api.jikan.moe/v4/top/anime',{sfw:'true',limit:max,filter:'airing'});const data=await getJson(u,fetcher);return uniq(list(data.data).map(mapAnime))}
async function series(q,fetcher){const u=q?endpoint('https://api.tvmaze.com/search/shows',{q}):endpoint('https://api.tvmaze.com/schedule',{country:'US',date:new Date().toISOString().slice(0,10)});const data=await getJson(u,fetcher);return uniq(list(data).map(r=>mapSeries(r.show)))}
const searchers={'Movies':movies,Anime:anime,'TV Series':series};
export function normalizeSearch(q){return String(q??'').trim().replace(/\s+/g,' ').slice(0,100)}
export async function searchCatalog({q='',category='All'}={},fetcher=globalThis.fetch){
 q=normalizeSearch(q);if(category!=='All'&&!categories.includes(category))throw Object.assign(new Error('Invalid category'),{status:400});
 if(q.length===1)return {results:[],failed:[]};
 const selected=category==='All'?categories:[category];
 const attempts=await Promise.allSettled(selected.map(c=>searchers[c](q,fetcher)));
 return {results:attempts.flatMap(a=>a.status==='fulfilled'?a.value:[]),failed:selected.filter((_,i)=>attempts[i].status==='rejected')};
}
export async function lookupCatalog(id,fetcher=globalThis.fetch){
 const match=/^(apple|mal|tvmaze)-([1-9]\d{0,11})$/.exec(String(id??''));
 if(!match)throw Object.assign(new Error('Invalid catalog ID'),{status:400});
 const [,prefix,num]=match;
 if(prefix==='apple'){const data=await getJson(endpoint('https://itunes.apple.com/lookup',{id:num,country:'us',entity:'movie'}),fetcher);return list(data.results).map(mapMovie).find(Boolean)||null}
 if(prefix==='mal'){const data=await getJson('https://api.jikan.moe/v4/anime/'+num,fetcher);return mapAnime(data.data)}
 return mapSeries(await getJson('https://api.tvmaze.com/shows/'+num,fetcher));
}
function memo(key,load){
 const now=Date.now(), entry=cache.get(key);if(entry&&entry.expires>now)return Promise.resolve(entry.value);if(inflight.has(key))return inflight.get(key);
 const p=load().then(value=>{if(!value?.failed?.length){cache.set(key,{value,expires:now+300000});if(cache.size>160)cache.delete(cache.keys().next().value)}return value}).finally(()=>inflight.delete(key));inflight.set(key,p);return p;
}
export async function catalogRequest(params){
 const id=params.get('id'),q=normalizeSearch(params.get('q')),category=params.get('category')||'All';
 if(id){const item=await memo('id:'+id,()=>lookupCatalog(id));return {item};}
 return memo('search:'+category+':'+q.toLowerCase(),()=>searchCatalog({q,category}));
}
