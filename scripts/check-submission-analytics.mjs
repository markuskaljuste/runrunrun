import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const code=readFileSync(new URL('../public/assets/share-story.js',import.meta.url),'utf8');
async function submit({ok=true,message='saved',throwTracker=false}={}){
 const listeners=new Map(),events=[];
 const element=()=>({value:'',disabled:false,hidden:true,dataset:{},children:[],listeners:{},addEventListener(name,fn){this.listeners[name]=fn;},setAttribute(){},append(child){this.children.push(child);},remove(){}});
 const form={...element(),dataset:{shareStoryEndpoint:'https://script.google.com/macros/s/TEST/exec'},elements:[],reportValidity:()=>true,querySelectorAll:()=>[],reset(){this.resetCalled=true;}};
 const status=element(),answer=element(),ids={'friend-story-form':form,'friend-test-status':status,'test-friend-form':element(),'friend-challenge-question':element(),'friend-challenge-answer':answer,'friend-challenge-retry':element()};
 const respond=params=>queueMicrotask(()=>{
  const data={type:'runograph-friends-result',nonce:params.nonce,ok:params.action==='finish'?ok:true,message:params.action==='finish'?message:'ready',challenge:{token:'token',question:'1 + 1'}};
  const event={origin:'https://script.googleusercontent.com',data};
  // A repeated server response must not produce a second success event.
  for(let i=0;i<2;i++)for(const fn of [...listeners.values()])fn(event);
 });
 const document={getElementById:id=>ids[id],body:{append(el){if(el.src)respond(Object.fromEntries(new URL(el.src).searchParams));}},createElement(type){const el=element();if(type==='form')el.submit=()=>respond(Object.fromEntries(el.children.map(c=>[c.name,c.value])));return el;}};
 class FormData{constructor(){}delete(){}getAll(){return [];}get(){return undefined;}*[Symbol.iterator](){yield ['name','Private Person'];yield ['email','private@example.com'];}}
 const window={runographTrack(name){if(throwTracker)throw Error('blocked analytics');events.push(name);}};
 runInNewContext(code,{document,window,location:{origin:'https://runograph.com'},URL,URLSearchParams,FormData,crypto:{getRandomValues(array){return array.fill(1);}},setTimeout,clearTimeout,addEventListener:(name,fn)=>listeners.set(fn,fn),removeEventListener:(name,fn)=>listeners.delete(fn),queueMicrotask,console});
 await new Promise(setImmediate);answer.value='2';
 await form.listeners.submit({preventDefault(){}});
 return {events,status:status.textContent,reset:!!form.resetCalled};
}
let result=await submit();assert.deepEqual(result.events,['story_submit_success']);assert(result.reset);assert(result.status.includes('sent for review'));
for(const options of [{ok:false,message:'server-error'},{message:'unconfirmed'}]){result=await submit(options);assert.deepEqual(result.events,[]);assert(!result.reset);assert(!result.status.includes('sent for review'));}
result=await submit({throwTracker:true});assert(result.reset);assert(result.status.includes('sent for review'));
console.log('Passed submission analytics: only confirmed saved responses count once; failures and unexpected responses do not count; blocked tracking never changes successful delivery.');
