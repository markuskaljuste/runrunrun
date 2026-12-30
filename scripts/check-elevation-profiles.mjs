import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,readContent} from './core.mjs';
import {elevationSeries,profileSamples,renderElevationProfiles} from './elevation-profiles.mjs';
import {renderStoryMap} from './story-maps.mjs';
import {routeEndpoints} from '../public/assets/story-maps.js';
import {validateMapData} from '../public/assets/map-data.js';

const xml=heights=>'<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Runograph" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>Profile test</name><trkseg>'+heights.map((h,i)=>'<trkpt lat="41" lon="'+(2+i/1000)+'"><ele>'+h+'</ele></trkpt>').join('')+'</trkseg></trk></gpx>\n';
const series=elevationSeries(xml([100,200,75]));
assert.equal(series.samples[0][0],0);assert(series.distanceKm>0.16&&series.distanceKm<0.18);assert.equal(series.samples.at(-1)[1],75);
assert.equal(elevationSeries(xml([100,100])).samples[1][1],100);
assert.throws(()=>elevationSeries(xml([100,200]).replace('</trkseg>','<time>2026-12-26</time></trkseg>')));
assert.throws(()=>elevationSeries(xml([100,200]).replaceAll(/<ele>[^<]+<\/ele>/g,'')),'A coordinate-only route must not receive invented elevation data.');
const klcc=validateMapData(JSON.parse(readFileSync(resolve(root,'public/assets/maps/kuala-lumpur-klcc-park.json'),'utf8'))),klccLayer=klcc.layers[0];
const klccXml=readFileSync(resolve(root,'public','.'+klccLayer.routeFile),'utf8'),wholeSession=elevationSeries(klccXml),oneLap=elevationSeries(klccXml,klccLayer.profileLap);
assert(wholeSession.distanceKm>8.5&&wholeSession.distanceKm<8.8);
assert(oneLap.distanceKm>1.3&&oneLap.distanceKm<1.45);
assert.equal(oneLap.samples.length,111);assert.equal(oneLap.samples[0][0],0);
assert.equal(oneLap.samples[0][1],44.6);assert.equal(oneLap.samples.at(-1)[1],44.4);
assert.equal(elevationSeries(klccXml).samples.length,wholeSession.samples.length,'Selecting a profile lap must leave the original session intact.');
for(const lap of [{startPoint:-1,endPoint:117},{startPoint:7.5,endPoint:117},{startPoint:117,endPoint:7},{startPoint:7,endPoint:9999},{startPoint:7,endPoint:40}])assert.throws(()=>elevationSeries(klccXml,lap));
for(const lap of [{startPoint:7,endPoint:7},{startPoint:7,endPoint:20000},{startPoint:7,endPoint:117,label:''},{startPoint:7,endPoint:117,extra:true}])assert.throws(()=>validateMapData({version:1,layers:[{...klccLayer,profileLap:lap}]}));
const lapMarkup=renderElevationProfiles(klcc.layers);assert(lapMarkup.includes('KLCC Park loop: one lap'));assert(lapMarkup.includes('One complete lap from the recorded session.'));assert(!lapMarkup.includes('8.6 km'));
const long=Array.from({length:10000},(_,i)=>[i/100,100+(i%23)]);long[4521][1]=2000;long[4798][1]=-100;
const reduced=profileSamples(long);assert(reduced.length<=202);assert.equal(reduced[0],long[0]);assert.equal(reduced.at(-1),long.at(-1));assert(reduced.includes(long[4521]));assert(reduced.includes(long[4798]));assert(reduced.every((p,i)=>!i||p[0]>reduced[i-1][0]));
assert.equal(renderElevationProfiles([{kind:'guide'}]),'');
assert.throws(()=>renderElevationProfiles([{kind:'personal',routeFile:'/assets/uploads/private.gpx'}]));
let profiles=0,stories=0;
for(const post of readContent().posts.filter(p=>p.status==='published'&&p.routeMap?.enabled)){
 const map=JSON.parse(readFileSync(resolve(root,'public/assets/maps',post.routeMap.mapId+'.json'),'utf8'));
 const expected=map.layers.filter(l=>l.kind==='personal'&&l.routeFile).length;
 for(const google of [true,false]){
  const copy=structuredClone(post);if(!google)delete copy.routeMap.googleMyMapsUrl;
  const markup=renderStoryMap(copy,p=>p);
  assert.equal((markup.match(/class="elevation-profile"/g)||[]).length,expected,post.slug);
  assert.equal((markup.match(/<details class="profile-disclosure" name="route-elevation-profiles"/g)||[]).length,expected);
  assert.equal((markup.match(/<summary>/g)||[]).length,expected);
  assert(!/<details[^>]+class="profile-disclosure"[^>]+\bopen\b/.test(markup),'Profiles start closed.');
  assert(!markup.includes('data-elevation-profile'));assert(!markup.includes('aria-haspopup="dialog"'));
  assert(!markup.includes('NaN'));assert(!markup.includes('Infinity'));
  if(expected){assert(markup.includes('role="img" aria-labelledby='));assert(markup.includes('Elevation (m)'));assert(markup.includes('Start ~'));}
 }
 const page=readFileSync(resolve(root,'dist/journal',post.slug,'index.html'),'utf8');assert.equal((page.match(/class="elevation-profile"/g)||[]).length,expected);assert(!page.includes('/assets/elevation-profiles.js'));
 profiles+=expected;if(expected)stories++;
}
const map=validateMapData(JSON.parse(readFileSync(resolve(root,'public/assets/maps/kintamani.json'),'utf8')));
assert.deepEqual(routeEndpoints(map.layers[0]).map(p=>p.label),['Start','Finish']);
assert.deepEqual(routeEndpoints(map.layers[1]).map(p=>p.label),['Start / finish']);
assert.deepEqual(routeEndpoints({...map.layers[0],showEndpoints:false}),[]);
assert.throws(()=>validateMapData({version:1,layers:[{...map.layers[0],showEndpoints:'yes'}]}));
assert.throws(()=>validateMapData({version:1,layers:[{...map.layers[0],kind:'guide',showEndpoints:true}]}));
console.log(`Passed elevation profiles: ${profiles} initially closed native disclosures on ${stories} published stories, both map formats, accessible distance/elevation labels, preserved extrema, flat profiles, sanitized data and opt-in endpoint markers.`);
