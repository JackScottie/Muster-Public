import { BRANCHES } from './catalog.js';
import { pathway, updateRecruitment } from './pathways.js';
import { SOURCES, FIELDS, designUniform, savedDesign } from './designer-spec.js';
import { Stage } from './stage.js';
import { buildMannequin, makeSkin } from './mannequin.js';
import { buildOutfit } from './garments.js';
import { setRealHead, syncHead } from './real-head.js';
const $ = s => document.querySelector(s), status = $('#status');
let source;
let settings = {}, saved = [], previews = [], timer;
const labels = {topType:'Garment shape',fabric:'Fabric',closure:'Coat closure',lapels:'Coat lapels',pockets:'Coat pockets',collar:'Coat collar',cover:'Cover',cut:'Trouser cut',neckerchief:'Jumper neckerchief',metal:'Button metal'};
for (const branch of BRANCHES) {
  const uniforms = SOURCES.filter(u => u.branch === branch.id);
  if (!uniforms.length) continue;
  const group = document.createElement('optgroup');
  group.label = branch.name;
  for (const u of uniforms) group.append(new Option(u.name, u.id));
  $('#source').append(group);
}
for (const [key, values] of Object.entries(FIELDS)) {
  const label = document.createElement('label'); label.textContent = labels[key];
  const select = document.createElement('select'); select.name = key;
  for (const v of values) select.add(new Option(v === 'original' ? 'Keep original' : v[0].toUpperCase()+v.slice(1), v));
  label.append(select); $('#controls').append(label);
}
for (const [key, labelText] of [['topColor','Top color · solid fabric'],['bottomColor','Bottom color · solid fabric'],['coverColor','Cover color · solid fabric'],['buttons','Button count']]) {
  const label = document.createElement('label'); label.textContent = labelText;
  const input = document.createElement(key === 'buttons' ? 'select' : 'input');
  input.name = key;
  if (key === 'buttons') {
    for (let i=2; i<=8; i++) input.add(new Option(i, i));
  } else input.type = 'color';
  label.append(input); $('#controls').append(label);
}
function selectSource(id, design) {
  source = SOURCES.find(u => u.id === id) || SOURCES.find(u => u.id === 'navy-crackerjack');
  settings = { ...design?.settings };
  $('#name').value = design?.name || source.short + ' concept';
  $('#original-name').textContent = source.short;
  updateRecruitment($('.recruitment'), pathway(source));
  $('#source').value = source.id;
  $('#gallery').href = 'index.html#' + source.id;
  history.replaceState(null, '', '#' + source.id);
  fields();
  render(true);
}
function fields() {
  const b = designUniform(source,settings).build;
  const defaults = {
    topColor: b.top.color || '#ffffff',
    bottomColor: b.bottom.color || '#ffffff',
    coverColor: b.cover?.color || b.cover?.crown || '#ffffff',
    buttons: b.top.buttons?.count || 4,
  };
  for (const field of $('#controls').elements) field.value = settings[field.name] ?? defaults[field.name] ?? 'original';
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
  syncHead(preview.body, preview.outfit.userData.hide);
  preview.stage.render();
}
function previewUnavailable() {
  previews = [];
  $('.preview').classList.add('unavailable');
  $('.preview .note').textContent = '3D preview unavailable. You can still edit, save and export concepts.';
}
function render(original = false) {
  clearTimeout(timer);
  try {
    if (previews.length) {
      if (original) replace(previews[0],source);
      replace(previews[1],designUniform(source,settings));
    }
  } catch { previewUnavailable(); }
  if (original || status.textContent === 'Updating preview…') {
    status.textContent = previews.length ? 'Preview updated.' : '3D preview unavailable.';
  }
}
function savedActions() {
  $('#load').disabled = $('#delete').disabled = $('#saved').value === '';
}
function savedOptions() {
  $('#saved').replaceChildren(new Option('Choose a saved design',''));
  saved.forEach((s,i)=>$('#saved').add(new Option(`${i+1}. ${s.name}`,String(i))));
  savedActions();
}
function persist(next) {
  try { localStorage.setItem('muster.designs.v1',JSON.stringify(next)); saved=next; savedOptions(); return true; }
  catch { status.textContent='Device storage is unavailable or full. Export JSON to keep your design.'; return false; }
}
try { const data=JSON.parse(localStorage.getItem('muster.designs.v1')||'[]'); if(Array.isArray(data))saved=data.flatMap(s=>{try{return [savedDesign(s.sourceId,s.name,s.settings)];}catch{return [];}}); } catch {}
savedOptions();
try {
  for (const id of ['original','design']) {
    const canvas = $('#'+id);
    if (!canvas.getContext('webgl2', {antialias:true, preserveDrawingBuffer:true})) throw new Error('No WebGL');
    const stage = new Stage(canvas,{quality:'low'});
    const body = buildMannequin(makeSkin());
    stage.turntable.add(body);
    // A still comparison needs a new frame only after an edit, camera change or resize.
    stage.controls.enableDamping = false;
    stage.controls.update();
    stage.controls.addEventListener('change', () => stage.render());
    function frame() {
      stage.camera.fov = stage.camera.aspect < 0.38 ? 34 : 28;
      stage.camera.updateProjectionMatrix();
      stage.render();
    }
    frame();
    window.addEventListener('resize', frame);
    canvas.addEventListener('webglcontextlost', previewUnavailable);
    const preview = {stage,body};
    previews.push(preview);
    // Same realistic face (Google GNM Head) as the gallery's 3D view.
    let face = { real: true, seed: 20261221 };
    try { face = JSON.parse(localStorage.getItem('muster.face.v1') || 'null') || face; } catch {}
    if (face.real) setRealHead(body, face.seed).then(() => { syncHead(body, preview.outfit?.userData.hide); stage.render(); }).catch(() => {});
  }
} catch { previewUnavailable(); }
selectSource(location.hash.slice(1));
window.addEventListener('hashchange', () => selectSource(location.hash.slice(1)));
$('#controls').addEventListener('submit',e=>e.preventDefault());
$('#controls').addEventListener('input',e=>{
  settings[e.target.name] = e.target.name === 'buttons' ? Number(e.target.value) : e.target.value;
  fields();
  status.textContent = 'Updating preview…';
  clearTimeout(timer);
  timer = setTimeout(()=>render(),180);
});
$('#source').addEventListener('change',()=>selectSource($('#source').value));
$('#reset').onclick=()=>{settings={};fields();render();status.textContent='Edits reset.';};
$('#saved').onchange = savedActions;
$('#save').onclick=()=>{
  if (persist([...saved,savedDesign(source.id,$('#name').value,settings)])) {
    $('#saved').value = String(saved.length - 1);
    savedActions();
    status.textContent='Saved on this device.';
  }
};
$('#load').onclick=()=>{const d=saved[$('#saved').value];if(d)selectSource(d.sourceId,d);};
$('#delete').onclick=()=>{const i=$('#saved').value;if(i==='')return;if(persist(saved.filter((_,n)=>n!==Number(i))))status.textContent='Selected design deleted.';};
$('#export').onclick=()=>{const blob=new Blob([JSON.stringify(savedDesign(source.id,$('#name').value,settings),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='muster-design.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
