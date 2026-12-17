import { UNIFORMS, BRANCHES } from './catalog.js';
export const SOURCES = UNIFORMS.filter(u => u.build && BRANCHES.find(b => b.id === u.branch)?.group === 'military');
export const FIELDS = {
  topType: ['original', 'jumper', 'coat', 'choker', 'shirt', 'blouse', 'tee'],
  fabric: ['original', 'wool', 'twill', 'poly', 'knit'],
  closure: ['original', 'single', 'double', 'diagonal'],
  lapels: ['original', 'notch', 'peak', 'none'],
  pockets: ['original', 'none', 'flap', 'welt'],
  collar: ['original', 'stand', 'fold'],
  cover: ['original', 'none', 'dixie', 'garrison', 'service', 'beret', 'patrol', 'eightpoint', 'ballcap'],
  cut: ['original', 'straight', 'flared', 'bloused'],
  neckerchief: ['original', 'none'],
  metal: ['original', 'gold', 'silver'],
};
export function cleanSettings(input = {}) {
  const out = {};
  for (const [key, values] of Object.entries(FIELDS)) if (values.includes(input[key])) out[key] = input[key];
  for (const key of ['topColor', 'bottomColor', 'coverColor']) if (typeof input[key] === 'string' && /^#[0-9a-f]{6}$/i.test(input[key])) out[key] = input[key];
  if (Number.isInteger(input.buttons) && input.buttons >= 2 && input.buttons <= 8) out.buttons = input.buttons;
  return out;
}
export function designUniform(source, input = {}) {
  const o = cleanSettings(input), result = structuredClone(source), b = result.build;
  if (o.topType && o.topType !== 'original' && o.topType !== b.top.type) {
    b.top = structuredClone(SOURCES.find(u => u.build.top.type === o.topType).build.top);
    delete b.sleeve;
  }
  const top = b.top;
  for (const [key, part] of [['topColor', top], ['bottomColor', b.bottom]]) if (o[key]) { part.color = o[key]; delete part.pattern; }
  if (o.fabric && o.fabric !== 'original') top.fabric = b.bottom.fabric = o.fabric;
  if (top.type === 'coat') {
    for (const key of ['closure', 'lapels']) if (o[key] && o[key] !== 'original') top[key] = o[key];
    if (o.collar && o.collar !== 'original') top.standCollar = o.collar === 'stand';
  }
  if (['coat', 'choker'].includes(top.type)) {
    if (o.buttons) top.buttons = { ...top.buttons, count: o.buttons };
    if (o.metal && o.metal !== 'original') top.buttons = { ...top.buttons, metal: o.metal };
    if (o.pockets && o.pockets !== 'original') top.pockets = o.pockets === 'none' ? {} : { chest: o.pockets, lower: o.pockets };
  }
  if (top.type === 'jumper' && o.neckerchief === 'none') top.neckerchief = false;
  if (o.cut && o.cut !== 'original') { b.bottom.flare = o.cut === 'flared'; b.bottom.bloused = o.cut === 'bloused'; }
  if (o.cover && o.cover !== 'original') b.cover = o.cover === 'none' ? null : { type: o.cover, color: '#ecece7', crown: '#ecece7', band: '#101010', visor: '#101010' };
  if (o.coverColor && b.cover) { b.cover.color = o.coverColor; b.cover.crown = o.coverColor; delete b.cover.pattern; }
  return result;
}
export function savedDesign(sourceId, name, settings) {
  if (!SOURCES.some(u => u.id === sourceId)) throw new Error('Unknown military uniform');
  return { version: 1, sourceId, name: String(name || '').trim().slice(0, 80) || 'Untitled concept', settings: cleanSettings(settings) };
}
