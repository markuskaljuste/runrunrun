import {esc} from './core.mjs';
import {storyUi} from './story-i18n.mjs';
import {languageLocale} from './story-languages.mjs';
import {ratingCriteria,ratingAverage} from './rating-data.mjs';
export {ratingCriteria,ratingAverage} from './rating-data.mjs';
export function renderScoreBadge(average,lang){
 if(average==null)return '';
 const et=lang==='et',score=new Intl.NumberFormat(languageLocale(lang).replace('_','-'),{maximumFractionDigits:1,minimumFractionDigits:1}).format(average);
 const label=et?'Runographi skoor':'Runograph score';
 return `<span class="runograph-score" data-runograph-score="${average}" aria-label="${label}: ${esc(score)} / 10"><strong>${esc(score)}</strong><small>/ 10</small></span>`;
}
export function renderRating(place,lang,fields={}){
 const t=storyUi(lang);
 if(!place?.ratings?.enabled)return '';const et=lang==='et',ratings=place.ratings,average=ratingAverage(ratings),score=new Intl.NumberFormat(languageLocale(lang).replace('_','-'),{maximumFractionDigits:1,minimumFractionDigits:1}).format(average);
 return `<section class="destination-rating" aria-label="${esc(t.score)}"><div class="rating-header"><div><div class="eyebrow">${esc(t.experience)}</div><h2>${esc(t.score)}</h2><p>${esc(t.average)}</p></div><div class="rating-overall" aria-label="${esc(score)} / 10"><strong>${esc(score)}</strong><span>/ 10</span></div></div><div class="rating-criteria">${ratingCriteria.map(([key,etLabel,enLabel],index)=>{const r=ratings[key],label=lang==='en'?enLabel:lang==='et'?etLabel:t.criteria[index],note=fields.ratingNotes?.[index]??r[lang];return `<div class="rating-item"><div><h3>${esc(label)}</h3><span>${r.score}<small> / 10</small></span></div><meter min="0" max="10" value="${r.score}" aria-label="${esc(label)}">${r.score}/10</meter>${note?`<p>${esc(note)}</p>`:''}</div>`;}).join('')}</div></section>`;
}
