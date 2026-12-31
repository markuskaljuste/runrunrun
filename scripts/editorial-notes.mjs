import {markdown,esc} from './core.mjs';
import {storyUi} from './story-i18n.mjs';
export function renderEditorialNote(note,base='',lang='en'){
 if(!note?.trim())return '';
 const label=esc(storyUi(lang).notes);
 return `<aside class="editorial-note" aria-label="${label}"><p class="editorial-note-label">${label}</p>${markdown(note,base)}</aside>`;
}
