import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,esc} from './core.mjs';
import {safeRoutePath,validateSanitizedGpx} from './route-downloads.mjs';
import {storyUi} from './story-i18n.mjs';
import {metres} from './map-privacy.mjs';

export function elevationSeries(xml,lap){
 validateSanitizedGpx(xml);
 let points=[...xml.matchAll(/<trkpt lat="([^"]+)" lon="([^"]+)"><ele>([^<]+)<\/ele><\/trkpt>/g)].map(p=>[Number(p[1]),Number(p[2]),Number(p[3])]);
 if(points.length!==validateSanitizedGpx(xml))throw Error('Elevation profiles require elevation at every route point.');
 if(lap!=null){
  if(!Number.isInteger(lap.startPoint)||!Number.isInteger(lap.endPoint)||lap.startPoint<0||lap.endPoint<=lap.startPoint||lap.endPoint>=points.length)throw Error('Choose a complete lap within the prepared GPX.');
  points=points.slice(lap.startPoint,lap.endPoint+1);
  if(metres(points[0],points.at(-1))>60)throw Error('The selected profile lap must return to its starting area.');
 }
 let distance=0;
 const samples=points.map((point,index)=>{if(index)distance+=metres(points[index-1],point)/1000;return [distance,point[2]];});
 return {samples,distanceKm:distance};
}

// Keep the high and low points in each bucket rather than smoothing away hills.
export function profileSamples(samples,buckets=100){
 if(samples.length<=buckets*2+2)return samples;
 const result=[samples[0]],inner=samples.slice(1,-1),width=Math.ceil(inner.length/buckets);
 for(let i=0;i<inner.length;i+=width){
  const part=inner.slice(i,i+width);let low=0,high=0;
  part.forEach((p,j)=>{if(p[1]<part[low][1])low=j;if(p[1]>part[high][1])high=j;});
  for(const index of [...new Set([low,high])].sort((a,b)=>a-b))result.push(part[index]);
 }
 result.push(samples.at(-1));return result;
}

export function renderElevationProfiles(layers,lang='en'){
 const t=storyUi(lang);
 const figures=layers.filter(layer=>layer.kind==='personal'&&layer.routeFile).map(layer=>{
  if(!safeRoutePath(layer.routeFile))throw Error('Choose a prepared GPX for the elevation profile.');
  const {samples,distanceKm}=elevationSeries(readFileSync(resolve(root,'public','.'+layer.routeFile),'utf8'),layer.profileLap);
  const label=lang==='en'?(layer.profileLap?.label??(layer.profileLap?layer.label+': one lap':layer.label)):(layer.label+(layer.profileLap?': '+t.lap:''));
  if(distanceKm<=0)return '';
  const elevations=samples.map(p=>p[1]),min=Math.min(...elevations),max=Math.max(...elevations);
  const tick=Math.max(10,Math.ceil((max-min)/200)*50),bottom=Math.floor(min/tick)*tick,top=Math.max(bottom+tick,Math.ceil(max/tick)*tick);
  const x=d=>48+d/distanceKm*414,y=h=>146-(h-bottom)/(top-bottom)*110;
  const line=profileSamples(samples).map(([d,h],i)=>(i?'L':'M')+x(d).toFixed(1)+','+y(h).toFixed(1)).join(' ');
  const area=line+' L462,146 L48,146 Z',id='elevation-'+layer.id;
  const alt=h=>Math.round(h/10)*10,km=d=>Number(d.toFixed(1));
  const ticks=[bottom,(bottom+top)/2,top].map(h=>`<line x1="48" x2="462" y1="${y(h)}" y2="${y(h)}" class="profile-grid"/><text x="39" y="${y(h)+5}" text-anchor="end">${Math.round(h)}</text>`).join('');
  const distances=[0,distanceKm/2,distanceKm].map(d=>`<text x="${x(d)}" y="171" text-anchor="${d===0?'start':d===distanceKm?'end':'middle'}">${km(d)} km</text>`).join('');
  return `<details class="profile-disclosure" name="route-elevation-profiles" style="--profile-color:${esc(layer.color)}"><summary><span class="profile-route-color" aria-hidden="true"></span><span id="${id}-caption">${esc(label)}</span><span class="profile-chevron" aria-hidden="true"></span></summary><figure class="elevation-profile" aria-labelledby="${id}-caption">${layer.profileLap?`<p class="profile-lap-note">${esc(t.lapNote)}</p>`:''}<svg viewBox="0 0 480 190" role="img" aria-labelledby="${id}-title ${id}-desc"><title id="${id}-title">${esc(t.elevation)}: ${esc(label)}</title><desc id="${id}-desc">${km(distanceKm)} km. ${esc(t.profileStart)} ${alt(samples[0][1])} m ${esc(t.profileFinish)} ${alt(samples.at(-1)[1])} ${esc(t.seaLevel)}</desc><text x="48" y="19">${esc(t.height)}</text>${ticks}<path d="${area}" class="profile-area"/><path d="${line}" class="profile-line"/><circle cx="48" cy="${y(samples[0][1])}" r="3.5" class="profile-end"/><circle cx="462" cy="${y(samples.at(-1)[1])}" r="3.5" class="profile-end"/>${distances}</svg><p class="profile-endpoints"><span>${esc(t.start)} ~${alt(samples[0][1])} m</span><span>${esc(t.finish)} ~${alt(samples.at(-1)[1])} m</span></p></figure></details>`;
 }).filter(Boolean);
 return figures.length?`<section class="route-elevations" aria-labelledby="elevation-profiles-title"><h3 id="elevation-profiles-title">${esc(figures.length===1?t.elevation:t.elevations)}</h3>${figures.join('')}<p class="profile-note">${esc(t.profileNote)}</p></section>`:'';
}
