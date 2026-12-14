import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import sharp from 'sharp';
import {root,readContent} from './core.mjs';
import {responsiveImages} from './responsive-images.mjs';
const dist=resolve(root,'dist'),base=(process.env.BASE_PATH??'').replace(/\/$/,'');
const checked=new Set();let count=0;
const avifChecked=new Set();
async function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){
 const p=resolve(dir,e.name);if(e.isDirectory()){if(e.name!=='assets')await walk(p);continue;}if(!e.name.endsWith('.html'))continue;
 const html=readFileSync(p,'utf8');
 for(const source of html.matchAll(/<source type="image\/avif"[^>]+>/g))for(const [,url,width] of source[0].matchAll(/([^" ,]+\.avif) (\d+)w/g)){
  if(avifChecked.has(url))continue;avifChecked.add(url);
  const file=resolve(dist,'.'+url.slice(base.length)),m=await sharp(file).metadata();
  assert.equal(m.width,Number(width));assert.equal(m.format,'heif');assert(statSync(file).size>0);
 }
 for(const tag of html.matchAll(/<img\b[^>]+>/g)){
  const src=tag[0].match(/\bsrc="([^"]+)"/)?.[1];
  if(!src?.startsWith(base+'/assets/')||! /\.(jpe?g|png|webp)$/i.test(src))continue;
  assert(tag[0].includes('srcset="'),`Missing responsive image on ${p}: ${src}`);
  assert(tag[0].includes('sizes="'));assert(tag[0].includes('width="'));assert(tag[0].includes('height="'));
  count++;
  for(const [,url,width] of tag[0].matchAll(/([^" ,]+\.webp) (\d+)w/g)){
   if(checked.has(url))continue;checked.add(url);
   const file=resolve(dist,'.'+url.slice(base.length)),m=await sharp(file).metadata();
   assert.equal(m.width,Number(width));assert.equal(m.format,'webp');assert(statSync(file).size>0);
  }
 }
}}
await walk(dist);
const home=readFileSync(resolve(dist,'index.html'),'utf8'),hero=home.match(/<img class="hero-image"[^>]+>/)[0];
const latest=home.slice(home.indexOf('id="journal"'),home.indexOf('home-destinations'));
const latestPhotos=[...latest.matchAll(/<img\b[^>]+>/g)];
const publishedCount=readContent().posts.filter(p=>p.status==='published').length;
assert.equal(latestPhotos.length,publishedCount);
for(const [index,[tag]] of latestPhotos.entries()){
 assert(tag.includes(index<6?'loading="eager"':'loading="lazy"'));
 assert.equal(tag.includes('fetchpriority="low"'),index<6);
}
assert.equal((latest.match(/<source type="image\/avif"/g)||[]).length,publishedCount);
for(const slug of ['parnu','crete-chania','nice-to-monaco']){
 const article=readFileSync(resolve(dist,'journal',slug,'index.html'),'utf8');
 assert(/class="article-image[^>]*><picture class="responsive-picture"><source type="image\/avif"[^>]+><img[^>]+loading="eager" fetchpriority="high"/.test(article));
 assert(/class="google-map-frame"[^>]+loading="lazy"/.test(article));
}
const largest=hero.match(/data-gallery-src="([^"]+)"/)[1];
assert(statSync(resolve(dist,'.'+largest.slice(base.length))).size<350000,'Homepage hero must stay below 350 KB even at its largest size.');
const original='/assets/uploads/runograph-homepage-v2.jpg';assert(readFileSync(resolve(dist,'.'+original)).equals(readFileSync(resolve(root,'public','.'+original))),'Original photo changed.');
assert.equal(responsiveImages('<img src="https://example.org/photo.jpg">',new Map()),'<img src="https://example.org/photo.jpg">');
const sample=new Map([['/assets/a.jpg',{width:800,height:400,variants:[{width:800,url:'/assets/optimized/a.webp'}]}]]);
assert(responsiveImages('<img src="/preview/assets/a.jpg">',sample,'/preview').includes('/preview/assets/optimized/a.webp 800w'));
let storyPhotos=0;
for(const post of readContent().posts.filter(p=>p.status==='published')){
 const html=readFileSync(resolve(dist,'journal',post.slug,'index.html'),'utf8');
 const heading=html.match(/<header class="article-heading section">([\s\S]+?)<\/header>/)[1];
 const places=heading.indexOf('story-meta-places'),languages=heading.indexOf('story-meta-languages'),author=heading.indexOf('story-meta-author');
 assert(places>=0&&places<languages&&languages<author,`Metadata order on ${post.slug}`);
 assert.equal((heading.match(/class="guest-byline"/g)||[]).length,1);
 if(heading.includes('class="story-summary"'))assert(heading.indexOf('class="story-summary"')>author);
 const start=html.indexOf('class="article-layout section story-layout"');
 const body=html.slice(start,html.indexOf('</article>',start));
 for(const [figure] of body.matchAll(/<figure class="story-media">[\s\S]+?<\/figure>/g)){
  const img=figure.match(/<img\b[^>]*>/)?.[0];if(!img||!img.includes(`src="${base}/assets/`))continue;
  assert(img.includes('loading="lazy"'),'Below-fold photos should not compete with the cover.');
  if(/\bsrc="[^"]+\.svg"/.test(img))continue; // Route profiles are already resolution-independent.
  assert(figure.includes('type="image/avif"'),'Wide story photographs need efficient image delivery.');
  assert(img.includes('89vw')||img.includes('vh"'),'Image selection must reflect the wide layout or portrait height limit.');
  storyPhotos++;
 }
}
assert(storyPhotos>=50);
console.log(`Passed story layout: ordered metadata on all published stories and ${storyPhotos} wide, lazy photos with AVIF/WebP selection.`);
console.log(`Passed responsive images: ${count} placements, ${checked.size} WebP and ${avifChecked.size} AVIF variants; early Latest loading, priority story covers, deferred maps, original preservation and preview paths.`);
