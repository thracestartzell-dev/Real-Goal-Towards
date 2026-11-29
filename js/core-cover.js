/* V3 visual layer: keeps the V1 localStorage schema and V2 functionality. */
(function(){
  const originalRender=window.render;
  window.render=function(){originalRender();const q=quoteOfDay();const tq=document.getElementById('todayQuote'),ta=document.getElementById('todayAuthor');if(tq)tq.textContent='“'+q.text+'”';if(ta)ta.textContent='— '+q.author;};
  const originalTracker=window.renderTracker;
  window.renderTracker=function(){originalTracker();document.querySelectorAll('.habitgrid td.mark').forEach((cell,i)=>{cell.textContent='';cell.setAttribute('aria-label','Completed');cell.title='Completed · tap to remove';cell.innerHTML='<span class="ink-scribble" aria-hidden="true"></span>';});};
  const intro=document.getElementById('bookIntro');let closed=false;
  const close=()=>{if(closed)return;closed=true;intro.classList.add('is-gone');0};
  document.getElementById('skipIntro')?.addEventListener('click',close);
  intro?.addEventListener('click',e=>{if(e.target===intro&&!intro.classList.contains('cover-edit'))close()});
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)close();else setTimeout(close,3350);
  window.render();
})();
