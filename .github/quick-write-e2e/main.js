const {app,BrowserWindow,ipcMain,protocol,clipboard}=require('electron');const Module=require('module');
const REPO=process.env.REPO+'/js/';const TEXT=process.env.TEXT||'Hello from Quick Write';
const t0=Date.now(),say=(...a)=>console.log('['+(Date.now()-t0)+']',...a);
globalThis.__cdbDiag=m=>say(m);process.env.CDB_KDE_GS_REBIND_NO_HOOK='1';
require(REPO+'kde_global_shortcuts_rebind.js');require(REPO+'quick_write_wayland.js');
protocol.registerSchemesAsPrivileged([{scheme:'claude-ui-generated',privileges:{standard:true,secure:true}}]);
const real=require(process.env.NATIVE);let pcm;
const native={...real,watchVoiceoverSubscribePcm:f=>{pcm=f},watchVoiceoverStart:async()=>{native._i=setInterval(()=>pcm(Buffer.from(Int16Array.from({length:960},()=>(Math.random()-.5)*12000).buffer)),20);return true},watchVoiceoverStop:()=>clearInterval(native._i)};
let html='';
const src=require('fs').readFileSync(process.env.ENGINE,'utf8');const need=(re)=>{const m=re.exec(src);if(!m)throw Error('harness anchor '+re);return m[1]};
need(/\.(Inn)\(\)&&!globalThis\.__cdbQuickWrite/);need(/native\(\w+\.(rSn)\(\)\)/);need(/await \w+\.(Xrn)\(60\)/);
const t=new Proxy({Inn:()=>true,rSn:()=>native,qCn:{info:(...a)=>say('INFO',...a),warn:(...a)=>say('WARN',...a),error:(...a)=>say('ERR',...a)},
 Xrn:ms=>new Promise(r=>setTimeout(r,ms)),Pgt:()=>false,Ran:()=>null,cot:48000,mot:()=>'en',hot:()=>({}),lot:async()=>({}),san:e=>String(e),sot:1000,lht:()=>false,xSt:()=>false,K7t(){},
 ICn:(p,ms,v)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(v),ms))]),zbt:e=>String(e).split(/[\\/]/).pop().toLowerCase(),tTn(){},
 N7t:async(wc,n,h)=>{html=h;await wc.loadURL('claude-ui-generated://page/'+n)},
 dot:async o=>({sendPcm(){if(!o._s){o._s=1;setTimeout(()=>o.onTranscript(TEXT),300)}},requestClose(){setTimeout(()=>o.onClosed(false),50)},abort(){}}),
 RSn:(pre,name,ok,spec)=>{const im=new Map;for(const[m]of spec.methods)ipcMain.handle(pre+name+'_$_'+m,(e,...a)=>im.get(e.sender)?.[m](...a));
  return{for:wc=>({setImplementation:i=>im.set(wc,i)}),getDispatcher:wc=>Object.fromEntries(spec.events.map(([e])=>['dispatch'+e[0].toUpperCase()+e.slice(1),(...a)=>wc.send(pre+name+'_$_'+e,...a)]))}}
},{get:(o,k)=>k in o?o[k]:()=>undefined});
let engine;const load=Module._load;
Module._load=function(r,...a){if(r===process.env.MAIN_CHUNK)return t;if(r===process.env.INIT_CHUNK)return{initSableOtter:e=>{engine=e},n:String,t:()=>{}};if(r.startsWith('./index.chunk-'))return new Proxy({},{get:()=>m=>({default:m,...m})});return load.call(this,r,...a)};
app.whenReady().then(async()=>{protocol.handle('claude-ui-generated',()=>new Response(html,{headers:{'content-type':'text/html'}}));
 require(process.env.ENGINE).initSableOtterLinux();if(!engine){say('ENGINE NOT STARTED');return app.exit(1)}
 engine.on('outcome',o=>say('OUTCOME',JSON.stringify(o)));
 engine.on('hold',async({key,down})=>{say('hold',key,down);if(down)say('start ->',await engine.start(undefined,undefined,'pcm_48khz'));else engine.stop()});
 engine.setConfig({enabled:true,holdTalk:'right-control+right-shift',holdCard:'right-option',holdDictate:'right-control',showLiveWords:true,muteAudio:false,dictateHint:true,cleanUpDictation:false,claudeSites:[],windowAsk:true,windowApps:{},excludedApps:[],terms:[]});
 say('engine ready');setTimeout(()=>{engine.setConfig({...engine.config,enabled:false});setTimeout(()=>app.exit(0),400)},+process.env.MS||8000)});
app.on('window-all-closed',()=>{});
