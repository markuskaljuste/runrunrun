import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,esc} from './core.mjs';
import {validateMapData} from '../public/assets/map-data.js';
import {renderRouteDownload} from './route-downloads.mjs';

export function renderRouteChoices(post,url){
 if(!post.routeMap?.enabled)return '';
 const id=post.routeMap.mapId;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id??''))return '';
 const file=resolve(root,'public/assets/maps',id+'.json');
 if(!existsSync(file))return '';
 const {layers}=validateMapData(JSON.parse(readFileSync(file,'utf8')));
 const choices=post.en?.routeChoices?.length?post.en.routeChoices:layers.map(layer=>({layerId:layer.id,title:layer.label,description:post.en?.practicalSummary?.goodFor||'Explore the route on the map below.'}));
 const cards=choices.map(choice=>{
  const layer=layers.find(l=>l.id===choice.layerId);
  if(!layer)throw Error('Route choice is missing from the map: '+choice.layerId);
  const distance=layer.distanceMode==='one-way-guide'?layer.distanceKm*2:layer.distanceKm;
  const stats=`About ${Math.round(distance)} km${['one-way-guide','out-and-back'].includes(layer.distanceMode)?' out and back':layer.distanceMode==='one-way'?' one way':''}${layer.ascentM!=null?' · ~'+layer.ascentM+' m ascent':''}`;
  const download=renderRouteDownload(post,layer,url).replace('class="map-route-download"','class="route-choice-download"');
  return `<article class="route-choice" style="--route-color:${esc(layer.color)}"><h3>${esc(choice.title)}</h3><p class="route-choice-stats">${esc(stats)}</p><p>${esc(choice.description)}</p><div class="route-choice-links"><a href="#route-map" data-map-open>View map</a>${download}</div></article>`;
 }).join('');
 return `<section class="route-choices" lang="en" aria-labelledby="route-choices-title"><h2 id="route-choices-title">${choices.length===1?'The route':'Choose your run'}</h2><div class="route-choice-grid" style="--route-columns:${Math.min(choices.length,3)}">${cards}</div></section>`;
}
