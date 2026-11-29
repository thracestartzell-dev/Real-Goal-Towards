/* V2: Add scrapbook photographs and editable annotations without changing V1 storage. */
(function(){
  state.entries=Array.isArray(state.entries)?state.entries:[];
  const oldAdd=window.addEntry;
  window.addEntry=async function(){
    const input=document.getElementById('entryPhoto');const file=input?.files?.[0];const note=document.getElementById('entryText').value.trim();
    if(!note&&!file){alert('Add a note or photograph first.');return;}
    let photo=null;
    if(file){try{photo=await resizePhoto(file)}catch(e){alert('Photo could not be read: '+e.message);return;}}
    const entry={id:Date.now(),date:new Date().toISOString(),text:note,photo,annotation:''};
    state.entries.unshift(entry);
    try{save()}catch(e){state.entries.shift();alert('Device storage is full. Export a backup and use fewer photos.');return;}
    document.getElementById('entryText').value='';if(input)input.value='';renderEntries();
  };
  function resizePhoto(file){return new Promise((resolve,reject)=>{
    if(!file.type.startsWith('image/'))return reject(Error('Select an image file'));
    const reader=new FileReader();reader.onerror=()=>reject(Error('Unable to load image'));
    reader.onload=()=>{const img=new Image();img.onerror=()=>reject(Error('Unsupported image'));
      img.onload=()=>{const scale=Math.min(1,1000/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.72));};img.src=reader.result;};reader.readAsDataURL(file);
  });}
  window.renderEntries=function(){
    const root=document.getElementById('entries');root.innerHTML=state.entries.length?state.entries.map((e,i)=>`<article class="scrap"><div class="stamp">ARCHIVE / ${esc(new Date(e.date).toLocaleDateString())} <span class="badge-red">FILE ${String(state.entries.length-i).padStart(3,'0')}</span></div>${e.photo?`<img src="${e.photo}" alt="Personal scrapbook photograph">`:''}<p style="white-space:pre-wrap;font:16px/1.5 'Playfair Display',serif">${esc(e.text||'')}</p>${e.annotation?`<p class="caption">✎ ${esc(e.annotation)}</p>`:''}<div class="row between"><button class="link" onclick="annotateEntry(${e.id})">${e.annotation?'Edit annotation':'+ Add annotation'}</button><button class="link" onclick="deleteEntry(${e.id})">Remove</button></div></article>`).join(''):'<p class="subtle">Your scrapbook begins with your first entry or photograph.</p>';
  };
  window.annotateEntry=function(id){const e=state.entries.find(x=>x.id===id);if(!e)return;const note=prompt('Handwritten-style annotation for this page:',e.annotation||'');if(note===null)return;e.annotation=note.trim().slice(0,500);try{save()}catch{alert('Storage full; please export a backup.')}renderEntries();};
  const oldProgress=window.renderProgress;
  window.renderProgress=function(){oldProgress();const root=document.getElementById('milestones');root.querySelectorAll('.paper').forEach((el,i)=>{el.classList.add('scrap');el.style.transform=`rotate(${i%2?'.8':'-.8'}deg)`;});};
  render();
})();
