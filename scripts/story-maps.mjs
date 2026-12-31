import {storyUi} from './story-i18n.mjs';
import {googleMyMap} from './google-maps.mjs';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,esc} from './core.mjs';
import {validateMapData} from '../public/assets/map-data.js';
import {renderRouteDownload} from './route-downloads.mjs';
import {renderElevationProfiles} from './elevation-profiles.mjs';
export function renderStoryMap(post,url,lang='en',fields=post.en){
 const t=storyUi(lang);
 const localLayers=layers=>lang==='en'?layers:layers.map(layer=>({...layer,label:fields?.routeChoices?.find(choice=>choice.layerId===layer.id)?.title||layer.label}));
 if(!post.routeMap?.enabled)return '';
 const google=googleMyMap(post.routeMap.googleMyMapsUrl);
 if(google){
  const id=post.routeMap.mapId,sourceFile=/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id??'')?resolve(root,'public/assets/maps',id+'.json'):null;
  const layers=localLayers(sourceFile&&existsSync(sourceFile)?validateMapData(JSON.parse(readFileSync(sourceFile,'utf8'))).layers:[]);
  return `<section id="route-map" class="story-map story-map-google" data-google-story-map><h2>${esc(t.map)}</h2><iframe class="google-map-frame" title="${esc(fields?.title??post.en?.title??'Running routes')} on Google Maps" src="${esc(google.embedUrl)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>${googleLegend(layers,post,url,lang)}<p class="map-source"><a href="${esc(google.viewerUrl)}" target="_blank" rel="noopener noreferrer">${esc(t.google)}</a></p>${renderElevationProfiles(layers,lang)}</section>`;
 }
 const id=post.routeMap.mapId;
 if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id??''))throw new Error('Choose a prepared map.');
 const data=validateMapData(JSON.parse(readFileSync(resolve(root,'public/assets/maps',id+'.json'),'utf8')));
 const layers=localLayers(data.layers);
 return `<section id="route-map" class="story-map" data-story-map data-map-url="${url('/assets/maps/'+id+'.json')}" data-map-assets="${url('/assets/vendor/leaflet/')}"><h2>${esc(t.map)}</h2><div class="map-legend">${layers.map(l=>`<span><i style="background:${esc(l.color)}" aria-hidden="true"></i><span class="map-route-details">${esc(l.label)}${legendStats(l,lang)}${renderRouteDownload(post,l,url,lang)}</span></span>`).join('')}</div><button type="button" class="button button-green map-retry" data-retry-map hidden>Try map again</button><div class="map-tools" role="group" aria-label="Show routes" hidden>${layers.length>1?`<button type="button" data-map-layer="all" aria-pressed="true">${layers.length===2?'Both routes':'All routes'}</button>`:''}${layers.map(l=>`<button type="button" data-map-layer="${esc(l.id)}" aria-pressed="${layers.length===1?'true':'false'}">${esc(l.label)}</button>`).join('')}</div><div class="map-canvas" role="region" aria-label="Running routes map"></div><p class="map-status" role="status" aria-live="polite">Loading map…</p>${legendNote(layers,lang)}${renderElevationProfiles(layers,lang)}<noscript><p>Enable JavaScript to use the interactive map.</p></noscript></section>`;
}

function legendStats(layer,lang='en'){
 const t=storyUi(lang);
 if(!Number.isFinite(layer.distanceKm))return '';
 const km=n=>n.toFixed(1);
 const distance=layer.distanceMode==='one-way-guide'?`${km(layer.distanceKm*2)} km ${lang==='en'?'out-and-back':t.return} ${t.total} (${km(layer.distanceKm)} km ${t.eachWay})`:layer.distanceMode==='out-and-back'?`${km(layer.distanceKm)} km ${lang==='en'?'out-and-back':t.return} ${t.total}`:layer.distanceMode==='one-way'?`${km(layer.distanceKm)} km ${t.oneWay}`:`${km(layer.distanceKm)} km ${t.total}`;
 const ascent=Number.isFinite(layer.ascentM)?` · ~${layer.ascentM} ${t.gain}`:'';
 return `<small>${esc(distance+ascent)}</small>`;
}
function legendNote(layers,lang='en'){return layers.some(l=>l.ascentM!=null)?`<p class="map-metrics-note">${esc(storyUi(lang).metrics)}</p>`:'';}

function googleLegend(layers,post,url,lang='en'){return layers.length?`<ul class="google-map-legend" aria-label="${esc(storyUi(lang).colors)}">${layers.map(layer=>`<li><span class="route-color-swatch" style="background:${esc(layer.color)}" aria-hidden="true"></span><span class="map-route-details">${esc(layer.label)}${legendStats(layer,lang)}${renderRouteDownload(post,layer,url,lang)}${layer.kind==='guide'&&layer.routeFile?`<small><a href="${esc(layer.sourceUrl)}">${esc(layer.sourceLabel)}</a></small>`:''}</span></li>`).join('')}</ul>${legendNote(layers,lang)}`:'';}
