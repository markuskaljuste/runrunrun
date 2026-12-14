import {esc} from './core.mjs';

export function renderLatestStories(posts, renderCard, {title='Latest',destinationUrl='',destinationLabel='Destination stories'}={}) {
 const total=posts.length;
 if(!total)return '';
 const groups=Array.from({length:Math.ceil(total/6)},(_,index)=>{
  const start=index*6,end=Math.min(start+6,total);
  return `<div class="latest-page card-grid" data-latest-page data-start="${start+1}" data-end="${end}" role="group" aria-label="Stories ${start+1} to ${end} of ${total}">${posts.slice(start,end).map(post=>renderCard(post,{eager:index===0})).join('')}</div>`;
 }).join('');
 const controls=position=>`<div class="latest-controls latest-controls-${position}" data-latest-controls hidden><p class="latest-position" data-latest-status aria-live="${position==='top'?'polite':'off'}" aria-atomic="true">1–${Math.min(6,total)} of ${total}</p><div class="latest-buttons"><button type="button" data-latest-previous aria-controls="latest-stories" aria-label="Previous six stories" disabled><span aria-hidden="true">←</span><span class="latest-button-label">Previous</span></button><button type="button" data-latest-next aria-controls="latest-stories" aria-label="Next six stories"><span class="latest-button-label">Next</span><span aria-hidden="true">→</span></button></div></div>`;
 const heading=`<div class="section-heading latest-heading"><div class="latest-heading-main"><h2>${esc(title)}</h2>${controls('top')}</div>${destinationUrl?`<a class="text-link" href="${esc(destinationUrl)}">${esc(destinationLabel)}</a>`:''}</div>`;
 return `<div class="latest-stories" data-latest data-total="${total}">${heading}<div id="latest-stories" class="latest-viewport" data-latest-viewport role="region" aria-label="Latest stories, six at a time" tabindex="0">${groups}</div>${controls('bottom')}</div>`;
}
