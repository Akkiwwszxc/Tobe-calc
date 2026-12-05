const http=require("http"),fs=require("fs"),crypto=require("crypto"),assert=require("assert/strict");
const {chromium}=require("playwright");
const PRIV=fs.readFileSync("/mnt/user-data/attachments/fc6044e3-5da1-52af-a003-8bbe25bc5792/511effb9-private-key.jwk.json","utf8");
const SRC=fs.readFileSync("/home/claude/tobe-app/www/index.html","utf8");
const OUT="/tmp/claude-0/-home-claude/fc6044e3-5da1-52af-a003-8bbe25bc5792/scratchpad";
let n=0;const ok=m=>{n++;console.log("ok -",m)};
(async()=>{
  const worker=(await import("./worker.mjs")).default;
  const store=new Map(),meta=new Map();
  const kv={async get(k,t){const v=store.get(k);return v==null?null:(t==="json"?JSON.parse(v):v)},async put(k,v,o){store.set(k,v);if(o&&o.metadata)meta.set(k,o.metadata);else meta.delete(k)},async delete(k){store.delete(k);meta.delete(k)},
    async list({prefix="",limit=1000}={}){return{keys:[...store.keys()].filter(k=>k.startsWith(prefix)).sort().slice(0,limit).map(name=>({name,metadata:meta.get(name)})),list_complete:true}}};
  let PORT=0,APP="";
  const env={ORDERS:kv,LICENSE_PRIVATE_JWK:PRIV,PROVIDER:"kaspi",ALLOW_TEST_PAYMENTS:"0",KASPI_PHONE:"+7 701 234 56 78",KASPI_NAME:"T",
    PLANS:'[{"id":"m1","months":1,"price":3000,"title":"1 ай"}]',
    ASSETS:{async fetch(req){const u=new URL(req.url);if(u.pathname==="/")return new Response(APP,{headers:{"content-type":"text/html; charset=utf-8"}});const m={"/lib/three.min.js":"three/build/three.min.js","/lib/html2canvas.min.js":"html2canvas/dist/html2canvas.min.js","/lib/jspdf.umd.min.js":"jspdf/dist/jspdf.umd.min.js"}[u.pathname];return m?new Response(fs.readFileSync("/tmp/claude-0/-home-claude/fc6044e3-5da1-52af-a003-8bbe25bc5792/scratchpad/libt/node_modules/"+m),{headers:{"content-type":"application/javascript"}}):new Response("nf",{status:404})}}};
  const srv=http.createServer(async(req,res)=>{
    const ch=[];for await(const c of req)ch.push(c);
    const h={};for(const[k,v]of Object.entries(req.headers))if(!["host","connection","content-length"].includes(k))h[k]=v;
    const r=await worker.fetch(new Request("http://localhost:"+PORT+req.url,{method:req.method,headers:h,body:["GET","HEAD"].includes(req.method)?undefined:Buffer.concat(ch)}),env);
    res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
  });
  await new Promise(r=>srv.listen(0,r));PORT=srv.address().port;const BASE="http://localhost:"+PORT;
  APP=SRC.replace(/api: "[^"]*"/,'api: "'+BASE+'"');
  const br=await chromium.launch();const errs=[];
  const devOf=id=>crypto.createHash("sha256").update("tobe|"+id).digest("hex").slice(0,8).toUpperCase();
  const jwk=JSON.parse(PRIV);
  async function sig(action,arg){const k=await crypto.subtle.importKey("jwk",jwk,{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);const ts=String(Date.now());
    const s=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},k,new TextEncoder().encode("tobe-admin|"+action+"|"+arg+"|"+ts)));return ts+"."+Buffer.from(s).toString("base64url")}
  async function issue(device,days){const r=await fetch(BASE+"/admin/issue",{method:"POST",headers:{"content-type":"application/json","x-admin":await sig("issue",device)},body:JSON.stringify({device,days,name:"Тест"})});assert.equal(r.status,200);return(await r.json()).key}
  const locked=p=>p.evaluate(()=>document.documentElement.classList.contains("lic-lock"));
  const IOS_UA="Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1";
  const DID="pwa-dev-1",DEV=devOf(DID);const key=await issue(DEV,30);
  async function ctx(o={}){const c=await br.newContext({viewport:{width:390,height:800},userAgent:o.ua,hasTouch:!!o.ua,isMobile:!!o.ua,serviceWorkers:"allow"});
    await c.addInitScript(([d,k,st,cap,pdf])=>{try{if(!localStorage.getItem("tobe_did"))localStorage.setItem("tobe_did",d);if(k&&!localStorage.getItem("tobe_lic"))localStorage.setItem("tobe_lic",k)}catch(e){}
      if(st)Object.defineProperty(navigator,"standalone",{get:()=>true});if(cap)window.Capacitor={};
      if(pdf){window.__calls=[];window.html2canvas=()=>Promise.resolve(Object.assign(document.createElement("canvas"),{width:100,height:100}));
        window.jspdf={jsPDF:function(){this.addPage=()=>{};this.addImage=()=>{};this.output=(t)=>t==="blob"?new Blob(["%PDF-1.4"],{type:"application/pdf"}):"data:application/pdf;base64,AAAA";this.save=(n)=>window.__calls.push("save:"+n)}};
        navigator.canShare=()=>true;navigator.share=(x)=>{window.__calls.push("share:"+(x.files&&x.files[0]&&x.files[0].name));return Promise.resolve()}}},[DID,o.noKey?"":key,!!o.standalone,!!o.cap,!!o.pdf]);
    const p=await c.newPage();p.on("pageerror",e=>errs.push(e.message));await p.goto(BASE+(o.path||"/"));await p.waitForTimeout(1800);return{c,p}}


  const MOCK=()=>{
    window.__bt={calls:[],lis:{},fail:null};
    const rec=(n,a)=>{window.__bt.calls.push([n,a]);};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>"android",Plugins:{BluetoothLe:{
      async initialize(o){rec("initialize",o)},
      async requestDevice(o){rec("requestDevice",o);return{deviceId:"AA:BB:CC:DD:EE:FF",name:"FNIRSI.ETOOL.40MPRO"}},
      async connect(o){rec("connect",o)},
      async disconnect(o){rec("disconnect",o);const f=window.__bt.lis["disconnected|"+o.deviceId];if(f)f()},
      async addListener(k,f){window.__bt.lis[k]=f;return{remove(){delete window.__bt.lis[k]}}},
      async startNotifications(o){rec("startNotifications",o)},
      async write(o){rec("write",o)},
      async writeWithoutResponse(o){rec("writeNoResp",o)}}}};
  };
  async function open(){
    const c=await br.newContext({viewport:{width:390,height:800},serviceWorkers:"block"});
    await c.addInitScript(([d,k])=>{try{localStorage.setItem("tobe_did",d);localStorage.setItem("tobe_lic",k)}catch(e){}},[DID,key]);
    await c.addInitScript(MOCK);
    await c.route(/cdnjs\.cloudflare\.com/,r=>r.abort());
    const p=await c.newPage();p.on("pageerror",e=>errs.push(e.message));
    await p.goto(BASE+"/");await p.waitForTimeout(1800);return{c,p};
  }
  const NK="notification|AA:BB:CC:DD:EE:FF|0000ee01-0000-1000-8000-00805f9b34fb|0000ee02-0000-1000-8000-00805f9b34fb";
  const feed=(p,hex)=>p.evaluate(([k,h])=>window.__bt.lis[k]({value:h}),[NK,hex]);
  const HB="00 0e 02 06 14 00 00 00 00 02 0a 14 00 00 00 01";
  const M1a="00 15 02 01 14 00 00 00 00 02 05 14 00 00 09 79 02 06 14 00",M1b="00 00 00"; // 2.425 м
  const M2a="00 15 02 01 14 00 00 00 00 02 05 14 00 00 0a 31 02 06 14 00",M2b="00 00 00"; // 2.609 м
  let {c,p}=await open();
  ok("қосымша ашылды (native android mock)");
  assert.equal(await p.locator("#btFab").count(),1);ok("BT түймесі бар");
  await p.getByText("Редактор",{exact:false}).first().click();await p.waitForTimeout(500);
  // --- қосылу
  await p.click("#btFab");await p.click("#btConn");await p.waitForTimeout(400);
  let calls=await p.evaluate(()=>window.__bt.calls);
  assert.deepEqual(calls.find(x=>x[0]==="requestDevice")[1],{namePrefix:"FNIRSI"});
  assert.equal(calls.find(x=>x[0]==="initialize")[1].androidNeverForLocation,false);
  assert.deepEqual(calls.find(x=>x[0]==="connect")[1],{deviceId:"AA:BB:CC:DD:EE:FF",timeout:10000});
  assert.deepEqual(calls.find(x=>x[0]==="startNotifications")[1],{deviceId:"AA:BB:CC:DD:EE:FF",service:"0000ee01-0000-1000-8000-00805f9b34fb",characteristic:"0000ee02-0000-1000-8000-00805f9b34fb"});
  assert.equal(await p.evaluate(()=>localStorage.getItem("tobe_bt_dev")),"AA:BB:CC:DD:EE:FF");
  assert.match(await p.textContent("#btSt"),/Қосылды/);ok("қосылу, EE02 хабарландыру, құрылғы есте сақталды");
  await p.waitForTimeout(1500);
  const w=(await p.evaluate(()=>window.__bt.calls)).find(x=>x[0]==="write");
  assert.deepEqual(w[1],{deviceId:"AA:BB:CC:DD:EE:FF",service:"0000ee01-0000-1000-8000-00805f9b34fb",characteristic:"0000ee03-0000-1000-8000-00805f9b34fb",value:"00 07 02 07 0e 00 00 00 00"});
  ok("handshake EE03-ке жазылды");
  // --- fill режимі: 2-ші қабырғаны таңдау
  await p.click("#btX");
  await p.evaluate(()=>{E.sheet="panel";E.an=true;drawRooms()});await p.waitForTimeout(300);
  const wall=k=>p.evaluate(k=>{const r=S.rooms[0],n=r.poly.length,a=r.poly[k],b=r.poly[(k+1)%n];return +Math.hypot(b.x-a.x,b.y-a.y).toFixed(3)},k);
  await feed(p,HB);await p.waitForTimeout(100);
  assert.equal(await wall(0),4);ok("heartbeat өлшем болып саналмайды");
  await p.screenshot({path:OUT+'/bt1.png'});console.log('VIS',await p.evaluate(()=>[...document.querySelectorAll('[data-wl="0"][data-wk="1"]')].map(e=>e.className+':'+(e.offsetParent!==null)+':'+JSON.stringify(e.getBoundingClientRect())).join(' | ')));await p.locator('input[data-wl="0"][data-wk="1"]').filter({visible:true}).first().click();
  await feed(p,M1a);await p.waitForTimeout(80);assert.equal(await wall(1),3.5);
  await feed(p,M1b);await p.waitForTimeout(200);console.log(await p.evaluate(()=>JSON.stringify({log:BT.log,tgt:BT.tgt,sel:E.sel,buf:BT.buf,st:BT.st})));
  assert.equal(await wall(1),2.43);ok("2.425 м (20+3 байт бөлінген) -> 1-ші қабырға (fill режимі)");
  assert.equal(await p.evaluate(()=>S.rooms[0].poly.length),4);
  assert.match(await p.textContent("#btToast"),/2,425/);
  await p.waitForTimeout(450);
  await feed(p,M2a+" "+M2b);await p.waitForTimeout(200);
  assert.equal(await wall(1),2.61);ok("2.609 м -> сол өріс (fill режимінде көшпейді)");
  // --- next режимі
  await p.click("#btFab");await p.click("#btM2");await p.click("#btX");
  await p.evaluate(()=>{BT.tgt={t:"wl",i:0,k:0};E.sel=null;BT.selSeen=null});
  await p.waitForTimeout(450);
  await feed(p,M1a.replace(/ /g,"")+M1b.replace(/ /g,""));await p.waitForTimeout(200);
  assert.equal(await wall(0),2.43);
  assert.deepEqual(await p.evaluate(()=>BT.tgt),{t:"wl",i:0,k:1});
  assert.equal(await p.evaluate(()=>E.sel),1);ok("next режимі: 0-қабырға толды, келесіге көшті");
  assert.ok(await p.locator('.btt').count()>0);ok("келесі өріс түспен белгіленді");
  await p.waitForTimeout(450);
  await feed(p,M2a);await feed(p,M2b);await p.waitForTimeout(200);
  assert.equal(await wall(1),2.61);
  assert.deepEqual(await p.evaluate(()=>BT.tgt),{t:"wl",i:0,k:2});ok("ретімен 2-ші қабырға");
  // --- dublikat (350мс ішінде бірдей)
  await feed(p,M2a);await feed(p,M2b);await p.waitForTimeout(100);
  assert.deepEqual(await p.evaluate(()=>BT.tgt),{t:"wl",i:0,k:2});ok("350 мс ішіндегі дәл дубликат еленбейді");
  await p.waitForTimeout(450);
  await feed(p,M2a);await feed(p,M2b);await p.waitForTimeout(100);
  assert.deepEqual(await p.evaluate(()=>BT.tgt),{t:"wl",i:0,k:3});ok("бірдей мән кейін қайталанса қабылданады");
  // --- ұзындық/ен режимі (di)
  await p.evaluate(()=>{S.rooms[0].poly=[{x:0,y:0},{x:4,y:0},{x:4,y:3.5},{x:0,y:3.5}];S.rooms[0].dim={s:"r",l:4,w:3.5,a:0,b:0,o:0};E.sel=null;BT.selSeen=null;BT.tgt=null;drawRooms()});
  await p.waitForTimeout(450);
  await feed(p,M1a);await feed(p,M1b);await p.waitForTimeout(250);
  let bb=await p.evaluate(()=>{const b=bbox(S.rooms[0].poly);return[+(b.maxX-b.minX).toFixed(3),+(b.maxY-b.minY).toFixed(3)]});
  assert.deepEqual(bb,[2.43,3.5]);ok("тікбұрыш: бірінші өлшем = ұзындық");
  await p.waitForTimeout(450);
  await feed(p,M2a);await feed(p,M2b);await p.waitForTimeout(250);
  bb=await p.evaluate(()=>{const b=bbox(S.rooms[0].poly);return[+(b.maxX-b.minX).toFixed(3),+(b.maxY-b.minY).toFixed(3)]});
  assert.deepEqual(bb,[2.43,2.61]);ok("екінші өлшем = ен (ретімен)");
  // --- басқа режим (аудан): қолдамайды, ештеңе өзгермейді
  await p.waitForTimeout(450);
  await feed(p,"00 15 02 01 14 00 00 00 05 02 05 14 00 00 10 2b 02 06 14 00");await feed(p,"00 00 00");await p.waitForTimeout(200);
  bb=await p.evaluate(()=>{const b=bbox(S.rooms[0].poly);return[+(b.maxX-b.minX).toFixed(3),+(b.maxY-b.minY).toFixed(3)]});
  assert.deepEqual(bb,[2.43,2.61]);assert.match(await p.textContent("#btToast"),/қолдау|режим/);ok("белгісіз режим өрісті бұзбайды");
  // --- қате пакет / сыныққа төзімділік
  await feed(p,"ff ff 00 00 05");await feed(p,M1a);await feed(p,M1b);await p.waitForTimeout(250);
  bb=await p.evaluate(()=>{const b=bbox(S.rooms[0].poly);return[+(b.maxX-b.minX).toFixed(3),+(b.maxY-b.minY).toFixed(3)]});
  assert.equal(bb[0]===2.43||bb[1]===2.43,true);ok("қоқыс байттардан кейін ресинхрондау");
  // --- журнал
  await p.click("#btFab");await p.click("#btLogT");
  assert.match(await p.textContent("#btLog"),/k05=2425/);ok("журналда k05=2425");
  // --- ажырату
  await p.click("#btConn");await p.waitForTimeout(200);
  assert.match(await p.textContent("#btSt"),/Қосылмаған/);
  assert.ok((await p.evaluate(()=>window.__bt.calls)).some(x=>x[0]==="disconnect"));ok("ажырату");
  // --- қайта қосылу: сақталған id арқылы, requestDevice-сіз
  await p.evaluate(()=>{window.__bt.calls=[]});
  await p.click("#btConn");await p.waitForTimeout(300);
  calls=await p.evaluate(()=>window.__bt.calls.map(x=>x[0]));
  assert.ok(calls.includes("connect")&&!calls.includes("requestDevice"));ok("сақталған құрылғыға қайта қосылу (таңдау диалогысыз)");
  // --- орыс тілі
  await p.evaluate(()=>TOBE_I18N.setLang("ru"));await p.waitForTimeout(400);
  const ru=await p.evaluate(()=>document.getElementById("btBox").innerText);
  assert.match(ru,/Лазерный дальномер/);assert.match(ru,/В выбранное поле/);assert.match(ru,/По стенам по очереди/);assert.match(ru,/Подключён|Отключить/);ok("орысша аударма: "+ru.replace(/\n+/g," | ").slice(0,120));
  await p.screenshot({path:OUT+"/bt_panel.png"});await p.click("#btX");
  await p.screenshot({path:OUT+"/bt_ru.png"});
  await c.close();
  // --- BT жоқ ортада (iOS/PWA/браузер) түйме көрінбейді
  const c2=await br.newContext({viewport:{width:390,height:800},serviceWorkers:"block"});
  await c2.addInitScript(([d,k])=>{try{localStorage.setItem("tobe_did",d);localStorage.setItem("tobe_lic",k)}catch(e){}},[DID,key]);
  const p2=await c2.newPage();p2.on("pageerror",e=>errs.push(e.message));await p2.goto(BASE+"/");await p2.waitForTimeout(1500);
  assert.equal(await p2.locator("#btFab").count(),0);ok("браузерде/iPhone-да BT түймесі жоқ");
  const c3=await br.newContext({viewport:{width:390,height:800},serviceWorkers:"block"});
  await c3.addInitScript(([d,k])=>{try{localStorage.setItem("tobe_did",d);localStorage.setItem("tobe_lic",k)}catch(e){}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>"ios",Plugins:{BluetoothLe:{}}}},[DID,key]);
  const p3=await c3.newPage();await p3.goto(BASE+"/");await p3.waitForTimeout(1500);
  assert.equal(await p3.locator("#btFab").count(),0);ok("native iOS-та түйме жоқ");
  assert.deepEqual(errs,[]);ok("JS қате жоқ");
  console.log("PASSED",n);
  await br.close();process.exit(0);
})();
