/* Gemeinsame Pfade der Karten- und 3D-Tests: unabhängig vom Ablageort des Projekts.
   MAPLIBRE_DIR (optional): Ordner mit maplibre-gl.js/.css, sonst npm-Paket maplibre-gl (npm i maplibre-gl@4.7.1 im tests-Ordner). */
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
let ml = process.env.MAPLIBRE_DIR || '';
if (!ml) { try { ml = path.dirname(require.resolve('maplibre-gl/dist/maplibre-gl.js')); } catch (e) { ml = ''; } }
// UX3d-2b2: explicit test-only legacy entry. It uses the current app and
// current recovery/writer code, but removes only automatic format selection
// in a generated startup script. Existing tests deliberately exercise v1
// creation, shared leases, legacy writes/imports and deliberate migrations. There is
// no URL parameter or override in the distributed application.
const fs=require('node:fs'),{randomUUID}=require('node:crypto'),{pathToFileURL}=require('node:url');
const APP_PRODUCTION=pathToFileURL(path.join(ROOT,'index.html')).href;
const SVG_PRODUCTION=APP_PRODUCTION+'?geospatial-v2=svg';
let legacy;
function legacyApp(){
  if(legacy)return legacy;
  const stem='.shadow-test-legacy-'+process.pid+'-'+randomUUID(),hpath=path.join(ROOT,stem+'-index.html'),spath=path.join(ROOT,stem+'-start.js');
  const replace=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Legacy-Fixture: Startanker fehlt oder mehrfach');return s.replace(a,b);};
  const script=replace(replace(fs.readFileSync(path.join(ROOT,'shadow-start.js'),'utf8'),
    "function ersteinrichtungMoeglich(){\n    try{return root.localStorage.length===0;}catch(e){return false;}\n  }",
    "function ersteinrichtungMoeglich(){return false;}"),
    "function bestandsUebernahmeAktiv(){return true;}","function bestandsUebernahmeAktiv(){return false;}"); // fixture only
  const html=replace(fs.readFileSync(path.join(ROOT,'index.html'),'utf8'),
    '<script src="shadow-start.js"></script>','<script src="'+path.basename(spath)+'"></script>');
  const cleanup=()=>{for(const f of [hpath,spath])try{fs.unlinkSync(f);}catch(e){}};
  try{fs.writeFileSync(spath,script,{flag:'wx'});fs.writeFileSync(hpath,html,{flag:'wx'});}
  catch(e){cleanup();throw e;}
  process.once('exit',cleanup);
  legacy=pathToFileURL(hpath).href;return legacy;
}
// Historical APP_STANDARD names the standard *map* in the legacy
// fixture; APP/SVG_APP keep the SVG baseline. New default-start tests
// must use APP_PRODUCTION explicitly. ROOT still denotes actual sources.
module.exports={ROOT,APP_PRODUCTION,SVG_PRODUCTION,
  get APP_LEGACY(){return legacyApp();},
  get APP_STANDARD(){return legacyApp();},
  get SVG_APP(){return legacyApp()+'?geospatial-v2=svg';},
  get APP(){return legacyApp()+'?geospatial-v2=svg';},
  KARTE3D:pathToFileURL(path.join(ROOT,'karte3d.html')).href,MAPLIBRE:ml?ml+path.sep:''};
