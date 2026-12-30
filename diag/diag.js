const out = document.getElementById('out');
const log = (s) => { out.textContent += '\n' + s; };
log('cores ' + navigator.hardwareConcurrency);
log('conn ' + JSON.stringify(navigator.connection && { s: navigator.connection.saveData, t: navigator.connection.effectiveType }));
try { const c = document.createElement('canvas'); log('webgl2 ' + !!c.getContext('webgl2')); log('webgl ' + !!document.createElement('canvas').getContext('webgl')); } catch (e) { log('gl err ' + e); }
addEventListener('error', (e) => log('error ' + e.message));
import('/js/hero3d.js').then((m) => { const r = m.mountHero3D(document.querySelector('.hero-3d'), document.querySelector('.hero')); log('mounted ' + !!r); }).catch((e) => log('import fail ' + e));
