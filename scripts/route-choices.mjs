import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,esc} from './core.mjs';
import {validateMapData} from '../public/assets/map-data.js';
import {renderRouteDownload} from './route-downloads.mjs';
import {storyUi} from './story-i18n.mjs';

export function renderRouteChoices(post,url,lang='en',fields=post.en){
 const t=storyUi(lang);
 if(!post.routeMap?.enabled)return '';
 const id=post.routeMap.mapId;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id??''))return '';
 const file=resolve(root,'public/assets/maps',id+'.json');
 if(!existsSync(file))return '';
 const {layers}=validateMapData(JSON.parse(readFileSync(file,'utf8')));
 const choices=fields?.routeChoices?.length?fields.routeChoices:post.en?.routeChoices?.length?post.en.routeChoices:layers.map(layer=>({layerId:layer.id,title:layer.label,description:post.en?.practicalSummary?.goodFor||'Explore the route on the map below.'}));
 const cards=choices.map(choice=>{
  const layer=layers.find(l=>l.id===choice.layerId);
  if(!layer)throw Error('Route choice is missing from the map: '+choice.layerId);
  const distance=layer.distanceMode==='one-way-guide'?layer.distanceKm*2:layer.distanceKm;
  const stats=`${t.about} ${Math.round(distance)} km${['one-way-guide','out-and-back'].includes(layer.distanceMode)?' '+t.return:layer.distanceMode==='one-way'?' '+t.oneWay:''}${layer.ascentM!=null?' · ~'+layer.ascentM+' '+t.ascent:''}`;
  const download=renderRouteDownload(post,{...layer,label:choice.title},url,lang).replace('class="map-route-download"','class="route-choice-download"');
  return `<article class="route-choice" style="--route-color:${esc(layer.color)}"><h3>${esc(choice.title)}</h3><p class="route-choice-stats">${esc(stats)}</p><p>${esc(choice.description)}</p><div class="route-choice-links"><a href="#route-map" data-map-open>${esc(t.viewMap)}</a>${download}</div></article>`;
 }).join('');
 return `<section class="route-choices" lang="${esc(lang)}" aria-labelledby="route-choices-title"><h2 id="route-choices-title">${choices.length===1?esc(t.route):esc(t.choose)}</h2><div class="route-choice-grid" style="--route-columns:${Math.min(choices.length,3)}">${cards}</div></section>`;
}
