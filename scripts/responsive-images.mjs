import {createHash} from 'node:crypto';
import {mkdirSync,readdirSync,readFileSync,existsSync,copyFileSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import sharp from 'sharp';

// Originals remain available for credits, sharing and older browsers. A content
// hash prevents stale derivatives after a CMS photo replacement.
const widths=[160,480,800,1280,1920,2560];
const version='webp-82-v1';
export async function prepareResponsiveImages(root,dist,priorityImages=new Set()){
 const assets=resolve(root,'public/assets'),cache=resolve(root,'.image-cache');
 const output=resolve(dist,'assets/optimized');mkdirSync(cache,{recursive:true});mkdirSync(output,{recursive:true});
 const files=[];
 function walk(dir){for(const e of readdirSync(dir,{withFileTypes:true})){const p=resolve(dir,e.name);if(e.isDirectory())walk(p);else if(/\.(?:jpe?g|png|webp)$/i.test(e.name))files.push(p);}}
 walk(assets);const manifest=new Map();let next=0;
 async function worker(){while(next<files.length){const path=files[next++],source=readFileSync(path);
  const hash=createHash('sha256').update(version).update(source).digest('hex').slice(0,24);
  const meta=await sharp(source).metadata();if((meta.pages||1)>1)continue;
  const rotated=[5,6,7,8].includes(meta.orientation),width=rotated?meta.height:meta.width,height=rotated?meta.width:meta.height;
  const sizes=[...new Set([...widths.filter(w=>w<width),Math.min(width,2560)])];
  const variants=[],avifVariants=[];
  const publicPath='/assets/'+relative(assets,path).split('\\').join('/');
  for(const w of sizes){const name=`${hash}-${w}.webp`,cached=resolve(cache,name);
   if(!existsSync(cached))await sharp(source).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:82,effort:4}).toFile(cached);
   copyFileSync(cached,resolve(output,name));variants.push({width:w,url:'/assets/optimized/'+name});
   if(priorityImages.has(publicPath)){
    const avifName=`avif55-v1-${hash}-${w}.avif`,avifCache=resolve(cache,avifName);
    if(!existsSync(avifCache))await sharp(source).rotate().resize({width:w,withoutEnlargement:true}).avif({quality:55,effort:4}).toFile(avifCache);
    copyFileSync(avifCache,resolve(output,avifName));avifVariants.push({width:w,url:'/assets/optimized/'+avifName});
   }
  }
  manifest.set(publicPath,{width,height,variants,avifVariants});
 }}
 await Promise.all(Array.from({length:3},worker));
 console.log(`Prepared responsive images: ${manifest.size} originals preserved.`);return manifest;
}

export function responsiveImages(html,manifest,base=''){
 const bodyStart=html.indexOf('class="article-layout section story-layout"'),bodyEnd=bodyStart<0?-1:html.indexOf('</article>',bodyStart);
 return html.replace(/<img\b[^>]*>/gi,(tag,offset)=>{
  if(/\bsrcset\s*=/.test(tag))return tag;
  const src=tag.match(/\bsrc="([^"]+)"/)?.[1];if(!src)return tag;
  const path=base&&src.startsWith(base+'/')?src.slice(base.length):src;
  const entry=manifest.get(path);if(!entry)return tag;
  const explicitWidth=Number(tag.match(/\bwidth="(\d+)"/)?.[1]);
  const hero=/\bclass="[^"]*\bhero-image\b/.test(tag);
  const wideBody=bodyStart>=0&&offset>bodyStart&&offset<bodyEnd;
  const portrait=wideBody&&!explicitWidth&&entry.height>entry.width;
  const sizes=hero?'(max-width: 720px) 1200px, 100vw':explicitWidth&&explicitWidth<=160?`${explicitWidth}px`:portrait?`(max-width: 720px) 100vw, ${(85*entry.width/entry.height).toFixed(2)}vh`:explicitWidth===1600||wideBody?'(max-width: 720px) 100vw, 89vw':explicitWidth>=900?'(max-width: 720px) 88vw, (max-width: 1000px) 44vw, 30vw':'(max-width: 772px) 88vw, 680px';
  if(portrait)tag=tag.includes('class="')?tag.replace('class="','class="story-photo-portrait '):tag.replace('<img','<img class="story-photo-portrait"');
  let attrs=` srcset="${entry.variants.map(v=>`${base}${v.url} ${v.width}w`).join(', ')}" sizes="${sizes}" data-gallery-src="${base}${entry.variants.at(-1).url}" decoding="async"`;
  if(!/\bwidth=/.test(tag)&&!/\bheight=/.test(tag))attrs+=` width="${entry.width}" height="${entry.height}"`;
  const img=tag.replace(/\s*\/?>(?=$)/,tag.endsWith('/>')?attrs+' />':attrs+'>');
  return entry.avifVariants?.length?`<picture class="responsive-picture"><source type="image/avif" srcset="${entry.avifVariants.map(v=>`${base}${v.url} ${v.width}w`).join(', ')}" sizes="${sizes}">${img}</picture>`:img;
 });
}
