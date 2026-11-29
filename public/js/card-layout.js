const $ = s => document.querySelector(s);
$('#branch-wheel').setAttribute('aria-label','Branch');
$('#uniform-wheel').setAttribute('aria-label','Uniform');
$('#time-wheel').setAttribute('aria-label','Historical example');
const card = document.createElement('main');
card.id = 'uniform-card';
card.setAttribute('aria-label', 'Uniform collection card');
const header = document.createElement('div');
header.className = 'card-header';
const brand = document.createElement('span'); brand.className='card-brand'; brand.textContent='MUSTER';
header.append(brand, $('.branch-wheel'));
const title = document.createElement('div'); title.className='card-caption';
title.innerHTML='<span id="card-era"></span><h2 id="card-name"></h2>';
const footer = document.createElement('div'); footer.className='card-actions';
const browse = document.createElement('button'); browse.type='button'; browse.textContent='Find a uniform'; browse.setAttribute('aria-expanded','false'); browse.setAttribute('aria-controls','list');
const details=$('#details'); details.textContent='Flip for details ↻';
footer.append(browse,details);
const media=$('#uniform-study'); media.append(title);
card.append(header,media,$('#info'),$('#gallery-wheels'),footer);
document.body.append(card);
$('#list').hidden=true;
const close = document.createElement('button');close.type='button';close.textContent='Close search ×';$('#list').prepend(close);
function closeSearch(){ $('#list').hidden=true;browse.setAttribute('aria-expanded','false'); }
browse.onclick=()=>{const open=$('#list').hidden;$('#list').hidden=!open;browse.setAttribute('aria-expanded',String(open));if(open)$('#search').focus();};
close.onclick=()=>{closeSearch();browse.focus();};
$('#uniforms').addEventListener('click',e=>{if(e.target.closest('.card'))closeSearch();});
details.addEventListener('click',()=>{ const back=card.classList.toggle('show-back'); $('#uniform-study').inert=back; $('#gallery-wheels').inert=back; $('#info').inert=!back; details.textContent=back?'↶ Return to portrait':'Flip for details ↻'; });
$('#info').inert=true;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeSearch();if(card.classList.contains('show-back'))details.click();}});
// The model action opens the front face so the mannequin remains visible.
$('#inspect-model').addEventListener('click',()=>{if(card.classList.contains('show-back'))details.click();});
await import('./main.js');
// Keep both existing collections accessible after hiding the old navigation.
const collections = $('#branches .groups');
collections.setAttribute('role', 'group');
collections.setAttribute('aria-label', 'Uniform collection');
header.after(collections);
function syncCaption(){const u=window.__muster.state.uniform;if(!u)return;$('#card-name').textContent=u.short;$('#card-era').textContent=u.period?u.period+' · '+u.era:u.category+' · Today';}
new MutationObserver(syncCaption).observe($('#i-name'),{childList:true,characterData:true,subtree:true});
syncCaption();
