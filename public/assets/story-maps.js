import {validateMapData} from './map-data.js?v=2';
let leafletPromise;
const startedMaps=new WeakSet();
export function routeEndpoints(layer){
 if(!layer.showEndpoints)return [];
 const start=layer.paths[0][0],finish=layer.paths.at(-1).at(-1),rad=Math.PI/180;
 const distance=6371000*2*Math.asin(Math.min(1,Math.sqrt(Math.sin((finish[0]-start[0])*rad/2)**2+Math.cos(start[0]*rad)*Math.cos(finish[0]*rad)*Math.sin((finish[1]-start[1])*rad/2)**2)));
 return distance<60?[{point:start,label:'Start / finish'}]:[{point:start,label:'Start'},{point:finish,label:'Finish'}];
}
function loadLeaflet(base){
 if(globalThis.L)return Promise.resolve(globalThis.L);
 if(leafletPromise)return leafletPromise;
 leafletPromise=Promise.all([
  new Promise((resolve,reject)=>{const link=document.createElement('link');link.rel='stylesheet';link.href=base+'leaflet.css';link.onload=resolve;link.onerror=()=>{link.remove();reject(new Error('Map styles could not load.'));};document.head.append(link);}),
  new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=base+'leaflet.js';script.onload=resolve;script.onerror=()=>{script.remove();reject(new Error('The map could not load.'));};document.head.append(script);})
 ]).then(()=>globalThis.L).catch(error=>{leafletPromise=null;throw error;});
 return leafletPromise;
}
export function setupStoryMaps(){
 const pending=[];
 for(const root of document.querySelectorAll('[data-story-map]')){
  if(startedMaps.has(root))continue;
  startedMaps.add(root);
  const button=root.querySelector('[data-retry-map]'),status=root.querySelector('.map-status'),canvas=root.querySelector('.map-canvas'),tools=root.querySelector('.map-tools');let loading=false,map;
  async function open(){
   if(loading||map)return;loading=true;button.disabled=true;button.hidden=true;canvas.hidden=false;status.textContent='Loading map…';canvas.setAttribute('aria-busy','true');
   try{
    const response=await fetch(root.dataset.mapUrl,{credentials:'same-origin'});if(!response.ok)throw new Error('The route could not load.');
    const data=validateMapData(await response.json()),L=await loadLeaflet(root.dataset.mapAssets);
    map=L.map(canvas,{scrollWheelZoom:false});
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'strict-origin-when-cross-origin',attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
    let tileNotice=false;tiles.on('tileerror',()=>{if(!tileNotice){tileNotice=true;status.textContent='Some map tiles could not load. Your route is still shown. Try again later.';}});
    const groups=data.layers.map(layer=>{
     const lines=layer.paths.map(path=>L.polyline(path,{color:layer.color,weight:5,opacity:.95}));
     const endpoints=routeEndpoints(layer).map(({point,label})=>L.circleMarker(point,{radius:7,color:'#ffffff',weight:2,fillColor:layer.color,fillOpacity:1}).bindTooltip(label,{permanent:true,direction:'top',className:'route-endpoint-label'}));
     return {id:layer.id,group:L.featureGroup([...lines,...endpoints]).addTo(map)};
    });
    function select(id){
     for(const item of groups){const active=id==='all'||id===item.id;if(active&&!map.hasLayer(item.group))item.group.addTo(map);if(!active&&map.hasLayer(item.group))map.removeLayer(item.group);}
     const visible=groups.filter(item=>id==='all'||id===item.id),bounds=L.latLngBounds([]);for(const item of visible)bounds.extend(item.group.getBounds());
     if(bounds.isValid())map.fitBounds(bounds,{padding:[25,25],maxZoom:16});
     for(const control of tools.querySelectorAll('[data-map-layer]'))control.setAttribute('aria-pressed',String(control.dataset.mapLayer===id));
    }
    for(const control of tools.querySelectorAll('[data-map-layer]'))control.addEventListener('click',()=>select(control.dataset.mapLayer));
    tools.hidden=data.layers.length<2;status.textContent='';
    select(data.layers.length>1?'all':data.layers[0].id);
   }catch(error){if(map){map.remove();map=null;}canvas.hidden=true;tools.hidden=true;button.hidden=false;status.textContent='The map could not load. Please try again.';}
   finally{loading=false;button.disabled=false;canvas.setAttribute('aria-busy','false');}
  }
  button.addEventListener('click',open);
  pending.push(open());
 }
 return Promise.all(pending);
}
if(typeof document!=='undefined')setupStoryMaps();
