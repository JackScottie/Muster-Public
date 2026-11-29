import { SOURCES, FIELDS, designUniform, savedDesign } from './designer-spec.js';
import { Stage } from './stage.js';
import { buildMannequin, makeSkin } from './mannequin.js';
import { buildOutfit } from './garments.js';
const $ = s => document.querySelector(s), status = $('#status');
let source = SOURCES.find(u => u.id === location.hash.slice(1)) || SOURCES.find(u => u.id === 'navy-crackerjack');
let settings = {}, saved = [], previews = [], timer;
const labels = {topType:'Garment shape',fabric:'Fabric',closure:'Coat closure',lapels:'Coat lapels',pockets:'Coat pockets',collar:'Coat collar',cover:'Cover',cut:'Trouser cut',neckerchief:'Jumper neckerchief',metal:'Button metal'};
for (const u of SOURCES) $('#source').add(new Option(u.name, u.id));
for (const [key, values] of Object.entries(FIELDS)) {
  const label = document.createElement('label'); label.textContent = labels[key];
  const select = document.createElement('select'); select.name = key;
  for (const v of values) select.add(new Option(v === 'original' ? 'Keep original' : v[0].toUpperCase()+v.slice(1), v));
  label.append(select); $('#controls').append(label);
}
for (const [key, labelText] of [['topColor','Top color · selects solid fabric'],['bottomColor','Trouser color · selects solid fabric'],['coverColor','Cover color'],['buttons','Buttons · single or diagonal coat']]) {
  const label = document.createElement('label'); label.textContent = labelText;
  const input = document.createElement('input'); input.name = key; input.type = key === 'buttons' ? 'number' : 'color';
  if (key === 'buttons') { input.min = '2'; input.max = '8'; }
  label.append(input); $('#controls').append(label);
}
function fields() {
  $('#source').value = source.id;
  const b = designUniform(source,settings).build;
  for (const field of $('#controls').elements) field.value = settings[field.name] ?? (field.type === 'color' ? (field.name === 'topColor' ? b.top.color : field.name === 'bottomColor' ? b.bottom.color : b.cover?.color || b.cover?.crown) || '#ffffff' : field.name === 'buttons' ? b.top.buttons?.count || 4 : 'original');
  for (const key of ['closure','lapels','collar']) $('#controls').elements[key].disabled = b.top.type !== 'coat';
  for (const key of ['buttons','metal','pockets']) $('#controls').elements[key].disabled = !['coat','choker'].includes(b.top.type) || (key === 'buttons' && b.top.closure === 'double');
  $('#controls').elements.neckerchief.disabled = b.top.type !== 'jumper';
  $('#controls').elements.cut.disabled = b.bottom.type !== 'trousers';
  $('#controls').elements.coverColor.disabled = !b.cover;
}
function replace(preview, uniform) {
  if (preview.outfit) {
    preview.stage.turntable.remove(preview.outfit);
    const resources = new Set();
    preview.outfit.traverse(p => { if(p.geometry)resources.add(p.geometry); for(const m of (Array.isArray(p.material)?p.material:[p.material]).filter(Boolean)){resources.add(m); for(const v of Object.values(m))if(v?.isTexture)resources.add(v);} });
    resources.forEach(r=>r.dispose());
  }
  preview.outfit = buildOutfit(uniform); preview.stage.turntable.add(preview.outfit);
  for (const p of preview.body.children) p.visible = !preview.outfit.userData.hide.has(p.name);
}
function render(original = false) {
  try {
    if(original)replace(previews[0],source);
    replace(previews[1],designUniform(source,settings));
    $('#original-name').textContent = source.short;
    status.textContent = 'Preview updated. Save a copy to keep this concept on this device.';
  } catch(e) { status.textContent = '3D preview unavailable. Your edits can still be saved and exported.'; console.error(e); }
}
function savedOptions() {
  $('#saved').replaceChildren(new Option('Choose a saved design',''));
  saved.forEach((s,i)=>$('#saved').add(new Option(s.name,String(i))));
}
function persist(next) {
  try { localStorage.setItem('muster.designs.v1',JSON.stringify(next)); saved=next; savedOptions(); return true; }
  catch { status.textContent='Device storage is unavailable or full. Export JSON to keep your design.'; return false; }
}
try { const data=JSON.parse(localStorage.getItem('muster.designs.v1')||'[]'); if(Array.isArray(data))saved=data.flatMap(s=>{try{return [savedDesign(s.sourceId,s.name,s.settings)];}catch{return [];}}); } catch {}
savedOptions(); fields();
try {
  for(const id of ['original','design']) { const stage=new Stage($('#'+id),{quality:'low'}); const body=buildMannequin(makeSkin()); stage.turntable.add(body); stage.start(); previews.push({stage,body}); }
  render(true);
} catch(e) { status.textContent='3D requires WebGL. You can still edit, save and export concepts.'; console.error(e); }
$('#controls').addEventListener('submit',e=>e.preventDefault());
$('#controls').addEventListener('input',e=>{settings[e.target.name]=e.target.name==='buttons'?Number(e.target.value):e.target.value;fields();clearTimeout(timer);timer=setTimeout(()=>render(),180);});
$('#source').addEventListener('change',()=>{source=SOURCES.find(u=>u.id===$('#source').value);settings={};location.hash=source.id;$('#name').value=source.short+' concept';fields();render(true);});
$('#reset').onclick=()=>{settings={};fields();render();};
$('#save').onclick=()=>{if(persist([...saved,savedDesign(source.id,$('#name').value,settings)]))status.textContent='Saved on this device.';};
$('#load').onclick=()=>{const d=saved[$('#saved').value];if(!d)return;source=SOURCES.find(u=>u.id===d.sourceId);settings={...d.settings};$('#name').value=d.name;fields();render(true);};
$('#delete').onclick=()=>{const i=$('#saved').value;if(i==='')return;if(persist(saved.filter((_,n)=>n!==Number(i))))status.textContent='Selected design deleted.';};
$('#export').onclick=()=>{const blob=new Blob([JSON.stringify(savedDesign(source.id,$('#name').value,settings),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='muster-design.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
document.addEventListener('visibilitychange',()=>previews.forEach(p=>p.stage.active=!document.hidden));
