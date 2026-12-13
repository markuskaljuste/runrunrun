import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {readContent,root,validateRecord} from './core.mjs';
import {renderRouteChoices} from './route-choices.mjs';
import {isFriend} from './guest-authors.mjs';
import {countryGroups} from './countries.mjs';
const data=readContent(),base=(process.env.BASE_PATH??'').replace(/\/$/,'');
const read=path=>readFileSync(resolve(root,'dist',path),'utf8');
const intake=read('share-your-story/index.html');
assert(intake.includes('content="index,follow"'));
assert(intake.includes('rel="canonical" href="'+data.engagement.publicOrigin+base+'/share-your-story/"'));
assert(read('sitemap.xml').includes(data.engagement.publicOrigin+base+'/share-your-story/'));
for(const post of data.posts.filter(p=>p.status==='published')){
 const html=read('journal/'+post.slug+'/index.html');
 const schemas=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 const articles=schemas.filter(s=>s['@type']==='BlogPosting');assert.equal(articles.length,1);
 const schema=articles[0];assert.equal(schema.headline,post.en.title);assert.equal(schema.datePublished,post.publishedAt||post.date);
 assert.equal(schema.mainEntityOfPage,data.engagement.publicOrigin+base+'/journal/'+post.slug+'/');
 assert.equal(schema.author.name,isFriend(post)?post.guestAuthor.name:'Markus');
 assert.equal(schema.image,data.engagement.publicOrigin+base+post.image);assert(schema.author.image.startsWith('https://'));
 if(post.routeMap?.enabled&&post.routeMap.mapId){
  const map=JSON.parse(readFileSync(resolve(root,'public/assets/maps',post.routeMap.mapId+'.json'),'utf8'));
  assert(html.indexOf('class="route-choices"')<html.indexOf('class="article-image'),post.slug);
  assert.equal((html.match(/class="route-choice"/g)||[]).length,map.layers.length,post.slug);
  const downloads=post.routeMap.downloadsEnabled===false?0:map.layers.filter(l=>l.kind==='personal'&&l.routeFile).length;
  assert.equal((html.match(/class="route-choice-download"/g)||[]).length,downloads,post.slug);
  assert.equal((html.match(/id="route-choices-title"/g)||[]).length,1);
  assert(html.includes('id="route-map"'));
 }
}
const descriptions=[];
for(const country of countryGroups(data,'en').filter(c=>c.hasContent)){
 const html=read('countries/'+country.slug+'/index.html');
 const description=html.match(/name="description" content="([^"]+)"/)[1];
 assert.notEqual(description,'Stories from this country.');assert(description.includes(country.name),country.slug+' should name its country');descriptions.push(description);
}
assert.equal(new Set(descriptions).size,descriptions.length);
assert.notEqual(read('journal/castellon-marathon/index.html').match(/name="description" content="([^"]+)"/)[1],read('places/castellon/index.html').match(/name="description" content="([^"]+)"/)[1]);
const post=data.posts.find(p=>p.slug==='barcelona'),html=read('journal/barcelona/index.html');
assert(html.indexOf('class="route-choices"')<html.indexOf('class="article-image'));
assert.equal((html.match(/class="route-choice"/g)||[]).length,3);assert.equal((html.match(/class="route-choice-download"/g)||[]).length,2);
assert(html.includes('id="route-map"'));assert(html.includes('class="route-choice-stats">About 9 km out and back</p>'));
assert.equal(renderRouteChoices({...post,routeMap:{...post.routeMap,enabled:false}},p=>p),'');
assert(!renderRouteChoices({...post,routeMap:{...post.routeMap,downloadsEnabled:false}},p=>p).includes('Download GPX'));
const bad=structuredClone(post);bad.en.routeChoices.push(bad.en.routeChoices[0]);assert.throws(()=>validateRecord('posts',bad));
const missing=structuredClone(post);missing.en.routeChoices[0].layerId='not-a-route';assert.throws(()=>renderRouteChoices(missing,p=>p));
const automatic=structuredClone(post);delete automatic.en.routeChoices;assert.equal((renderRouteChoices(automatic,p=>p).match(/class="route-choice"/g)||[]).length,3);
console.log('Passed SEO improvements: article data on every story, unique country/Castellon descriptions, early route choices, map targets and prepared GPX links.');
