import {validPublicationTime} from './post-order.mjs';
import {validateComments} from './comments.mjs';
import {validateNewsletter, validSignupEndpoint as validAppsScriptUrl} from './newsletter-config.mjs';
import {googleMyMap} from './google-maps.mjs';
import {ratingDefaults,validateRatings} from './rating-data.mjs';
import {isRouteFile} from '../public/assets/attachment-policy.js';
import {storyLanguages,storyHasTranslation,languageOptions,completeStory} from './story-languages.mjs';
import {postPlaceSlugs,normalizePlaceName} from './story-places.mjs';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
export const root = resolve(import.meta.dirname, '..');
export const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const safeUrl = value => /^(https?:\/\/|\/(?!\/))[^\s<>"']*$/i.test(value ?? '') ? value : '#';
export {inline,markdown} from '../public/assets/markdown.js';
export const postCountries = post => post.countries ?? (post.country ? [post.country] : []);
export function readContent() {
  const data = {};
  data.photoCredits=JSON.parse(readFileSync(resolve(root,'content/photo-credits.json'),'utf8'));
  for (const type of ['site','branding','images','seo','integrations','publication','engagement']) data[type]=JSON.parse(readFileSync(resolve(root,'content',type+'.json'),'utf8'));
  data.engagement.newsletter ??= {enabled:false,appsScriptUrl:''};
  data.engagement.comments ??= {enabled:false,appsScriptUrl:''};
  data.engagement.socials ??= [];for(const social of data.engagement.socials)social.enabled ??= false;
  data.engagement.contact.formspreeId ??= '';data.engagement.contact.enabled ??= false;
  data.engagement.contact.appsScriptUrl ??= '';
  for (const key of ['logo','footerLogo','logoAlt']) data.branding[key] ??= '';
  data.branding.logoWidth ??= 160;
  data.branding.sponsors ??= [];
  for (const sponsor of data.branding.sponsors) for (const key of ['name','logo','url']) sponsor[key] ??= '';
  for (const key of ['gaMeasurementId','searchConsoleVerification','privacyControllerName','privacyContactEmail']) data.integrations[key] ??= '';
  data.integrations.clarityEnabled ??= false;data.integrations.clarityProjectId ??= '';
  data.seo.defaultSocialImage ??= '';
  for (const page of Object.values(data.seo.pages)) for (const lang of ['en']) for (const key of ['title','description','socialImage']) page[lang][key] ??= '';
  for (const key of ['homeHero','homeStory','about']) for (const lang of ['en']) data.images[key][lang].caption ??= '';
  for (const type of ['posts','routes','countries','places']) data[type] = readdirSync(resolve(root,'content',type)).filter(f=>f.endsWith('.json')).map(file => JSON.parse(readFileSync(resolve(root,'content',type,file),'utf8')));
  for (const country of data.countries){country.et??=country.en;for (const lang of ['en']) country[lang].description ??= '';}
  for(const place of data.places)place.et??=place.en;
  for(const record of [...data.places,...data.posts])record.ratings=ratingDefaults(record.ratings);
  for (const post of data.posts) {post.countries = postCountries(post);delete post.country;post.places=postPlaceSlugs(post);delete post.place;post.placeNames??=[];post.attachments ??= [];post.coverFit ??= 'cover';post.translations??=[];if(Array.isArray(post.translations))for(const entry of post.translations){if(!entry||typeof entry!=='object')continue;entry.status??='draft';for(const key of ['title','excerpt','body'])entry[key]??='';}if(Array.isArray(post.translations)&&completeStory(post.et)&&!post.translations.some(t=>t.language==='et'))post.translations.push({language:'et',status:post.status,...post.et});for(const lang of storyLanguages){post[lang]??={};for(const key of ['title','excerpt','body'])post[lang][key]??='';}}
  for (const place of data.places) for (const lang of ['en']) for(const key of ['region','imageAlt','imageCaption','seoTitle','seoDescription']) place[lang][key] ??= '';
  return data;
}
export function validateRecord(type, item) {
  if(type==='engagement'){
    validateNewsletter(item.newsletter??{enabled:false,appsScriptUrl:''});
    validateComments(item.comments??{enabled:false,appsScriptUrl:''});
    if(item.comments?.appsScriptUrl&&item.comments.appsScriptUrl===item.newsletter?.appsScriptUrl)throw Error('Use a separate web app for comments, not the email signup URL.');
    if(!/^https:\/\/[a-z0-9.-]+(?::[0-9]+)?$/i.test(item.publicOrigin??''))throw new Error('Use the HTTPS origin of the public website, without a path.');
    if(!Array.isArray(item.socials)||typeof item.sharingEnabled!=='boolean')throw new Error('Check social links and sharing settings.');
    for(const social of item.socials)if(typeof social.name!=='string'||!social.name.trim()||typeof social.url!=='string'||!/^https:\/\//.test(social.url)||safeUrl(social.url)==='#'||typeof social.enabled!=='boolean')throw new Error('Use a name and HTTPS address for each social profile.');
    if(!item.contact||typeof item.contact.enabled!=='boolean'||typeof item.contact.formspreeId!=='string')throw new Error('Check contact form settings.');
    if(item.contact.formspreeId&&!/^[a-zA-Z0-9]{6,64}$/.test(item.contact.formspreeId))throw new Error('Use only the Formspree form ID, not an email address.');
    const contactUrl=item.contact.appsScriptUrl??'';
    if(typeof contactUrl!=='string'||(contactUrl&&!validAppsScriptUrl(contactUrl)))throw new Error('Use the contact web app URL ending in /exec.');
    if(contactUrl&&[item.newsletter?.appsScriptUrl,item.comments?.appsScriptUrl].includes(contactUrl))throw new Error('Use a separate web app for contact messages.');
    if(item.contact.enabled&&!contactUrl&&!item.contact.formspreeId)throw new Error('Connect the contact web app before enabling contact messages.');
    return;
  }
  if(type==='publication'){
    if(!['coming-soon','live'].includes(item.mode))throw new Error('Choose Coming soon or Live.');
    for(const lang of ['en'])for(const key of ['title','description'])if(typeof item[lang]?.[key]!=='string'||!item[lang][key].trim())throw new Error(`Add the coming-soon ${key} in ${lang.toUpperCase()}.`);
    return;
  }
  if (type === 'integrations') {
    if (typeof item.analyticsEnabled!=='boolean') throw new Error('Choose whether Analytics is enabled.');
    for (const key of ['gaMeasurementId','searchConsoleVerification','privacyControllerName','privacyContactEmail']) if (typeof item[key]!=='string') throw new Error(`Check ${key}.`);
    if (item.gaMeasurementId&&!/^G-[A-Z0-9]{4,30}$/.test(item.gaMeasurementId)) throw new Error('Use a GA4 measurement ID beginning with G-.');
    if(typeof (item.clarityEnabled??false)!=='boolean'||typeof (item.clarityProjectId??'')!=='string')throw new Error('Check Microsoft Clarity settings.');
    if(item.clarityProjectId&&!/^[a-z0-9]{6,32}$/.test(item.clarityProjectId))throw new Error('Use only the Microsoft Clarity project ID, not the script or a URL.');
    if(item.clarityEnabled&&(!item.clarityProjectId||!item.privacyControllerName.trim()||!item.privacyContactEmail))throw new Error('Before enabling Clarity, add the project ID and privacy contact name/email.');
    if (item.searchConsoleVerification&&!/^[A-Za-z0-9_-]{10,256}$/.test(item.searchConsoleVerification)) throw new Error('Paste only the Search Console HTML-tag verification code.');
    if (item.privacyContactEmail&&!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(item.privacyContactEmail)) throw new Error('Add a valid privacy contact email address.');
    if (item.analyticsEnabled&&(!item.gaMeasurementId||!item.privacyControllerName.trim()||!item.privacyContactEmail)) throw new Error('Before enabling Analytics, add the measurement ID and privacy contact name/email.');
    if (!Number.isInteger(item.consentVersion)||item.consentVersion<1) throw new Error('Consent version must be a positive whole number.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.privacyUpdated??'')) throw new Error('Add the privacy notice date.');
    return;
  }

  if (type === 'places') {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug??'')) throw new Error('Choose a place URL using lowercase letters and hyphens.');
    if (!['draft','published'].includes(item.status)) throw new Error('Choose draft or published.');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.country??'')) throw new Error('Choose the country for this place.');
    if(item.ratings!=null)validateRatings(item.ratings);
    if (typeof item.comingSoon!=='boolean') throw new Error('Choose whether the place is coming soon.');
    if (item.image&&safeUrl(item.image)==='#') throw new Error('Choose a valid place image.');
    if (item.status==='published'&&!item.image) throw new Error('Add an image before publishing a place.');
    for(const lang of ['en']) {
      for(const key of ['name','excerpt','body']) if(typeof item[lang]?.[key]!=='string'||(item.status==='published'&&!item[lang][key].trim())) throw new Error(`Add the place ${key} in ${lang.toUpperCase()}.`);
      for(const key of ['region','imageAlt','imageCaption','seoTitle','seoDescription']) if(item[lang][key]!=null&&typeof item[lang][key]!=='string') throw new Error(`Check ${key} in ${lang.toUpperCase()}.`);
    }
    for(const lang of ['en'])if(item[lang].socialImage&&safeUrl(item[lang].socialImage)==='#')throw new Error('Choose a valid sharing image.');
    return;
  }

  if (type === 'countries') {
    if(item.listed!=null&&typeof item.listed!=='boolean')throw new Error('Choose whether the country is shown in Destinations.');
    if(item.coverImage!=null&&(typeof item.coverImage!=='string'||(item.coverImage&&safeUrl(item.coverImage)==='#')))throw new Error('Choose a valid country cover image.');
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug??'') || item.slug==='general') throw new Error('Choose a country URL using lowercase letters and hyphens; general is reserved.');
    for (const lang of ['en']) if (!item[lang]?.name?.trim() || (item[lang].description!=null&&typeof item[lang].description!=='string')) throw new Error(`Add the country name in ${lang.toUpperCase()}.`);
    return;
  }

  if (type === 'images') {
    if (!item.favicon || safeUrl(item.favicon)==='#') throw new Error('Choose a favicon image or keep the original.');
    for (const key of ['homeHero','homeStory','about']) {
      if (!item[key]?.src || safeUrl(item[key].src)==='#') throw new Error(`Choose a valid image for ${key}.`);
      for (const lang of ['en']) if (typeof item[key][lang]?.alt!=='string'||!item[key][lang].alt.trim()||typeof item[key][lang]?.caption!=='string') throw new Error(`Add an image description in ${lang.toUpperCase()} for ${key}.`);
    }
    return;
  }
  if (type === 'seo') {
    if (typeof item.indexing!=='boolean') throw new Error('Choose whether search engines may index the site.');
    if (item.defaultSocialImage && safeUrl(item.defaultSocialImage)==='#') throw new Error('Choose a valid sharing image.');
    for (const page of ['home','journal','about']) for (const lang of ['en']) {
      const fields=item.pages?.[page]?.[lang];
      if (!fields || ['title','description'].some(key=>typeof fields[key]!=='string')) throw new Error(`Check SEO settings for ${page}, ${lang.toUpperCase()}.`);
      if (fields.socialImage && safeUrl(fields.socialImage)==='#') throw new Error('Choose a valid page sharing image.');
    }
    return;
  }
  if (type === 'branding') {
    for (const key of ['logo','footerLogo']) if (typeof item[key] !== 'string' || (item[key] && safeUrl(item[key]) === '#')) throw new Error('Use an uploaded logo or a valid image URL.');
    if (typeof item.logoAlt !== 'string') throw new Error('Logo description must be text.');
    if (!Number.isInteger(item.logoWidth) || item.logoWidth < 80 || item.logoWidth > 240) throw new Error('Choose a logo width from 80 to 240 pixels.');
    if (typeof item.sponsorsEnabled !== 'boolean' || !Array.isArray(item.sponsors)) throw new Error('Invalid sponsor settings.');
    for (const lang of ['en']) if (!item.sponsorTitle?.[lang]?.trim()) throw new Error(`Add the sponsor heading in ${lang.toUpperCase()}.`);
    for (const [index,sponsor] of item.sponsors.entries()) {
      if (typeof sponsor.name !== 'string' || typeof sponsor.logo !== 'string' || typeof sponsor.url !== 'string' || typeof sponsor.enabled !== 'boolean') throw new Error(`Complete sponsor ${index+1}.`);
      if (sponsor.enabled && (!sponsor.name.trim() || !sponsor.logo.trim())) throw new Error(`Sponsor ${index+1} needs a name and logo, or must be hidden.`);
      if (sponsor.logo && safeUrl(sponsor.logo) === '#') throw new Error(`Use a valid logo path for sponsor ${index+1}.`);
      if (sponsor.url && (!/^https:\/\//i.test(sponsor.url) || safeUrl(sponsor.url) === '#')) throw new Error(`Sponsor ${index+1} needs a complete https:// website link.`);
    }
    return;
  }
  if (type === 'site') {
    if (!item.brand?.trim()) throw new Error('The site needs a name.');
    for (const lang of ['en']) for (const field of ['tagline','hero','intro','aboutTitle','aboutExcerpt','aboutBody']) if (!item[lang]?.[field]?.trim()) throw new Error(`Add ${field} in ${lang.toUpperCase()}.`);
    return;
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug??'')) throw new Error('Use a URL slug with lowercase letters, numbers and hyphens.');
  if (!['draft','published'].includes(item.status)) throw new Error('Choose draft or published.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date??'') || !Number.isFinite(Date.parse(item.date))) throw new Error('Add a valid publication date.');
  if (type==='routes'&&!['estonia','portugal','other'].includes(item.category)) throw new Error('Choose a supported category.');
  if(type==='posts'&&item.publishedAt!=null&&item.publishedAt!==''&&!validPublicationTime(item.publishedAt))throw new Error('Add a valid publication time with a time zone, or leave it empty.');
  if(type==='posts'){if(item.routeMap!=null){if(typeof item.routeMap!=='object'||Array.isArray(item.routeMap)||typeof item.routeMap.enabled!=='boolean')throw new Error('Check the story map settings.');const google=googleMyMap(item.routeMap.googleMyMapsUrl);if(item.routeMap.downloadsEnabled!=null&&typeof item.routeMap.downloadsEnabled!=='boolean')throw new Error('Choose whether GPX downloads are shown.');if(item.routeMap.enabled&&!google&&!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.routeMap.mapId??''))throw new Error('Paste a Google My Maps link, choose a prepared map, or turn the map off.');}validateTranslations(item);if(item.ratings!=null)validateRatings(item.ratings);if(item.attachments!=null&&(!Array.isArray(item.attachments)||item.attachments.length>10||item.attachments.some(file=>typeof file!=='string'||safeUrl(file)==='#'||isRouteFile(file)||!/^https?:|^\/assets\/(?:uploads|files)\//.test(file))))throw new Error('Add up to ten valid attachment URLs.');if(item.coverFit!=null&&!['cover','contain'].includes(item.coverFit))throw new Error('Choose cover or contain for the article image.');}
  if(type==='posts'&&item.guestAuthor!=null){
    const a=item.guestAuthor;
    if(typeof a!=='object'||Array.isArray(a)||typeof a.enabled!=='boolean')throw Error('Check the guest author settings.');
    if(a.enabled&&(typeof a.name!=='string'||!a.name.trim()||a.name.length>120||typeof a.image!=='string'||!/^\/assets\/uploads\//.test(a.image)||safeUrl(a.image)==='#'))throw Error('Add the guest author name and portrait.');
    for(const k of ['instagram','strava','website'])if(a[k]&&(typeof a[k]!=='string'||!/^https:\/\//.test(a[k])||safeUrl(a[k])==='#'))throw Error('Author profile links must use HTTPS.');
  }
  if(type==='posts'){
    const choices=item.en?.routeChoices;
    if(choices!=null){
      if(!Array.isArray(choices)||choices.length>5)throw new Error('Add up to five route choices.');
      const ids=new Set();
      for(const choice of choices){
        if(!choice||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(choice.layerId??'')||ids.has(choice.layerId)||typeof choice.title!=='string'||!choice.title.trim()||choice.title.length>80||typeof choice.description!=='string'||!choice.description.trim()||choice.description.length>240)throw new Error('Check each route choice ID, name and description.');
        ids.add(choice.layerId);
      }
    }
    validatePracticalSummary(item.en?.practicalSummary);
    const places=postPlaceSlugs(item),names=item.placeNames??[];
    if(!Array.isArray(places)||places.length>30||places.some(slug=>typeof slug!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))||new Set(places).size!==places.length)throw new Error('Choose up to 30 different running places.');
    if(!Array.isArray(names)||names.length>30||names.some(name=>typeof name!=='string'||!name.trim()||name.length>120)||new Set(names.map(normalizePlaceName)).size!==names.length)throw new Error('Add up to 30 different place names, each up to 120 characters.');
  }
  if (type==='posts') {const countries=postCountries(item);if(!Array.isArray(countries)||countries.some(country=>typeof country!=='string'||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(country)))throw new Error('Choose countries from the list, or leave empty for General.');if(new Set(countries).size!==countries.length)throw new Error('Select each country only once.');}
  if (item.image && safeUrl(item.image)==='#') throw new Error('Use a local image path or an https image URL.');
  if(type==='posts'){
    for(const lang of storyLanguages){if(item[lang]!=null&&(typeof item[lang]!=='object'||Array.isArray(item[lang])))throw new Error(`Check the ${lang.toUpperCase()} story fields.`);for(const field of ['title','excerpt','body'])if(item[lang]?.[field]!=null&&typeof item[lang][field]!=='string')throw new Error(`Check ${field} in ${lang.toUpperCase()}.`);}
    if(item.status==='published'&&!storyLanguages.some(lang=>storyHasTranslation(item,lang)))throw new Error('Complete the English title, introduction and story before publishing.');
  }else for (const lang of ['en']) for (const field of ['title','excerpt','body',...(type==='routes'?['place']:[])]) if (typeof item[lang]?.[field] !== 'string' || (item.status==='published'&&!item[lang][field].trim())) throw new Error(`Add ${field} in ${lang.toUpperCase()} before publishing.`);
  for (const lang of ['en']) {
    for (const key of ['seoTitle','seoDescription','imageAlt','imageCaption','editorialNote']) if (item[lang]?.[key]!=null&&typeof item[lang][key]!=='string') throw new Error(`Check ${key} in ${lang.toUpperCase()}.`);
    if (item[lang]?.socialImage&&safeUrl(item[lang].socialImage)==='#') throw new Error('Choose a valid post sharing image.');
  }
  if (type==='routes' && item.status==='published' && (!/^https:\/\//.test(item.sourceUrl??'') || safeUrl(item.sourceUrl)==='#' || !item.sourceLabel?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(item.checked??''))) throw new Error('Published route guides need an official https source, source name and checked date.');
}
export function validatePracticalSummary(summary){
 if(summary==null)return;
 if(typeof summary!=='object'||Array.isArray(summary))throw new Error('Check the practical summary fields.');
 for(const key of ['goodFor','terrain','keepInMind'])if(summary[key]!=null&&(typeof summary[key]!=='string'||summary[key].length>180))throw new Error('Keep each practical summary line to 180 characters.');
}
function validateTranslations(post){
 const translations=post.translations??[];
 if(!Array.isArray(translations))throw new Error('Translations must be a list.');
 const seen=new Set();
 for(const entry of translations){
  if(!entry||entry.language==='en'||!languageOptions.some(l=>l[0]===entry.language))throw new Error('Choose a supported translation language.');
  validatePracticalSummary(entry.practicalSummary);
  if(entry.translationNotice!=null&&typeof entry.translationNotice!=='boolean')throw new Error('Choose whether to show the translation note.');
  if(entry.translatedAt!=null&&!/^\d{4}-\d{2}-\d{2}$/.test(entry.translatedAt))throw new Error('Use a translation date in YYYY-MM-DD format.');
  if(entry.ratingNotes!=null&&(!Array.isArray(entry.ratingNotes)||entry.ratingNotes.length!==4||entry.ratingNotes.some(note=>typeof note!=='string'||note.length>400)))throw new Error('Add four short translated rating notes.');
  if(entry.routeChoices!=null&&(!Array.isArray(entry.routeChoices)||entry.routeChoices.length>5||entry.routeChoices.some(choice=>!choice||!['layerId','title','description'].every(key=>typeof choice[key]==='string'&&choice[key].trim())||!post.en?.routeChoices?.some(original=>original.layerId===choice.layerId))))throw new Error('Translated route cards must use the original map layer IDs.');
  if(seen.has(entry.language))throw new Error('Add each translation language only once.');seen.add(entry.language);
  if(!['draft','published'].includes(entry.status))throw new Error('Choose Draft or Published for each translation.');
  for(const field of ['title','excerpt','body','imageAlt','imageCaption','seoTitle','seoDescription'])if(entry[field]!=null&&typeof entry[field]!=='string')throw new Error('Translation fields must be text.');
  if(entry.socialImage&&safeUrl(entry.socialImage)==='#')throw new Error('Choose a valid translation sharing image.');
  if(entry.status==='published'&&!completeStory(entry))throw new Error('Complete the translated title, introduction and story before publishing that language.');
 }
}
export function validateAll(data) {
  validateRecord('engagement',data.engagement);
  validateRecord('publication',data.publication);
  validateRecord('site',data.site);
  validateRecord('branding',data.branding);
  validateRecord('images',data.images);
  validateRecord('seo',data.seo);
  validateRecord('integrations',data.integrations);
  for (const type of ['posts','routes','countries','places']) {
    const slugs = new Set();
    for (const item of data[type]) {
      validateRecord(type,item);
      if(slugs.has(item.slug)) throw new Error(`Duplicate URL: ${item.slug}`);
      if(type==='places'&&!data.countries.some(country=>country.slug===item.country)) throw new Error(`Add the country ${item.country} before assigning it to a place.`);
      if(type==='posts')for(const slug of postPlaceSlugs(item)){const place=data.places.find(p=>p.slug===slug);if(!place||!postCountries(item).includes(place.country))throw new Error('Choose places belonging to the selected countries.');if(item.status==='published'&&place.status!=='published')throw new Error('Publish the place before linking a published story to it.');}
      if(type==='posts')for(const selected of postCountries(item))if(!data.countries.some(country=>country.slug===selected))throw new Error(`Add the country ${selected} under Countries before assigning it to a story.`);
      slugs.add(item.slug);
    }
  }
}
