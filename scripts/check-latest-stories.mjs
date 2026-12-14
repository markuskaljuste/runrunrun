import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import vm from 'node:vm';
import {root,readContent} from './core.mjs';
import {renderLatestStories} from './latest-stories.mjs';

const home=readFileSync(resolve(root,'dist/index.html'),'utf8');
const total=readContent().posts.filter(p=>p.status==='published').length;
assert.equal((home.match(/data-latest-page\b/g)||[]).length,Math.ceil(total/6));
assert(home.includes('/assets/latest-stories.js'));
assert(home.includes('/assets/latest-stories.css'));
assert(!readFileSync(resolve(root,'dist/journal/index.html'),'utf8').includes('/assets/latest-stories.js'));
assert.equal(renderLatestStories([],()=>''),'');
const partial=renderLatestStories(Array.from({length:13},(_,i)=>({slug:String(i)})),p=>`<a href="/journal/${p.slug}/">Story</a>`);
assert(partial.includes('data-start="13" data-end="13"'));
assert.equal((partial.match(/href="\/journal\//g)||[]).length,13,'Every story must be a static, crawlable link, including the final partial group.');
assert(!/data-latest-page[^>]*\bhidden\b/.test(partial));

const source=readFileSync(resolve(root,'public/assets/latest-stories.js'),'utf8');
function fixture(total,{reduced=false}={}){
 const element=()=>({events:{},addEventListener(name,fn){this.events[name]=fn;}});
 const pages=Array.from({length:Math.ceil(total/6)},(_,i)=>({offsetLeft:17+i*1032,dataset:{start:String(i*6+1),end:String(Math.min((i+1)*6,total))}}));
 const viewport=Object.assign(element(),{scrollLeft:0,moves:[],focusCount:0,focus(){this.focusCount++;},scrollTo(options){this.moves.push(options);this.scrollLeft=options.left;this.events.scroll?.();}});
 const previous=element(),next=element(),status={textContent:''},controls={hidden:true};
 const nodes={'[data-latest-viewport]':viewport,'[data-latest-previous]':previous,'[data-latest-next]':next,'[data-latest-status]':status,'[data-latest-controls]':controls};
 let reveals=0;
 const latest={dataset:{total:String(total)},scrollIntoView(){reveals++;},querySelector:key=>nodes[key],querySelectorAll:key=>key==='[data-latest-page]'?pages:nodes[key]?[nodes[key]]:[]};
 const events={};
 vm.runInNewContext(source,{document:{querySelectorAll:()=>[latest]},window:{matchMedia:()=>({matches:reduced}),addEventListener:(name,fn)=>events[name]=fn}});
 function key(key,target=viewport){let prevented=false;viewport.events.keydown({key,target,preventDefault(){prevented=true;}});return prevented;}
 return {pages,viewport,previous,next,status,controls,events,key,get reveals(){return reveals;}};
}
const normal=fixture(13);
assert.equal(normal.status.textContent,'1–6 of 13');
assert(normal.previous.disabled);assert(!normal.next.disabled);assert(!normal.controls.hidden);
normal.next.events.click();assert.equal(normal.status.textContent,'7–12 of 13');
assert.equal(normal.reveals,1);assert.equal(normal.viewport.focusCount,1,'Navigation should reveal the first story of the new group and retain a useful keyboard position.');
normal.next.events.click();assert.equal(normal.status.textContent,'13–13 of 13');assert(normal.next.disabled);
normal.previous.events.click();assert.equal(normal.status.textContent,'7–12 of 13');
normal.viewport.scrollLeft=0;normal.viewport.events.scroll();assert.equal(normal.status.textContent,'1–6 of 13','A swipe or native scrollbar movement must update the controls.');
assert(normal.key('End'));assert.equal(normal.status.textContent,'13–13 of 13');
assert(normal.key('Home'));assert(normal.previous.disabled);
assert(normal.key('ArrowRight'));assert.equal(normal.status.textContent,'7–12 of 13');
assert(!normal.key('ArrowRight',{}),'Do not intercept arrow keys from story links or other nested controls.');
normal.pages.forEach((page,index)=>page.offsetLeft=17+index*532);
normal.events.resize();assert.equal(normal.viewport.scrollLeft,532);assert.equal(normal.viewport.moves.at(-1).behavior,'auto');
const reduced=fixture(7,{reduced:true});reduced.next.events.click();assert.equal(reduced.viewport.moves.at(-1).behavior,'auto');
assert(fixture(6).controls.hidden,'Do not show redundant navigation for a single group.');
console.log('Passed Latest scrolling: static story links, six per group, partial last group, native swipe state, navigation boundaries, keyboard controls, resize and reduced motion.');
