const {app,BrowserWindow,ipcMain,protocol,clipboard}=require('electron');const Module=require('module');
const REPO=process.env.REPO+'/js/';const TEXT=process.env.TEXT||'Hello from Quick Write';
const t0=Date.now(),say=(...a)=>console.log('['+(Date.now()-t0)+']',...a);
globalThis.__cdbDiag=m=>say(m);process.env.CDB_KDE_GS_REBIND_NO_HOOK='1';
require(REPO+'kde_global_shortcuts_rebind.js');if(!process.env.PRISTINE){require(REPO+'quick_write_wayland.js');}
protocol.registerSchemesAsPrivileged([{scheme:'claude-ui-generated',privileges:{standard:true,secure:true}}]);
const real=require(process.env.NATIVE);let pcm;
const native={...real,watchVoiceoverSubscribePcm:f=>{pcm=f},watchVoiceoverStart:async()=>{native._i=setInterval(()=>pcm(Buffer.from(Int16Array.from({length:960},()=>(Math.random()-.5)*12000).buffer)),20);return true},watchVoiceoverStop:()=>clearInterval(native._i)};
let html='';
const src=require('fs').readFileSync(process.env.ENGINE,'utf8');const need=(re)=>{const m=re.exec(src);if(!m)throw Error('harness anchor '+re);return m[1]};
const names={Inn:need(/if\(cdbQwNative\|\|![\w$]+\.([\w$]+)\(\)\)/),rSn:need(/let [\w$]+=cdbQwNative\|\|[\w$]+\.([\w$]+)\(\),[\w$]+=[\w$]+\?\.sableOtterPaste/),qCn:need(/[\w$]+\.([\w$]+)\.info\(\"\[sableOtter\] claude-native has no/),Xrn:need(/await [\w$]+\.([\w$]+)\(60\)/),Pgt:need(/computerUseActive:[\w$]+\.([\w$]+)/),Ran:need(/=[\w$]+\.([\w$]+)\([\w$]+,null\),\[,/),cot:need(/Buffer\.alloc\(2\*[\w$]+\.([\w$]+)\)/),mot:need(/fallbackLanguage:[\w$]+\.([\w$]+)\(\)/),hot:need(/\.\.\.[\w$]+\.([\w$]+)\(\),fallbackLanguage/),dot:need(/\.socket=await [\w$]+\.([\w$]+)\(\{/),lot:need(/let [\w$]+=await [\w$]+\.([\w$]+)\([\w$]+\);if\([\w$]+!==/),san:need(/stt socket failed to open: \$\{[\w$]+\.([\w$]+)\(/),sot:need(/onClosed:\([\w$]+,[\w$]+=[\w$]+\.([\w$]+)\)/),xSt:need(/\"so-hud\",[\w$]+\([\w$]+\.([\w$]+)\(\)\)/),K7t:need(/[\w$]+\.([\w$]+)\(\"desktop_sable_otter_encoder_failed\"/),ICn:need(/=[\w$]+\.([\w$]+)\([\w$]+\.promise,/),zbt:need(/\.\.\.[\w$]+\]\.map\([\w$]+\.([\w$]+)\)\.some/),tTn:need(/return [\w$]+=[\w$]+,[\w$]+\.([\w$]+)\([\w$]+\),[\w$]+\.webContents\.on/),N7t:need(/await [\w$]+\.([\w$]+)\([\w$]+\.webContents,\"so-hud\"/),RSn:need(/=[\w$]+\.([\w$]+)\([\w$]+,\"SableOtterHud\"/)};const own=Object.fromEntries(Object.entries(names).map(([k,v])=>[v,k]));
const t=new Proxy({Inn:()=>process.env.XDG_SESSION_TYPE==='wayland',rSn:()=>native,qCn:{info:(...a)=>say('INFO',...a),warn:(...a)=>say('WARN',...a),error:(...a)=>say('ERR',...a)},
 Xrn:ms=>new Promise(r=>setTimeout(r,ms)),Pgt:()=>false,Ran:()=>null,cot:48000,mot:()=>'en',hot:()=>({}),lot:async()=>({}),san:e=>String(e),sot:1000,xSt:()=>false,K7t(){},
 ICn:(p,ms,v)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(v),ms))]),zbt:e=>String(e).split(/[\\/]/).pop().toLowerCase(),tTn(){},
 N7t:async(wc,n,h)=>{html=h;await wc.loadURL('claude-ui-generated://page/'+n)},
 dot:async o=>({sendPcm(){if(!o._s){o._s=1;setTimeout(()=>o.onTranscript(TEXT),300)}},requestClose(){setTimeout(()=>o.onClosed(false),50)},abort(){}}),
 RSn:(pre,name,ok,spec)=>{const im=new Map;for(const[m]of spec.methods)ipcMain.handle(pre+name+'_$_'+m,(e,...a)=>im.get(e.sender)?.[m](...a));
  return{for:wc=>({setImplementation:i=>im.set(wc,i)}),getDispatcher:wc=>Object.fromEntries(spec.events.map(([e])=>['dispatch'+e[0].toUpperCase()+e.slice(1),(...a)=>wc.send(pre+name+'_$_'+e,...a)]))}}
},{get:(o,k)=>own[k]?o[own[k]]:()=>undefined});
let own_=JSON.parse(process.env.QWKEYS||'{}');const cls=n=>/^f\d/.test(n)?'function':'chord';globalThis.__cdbCustomShortcuts={menuKeys:()=>({}),holdKeys:()=>Object.fromEntries(Object.entries(own_).map(([r,n])=>[r,{name:n,label:n,cls:cls(n)}]))};
let engine;const load=Module._load;
Module._load=function(r,...a){if(r===process.env.MAIN_CHUNK)return t;if(r===process.env.INIT_CHUNK)return{initSableOtter:e=>{engine=e},n:String,t:()=>{}};if(r.startsWith('./index.chunk-'))return new Proxy({},{get:()=>m=>({default:m,...m})});return load.call(this,r,...a)};
app.whenReady().then(async()=>{protocol.handle('claude-ui-generated',()=>new Response(html,{headers:{'content-type':'text/html'}}));
 await require(process.env.ENGINE).initSableOtterLinux();if(!engine){say('ENGINE NOT STARTED');return app.exit(1)}
 engine.on('outcome',o=>say('OUTCOME',JSON.stringify(o)));
 engine.on('hold',async({key,down})=>{say('hold',key,down);if(down)say('start ->',await engine.start(undefined,undefined,'pcm_48khz'));else engine.stop()});
 engine.setConfig({enabled:true,holdTalk:'right-control+right-shift',holdCard:'right-option',holdDictate:'right-control',showLiveWords:true,muteAudio:false,dictateHint:true,cleanUpDictation:false,claudeSites:[],windowAsk:true,windowApps:{},excludedApps:[],terms:[]});
 say('engine ready');if(process.env.SETKEY)setTimeout(async()=>{own_=JSON.parse(process.env.SETKEY);say('applied',await globalThis.__cdbQuickWrite.applyHoldKeys())},1200);setTimeout(()=>say('status',JSON.stringify((s=>[s.bound,s.refused,s.caps&&s.caps.paste])(globalThis.__cdbQuickWrite.status()))),2300);if(process.env.DIE)setTimeout(()=>process.kill(process.pid,'SIGKILL'),+process.env.DIE);setTimeout(()=>{engine.setConfig({...engine.config,enabled:false});setTimeout(()=>app.exit(0),400)},+process.env.MS||8000)});
app.on('window-all-closed',()=>{});
