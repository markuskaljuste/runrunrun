import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {renderShareStory} from './friend-stories.mjs';

let html;renderShareStory({url:p=>p,write:(p,value)=>{assert.equal(p,'/share-your-story/');html=value;},shell:(_lang,_path,_title,_description,body)=>body});
assert.equal((html.match(/data-story-step="[123]"/g)||[]).length,3);
assert(!/<details[^>]+data-story-step[^>]+\bopen\b/.test(html));
for(const key of ['experience','safety','views','surface']){
 assert.match(html,new RegExp(`<select name="rating-${key}" required>`));
 const note=html.match(new RegExp(`<input name="rating-${key}-explanation"[^>]*>`))[0];assert(!/\brequired\b/.test(note));
}
assert(html.includes('name="noPhotos" value="yes" checked hidden'));assert(html.includes('value="description" checked'));
assert(html.includes('data-route-guides hidden'));assert(html.includes('garmin-export'));assert(html.includes('mymaps-share'));
assert(html.includes('name="acceptedRules" type="checkbox" value="yes" required'));assert(html.includes('id="friend-challenge-answer"'));
assert.match(html,/<dialog[^>]+id="friend-success-dialog"[^>]+aria-labelledby="friend-success-title"[^>]+aria-describedby="friend-success-next friend-success-contact"/);
assert(html.includes('email you a preview before publishing'));assert(html.includes('email address you provided'));
assert.match(html,/<button[^>]+id="friend-success-close"[^>]+autofocus/);
assert(html.indexOf('id="friend-test-status"')>html.lastIndexOf('</details>'),'Confirmation must remain visible after the steps close.');

const make=(tag='DIV')=>({tagName:tag,dataset:{},listeners:{},value:'',disabled:false,required:false,hidden:false,open:false,files:[],style:{},textContent:'',classes:new Set(),addEventListener(n,fn){(this.listeners[n]??=[]).push(fn);},emit(n,event={target:this}){for(const fn of this.listeners[n]||[])fn(event);},hasAttribute(n){return n in this.attributes;},attributes:{},classList:{toggle(){}},setCustomValidity(v){this.customError=v;},get validity(){return {valid:!this.customError&&(!this.required||(this.type==='checkbox'?this.checked:this.type==='file'?this.files.length>0:!!this.value))};},focus(){this.focused=true;},reportValidity(){this.reported=true;this.form?.emit('invalid',{target:this});return this.validity.valid;},scrollIntoView(){this.scrolled=true;},closest(selector){if(selector==='[data-story-step]')return this.step;return null;}});
const form=make('FORM');form.attributes['data-story-steps']='';form.elements={};
const counter=make(),bar=make();form.parentElement={querySelector:s=>s==='[data-step-count]'?counter:bar};
const steps=[1,2,3].map(n=>{const step=make('DETAILS');step.dataset.storyStep=String(n);step.parentElement=form;step.controls=[];step.state=make();step.summary=make('SUMMARY');step.classList={toggle:(name,on)=>on?step.classes.add(name):step.classes.delete(name)};step.querySelector=s=>s==='summary'?step.summary:step.state;step.querySelectorAll=()=>step.controls;return step;});
function control(name,n,options={}){const field=Object.assign(make('INPUT'),options);field.form=form;field.step=steps[n-1];field.parentElement=field.step;field.step.controls.push(field);form.elements[name]=field;return field;}
for(const name of ['destination','story','route'])control(name,1,{required:true});
const photos=control('photos',2,{type:'file'}),noPhotos=control('noPhotos',2,{type:'checkbox',checked:true}),link=control('routeLink',2),gpx=control('gpx',2,{type:'file'});
form.elements.photoChoice={value:'help'};form.elements.routeSource={value:'description'};
for(const name of ['firstName','lastName'])control(name,3,{required:true});
const panels=['help','upload'].map(value=>Object.assign(make(),{dataset:{photoPanel:value}}));
const routes=['description','link','gpx'].map(value=>Object.assign(make(),{dataset:{routePanel:value}}));
const guides=make(),next=[2,3].map(n=>{const b=make('BUTTON');b.dataset.nextStep=String(n);b.closest=()=>steps[n-2];return b;});
form.querySelector=s=>s==='[data-route-guides]'?guides:null;
form.querySelectorAll=s=>s==='[data-story-step]'?steps:s==='[data-photo-panel]'?panels:s==='[data-route-panel]'?routes:s==='[data-next-step]'?next:s==='[data-open-step]'?[]:steps.flatMap(step=>step.controls);
const window={};runInNewContext(readFileSync(new URL('../public/assets/share-story-steps.js',import.meta.url),'utf8'),{document:{getElementById:()=>form},window,URL,queueMicrotask,matchMedia:()=>({matches:false})});
assert(photos.disabled);assert(!photos.required);assert(noPhotos.checked);assert(link.disabled);assert(gpx.disabled);assert(guides.hidden);assert.equal(counter.textContent,'0 of 3 complete');
form.elements.destination.value='Ubud';form.elements.story.value='A morning run through the rice fields.';form.elements.route.value='Good asphalt. Start at TUJU.';form.emit('input',{target:form.elements.route});next[0].emit('click');assert(steps[1].open);assert(!steps[0].open);assert.equal(form.elements.story.value,'A morning run through the rice fields.');assert.equal(counter.textContent,'1 of 3 complete');
form.elements.photoChoice.value='upload';form.emit('change',{target:photos});assert(!photos.disabled);assert(photos.required);assert(!photos.validity.valid);next[1].emit('click');assert(steps[1].open);assert(photos.reported);
photos.files=Array.from({length:11},()=>({size:100,name:'photo.jpg'}));form.emit('change',{target:photos});assert(!photos.validity.valid);photos.files=photos.files.slice(0,10);form.emit('change',{target:photos});assert(photos.validity.valid);
photos.files[0]={size:8000001,name:'photo.jpg'};form.emit('change',{target:photos});assert(!photos.validity.valid);photos.files[0]={size:100,name:'photo.exe'};form.emit('change',{target:photos});assert(!photos.validity.valid);photos.files[0]={size:100,name:'photo.jpg'};
form.elements.photoChoice.value='help';form.emit('change',{target:photos});assert(photos.disabled);assert(noPhotos.checked);assert.equal(photos.files.length,10);
form.elements.routeSource.value='link';form.emit('change',{target:link});assert(!link.disabled);assert(link.required);assert(gpx.disabled);assert(!guides.hidden);assert(!routes[1].hidden);
for(const value of ['https://www.strava.com/activities/123','https://strava.app.link/abc','https://www.google.com/maps/d/viewer?mid=abc_123']){link.value=value;form.emit('input',{target:link});assert(link.validity.valid,value);}
for(const value of ['javascript:alert(1)','https://strava.com.evil.example/activities/123','https://www.google.com/maps/d/viewer?mid=','https://user:password@strava.com/activities/123']){link.value=value;form.emit('input',{target:link});assert(!link.validity.valid,value);}
form.elements.routeSource.value='gpx';form.emit('change',{target:gpx});assert(gpx.required);assert(!gpx.disabled);assert(link.disabled);assert(!routes[2].hidden);
form.elements.routeSource.value='description';form.emit('change',{target:gpx});assert(!gpx.required);assert(gpx.disabled);assert(guides.hidden);next[1].emit('click');assert(steps[2].open);assert.equal(counter.textContent,'2 of 3 complete');
form.elements.destination.value='   ';form.emit('input',{target:form.elements.destination});assert(!window.runographStorySteps.validate());assert(steps[0].open);assert(form.elements.destination.focused);assert(form.elements.destination.reported);assert(!steps[2].open);
form.elements.destination.value='Ubud';form.emit('input',{target:form.elements.destination});assert(!window.runographStorySteps.validate());assert(steps[2].open);assert(form.elements.firstName.focused);
form.elements.firstName.value='Ada';form.elements.lastName.value='Example';
const website=control('website',3);website.setCustomValidity('Invalid URL');const extra=make('DETAILS');extra.parentElement=steps[2];website.parentElement=extra;
assert(!window.runographStorySteps.validate());assert(extra.open);assert(steps[2].open);assert(website.focused);
form.emit('reset');await new Promise(setImmediate);assert(steps.every(step=>!step.open));assert.equal(counter.textContent,'0 of 3 complete');
console.log('Passed story form: three accessible disclosures, optional attachments and notes, retained input, step validation, hidden-field error recovery, route choices, photo limits, progress and reset.');
