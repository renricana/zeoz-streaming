// Title metadata is separate from streaming rights. Add only approved HTTPS media sources.
const commons = file => 'https://commons.wikimedia.org/wiki/Special:Redirect/file/' + encodeURIComponent(file);
const source = file => ({type:'video',url:commons(file),credit:'Silent public-domain film, Wikimedia Commons.',reference:'https://commons.wikimedia.org/wiki/File:'+encodeURIComponent(file)});
const poster = file => commons(file)+'?width=600';
export const categories = ['Movies','Anime','TV Series'];
export const titles = [
  {id:'gold-rush',title:'The Gold Rush',category:'Movies',year:'1925',genre:'Comedy · Adventure',synopsis:'A lone prospector heads north in search of fortune and finds an unexpected adventure.',poster:poster('Gold rush poster.jpg'),source:source('The Gold Rush.webm'),colors:['#98613d','#252128']},
  {id:'train-robbery',title:'The Great Train Robbery',category:'Movies',year:'1903',genre:'Western',synopsis:'A landmark early silent Western following a daring train robbery.',poster:poster('Great train robbery still.jpg'),source:source('The Great Train Robbery (1903).webm'),colors:['#73644f','#1a1b20']},
  {id:'never-weaken',title:'Never Weaken',category:'Movies',year:'1921',genre:'Comedy',synopsis:'Harold Lloyd stars in a fast-moving silent comedy.',poster:poster('Never Weaken FilmPoster.jpeg'),source:source('Never Weaken (1921).webm'),colors:['#1e5666','#15202c']},
  {id:'just-pals',title:'Just Pals',category:'Movies',year:'1920',genre:'Western · Drama',synopsis:'A classic silent Western about friendship and second chances.',source:source('Just Pals (1920).webm'),colors:['#845c42','#31292d']},
  {id:'high-dizzy',title:'High and Dizzy',category:'Movies',year:'1920',genre:'Comedy',synopsis:'Harold Lloyd stars in a dizzying silent comedy.',source:source('High and Dizzy (1920).webm'),colors:['#485c6c','#242333']},
  {id:'i-do',title:'I Do',category:'Movies',year:'1921',genre:'Comedy',synopsis:'A silent American comedy short.',source:source('I Do (1921).webm'),colors:['#515d5c','#1e2d30']},
  {id:'inception',title:'Inception',category:'Movies',year:'2010',genre:'Sci-fi · Thriller',synopsis:'A skilled extractor enters dreams and attempts a seemingly impossible mission.',colors:['#314b68','#151728']},
  {id:'interstellar',title:'Interstellar',category:'Movies',year:'2014',genre:'Sci-fi · Adventure',synopsis:'A team of explorers undertakes a mission beyond Earth in search of a future for humanity.',colors:['#745248','#222332']},
  {id:'taro-train',title:'Tarô-san no kisha',category:'Anime',year:'1929',genre:'Animation',synopsis:'An early Japanese animated short by Yasuji Murata.',source:source('Tarô-san no kisha (1929).webm'),colors:['#505e70','#1c2435']},
  {id:'namakura',title:'Namakura Gatana',category:'Anime',year:'1917',genre:'Animation · Comedy',synopsis:'A samurai discovers that his newly acquired sword is less useful than he imagined.',poster:poster('Anime cell 1917.jpg'),colors:['#a36c4e','#362034']},
  {id:'animal-olympics',title:'The Animal Olympics',category:'Anime',year:'1928',genre:'Animation',synopsis:'Animals compete in a playful early Japanese animated film.',colors:['#536b42','#192f2d']},
  {id:'frieren',title:'Frieren: Beyond Journey’s End',category:'Anime',year:'2023',genre:'Fantasy · Adventure',synopsis:'An elven mage retraces the footsteps of an old adventure and learns what human lives mean.',colors:['#385e79','#142846']},
  {id:'jujutsu-kaisen',title:'Jujutsu Kaisen',category:'Anime',year:'2020',genre:'Action · Fantasy',synopsis:'A young athlete is thrust into a secret world of supernatural curses.',colors:['#722747','#281c3c']},
  {id:'les-vampires',title:'Les Vampires',category:'TV Series',year:'1915',genre:'Mystery · Classic serial',synopsis:'A journalist investigates an elusive criminal organization in this pioneering French silent serial.',poster:poster('Lesvampiresposter.jpg'),episodes:[
    {id:'ep1',title:'Episode 1 — The Severed Head',source:source('Les Vampires - La tête coupée (1915).webm')},
    {id:'ep2',title:'Episode 2 — The Ring That Kills',source:source('Les Vampires - La Bague qui tue (1915).webm')},
    {id:'ep3',title:'Episode 3 — The Red Cryptogram',source:source('Les Vampires - Le Cryptogramme rouge (1915).webm')},
    {id:'ep4',title:'Episode 4 — The Spectre',source:source('Les Vampires - Le Spectre (1916).webm')},
    {id:'ep5',title:'Episode 5 — The Escape of the Dead Man',source:source("Les Vampires - L'Evasion du mort (1916).webm")},
    {id:'ep6',title:'Episode 6 — Hypnotic Eyes',source:source('Les Vampires - Les Yeux qui fascinent (1916).webm')},
    {id:'ep7',title:'Episode 7 — Satanas',source:source('Les Vampires - Satanas(1916).webm')},
    {id:'ep8',title:'Episode 8 — The Master of Lightning'},
    {id:'ep9',title:'Episode 9 — The Poisoner',source:source("Les Vampires - L'Homme des poisons (1916).webm")},
    {id:'ep10',title:'Episode 10 — The Bloody Wedding',source:source('Les Vampires - Les Noces sanglantes (1916).webm')},
  ],colors:['#75462f','#221e30']},
  {id:'severance',title:'Severance',category:'TV Series',year:'2022',genre:'Sci-fi · Mystery',synopsis:'Office workers discover unsettling truths about a procedure separating work and personal memories.',colors:['#344b50','#121f28']},
  {id:'dark',title:'Dark',category:'TV Series',year:'2017',genre:'Mystery · Thriller',synopsis:'A disappearance in a small town reveals a web of secrets connecting several generations.',colors:['#546548','#1a2c24']},
  {id:'the-last-of-us',title:'The Last of Us',category:'TV Series',year:'2023',genre:'Drama · Adventure',synopsis:'Two survivors travel across a changed world and develop an unlikely bond.',colors:['#7a6941','#28271c']},
];
export const featuredId='gold-rush';
export function safeHttps(value) {try{const url=new URL(value);return url.protocol==='https:' && !url.username && !url.password ? url.href:null;}catch{return null;}}
export function hasPlayback(title){return !!(title?.source && safeHttps(title.source.url) || title?.episodes?.some(e=>e.source && safeHttps(e.source.url)));}
export function normalize(text){return String(text??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase().trim();}
export function findTitles(list,query='',view='Home',saved=[]){const q=normalize(query);return list.filter(t=>(view==='Home'||view==='My List'&&saved.includes(t.id)||t.category===view)&&(!q||normalize([t.title,t.category,t.genre,t.year].join(' ')).includes(q)));}
export function resolveTitle(id){return titles.find(t=>t.id===id)||null;}
export function resolveSource(title,episodeId){return title?.episodes?.length ? (title.episodes.find(e=>e.id===episodeId)||title.episodes[0]).source||null:title?.source||null;}

export function mergeCatalog(local,remote){
 const key=t=>normalize(t.title).replace(/[^\p{L}\p{N}]+/gu,'')+'|'+t.category+'|'+(t.year||'');
 const merged=new Map(local.map(t=>[key(t),{...t}]));
 for(const t of remote){const k=key(t), existing=merged.get(k); if(existing){merged.set(k,{...t,...existing,poster:existing.poster||t.poster,listing:existing.listing||t.listing,official:existing.official||t.official,provider:existing.provider||t.provider});}else merged.set(k,t)}
 return Array.from(merged.values());
}
