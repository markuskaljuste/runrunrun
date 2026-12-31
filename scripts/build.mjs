import {renderLatestStories} from './latest-stories.mjs';
import {renderEditorialNote} from './editorial-notes.mjs';
import {prepareResponsiveImages,responsiveImages} from './responsive-images.mjs';
import {isFriend,friendBadge,guestByline,guestStructuredData} from './guest-authors.mjs';
import {buildSitemap} from './sitemap.mjs';
import {comparePostDates} from './post-order.mjs';
import {commentsSection} from './comments.mjs';
import {safeRoutePath,validateSanitizedGpx} from './route-downloads.mjs';
import {readFileSync} from 'node:fs';
import {renderFooter} from './footer.mjs';
import {canonicalPath} from '../public/assets/paths.js';
import {isRouteFile} from '../public/assets/attachment-policy.js';
import { mkdirSync, writeFileSync, rmSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';
import { root, readContent, validateAll, esc, safeUrl, inline, markdown } from './core.mjs';
import {isComingSoon,buildComingSoon,renderComingSoonPage} from './publication.mjs';
import {wordmarkText,shareBar,renderContactSection,socialLinks,renderStoryAuthor,translationCta} from './engagement.mjs';
import {renderRating,renderScoreBadge,ratingAverage} from './ratings.mjs';
import {renderAttachments} from './attachments.mjs';
import {renderStoryMap} from './story-maps.mjs';
import {renderPracticalSummary} from './story-summary.mjs';
import {renderRouteChoices} from './route-choices.mjs';
import {storyPlaceEntries,storyPlaceKey,placeHasContent,storiesForPlace} from './story-places.mjs';
import {storyLanguages,storyHasTranslation,storyLanguage,storyFields,storyPath,publishedStoryLanguages,translationFields,languageLabel,languageFlag,languageLocale} from './story-languages.mjs';
import {storyUi,renderTranslationNotice} from './story-i18n.mjs';
import {sharedStoryMedia} from './story-media.mjs';
import {redirectPage} from './redirects.mjs';
import { renderMetadata } from './metadata.mjs';
import {consentMarkup,buildPrivacyPages,verificationTag} from './privacy.mjs';
import {countrySlugs,countryName,countryLabel,countryGroups,countryBrowse,buildCountryPages,buildPlacePages,publishedPlaces} from './countries.mjs';
import {renderShareStory,shareStoryLink,shareStoryCta,shareStoryPath} from './friend-stories.mjs';
const data=readContent();validateAll(data);
const base=(process.env.BASE_PATH??'').replace(/\/$/,'');
if(base && !/^\/[a-zA-Z0-9_./-]+$/.test(base)) throw new Error('BASE_PATH must be a safe path starting with /.');
const origin=(process.env.SITE_URL??'').replace(/\/$/,'');
if(origin&&!/^https?:\/\/[a-z0-9.:[\]-]+$/i.test(origin)) throw new Error('SITE_URL must be an http(s) origin without a path.');
const url=p=>`${base}${canonicalPath(p)}`;
const previewDrafts=process.env.DRAFT_PREVIEW==='1'&&process.env.PUBLIC_BUILD!=='1';
if(isComingSoon(data)){buildComingSoon({data,base,origin});process.exit(0);}
const image=p=>p?.startsWith('/')?url(p):safeUrl(p||'/assets/hero-mountains.jpg');
const dist=resolve(root,process.env.BUILD_DIRECTORY||'dist');rmSync(dist,{recursive:true,force:true});mkdirSync(dist,{recursive:true});cpSync(resolve(root,'public'),dist,{recursive:true,filter:path=>{if(!isRouteFile(path))return true;const local='/'+path.slice(resolve(root,'public').length+1);if(!safeRoutePath(local))return false;validateSanitizedGpx(readFileSync(path,'utf8'));return true;}});
const storyPhotos=data.posts.filter(p=>p.status==='published').flatMap(p=>[p.image,...['en','et'].flatMap(lang=>[...(p[lang]?.body??'').matchAll(/!\[[^\]]*\]\((\/assets\/[^\s)]+)/g)].map(match=>match[1]))]);
const responsiveManifest=await prepareResponsiveImages(root,dist,new Set([data.images.homeHero.src,...storyPhotos]));
const translations={
  en:{home:'Home',journal:'Journal',routes:'Route guides',about:'About & Contact',menu:'Menu',close:'Close',read:'Read the story',all:'All stories',destinationStories:'Destination stories',latest:'Latest',latestIntro:'',explore:'Find your next run',routeIntro:'Places to explore, with the details that matter.',allRoutes:'Explore the guides',story:'The story behind the shoes',storyLink:'A little about me',guide:'Research notes',readGuide:'Open the guide',source:'Official source',checked:'Source checked',research:'This guide is based on official sources. It has not been field-tested by the author.',distance:'Promenade length',flexible:'Choose your distance',lengthNote:'Source length, not a measured run',place:'Destination',back:'Back to',minutes:'min read',stories:'Stories',guides:'Guides',search:'Search stories',searchRoutes:'Search places',empty:'No matches yet. Try another word.',filter:'Filter by topic',storyCat:'Personal story',runningCat:'Running',travelCat:'Travel',estoniaCat:'Estonia',portugalCat:'Portugal',otherCat:'Other',footer:'Good places. Honest stories. One run at a time.',footerSmall:'An Estonian runner’s travel journal.',editor:'Editor',credits:'Photo credits',photos:'Illustrative images, not the author’s own photographs.',aboutLabel:'A runner, a traveller, a work in progress.',next:'Keep exploring',skip:'Skip to content',aboutQuote:'I started running for karting. Now it comes with me wherever I travel.',run:'RUNNING',roam:'TRAVEL',community:'COMMUNITY',work:'REMOTE LIFE',runText:'Nine marathon attempts. A later focus on 10 km.',roamText:'A pair of running shoes, wherever I travel.',communityText:'Co-founder of Rocca Sörk.',workText:'Digital marketing, with room to move.'},
  et:{home:'Avaleht',journal:'Päevik',routes:'Rajajuhid',about:'Minust ja kontakt',menu:'Menüü',close:'Sulge',read:'Loe lugu',all:'Kõik lood',destinationStories:'Lood jooksupaikadest',latest:'Päevikust',latestIntro:'Mõned peatükid seniselt teekonnalt.',explore:'Leia järgmine jooksupaik',routeIntro:'Kohad, mida avastada. Detailid, mis loevad.',allRoutes:'Vaata teejuhte',story:'Lugu jooksutossude taga',storyLink:'Veidi minust',guide:'Uurimismärkmed',readGuide:'Ava teejuht',source:'Ametlik allikas',checked:'Allikas kontrollitud',research:'Teejuht põhineb ametlikel allikatel. Autor ei ole rada kohapeal kontrollinud.',distance:'Promenaadi pikkus',flexible:'Vali oma distants',lengthNote:'Allika pikkus, mitte mõõdetud jooks',place:'Sihtkoht',back:'Tagasi',minutes:'min lugemist',stories:'Lood',guides:'Teejuhid',search:'Otsi lugusid',searchRoutes:'Otsi sihtkohta',empty:'Vasteid ei leitud. Proovi teist sõna.',filter:'Filtreeri teema järgi',storyCat:'Isiklik lugu',runningCat:'Jooksmine',travelCat:'Reisimine',estoniaCat:'Eesti',portugalCat:'Portugal',otherCat:'Muu',footer:'Head paigad. Ausad lood. Üks jooks korraga.',footerSmall:'Ühe eestlase jooksu- ja reisipäevik.',editor:'Toimetus',credits:'Fotode allikad',photos:'Illustratiivsed fotod, mitte autori isiklikud pildid.',aboutLabel:'Jooksja, rändaja ja alati teel.',next:'Avasta edasi',skip:'Liigu sisu juurde',aboutQuote:'Hakkasin jooksma kardisõidu pärast. Nüüd tulevad jooksutossud igale reisile kaasa.',run:'JOOKSMINE',roam:'REISIMINE',community:'KOGUKOND',work:'KAUGTÖÖ',runText:'Üheksa maratonikatset. Hiljem fookus 10 km-l.',roamText:'Jooksutossud tulevad igale reisile kaasa.',communityText:'Rocca Sörgi kaasasutaja.',workText:'Digiturundus ja vabadus liikuda.'}
};
const formattedDate=(date,lang)=>new Intl.DateTimeFormat(languageLocale(lang).replace('_','-'),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
const published=type=>data[type].filter(p=>p.status==='published').sort(comparePostDates);
const posts=published('posts');
const destinationOrder=countryGroups(data,'en').filter(group=>group.hasContent).map(group=>group.slug);
const minutes=text=>Math.max(1,Math.ceil(text.split(/\s+/).length/200));
const category=(p,t)=>t[p.category+'Cat']??p.category;
function postCountryLinks(post,lang){return countrySlugs(post).map(slug=>`<a href="${url('/'+lang+'/countries/'+slug+'/')}">${countryLabel(slug,lang,data)}</a>`).join(' <span aria-hidden="true">·</span> ');}
function card(p,lang,{showScore=true,headingLevel=3,eager=false}={}){
 const heading=headingLevel===2?'h2':'h3';
 const t=translations[lang],contentLang=storyLanguage(p,lang),v=storyFields(p,lang),href=url(storyPath(p,lang));
 return `<article class="card" data-search="${esc((v.title+' '+v.excerpt+' '+storyPlaceEntries(p,data,lang).map(e=>e.name).join(' ')+' '+countrySlugs(p).map(slug=>countryName(slug,lang,data)).join(' ')).toLowerCase())}" data-category="${esc(countrySlugs(p).join(' '))}" data-places="${esc(JSON.stringify(storyPlaceEntries(p,data,lang).map(storyPlaceKey)))}"><a class="card-image" aria-label="${esc(v.title)}" href="${href}"><img src="${esc(image(p.image))}" alt="" width="900" height="650" loading="${eager?'eager':'lazy'}"${eager?' fetchpriority="low"':''}>${friendBadge(p)}${showScore?renderScoreBadge(ratingAverage(p.ratings),lang):''}</a><div class="card-content"><div class="card-meta"><div class="eyebrow">${postCountryLinks(p,lang)} <span>·</span> ${minutes(v.body)} ${t.minutes}</div>${storyLanguageLinks(p)}</div><${heading}><a lang="${contentLang}" href="${href}">${esc(v.title)}</a></${heading}><p lang="${contentLang}">${esc(v.excerpt)}</p><span class="card-date">${formattedDate(p.date,lang)}</span></div></article>`;
}
function wordmark(lang,footer=false){
 const branding=data.branding,logo=footer?(branding.footerLogo||branding.logo):branding.logo;
 return `<a class="wordmark${logo?' has-logo':''}${footer&&logo&&!branding.footerLogo?' logo-on-tile':''}" href="${url('/'+lang+'/')}" aria-label="${esc(data.site.brand)}: ${translations[lang].home}" style="--logo-width:${branding.logoWidth}px">${logo?`<img src="${esc(image(logo))}" alt="${esc(branding.logoAlt||data.site.brand)}">`:wordmarkText(data.site.brand)}</a>`;
}
function shell(lang,path,title,description,content,{hero=false,ogImage,seo,noindex=false,ogType,availableLanguages,maps=false,comments=false}={}){
 const t=translations.en;
 const active=/^(countries|places)\//.test(path)?'countries':path.split('/')[0]||'home';
 const nav=[['',t.home],['countries/','Destinations'],['journal/',t.journal],['about/',t.about],...(previewDrafts?[['preview/','Drafts']]:[])];
 const storyForm=path===shareStoryPath.slice(1);
 const meta=renderMetadata({lang,path,title,description,ogImage,seo,data,base,origin,noindex,ogType,availableLanguages});
 return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${meta}<meta name="theme-color" content="#26362c"><link rel="icon" href="${esc(image(data.images.favicon))}"><link rel="stylesheet" href="${url('/assets/style.css')+'?v=6'}"><link rel="stylesheet" href="${url('/assets/footer.css')}"><link rel="stylesheet" href="${url('/assets/share-story.css')+'?v=3'}">${storyForm?`<script src="${url('/assets/share-story-steps.js')+'?v=1'}" defer></script><script src="${url('/assets/share-story.js')+'?v=4'}" defer></script>`:''}<link rel="stylesheet" href="${url('/assets/newsletter.css')}"><script src="${url('/assets/newsletter.js')}" defer></script><link rel="stylesheet" href="${url('/assets/consent.css')}">${maps?`<link rel="stylesheet" href="${url('/assets/story-maps.css')+'?v=2'}">${maps==='google'?'':`<script type="module" src="${url('/assets/story-maps.js')+'?v=2'}"></script>`}`:''}${path===''?`<link rel="stylesheet" href="${url('/assets/latest-stories.css')+'?v=2'}"><script src="${url('/assets/latest-stories.js')+'?v=2'}" defer></script>`:''}<script src="${url('/assets/site.js')}" defer></script><script src="${url('/assets/engagement.js')}" defer></script>${/^(journal|preview)\/[^/]+\/$/.test(path)?`<link rel="stylesheet" href="${url('/assets/article-gallery.css')}"><script src="${url('/assets/article-gallery.js')+'?v=3'}" defer></script>`:''}${comments?`<link rel="stylesheet" href="${url('/assets/comments.css')}"><script src="${url('/assets/comments.js')}?v=2" defer></script>`:''}</head><body class="${hero?'has-hero':''}"><a class="skip-link" href="#main">${t.skip}</a><header class="site-header">${wordmark('en')}<button class="menu-toggle" aria-expanded="false" aria-controls="navigation">${t.menu} <span aria-hidden="true">☰</span></button><nav id="navigation" lang="en" aria-label="${t.menu}">${nav.map(([p,label])=>`<a href="${url('/en/'+p)}" ${active===(p.split('/')[0]||'home')?'aria-current="page"':''}>${esc(label)}</a>`).join('')}</nav>${shareStoryLink(url,storyForm)}</header><main id="main">${content}</main>${renderFooter({data,url,image})}${consentMarkup({data,lang:'en',url,base,origin})}</body></html>`;
}
const writtenPaths=new Set(),englishPaths=new Set();
function writeRaw(path,body){const file=resolve(dist,'.'+path,'index.html');mkdirSync(resolve(file,'..'),{recursive:true});writeFileSync(file,responsiveImages(body,responsiveManifest,base));}
function write(path,body){const target=canonicalPath(path);writtenPaths.add(target);if(path.startsWith('/en/'))englishPaths.add(target);writeRaw(target,body);}
function storyLanguageLinks(post,current=null){
 const languages=publishedStoryLanguages(post);if(!languages.length)return '';
 return `<nav class="story-languages" aria-label="Available story languages">${languages.map(code=>`<a href="${url('/'+code+'/journal/'+post.slug+'/')}" hreflang="${code}" aria-label="Read in ${languageLabel(code)}"${code===current?' aria-current="page"':''}>${code.toUpperCase()} <span aria-hidden="true">${languageFlag(code)}</span></a>`).join('<span aria-hidden="true">·</span>')}</nav>`;
}
function storyPlaceTags(p,lang){
 const entries=storyPlaceEntries(p,data,lang);if(!entries.length)return '';
 return `<ul class="story-places" aria-label="${lang==='et'?'Linnad ja kohad':'Cities and places'}">${entries.map(e=>`<li>${e.place?`<a href="${url('/'+lang+'/places/'+e.place.slug+'/')}">${esc(e.name)}</a>`:`<span>${esc(e.name)}</span>`}</li>`).join('')}</ul>`;
}
function relatedStories(story){
 const countries=countrySlugs(story);
 const current=destinationOrder.findIndex(country=>countries.includes(country));
 const next=destinationOrder.slice(current+1).concat(destinationOrder.slice(0,current+1));
 const priority=new Map(next.map((country,index)=>[country,index+1]));
 for(const country of countries)priority.set(country,0);
 const rank=post=>Math.min(...countrySlugs(post).map(country=>priority.get(country)??Infinity));
 const recommendations=posts.filter(post=>post.slug!==story.slug)
  .sort((a,b)=>rank(a)-rank(b)||comparePostDates(a,b)).slice(0,3);
 if(!recommendations.length)return '';
 return `<section class="section related" aria-labelledby="related-stories-heading"><div class="section-heading"><h2 id="related-stories-heading">More running stories</h2></div><div class="card-grid">${recommendations.map(post=>card(post,'en')).join('')}</div></section>`;
}
function storyArticle(p,lang,{draft=false}={}){
 const t=translations.en,v=translationFields(p,lang)??p.en,notice=draft?`<aside class="draft-notice"><strong>${lang==='et'?'Mustandi eelvaade':'Draft preview'}</strong><span>${lang==='et'?'See lugu ei ole runograph.com-is avaldatud.':'This story is not published on runograph.com.'}</span></aside>`:'';
 const uiLang=v.translationNotice?lang:'en',s=storyUi(uiLang);
 const localLinks=html=>html.replace(/href="(\/[^"]*)"/g,(match,path)=>{const target=/^\/(?:en\/)?journal\/([^/#]+)\/(.*)$/.exec(path.slice(base.length));if(!target||lang==='en')return match;const post=data.posts.find(item=>item.slug===target[1]);return post&&publishedStoryLanguages(post).includes(lang)?`href="${url('/'+lang+'/journal/'+post.slug+'/')+target[2]}"`:match;});
 const caption=lang==='en'?(v.imageCaption??t.photos):(v.imageCaption?.trim()||p.en.imageCaption||'');
 return `${guestStructuredData(p,data,{lang,fields:v,base})}${notice}<article><header class="article-heading section"><a class="breadcrumb" href="${url('/en/journal/')}">${esc(s.back)}</a><div class="eyebrow">${postCountryLinks(p,'en')} <span>·</span> ${draft?(lang==='et'?'Mustand':'Draft'):formattedDate(p.date,lang)} <span>·</span> ${minutes(v.body)} ${esc(s.minutes)}</div><h1>${esc(v.title)}</h1><p>${esc(v.excerpt||'')}</p><div class="story-meta"><div class="story-meta-group story-meta-places">${storyPlaceTags(p,'en')}</div><div class="story-meta-group story-meta-languages">${storyLanguageLinks(p,lang)}</div><div class="story-meta-group story-meta-author">${guestByline(p,url,data)}${isFriend(p)?'<span class="guest-story-label">Stories by Friends</span>':''}</div></div>${renderPracticalSummary(p,v,uiLang)}${renderRouteChoices(p,url,uiLang,v)}</header><figure class="article-image${p.coverFit==='contain'?' article-image-contain':''}"><img src="${esc(image(p.image))}" alt="${esc(v.imageAlt||p.en.imageAlt||'')}" width="1600" height="900" loading="eager" fetchpriority="high">${caption?`<figcaption>${inline(caption,base)}</figcaption>`:''}</figure><div class="article-layout section story-layout"><div class="prose">${renderTranslationNotice(v,lang,url)}${localLinks(markdown(v.body||'',base))}${localLinks(renderEditorialNote(v.editorialNote||p.en.editorialNote,base,uiLang))}${lang==='en'?'':sharedStoryMedia(p,v,base)}${renderStoryMap(p,url,uiLang,v)}${renderAttachments(p,'en',url)}${isFriend(p)?renderRating(p,uiLang,v).replace('Running experience',esc(p.guestAuthor.name)+'’s running experience'):renderRating(p,uiLang,v)}${draft?'':shareBar({data,lang:'en',path:`/${lang}/journal/${p.slug}/`,title:v.title})}${renderStoryAuthor({data,lang:'en',url,post:p})}${v.translationNotice?'':translationCta(url)}${draft?'':commentsSection({data,slug:p.slug,url})}</div></div></article>`;
}
function renderStoryPage(post,lang,draft=false){
 const fields=translationFields(post,lang)??post.en,path=(draft?'preview/':'journal/')+post.slug+'/';
 const title=fields.title||post.en.title||post.slug,excerpt=fields.excerpt||'';
 const related=draft?'':relatedStories(post)+shareStoryCta(url);
 write('/'+lang+'/'+path,shell(lang,path,title,excerpt,storyArticle(post,lang,{draft})+related,{ogImage:post.image,seo:fields,noindex:draft,availableLanguages:draft?[]:publishedStoryLanguages(post),comments:!draft&&data.engagement.comments.enabled,maps:post.routeMap?.enabled?(post.routeMap.googleMyMapsUrl?.trim()?'google':'local'):false}));
}
for(const lang of ['en']){
 const t=translations[lang],s=data.site[lang];
 write('/'+lang+'/',shell(lang,'',s.hero.replace('\n',' '),s.intro,`<section class="hero"><img class="hero-image" src="${esc(image(data.images.homeHero.src))}" alt="${esc(data.images.homeHero[lang].alt)}" width="1536" height="1024" fetchpriority="high"><div class="hero-shade"></div>${data.images.homeHero[lang].caption?`<span class="hero-caption">${esc(data.images.homeHero[lang].caption)}</span>`:''}<div class="hero-content"><h1>${esc(s.hero).replace('\n','<br>')}</h1><p>${esc(s.intro)}</p><a class="button button-cream" href="${url('/'+lang+'/countries/')}">${t.destinationStories}</a></div></section><section class="section" id="journal">${renderLatestStories(posts,(post,options)=>card(post,lang,options),{title:t.latest,destinationUrl:url('/'+lang+'/countries/'),destinationLabel:t.destinationStories})}</section><section class="section home-destinations" aria-label="${lang==='et'?'Kus olen jooksnud':'Destination stories'}">${countryBrowse({data,lang,url})}</section>${shareStoryCta(url)}`,{hero:true}));
 const path='journal/',items=posts,cats=[...new Set(items.flatMap(countrySlugs))];
 const cityOptions=[...new Map(items.flatMap(p=>storyPlaceEntries(p,data,lang)).map(entry=>[storyPlaceKey(entry),entry.name]))].sort((a,b)=>a[1].localeCompare(b[1],lang));
 const cityFilter=`<label class="city-select">${lang==='et'?'Linn või koht':'City or place'}<select data-place-filter><option value="all">${lang==='et'?'Kõik kohad':'All places'}</option>${cityOptions.map(([key,label])=>`<option value="${esc(key)}">${esc(label)}</option>`).join('')}</select></label>`;
 write('/'+lang+'/'+path,shell(lang,path,t.journal,t.latestIntro,`<section class="page-heading section"><h1>${t.latest}</h1><a class="text-link country-all" href="${url('/'+lang+'/countries/')}">${lang==='et'?'Vaata riike':'Browse countries'}</a></section><section class="section listing"><div class="listing-tools journal-tools"><div class="filters" role="group" aria-label="${lang==='et'?'Filtreeri riigi järgi':'Filter by country'}"><button class="active" data-filter="all" aria-pressed="true">${lang==='en'?'All':'Kõik'}</button>${cats.map(cat=>`<button data-filter="${cat}" aria-pressed="false">${countryLabel(cat,lang,data)}</button>`).join('')}</div>${cityFilter}<label class="search"><span aria-hidden="true">⌕</span><input type="search" placeholder="${t.search}" aria-label="${t.search}"></label></div><p class="results-count" aria-live="polite">${items.length} ${t.stories.toLowerCase()}</p><div class="card-grid" data-list>${items.map(p=>card(p,lang,{headingLevel:2})).join('')}</div><p class="empty-state" hidden>${t.empty}</p></section>`));
 for(const p of items){renderStoryPage(p,'en');if(previewDrafts)write('/en/preview/'+p.slug+'/',redirectPage(url('/en/journal/'+p.slug+'/'),{origin}));}
 if(previewDrafts){
  write('/en/preview/comments/',shell('en','preview/comments/','Comments preview','',`<section class="section"><div class="prose">${commentsSection({data,slug:'rome',url,preview:true})}</div></section>`,{noindex:true,comments:true}));
  const drafts=data.posts.filter(p=>p.status==='draft');
  write('/en/preview/coming-soon/',renderComingSoonPage({data,base,origin,path:'preview/coming-soon/',signupPreview:true}));
  write('/'+lang+'/preview/',shell(lang,'preview/',lang==='et'?'Mustandid':'Drafts',lang==='et'?'Avaldamata lugude eelvaade.':'Preview unpublished stories.',`<section class="section page-heading"><h1>${lang==='et'?'Mustandid':'Drafts'}</h1><p>${lang==='et'?'Need lood ei ole avalikul veebilehel.':'These stories are not on the public website.'}</p><ul class="draft-list"><li><a href="${url('/preview/comments/')}">Comments layout preview</a></li><li><a href="${url('/preview/coming-soon/')}">Coming soon signup preview</a></li>${drafts.map(p=>`<li><a href="${url('/'+lang+'/preview/'+p.slug+'/')}">${esc(p[lang].title||p.en.title||p.slug)}</a></li>`).join('')}</ul></section>`,{noindex:true}));
  for(const p of drafts)renderStoryPage(p,'en',true);
 }

 renderShareStory({url,write,shell,data});
 buildCountryPages({data,lang,url,write,shell,card});
 buildPlacePages({data,lang,url,write,shell,card,base});
 buildPrivacyPages({data,lang,url,write,shell});
 write('/'+lang+'/contact/',redirectPage(url('/'+lang+'/about/')+'#contact',{origin}));
 const redirect=(from,to)=>{write(from,`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=${url(to)}"><link rel="canonical" href="${origin+url(to)}"><title>Runograph</title></head><body><a href="${url(to)}">${lang==='et'?'Ava jooksupaigad':'Explore destinations'}</a></body></html>`);};
 redirect(`/${lang}/credits/`,`/${lang}/photo_credits/`);
 redirect(`/${lang}/routes/`,`/${lang}/countries/`);
 for(const old of data.routes)redirect(`/${lang}/routes/${old.slug}/`,old.slug==='tallinn-seafront'?`/${lang}/places/tallinn/`:`/${lang}/countries/portugal/`);
 write('/'+lang+'/about/',shell(lang,'about/',t.about,s.aboutExcerpt,`<div class="about-intro"><section class="about-hero section"><div class="about-intro-copy"><div class="eyebrow">${esc(t.about)}</div><h1>${esc(s.aboutTitle).replace('\n','<br>')}</h1><p>${esc(s.aboutExcerpt)}</p>${socialLinks(data,lang)}</div><figure><img src="${esc(image(data.images.about.src))}" alt="${esc(data.images.about[lang].alt)}" width="1000" height="1200">${data.images.about[lang].caption?`<figcaption>${esc(data.images.about[lang].caption)}</figcaption>`:''}</figure></section></div><section class="section about-body"><div class="prose">${markdown(s.aboutBody,base)}</div></section>${renderContactSection({data,lang,url})}`));
 write('/'+lang+'/photo_credits/',shell(lang,'photo_credits/',t.credits,'Photo sources, authors and licences for illustrative images used on Runograph, with credits for location photographs.',`<section class="section page-heading"><div class="eyebrow">Runograph</div><h1>${t.credits}</h1><p>${t.photos}</p><div class="prose"><p>The homepage photograph was supplied by the author in its edited form.</p><p>${lang==='en'?'Photographs supplied through Unsplash and Wikimedia Commons. Location photographs are illustrative images, not the author’s own photographs.':'Fotod pärinevad Unsplashist ja Wikimedia Commonsist. Kohapildid on illustratiivsed, mitte autori isiklikud fotod.'}</p><ul>${[['1464822759023-fed622ff2c3b','Mountain landscape'],['1476480862126-209bfaa8edc8','Runner'],['1473448912268-2022ce9509d8','Forest'],['1500375592092-40eb2168fd21','Ocean']].map(([id,label])=>`<li><a href="https://images.unsplash.com/photo-${id}">${label} · Unsplash</a></li>`).join('')}</ul><p><a href="https://unsplash.com/license">Unsplash ${lang==='en'?'license':'litsents'}</a></p><h2>${lang==='et'?'Kohapiltide autorid ja litsentsid':'Location photo credits'}</h2><ul class="photo-credit-list">${data.photoCredits.map(c=>`<li><a href="${esc(safeUrl(c.sourceUrl))}">${esc(lang==='et'?c.labelEt:c.labelEn)}</a><small>${esc(c.author)} · <a href="${esc(safeUrl(c.licenseUrl))}">${esc(c.license)}</a></small></li>`).join('')}</ul></div></section>`));
}
for(const post of data.posts)for(const entry of post.translations??[]){
 if(post.status==='published'&&entry.status==='published'){
  renderStoryPage(post,entry.language);
  if(previewDrafts)write('/'+entry.language+'/preview/'+post.slug+'/',redirectPage(url('/'+entry.language+'/journal/'+post.slug+'/'),{origin}));
 }else if(previewDrafts)renderStoryPage(post,entry.language,true);
}
for(const path of englishPaths)for(const prefix of ['en','et']){const legacy='/'+prefix+path;if(!writtenPaths.has(legacy))writeRaw(legacy,redirectPage(url(path),{origin}));}
writeFileSync(resolve(dist,'404.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lost track? | ${esc(data.site.brand)}</title><meta name="robots" content="noindex,follow"><link rel="stylesheet" href="${url('/assets/style.css')+'?v=6'}"><link rel="stylesheet" href="${url('/assets/consent.css')}"></head><body><main class="section page-heading"><div class="eyebrow">404 / Runograph</div><h1>A little off route.</h1><p>This page could not be found.</p><a class="button button-green" href="${url('/en/')}">Back to the journal</a></main></body></html>`);
writeFileSync(resolve(dist,'.nojekyll'),'');
if(origin){buildSitemap({dist,origin});writeFileSync(resolve(dist,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: ${url('/admin/')}\nSitemap: ${origin+url('/sitemap.xml')}\n`);}else writeFileSync(resolve(dist,'robots.txt'),`User-agent: *\nAllow: /\nDisallow: ${url('/admin/')}\n`);
console.log(`Built English site: ${published('posts').length} stories, ${publishedPlaces(data).length} running places. Output: dist/`);
