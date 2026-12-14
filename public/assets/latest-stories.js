// All story links are in the HTML. Scrolling also works without this enhancement.
for(const latest of document.querySelectorAll('[data-latest]')){
 const viewport=latest.querySelector('[data-latest-viewport]');
 const pages=[...latest.querySelectorAll('[data-latest-page]')];
 const controls=[...latest.querySelectorAll('[data-latest-controls]')];
 const previous=[...latest.querySelectorAll('[data-latest-previous]')];
 const next=[...latest.querySelectorAll('[data-latest-next]')];
 const statuses=[...latest.querySelectorAll('[data-latest-status]')];
 if(!viewport||!pages.length||!controls.length||!previous.length||!next.length||!statuses.length)continue;
 let current=-1;
 const leftFor=index=>pages[index].offsetLeft-pages[0].offsetLeft;
 function update(){
  const closest=pages.reduce((best,_,index)=>Math.abs(leftFor(index)-viewport.scrollLeft)<Math.abs(leftFor(best)-viewport.scrollLeft)?index:best,0);
  if(closest===current)return;
  current=closest;
  const page=pages[current];
  for(const status of statuses)status.textContent=`${page.dataset.start}–${page.dataset.end} of ${latest.dataset.total}`;
  for(const button of previous)button.disabled=current===0;
  for(const button of next)button.disabled=current===pages.length-1;
 }
 function goTo(index,animate=true,reveal=false){
  const target=Math.max(0,Math.min(index,pages.length-1));
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  viewport.scrollTo({left:leftFor(target),behavior:animate&&!reduceMotion?'smooth':'auto'});
  if(reveal){
   latest.scrollIntoView({block:'start',behavior:animate&&!reduceMotion?'smooth':'auto'});
   viewport.focus({preventScroll:true});
  }
 }
 for(const button of previous)button.addEventListener('click',()=>goTo(current-1,true,true));
 for(const button of next)button.addEventListener('click',()=>goTo(current+1,true,true));
 viewport.addEventListener('scroll',update,{passive:true});
 viewport.addEventListener('keydown',event=>{
  if(event.target!==viewport)return;
  const targets={ArrowLeft:current-1,ArrowRight:current+1,Home:0,End:pages.length-1};
  if(!(event.key in targets))return;
  event.preventDefault();
  goTo(targets[event.key]);
 });
 window.addEventListener('resize',()=>{goTo(current,false);update();});
 for(const control of controls)control.hidden=pages.length<=1;
 update();
}
