import {esc} from './core.mjs';
import {storyUi} from './story-i18n.mjs';

const rows=[['goodFor','Good for'],['terrain','Terrain'],['keepInMind','Keep in mind']];
const hasSummary=value=>rows.some(([key])=>value?.[key]?.trim());

export function renderPracticalSummary(post,fields=post.en,lang='en'){
 const t=storyUi(lang);
 const own=hasSummary(fields?.practicalSummary),summary=own?fields.practicalSummary:post.en?.practicalSummary;
 const entries=rows.filter(([key])=>summary?.[key]?.trim());
 const map=post.routeMap?.enabled;
 if(!entries.length&&!map)return '';
 return `<section class="story-summary" lang="${own?esc(fields.language||lang):'en'}" aria-label="${esc(t.overview)}">${entries.length?`<dl>${entries.map(([key])=>`<div><dt>${esc(t.summary[rows.findIndex(row=>row[0]===key)])}</dt><dd>${esc(summary[key])}</dd></div>`).join('')}</dl>`:''}${map?`<a class="story-map-link" href="#route-map">${esc(t.viewRouteMap)}</a>`:''}</section>`;
}
