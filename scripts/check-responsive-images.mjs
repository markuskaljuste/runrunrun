import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import sharp from 'sharp';
import {root} from './core.mjs';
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
const latestPhotos=[...latest.matchAll(/<img\b[^>]+>/g)];assert.equal(latestPhotos.length,6);
for(const [tag] of latestPhotos){assert(tag.includes('loading="eager"'));assert(tag.includes('fetchpriority="low"'));}
assert.equal((latest.match(/<source type="image\/avif"/g)||[]).length,6);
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
console.log(`Passed responsive images: ${count} placements, ${checked.size} WebP and ${avifChecked.size} AVIF variants; early Latest loading, priority story covers, deferred maps, original preservation and preview paths.`);
