import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {root,readContent,esc} from './core.mjs';
import {publishedStoryLanguages,translationFields,languageFlag,languageLocale} from './story-languages.mjs';
import {languagePath} from '../public/assets/paths.js';
import {storyUi} from './story-i18n.mjs';

const data=readContent(),base=(process.env.BASE_PATH??'').replace(/\/$/,''),origin=(process.env.SITE_URL??'').replace(/\/$/,'');
const page=(post,language)=>readFileSync(resolve(root,'dist','.'+languagePath(language,'journal/'+post.slug+'/'),'index.html'),'utf8');
const schema=html=>JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
const sitemap=origin?readFileSync(resolve(root,'dist/sitemap.xml'),'utf8'):'';
const listing=readFileSync(resolve(root,'dist/journal/index.html'),'utf8');
let translated=0;
for(const post of data.posts.filter(post=>post.status==='published')){
 const languages=publishedStoryLanguages(post),original=page(post,'en'),originalAuthor=schema(original).author;
 for(const language of languages){
  const html=page(post,language),head=html.split('</head>')[0],fields=translationFields(post,language);
  const path=languagePath(language,'journal/'+post.slug+'/');
  assert(html.includes(`<html lang="${language}">`));
  assert.equal((html.match(/<h1>/g)??[]).length,1);
  assert(head.includes('content="index,follow"'));
  if(origin){
   assert(head.includes(`rel="canonical" href="${origin+base+path}"`));
   assert(sitemap.includes(`<loc>${origin+base+path}</loc>`));
  }
  for(const other of languages){
   const target=base+languagePath(other,'journal/'+post.slug+'/');
   if(origin)assert(head.includes(`hreflang="${other}" href="${origin+target}"`),'Reciprocal alternate: '+path+' / '+other);
   const badge=`>${other.toUpperCase()} <span aria-hidden="true">${languageFlag(other)}</span></a>`;
   assert(html.includes(badge),'Story language flag: '+path+' / '+other);
   assert(listing.includes(`href="${target}" hreflang="${other}"`),'Listing language link: '+target);
   assert(listing.includes(badge),'Listing language flag: '+other);
  }
  if(origin&&languages.length>1)assert(head.includes(`hreflang="x-default" href="${origin+base+languagePath('en','journal/'+post.slug+'/')}"`));
  if(!fields.translationNotice)continue;
  translated++;
  const t=storyUi(language),notice='<aside class="translation-notice"';
  assert.equal(html.split(notice).length-1,1,'One compact translation note: '+path);
  assert(html.indexOf(notice)>html.indexOf('class="article-image'));
  assert(html.includes(esc(t.notice))&&html.includes(`href="${base}/about/#contact"`));
  assert(head.includes(`<title>${esc(fields.seoTitle)}</title>`));
  assert(head.includes(`name="description" content="${esc(fields.seoDescription)}"`));
  assert(head.includes(`property="og:locale" content="${languageLocale(language)}"`));
  assert(!html.includes('class="shared-story-media"'),'Translated photos should stay in their original story positions.');
  const article=schema(html);
  assert.equal(article.inLanguage,language);assert.equal(article.headline,fields.title);
  assert.equal(article.mainEntityOfPage,data.engagement.publicOrigin+base+path);
  assert.deepEqual(article.author,originalAuthor,'Keep original author credit on translations.');
  assert.equal(article.dateModified,fields.translatedAt);
  assert.equal(article.isBasedOn,data.engagement.publicOrigin+base+languagePath('en','journal/'+post.slug+'/'));
  assert.deepEqual(fields.routeChoices.map(choice=>choice.layerId),post.en.routeChoices.map(choice=>choice.layerId),'Shared route geometry and layer choices.');
  assert.equal((html.match(/<meter min="0" max="10"/g)??[]).length,4);
  for(const note of fields.ratingNotes)assert(html.includes(esc(note)),'Translated score note: '+path);
 }
}
assert.equal(languageFlag('en'),'🇬🇧');assert.equal(languageFlag('et'),'🇪🇪');
assert.equal(languageFlag('fi'),'🇫🇮');assert.equal(languageLocale('fi'),'fi_FI');
console.log(`Passed local-language checks: ${translated} full translations, flagged listing/story links, reciprocal language URLs, self canonicals, sitemap, localized metadata/notes, shared routes and original authors.`);
