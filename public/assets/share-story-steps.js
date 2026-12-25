(() => {
 const form=document.getElementById('friend-story-form');
 if(!form?.hasAttribute('data-story-steps'))return;
 const steps=[...form.querySelectorAll('[data-story-step]')],visited=new Set();
 const files=form.elements.photos,noPhotos=form.elements.noPhotos,routeLink=form.elements.routeLink,gpx=form.elements.gpx;
 const selected=name=>form.elements[name].value;
 const openStep=(number,focus=false)=>{
  const target=steps.find(step=>step.dataset.storyStep===String(number));if(!target)return;
  steps.forEach(step=>step.open=step===target);
  if(focus)target.querySelector('summary').focus({preventScroll:true});
  if(focus&&matchMedia('(max-width: 720px)').matches)target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
 };
 const validStep=step=>[...step.querySelectorAll('input,textarea,select')].filter(field=>!field.disabled).every(field=>field.validity.valid);
 function progress(){
  let done=0;for(const step of steps){const complete=visited.has(step)&&validStep(step);step.classList.toggle('friend-step-complete',complete);step.querySelector('[data-step-state]').textContent=complete?'Done':'';if(complete)done++;}
  form.parentElement.querySelector('[data-step-count]').textContent=done+' of 3 complete';form.parentElement.querySelector('[data-step-progress]').style.width=(done/3*100)+'%';
 }
 function photoValidity(){
  const help=selected('photoChoice')==='help';noPhotos.checked=help;files.disabled=help;files.required=!help;
  files.setCustomValidity(!help&&(files.files.length<1||files.files.length>10)?'Choose 1 to 10 route photos, or select “I don’t have photos”.':!help?fileError(files,'photo'):'');
  const portrait=form.elements.profilePhoto;if(portrait)portrait.setCustomValidity(fileError(portrait,'photo'));
  form.querySelectorAll('[data-photo-panel]').forEach(panel=>panel.hidden=(panel.dataset.photoPanel==='help')!==help);
 }
 function routeValidity(){
  const choice=selected('routeSource');routeLink.disabled=choice!=='link';routeLink.required=choice==='link';gpx.disabled=choice!=='gpx';gpx.required=choice==='gpx';
  gpx.setCustomValidity(choice==='gpx'?fileError(gpx,'gpx'):'');
  form.querySelectorAll('[data-route-panel]').forEach(panel=>panel.hidden=panel.dataset.routePanel!==choice);form.querySelector('[data-route-guides]').hidden=choice==='description';routeLink.setCustomValidity('');
  if(choice==='link'&&routeLink.value.trim()){
   let target;try{target=new URL(routeLink.value.trim());}catch{}
   const valid=target?.protocol==='https:'&&!target.username&&!target.password&&!target.port&&
    ((/^(?:www\.)?google\.com$/.test(target.hostname)&&/^\/maps\/d\/(?:u\/\d+\/)?(?:edit|viewer|embed)\/?$/.test(target.pathname)&&/^[\w-]+$/.test(target.searchParams.get('mid')||''))||
    (/^(?:www\.)?strava\.com$/.test(target.hostname)&&/^\/(?:activities|routes)\/\d+\/?$/.test(target.pathname))||(target.hostname==='strava.app.link'&&/^\/[\w-]+\/?$/.test(target.pathname)));
   if(!valid)routeLink.setCustomValidity('Add a public Strava activity or route link, or a Google My Maps sharing link.');
  }
 }
 function fileError(field,type){
  for(const file of field.files){
   if(!file.size||file.size>8000000)return 'Choose a non-empty file up to 8 MB.';
   if(!(type==='gpx'?/\.gpx$/i:/\.(?:jpe?g|png|webp)$/i).test(file.name))return type==='gpx'?'Choose a file ending in .gpx.':'Use a JPEG, PNG or WebP photo.';
  }
  return '';
 }
 function textValidity(){for(const name of ['destination','story','route','firstName','lastName']){const field=form.elements[name];field.setCustomValidity(field.value.trim()?'':'Please fill in this field.');}}
 steps.forEach(step=>step.addEventListener('toggle',()=>{if(step.open)steps.filter(other=>other!==step).forEach(other=>other.open=false);}));
 function reveal(field){const step=field.closest('[data-story-step]');if(step){visited.add(step);openStep(step.dataset.storyStep);}let parent=field.parentElement;while(parent&&parent!==form){if(parent.tagName==='DETAILS')parent.open=true;parent=parent.parentElement;}}
 function validate(root=form){
  photoValidity();routeValidity();textValidity();
  const invalid=[...root.querySelectorAll('input,textarea,select')].find(field=>!field.disabled&&!field.validity.valid);
  if(!invalid)return true;reveal(invalid);invalid.reportValidity();invalid.focus();return false;
 }
 form.addEventListener('invalid',event=>reveal(event.target),true);
 form.querySelectorAll('[data-next-step]').forEach(button=>button.addEventListener('click',()=>{
  const current=button.closest('[data-story-step]');visited.add(current);
  if(!validate(current))return;progress();openStep(button.dataset.nextStep,true);
 }));
 form.querySelectorAll('[data-open-step]').forEach(button=>button.addEventListener('click',()=>{openStep(button.dataset.openStep,true);if(button.hasAttribute('data-focus-route'))form.elements.route.focus();}));
 const update=event=>{const step=event.target?.closest?.('[data-story-step]');if(step)visited.add(step);photoValidity();routeValidity();textValidity();progress();};
 form.addEventListener('input',update);
 form.addEventListener('change',update);
 form.addEventListener('reset',()=>queueMicrotask(()=>{visited.clear();photoValidity();routeValidity();textValidity();progress();steps.forEach(step=>step.open=false);}));
 window.runographStorySteps={open:openStep,validate};photoValidity();routeValidity();textValidity();progress();
})();
