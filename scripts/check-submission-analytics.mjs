import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const code=readFileSync(new URL('../public/assets/share-story.js',import.meta.url),'utf8');
async function submit({ok=true,message='saved',throwTracker=false,dialogMode='supported',closeDialog=false,values={}}={}){
 const listeners=new Map(),events=[];let submitted;
 const element=()=>({value:'',disabled:false,hidden:true,dataset:{},children:[],listeners:{},addEventListener(name,fn){this.listeners[name]=fn;},setAttribute(){},append(child){this.children.push(child);},remove(){},focus(){this.focused=true;}});
 const form={...element(),dataset:{shareStoryEndpoint:'https://script.google.com/macros/s/TEST/exec'},elements:[],reportValidity:()=>true,querySelectorAll:()=>[],reset(){this.resetCalled=true;}};
 const status=element(),answer=element(),ids={'friend-story-form':form,'friend-test-status':status,'test-friend-form':element(),'friend-challenge-question':element(),'friend-challenge-answer':answer,'friend-challenge-retry':element()};
 const dialog={...element(),showModal(){if(dialogMode==='throws')throw Error('Display error');this.shown=true;this.open=true;},close(){this.open=false;this.listeners.close();}};
 if(dialogMode!=='absent'){ids['friend-success-dialog']=dialog;ids['friend-success-close']=element();}
 const respond=params=>queueMicrotask(()=>{
  if(params.action==='start')submitted=JSON.parse(params.story);
  const data={type:'runograph-friends-result',nonce:params.nonce,ok:params.action==='finish'?ok:true,message:params.action==='finish'?message:'ready',challenge:{token:'token',question:'1 + 1'}};
  const event={origin:'https://script.googleusercontent.com',data};
  // A repeated server response must not produce a second success event.
  for(let i=0;i<2;i++)for(const fn of [...listeners.values()])fn(event);
 });
 const document={getElementById:id=>ids[id],body:{append(el){if(el.src)respond(Object.fromEntries(new URL(el.src).searchParams));}},createElement(type){const el=element();if(type==='form')el.submit=()=>respond(Object.fromEntries(el.children.map(c=>[c.name,c.value])));return el;}};
 class FormData{constructor(){this.values={name:'Private Person',email:'private@example.com',...values};}delete(key){delete this.values[key];}getAll(){return [];}get(key){return this.values[key];}*[Symbol.iterator](){yield* Object.entries(this.values);}}
 const window={runographTrack(name){if(throwTracker)throw Error('blocked analytics');events.push(name);}};
 runInNewContext(code,{document,window,location:{origin:'https://runograph.com'},URL,URLSearchParams,FormData,crypto:{getRandomValues(array){return array.fill(1);}},setTimeout,clearTimeout,addEventListener:(name,fn)=>listeners.set(fn,fn),removeEventListener:(name,fn)=>listeners.delete(fn),queueMicrotask,console});
 await new Promise(setImmediate);answer.value='2';
 await form.listeners.submit({preventDefault(){}});
 if(closeDialog&&dialog.open)ids['friend-success-close'].listeners.click();
 return {events,status:status.textContent,reset:!!form.resetCalled,submitted,dialogShown:!!dialog.shown,dialogOpen:!!dialog.open,statusFocused:!!status.focused};
}
let result=await submit();assert.deepEqual(result.events,['story_submit_success']);assert(result.reset);assert(result.status.includes('sent for review'));assert(result.dialogShown);assert(result.dialogOpen);
for(const options of [{ok:false,message:'server-error'},{message:'unconfirmed'}]){result=await submit(options);assert.deepEqual(result.events,[]);assert(!result.reset);assert(!result.status.includes('sent for review'));assert(!result.dialogShown);}
result=await submit({throwTracker:true});assert(result.reset);assert(result.status.includes('sent for review'));
result=await submit({closeDialog:true});assert(result.dialogShown);assert(!result.dialogOpen);assert(result.statusFocused);assert(result.status.includes('email you a preview before publishing'));assert(result.status.includes('email address you provided'));
for(const dialogMode of ['absent','throws']){result=await submit({dialogMode});assert(result.reset);assert(result.status.includes('sent for review'));assert(result.status.includes('email you a preview'));assert.deepEqual(result.events,['story_submit_success']);}
console.log('Passed submission confirmation: only confirmed saves open the dialog; close restores focus to the visible next steps; unavailable dialogs retain the success message.');
console.log('Passed submission analytics: only confirmed saved responses count once; failures and unexpected responses do not count; blocked tracking never changes successful delivery.');

result=await submit({values:{routeSource:'description',noPhotos:'yes','rating-safety-explanation':'   ','rating-views-explanation':'Rice fields.'}});
assert.equal(result.submitted['rating-safety-explanation'],'Not provided.');assert.equal(result.submitted['rating-views-explanation'],'Rice fields.');assert.equal(result.submitted.noPhotos,'yes');
for(const link of ['https://www.strava.com/activities/12345','https://www.strava.com/routes/12345','https://strava.app.link/abc123']){
 result=await submit({values:{story:'My original account.',routeSource:'link',routeLink:link,photoChoice:'help',noPhotos:'yes'}});
 assert.equal(result.submitted.routeSource,'description');assert.equal(result.submitted.map,'');assert.equal(result.submitted.story,'My original account.\n\nPublic Strava route/activity: '+link);assert(!('routeLink' in result.submitted));assert(!('photoChoice' in result.submitted));
}
const map='https://www.google.com/maps/d/u/0/edit?mid=example_123&usp=sharing';
result=await submit({values:{story:'Original text.',routeSource:'link',routeLink:map}});assert.equal(result.submitted.routeSource,'map');assert.equal(result.submitted.map,map);assert.equal(result.submitted.story,'Original text.');
for(const link of ['javascript:alert(1)','https://strava.com.example.org/activities/123','https://user:password@strava.com/activities/123','https://www.google.com/maps/d/edit?mid=','https://www.strava.com/athletes/123']){
 result=await submit({values:{routeSource:'link',routeLink:link}});assert(!result.submitted);assert(!result.reset);assert.deepEqual(result.events,[]);
}
result=await submit({values:{story:'x'.repeat(12000),routeSource:'link',routeLink:'https://www.strava.com/activities/123'}});assert(!result.submitted);assert(result.status.includes('shorten'));assert(!result.reset);
console.log('Passed story submission compatibility: optional score notes, original notes preserved, Strava and My Maps normalization, no-file submissions, invalid link rejection and story length limits.');
