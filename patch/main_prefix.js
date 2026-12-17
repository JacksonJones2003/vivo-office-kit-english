;(function(){try{
/* English patch: the phone-mirroring and PC-mode helper apps only load English when config.json has
   isExport=true at the moment they start. The connection service reads the same flag, so it is switched
   on just while a helper launches and switched back off afterwards.
   It also adds a line under vivo's "update available" window saying whether an English translation exists
   for the new version (from latest.json in the patch's GitHub repository), adds a "Check for updates" button to
   the main window, and asks the background helper to check for a newer translation each time the app starts. */
var cp=require("child_process"),fs=require("fs"),path=require("path"),os=require("os"),https=require("https"),http=require("http"),net=require("net"),el=require("electron");
var upd=function(fn){try{var p=path.join(el.app.getPath("userData"),"config.json"),d=JSON.parse(fs.readFileSync(p,"utf8")),before=JSON.stringify(d);fn(d);if(JSON.stringify(d)!==before){var tmp=p+".tmp-en";fs.writeFileSync(tmp,JSON.stringify(d,null,"\t"),{mode:fs.statSync(p).mode&511});fs.renameSync(tmp,p)}}catch(e){}};
var off=function(){upd(function(d){if(d.isExport===true)d.isExport=false})};
var timer=null,spawn=cp.spawn;
var english=function(){upd(function(d){if(d.isExport===true&&!timer)d.isExport=false;d.currentLanguage="en_US";d.isRtl=false})};
english();[2000,8000,20000,60000].forEach(function(ms){setTimeout(english,ms)});
var offAt=0;
var helperStarting=function(ms){ms=ms||12000;upd(function(d){d.isExport=true;d.currentLanguage="en_US";d.isRtl=false});var at=Date.now()+ms;if(at<offAt)return;offAt=at;clearTimeout(timer);timer=setTimeout(function(){timer=null;offAt=0;off()},ms)};
/* The call window's helper reads the setting within a second of starting, and starts as the phone connects, so it gets a much shorter window. */
cp.spawn=function(cmd){try{if(typeof cmd==="string"){if(/\/(vivoScreen|vScreen|PCMode)$/.test(cmd))helperStarting();else if(/\/phonecall$/.test(cmd))helperStarting(4000)}}catch(e){}return spawn.apply(this,arguments)};
/* Switching between phone mirroring and desktop mode from inside those windows starts the other helper directly,
   not through this app. The app is told with a "switch_app_action" message, which it logs before acting on it,
   a moment before the new helper reads its language: switch English on at that point too. */
var phone={ip:"",name:""};
var hookLog=function(){try{var L=global.__log;if(!L||typeof L.info!=="function"||L.info.__vok)return;var info=L.info;
  L.info=function(m){try{if(typeof m==="string"&&m.indexOf("mobileDevice")>=0){var x=/mobileDeviceIp\\?":\\?"(\d{1,3}(?:\.\d{1,3}){3})/.exec(m),y=/mobileDeviceName\\?":\\?"([^"\\]+)/.exec(m);
if(x)phone.ip=x[1];if(y)phone.name=y[1]}if(typeof m==="string"&&m.indexOf("switch_app_action")>=0)helperStarting()}catch(e){}return info.apply(this,arguments)};L.info.__vok=true}catch(e){}};
setInterval(hookLog,500);
el.app.on("before-quit",function(){clearTimeout(timer);timer=null;off()});

var STATUS_URL="https://raw.githubusercontent.com/JacksonJones2003/vivo-office-kit-english/main/latest.json";
var RELEASES_URL="https://github.com/JacksonJones2003/vivo-office-kit-english/releases/latest";
var WATCHER=path.join(os.homedir(),"Library/LaunchAgents/io.github.jacksonjones2003.vivo-english-watcher.plist");
var WDIR=path.join(os.homedir(),"Library/Application Support/vivo-office-kit-english-watcher");
var REPO_URL="https://github.com/JacksonJones2003/vivo-office-kit-english";
/* iCloud Photos: a local pyicloud service (installed by the installer) talks to Apple; the photo panel is
   rendered inside the app's own window as an overlay, not in a separate window. Downloads go to
   ~/Pictures/iCloud Photos. */
var ICLOUD_DIR=path.join(os.homedir(),"Library/Application Support/vivo-office-kit-icloud-photos");
var ICLOUD_PY=path.join(ICLOUD_DIR,"venv/bin/python");
var ICLOUD_SVC=path.join(ICLOUD_DIR,"service.py");
var ICLOUD_STATE=path.join(ICLOUD_DIR,"server.json");
var ICLOUD_LOG=path.join(ICLOUD_DIR,"service.log");
var ICLOUD_DL=path.join(os.homedir(),"Pictures","iCloud Photos");
var icloudProc=null,icloudUrl="",icloudStarting=false,icloudWaiters=[];
var showIcloud=function(wc,url){try{wc.executeJavaScript("window.__vokShowIcloud("+JSON.stringify(url)+")",true).catch(function(){})}catch(e){}};
var icloudReady=function(){try{var s=JSON.parse(fs.readFileSync(ICLOUD_STATE,"utf8"));if(!s||!s.port||!s.token)return "";
  if(s.pid){try{process.kill(s.pid,0)}catch(e){return ""}}
  return "http://127.0.0.1:"+s.port+"/?token="+encodeURIComponent(s.token)}catch(e){return ""}};
var startIcloud=function(cb){var existing=icloudReady();if(existing){icloudUrl=existing;if(cb)cb(existing);return}
  if(cb)icloudWaiters.push(cb);if(icloudStarting)return;
  if(!fs.existsSync(ICLOUD_PY)||!fs.existsSync(ICLOUD_SVC)){var w=icloudWaiters.splice(0);w.forEach(function(f){f(null)});return}
  icloudStarting=true;var out=null;try{out=fs.openSync(ICLOUD_LOG,"a")}catch(e){}
  try{icloudProc=spawn.call(cp,ICLOUD_PY,[ICLOUD_SVC],{cwd:ICLOUD_DIR,env:Object.assign({},process.env,{VOK_ICLOUD_DIR:ICLOUD_DIR}),stdio:["ignore",out===null?"ignore":out,out===null?"ignore":out]});
    icloudProc.on("exit",function(){icloudProc=null;icloudUrl="";icloudStarting=false});
    icloudProc.on("error",function(){icloudProc=null;icloudUrl="";icloudStarting=false;var we=icloudWaiters.splice(0);we.forEach(function(f){f(null)})})}
  catch(e){icloudStarting=false;var ww=icloudWaiters.splice(0);ww.forEach(function(f){f(null)});return}
  if(out!==null)try{fs.closeSync(out)}catch(e){}
  var tries=0,poll=function(){var url=icloudReady();
    if(url){icloudUrl=url;icloudStarting=false;var w2=icloudWaiters.splice(0);w2.forEach(function(f){f(url)});return}
    if(++tries>200){icloudStarting=false;var w3=icloudWaiters.splice(0);w3.forEach(function(f){f(null)});return}
    setTimeout(poll,100)};poll();};
var openICloud=function(wc){var target=wc||((el.BrowserWindow.getFocusedWindow()||el.BrowserWindow.getAllWindows()[0]||{}).webContents);if(!target)return;
  startIcloud(function(url){if(url)showIcloud(target,url);else el.dialog.showMessageBox({type:"info",message:"iCloud Photos is not set up",detail:"Run the English patch installer again to install the iCloud Photos service.",buttons:["OK"]}).catch(function(){})})};
var openICloudFolder=function(){try{fs.mkdirSync(ICLOUD_DL,{recursive:true})}catch(e){}try{el.shell.openPath(ICLOUD_DL)}catch(e){}};
el.app.on("before-quit",function(){try{var s=JSON.parse(fs.readFileSync(ICLOUD_STATE,"utf8"));if(s&&s.pid)process.kill(s.pid)}catch(e){}try{if(icloudProc)icloudProc.kill()}catch(e){}});
el.app.on("before-quit",function(){try{if(ALARM_TIMEOUT)clearTimeout(ALARM_TIMEOUT);if(TIMER_ALERT)clearTimeout(TIMER_ALERT);try{closeAlarmNotification()}catch(e){}}catch(e){}});
var addICloudMenu=function(){try{var m=el.Menu.getApplicationMenu();if(!m||m.__vokIcloud)return;
  var sub=new el.Menu();sub.append(new el.MenuItem({label:"Open iCloud Photos…",click:function(){openICloud()}}));sub.append(new el.MenuItem({label:"Open Downloads Folder",click:openICloudFolder}));
  var item=new el.MenuItem({label:"iCloud Photos",submenu:sub});m.append(item);m.__vokIcloud=true}catch(e){}};
/* Phone timer mirror. The vivo Clock (com.android.BBKClock) posts a SuperX notification while a timer
   runs. We read it over wireless ADB and show a matching countdown in the app. Setting, pausing and
   cancelling stay on the phone; the Mac only mirrors. */
var TIMER_ADB=(function(){var c=["/opt/homebrew/bin/adb","/usr/local/bin/adb",path.join(os.homedir(),"Library/Android/sdk/platform-tools/adb"),path.join(process.resourcesPath,"adb","adb")];for(var i=0;i<c.length;i++){try{if(fs.existsSync(c[i]))return c[i]}catch(e){}}return ""})();
var TIMER_PORT="",TIMER_ALERT=null,TIMER_LAST=null,TIMER_STATE={active:false};
var tlog=function(m){try{fs.appendFileSync(path.join(el.app.getPath("userData"),"phone-timer.log"),new Date().toISOString()+" "+m+"\n")}catch(e){}};
var adbCall=function(port,args,cb){if(!TIMER_ADB||!port)return cb("no adb","");try{cp.execFile(TIMER_ADB,["-P",port].concat(args),{timeout:5000,maxBuffer:4*1024*1024},function(err,stdout){cb(err?String(err.message||err):"",stdout||"")})}catch(e){cb(String(e),"")}};
var findTimerPort=function(cb){if(!TIMER_ADB)return cb("");var ports=["5038","5037"],i=0;var next=function(){if(i>=ports.length)return cb("");var p=ports[i++];adbCall(p,["devices"],function(err,out){if(!err&&/\tdevice\b/.test(out))return cb(p);next()})};next()};
var timerDurationMs=function(text){var m=/baseInfos\.content=([^\]\}]+)/.exec(text),v=m?m[1].trim():"";if(!v){var d=/describeShort=([^,\]\s]+)/.exec(text);v=d?d[1]:""}var h=/(\d+)\s*h/.exec(v),mi=/(\d+)\s*m/.exec(v),se=/(\d+)\s*s/.exec(v);return ((h?+h[1]:0)*3600+(mi?+mi[1]:0)*60+(se?+se[1]:0))*1000};
var timerClockMs=function(v){var p=String(v).split(":").map(Number);if(p.length===3)return (p[0]*3600+p[1]*60+p[2])*1000;if(p.length===2)return (p[0]*60+p[1])*1000;return 0};
var parseTimer=function(text){if(text.indexOf("scene=String (TIMER)")<0)return {active:false};var wm=/when=(\d+)\//.exec(text);if(!wm)return {active:false};var when=+wm[1],now=Date.now(),total=timerDurationMs(text),paused=/Off#Start/.test(text);
  if(paused){var tm=/baseInfos\.title=(\d{1,2}(?::\d{2}){1,2})/.exec(text)||/coreInfoShort=(\d{1,2}(?::\d{2}){1,2})/.exec(text);var rem=tm?timerClockMs(tm[1]):0;return {active:true,paused:true,remainingMs:rem,totalMs:total||rem,endsAt:0,when:when,updatedAt:now}}
  var dur=total;if(TIMER_LAST&&TIMER_LAST.paused&&TIMER_LAST.remainingMs&&when>(TIMER_LAST.when||0)+500)dur=TIMER_LAST.remainingMs;
  var endsAt=when+dur;return {active:true,paused:false,remainingMs:Math.max(0,endsAt-now),totalMs:total||dur,endsAt:endsAt,when:when,updatedAt:now}};
var pushTimer=function(st){TIMER_STATE=st;if(!st.active)TIMER_LAST=null;else TIMER_LAST=st;
  if(TIMER_ALERT){clearTimeout(TIMER_ALERT);TIMER_ALERT=null}
  if(st.active&&!st.paused&&st.endsAt&&st.endsAt>Date.now()){var delay=Math.min(st.endsAt-Date.now(),2147480000);TIMER_ALERT=setTimeout(function(){TIMER_ALERT=null;try{var N=el.Notification;if(N&&N.isSupported())new N({title:"Phone timer",body:"Time's up"}).show()}catch(e){}try{el.shell.beep()}catch(e){}},delay)}
  var payload=JSON.stringify(st);
  el.webContents.getAllWebContents().forEach(function(wc){try{if(!wc.isDestroyed()&&/^file:/.test(wc.getURL()))wc.executeJavaScript("window.__vokTimer&&window.__vokTimer("+payload+")",true).catch(function(){})}catch(e){}})};
var pollTimer=function(){
  if(!TIMER_ADB){pushTimer({active:false});return setTimeout(pollTimer,10000)}
  if(!TIMER_PORT){findTimerPort(function(p){TIMER_PORT=p;if(p)tlog("adb port "+p);pollTimer()});return}
  adbCall(TIMER_PORT,["shell","cmd notification list"],function(err,out){
    if(err){tlog("timer list error: "+err);TIMER_PORT="";pushTimer({active:false});return setTimeout(pollTimer,5000)}
    var line=out.split("\n").filter(function(l){return l.indexOf("com.android.BBKClock")>=0&&l.indexOf("VIVO_SUPERX_TAG")>=0})[0];
    if(!line){pushTimer({active:false});return setTimeout(pollTimer,2000)}
    var key=line.trim();
    adbCall(TIMER_PORT,["shell","cmd notification get '"+key+"'"],function(e2,txt){
      if(e2){pushTimer({active:false})}else{pushTimer(parseTimer(txt))}
      setTimeout(pollTimer,2000)})})};
var showPhoneTimer=function(){if(!TIMER_ADB||!TIMER_PORT)return;adbCall(TIMER_PORT,["shell","am start -n com.android.BBKClock/.Timer"],function(){})};
var startTimerWatcher=function(){tlog("timer watcher start adb="+TIMER_ADB);pollTimer()};
/* Phone alarms: read the next Clock alarm and post a normal macOS notification when it fires.
   Alarms are set/cancelled on the phone. When the phone alarm is cancelled or changed, the local
   notification is cancelled too (and closed if it was already delivered). */
var ALARM_NEXT=0,ALARM_TIMEOUT=null,ALARM_NOTIFICATION=null,ALARM_FIRED=false;
var closeAlarmNotification=function(){if(ALARM_NOTIFICATION){try{ALARM_NOTIFICATION.close()}catch(e){}ALARM_NOTIFICATION=null}};
var fireAlarm=function(){if(ALARM_FIRED)return;ALARM_FIRED=true;try{var N=el.Notification;if(N&&N.isSupported()){ALARM_NOTIFICATION=new N({title:"Phone alarm",body:"Your phone alarm is ringing"});ALARM_NOTIFICATION.show()}}catch(e){}};
var scheduleAlarm=function(nextAt){if(ALARM_TIMEOUT){clearTimeout(ALARM_TIMEOUT);ALARM_TIMEOUT=null}closeAlarmNotification();ALARM_FIRED=false;ALARM_NEXT=nextAt;
  if(!nextAt||nextAt<=0)return;
  var wait=nextAt-Date.now();
  if(wait<=1000){fireAlarm();return}
  ALARM_TIMEOUT=setTimeout(function(){ALARM_TIMEOUT=null;fireAlarm()},Math.min(wait,2147480000))};
var pollAlarm=function(){
  if(!TIMER_ADB)return setTimeout(pollAlarm,30000);
  if(!TIMER_PORT){findTimerPort(function(p){TIMER_PORT=p;pollAlarm()});return}
  adbCall(TIMER_PORT,["shell","dumpsys alarm | grep -m1 -B6 -A4 'com.cn.google.AlertClock.ALARM_ALERT'"],function(err,out){
    if(err){tlog("alarm poll error: "+err);return setTimeout(pollAlarm,30000)}
    var m=/Alarm\{[^}]*origWhen\s+(\d{13})[^}]*ALARM_ALERT/.exec(out)||/origWhen[= ](\d{13})[\s\S]{0,400}?ALARM_ALERT/.exec(out);
    if(!m){if(ALARM_TIMEOUT){clearTimeout(ALARM_TIMEOUT);ALARM_TIMEOUT=null}closeAlarmNotification();ALARM_NEXT=0;ALARM_FIRED=false;return setTimeout(pollAlarm,10000)}
    var nextAt=+m[1];
    if(nextAt!==ALARM_NEXT)scheduleAlarm(nextAt);
    else if(nextAt<=Date.now()+1000&&!ALARM_FIRED)fireAlarm();
    setTimeout(pollAlarm,10000)})};
var startAlarmWatcher=function(){tlog("alarm watcher start");pollAlarm()};
var MARK=(function(){try{return fs.readFileSync(path.join(process.resourcesPath,"app.asar.english-patch"),"utf8")}catch(e){return ""}})();
var mk=function(k){var m=MARK.match(new RegExp("^"+k+"=(.*)$","m"));return m?m[1].trim():""};
var PATCH=/^[\d.]+$/.test(mk("patch"))?mk("patch"):"";
var info={patch:PATCH,mode:mk("mode"),detail:mk("detail"),app:(function(){try{return el.app.getVersion()}catch(e){return ""}})(),watcher:fs.existsSync(WATCHER),full_versions:null,latest:null};
var newer=function(a,b){a=String(a||"").split(".");b=String(b||"").split(".");for(var i=0;i<3;i++){var d=(+a[i]||0)-(+b[i]||0);if(d)return d>0}return false};
/* Runs inside vivo's own windows: (1) a status line under vivo's update window, (2) in the main window, a small
   "English patch - Check for updates" button in the bottom-right corner (minimizes to a small "EN" badge). */
var PAGE=function(info){
  window.__vokInfo=info;
  if(!window.__vokInit){window.__vokInit=true;
    var pending=false,busy=false,KEY="vokPatchPillMinimized";
    var isMin=function(){try{return localStorage.getItem(KEY)==="1"}catch(e){return false}};
    var label=function(){var i=window.__vokInfo||{};return "English patch"+(i.patch?" v"+i.patch:"")+" · Check for updates"};
    var COLORS={ok:"#1a8f3c",warn:"#c27c0e",err:"#c0392b"};
    window.__vokPill=function(text,tone){var s=document.getElementById("vok-settings-status");if(s){s.textContent=text;s.style.color=COLORS[tone]||"";s.style.opacity=tone==="busy"?".75":"1"}
      if(tone!=="busy"){var b=document.getElementById("vok-settings-check");if(b){b.disabled=false;b.style.opacity="1"}}
      var p=document.getElementById("vok-patch-pill");if(!p||isMin())return;var l=p.firstChild;busy=(tone==="busy");l.textContent=text;
      l.style.color=tone==="ok"?"#1a8f3c":tone==="warn"?"#c27c0e":tone==="err"?"#c0392b":"";
      if(tone&&tone!=="busy"){clearTimeout(window.__vokPillT);window.__vokPillT=setTimeout(function(){var q=document.getElementById("vok-patch-pill");if(q&&!isMin()){q.firstChild.textContent=label();q.firstChild.style.color=""}},15000)}};
    var BASE="position:fixed;right:14px;bottom:10px;z-index:2147483000;display:flex;align-items:center;justify-content:center;font:11px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;color:#8a8f99;background:rgba(127,127,127,.12);border:1px solid rgba(127,127,127,.18);-webkit-user-select:none;user-select:none;backdrop-filter:blur(6px);box-sizing:border-box;";
    /* Draw the button: full ("English patch vX - Check for updates  -") or minimized (a small "EN" badge). */
    var draw=function(p){var min=isMin();if(p.getAttribute("data-min")===String(min)&&p.firstChild)return;p.setAttribute("data-min",String(min));
      while(p.firstChild)p.removeChild(p.firstChild);
      if(min){p.style.cssText=BASE+"width:24px;height:24px;border-radius:12px;padding:0;cursor:pointer;font-weight:600;font-size:9.5px;letter-spacing:.2px";
        p.textContent="EN";p.title=label().replace(" · "," – ")+" (click to expand)";p.onclick=function(){try{localStorage.setItem(KEY,"0")}catch(e){}draw(p)};return}
      p.style.cssText=BASE+"gap:6px;border-radius:11px;padding:3px 6px 3px 10px";p.title="";p.onclick=null;
      var l=document.createElement("span");l.textContent=label();l.title="Check GitHub for a newer English translation";l.style.cssText="cursor:pointer;max-width:60vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
      l.onclick=function(){if(busy)return;window.__vokPill("Checking for updates…","busy");console.log("__VOK_CHECK_UPDATES__")};
      var m=document.createElement("span");m.textContent="–";m.title="Minimize";m.style.cssText="cursor:pointer;font-size:13px;line-height:1;opacity:.7;padding:0 3px";
      m.onclick=function(ev){ev.stopPropagation();busy=false;try{localStorage.setItem(KEY,"1")}catch(e){}draw(p)};
      p.appendChild(l);p.appendChild(m)};
    var pill=function(){if(!/\/index\.html$/.test(location.pathname)||!document.body)return;var p=document.getElementById("vok-patch-pill");
      if(!p){p=document.createElement("div");p.id="vok-patch-pill";document.body.appendChild(p)}draw(p)};
    /* A small "iCloud Photos" button above the English patch pill. It asks the main process to open the
       native iCloud Photos window (WebKit/iCloud.com); downloads land in Pictures/iCloud Photos. */
    var icloudPill=function(){if(!/\/index\.html$/.test(location.pathname)||!document.body)return;var p=document.getElementById("vok-icloud-pill");
      if(!p){p=document.createElement("div");p.id="vok-icloud-pill";
        p.style.cssText="position:fixed;right:14px;bottom:44px;z-index:2147483000;display:flex;align-items:center;gap:5px;font:11px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;color:#2f6fe4;background:rgba(47,111,228,.12);border:1px solid rgba(47,111,228,.28);border-radius:11px;padding:4px 10px;cursor:pointer;-webkit-user-select:none;user-select:none;backdrop-filter:blur(6px)";
        p.textContent="iCloud Photos";p.title="Open iCloud Photos — sign in with your Apple ID, download photos to Pictures/iCloud Photos";p.onclick=function(){console.log("__VOK_OPEN_ICLOUD__")};document.body.appendChild(p)}};
    /* The in-app iCloud Photos panel. On the File Manager page it is embedded in the main pane,
       next to the File Manager sidebar (the sidebar also gets an "iCloud Photos" item). On other
       pages it covers the window. The panel's Close button posts "vok-icloud-close". */
    var icloudClose=function(){try{var o=document.getElementById("vok-icloud-overlay");if(o)o.parentNode.removeChild(o);
      var n=document.getElementById("vok-icloud-nav");if(n)n.classList.remove("active");
      window.removeEventListener("resize",icloudPlace)}catch(e){}};
    var icloudPlace=function(){try{var o=document.getElementById("vok-icloud-overlay"),m=document.querySelector(".fm-main");
      if(!o||!m||o.__vokFull)return;var r=m.getBoundingClientRect();o.style.left=r.left+"px";o.style.top=r.top+"px";o.style.width=r.width+"px";o.style.height=r.height+"px"}catch(e){}};
    window.__vokShowIcloud=function(url){try{
      var old=document.getElementById("vok-icloud-overlay");if(old)old.parentNode.removeChild(old);
      var main=document.querySelector(".fm-main"),embed=location.hash.indexOf("#/fileManager")===0&&!!main;
      var o=document.createElement("div");o.id="vok-icloud-overlay";o.__vokEmbedded=embed;
      if(embed){var r=main.getBoundingClientRect();o.style.cssText="position:fixed;left:"+r.left+"px;top:"+r.top+"px;width:"+r.width+"px;height:"+r.height+"px;z-index:2147483000;background:#000;display:flex;align-items:stretch;justify-content:stretch";window.addEventListener("resize",icloudPlace)}
      else{o.style.cssText="position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:stretch;justify-content:stretch"}
      var f=document.createElement("iframe");f.src=url;f.setAttribute("allow","clipboard-write");f.style.cssText="width:100%;height:100%;border:0;background:#fff";
      var x=document.createElement("div");x.textContent="×";x.title="Close iCloud Photos";
      x.style.cssText="position:absolute;top:8px;right:12px;z-index:2;width:26px;height:26px;border-radius:13px;background:rgba(0,0,0,.45);color:#fff;font:18px/26px -apple-system,sans-serif;text-align:center;cursor:pointer;opacity:.75";
      var onMsg=function(ev){if(ev.data&&ev.data.type==="vok-icloud-close"){icloudClose();window.removeEventListener("message",onMsg)}
        else if(ev.data&&ev.data.type==="vok-icloud-viewer"&&embed){if(ev.data.open){o.__vokFull=true;o.style.cssText="position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:stretch;justify-content:stretch"}else{o.__vokFull=false;icloudPlace()}}};
      x.onclick=function(){icloudClose();window.removeEventListener("message",onMsg)};
      window.addEventListener("message",onMsg);o.appendChild(f);o.appendChild(x);document.body.appendChild(o);
      var n=document.getElementById("vok-icloud-nav");if(n)n.classList.add("active");
    }catch(e){}};
    var fmGuard=function(){try{if(location.hash.indexOf("#/fileManager")!==0){
      var ov=document.getElementById("vok-icloud-overlay");if(ov&&ov.__vokEmbedded)icloudClose();
      var n=document.getElementById("vok-icloud-nav");if(n&&n.parentNode&&n.parentNode.parentNode)n.parentNode.parentNode.removeChild(n.parentNode)}}catch(e){}};
    var fmSidebar=function(){try{
      if(location.hash.indexOf("#/fileManager")!==0)return;
      var wrap=document.querySelector(".side-bar-item-wrap");if(!wrap)return;
      var existing=document.getElementById("vok-icloud-nav");
      if(existing){if(document.getElementById("vok-icloud-overlay"))existing.classList.add("active");return}
      var items=[].slice.call(wrap.querySelectorAll(".side-bar-item"));
      var images=items.filter(function(e){return /^Images(\s|\()/.test(e.innerText.trim())})[0]||items[0];if(!images)return;
      var clone=images.parentElement.cloneNode(true),item=clone.querySelector(".side-bar-item")||clone;
      item.id="vok-icloud-nav";item.classList.remove("active");item.title="iCloud Photos";
      var name=item.querySelector(".side-bar-item-name");if(name)name.textContent="iCloud Photos";else item.textContent="iCloud Photos";
      item.onclick=function(ev){ev.preventDefault();ev.stopPropagation();
        [].slice.call(wrap.querySelectorAll(".side-bar-item.active")).forEach(function(a){if(a!==item)a.classList.remove("active")});
        item.classList.add("active");console.log("__VOK_OPEN_ICLOUD__")};
      images.parentElement.parentElement.insertBefore(clone,images.parentElement.nextSibling);
      if(document.getElementById("vok-icloud-overlay"))item.classList.add("active");
      if(!wrap.__vokNavClick){wrap.__vokNavClick=true;wrap.addEventListener("click",function(ev){var n=document.getElementById("vok-icloud-nav");
        if(n&&!n.contains(ev.target)){n.classList.remove("active");icloudClose()}},true)}
    }catch(e){}};
    /* Phone timer + next alarm: one compact pill in the corner and a small panel. The main process
       reads the phone's Clock notification and alarm list over ADB and calls __vokTimer / __vokAlarm. */
    var fmtClock=function(ms){var s=Math.max(0,Math.ceil((ms||0)/1000)),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),x=s%60;return (h?h+":"+String(m).padStart(2,"0"):m)+":"+String(x).padStart(2,"0")};
    var fmtAlarm=function(ts){try{return new Date(ts).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"})}catch(e){return ""}};
    var humanLeft=function(ms){if(ms<0)return "now";var s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60);if(h)return "in "+h+"h "+m+"m";if(m)return "in "+m+"m";return "in "+s+"s"};
    var clockPillStyle="position:fixed;right:14px;bottom:78px;z-index:2147483000;display:flex;align-items:center;gap:5px;font:11px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;color:#c47b00;background:rgba(242,169,59,.13);border:1px solid rgba(242,169,59,.3);border-radius:11px;padding:4px 10px;cursor:pointer;-webkit-user-select:none;user-select:none;backdrop-filter:blur(6px)";
    var clockRingStyle="position:fixed;right:14px;bottom:78px;z-index:2147483000;display:flex;align-items:center;gap:5px;font:11px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;color:#fff;background:rgba(224,86,74,.92);border:1px solid rgba(224,86,74,.9);border-radius:11px;padding:4px 10px;cursor:pointer;-webkit-user-select:none;user-select:none;backdrop-filter:blur(6px)";
    var clockOutside=function(ev){var p=document.getElementById("vok-clock-panel"),b=document.getElementById("vok-clock-pill");if(p&&!p.contains(ev.target)&&!(b&&b.contains(ev.target)))clockClose()};
    var clockClose=function(){var p=document.getElementById("vok-clock-panel");if(p)p.remove();document.removeEventListener("mousedown",clockOutside,true)};
    var clockButton='background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.2);color:#fff;border-radius:7px;padding:4px 9px;font:inherit;cursor:pointer';
    var buildClockPanel=function(){var p=document.createElement("div");p.id="vok-clock-panel";
      p.style.cssText="position:fixed;right:14px;bottom:112px;z-index:2147483001;width:276px;background:rgba(30,30,32,.97);color:#fff;border:1px solid rgba(255,255,255,.16);border-radius:12px;padding:14px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:12px/1.4 -apple-system,BlinkMacSystemFont,sans-serif";
      p.innerHTML='<div style="font-weight:600;font-size:13px;margin-bottom:6px">Phone clock</div>'+
        '<div id="vok-clock-timer" style="padding:8px 0;border-top:1px solid rgba(255,255,255,.1)"><div style="color:#8ec5ff;font-size:10.5px;letter-spacing:.5px">TIMER</div><div id="vok-clock-timer-big" style="font-size:26px;font-weight:600;line-height:1.25"></div><div id="vok-clock-timer-status" style="color:rgba(255,255,255,.65);font-size:11px"></div><button id="vok-clock-show-timer" style="'+clockButton+';margin-top:7px">Show timer on phone</button></div>'+
        '<div id="vok-clock-alarm" style="padding:8px 0;border-top:1px solid rgba(255,255,255,.1)"><div style="color:#ffc37a;font-size:10.5px;letter-spacing:.5px">NEXT ALARM</div><div id="vok-clock-alarm-big" style="font-size:22px;font-weight:600;line-height:1.3"></div><div id="vok-clock-alarm-status" style="color:rgba(255,255,255,.65);font-size:11px"></div><div style="display:flex;gap:6px;margin-top:7px;flex-wrap:wrap"><button id="vok-clock-show-alarm" style="'+clockButton+'">Show alarms on phone</button><button id="vok-clock-stop" style="'+clockButton+';display:none;background:rgba(224,86,74,.25);border-color:rgba(224,86,74,.5)">Stop Mac sound</button></div></div>'+
        '<div style="color:rgba(255,255,255,.45);font-size:10.5px;margin-top:8px">Mirrors the Clock timer and alarm on your phone. Set or cancel them on the phone.</div>';
      document.body.appendChild(p);
      p.querySelector("#vok-clock-show-timer").onclick=function(){console.log("__VOK_TIMER_SHOW__")};
      p.querySelector("#vok-clock-show-alarm").onclick=function(){console.log("__VOK_ALARM_SHOW__")};
      p.querySelector("#vok-clock-stop").onclick=function(){console.log("__VOK_ALARM_STOP__")};
      document.addEventListener("mousedown",clockOutside,true)};
    var updateClockPanel=function(t,a){var p=document.getElementById("vok-clock-panel");if(!p)return;
      var sec=t.active?(t.paused?t.remainingMs:(t.endsAt?t.endsAt-Date.now():t.remainingMs)):0;
      var ts=p.querySelector("#vok-clock-timer"),bs=p.querySelector("#vok-clock-timer-big"),ss=p.querySelector("#vok-clock-timer-status");
      ts.style.display=t.active?"":"none";if(t.active){bs.textContent=fmtClock(sec);ss.textContent=t.paused?"Paused on your phone":"Running on your phone"}
      var as=p.querySelector("#vok-clock-alarm"),ab=p.querySelector("#vok-clock-alarm-big"),ast=p.querySelector("#vok-clock-alarm-status"),stop=p.querySelector("#vok-clock-stop");
      as.style.display=a.active?"":"none";if(a.active){ab.textContent=a.ringing?"Ringing":fmtAlarm(a.nextAt);ast.textContent=a.ringing?"Alarm is ringing on your phone":humanLeft(a.nextAt-Date.now());stop.style.display=a.ringing?"":"none"}
      if(!t.active&&!a.active)clockClose()};
    var toggleClockPanel=function(){if(document.getElementById("vok-clock-panel"))clockClose();else{buildClockPanel();clockPill()}};
    var clockPill=function(){
      if(!/\/index\.html$/.test(location.pathname)||!document.body)return;
      var t=window.__vokTimerState||{active:false},a=window.__vokAlarmState||{active:false},parts=[];
      if(t.active){var sec=t.paused?t.remainingMs:(t.endsAt?t.endsAt-Date.now():t.remainingMs);parts.push((t.paused?"⏸ ":"⏱ ")+fmtClock(sec))}
      if(a.active)parts.push(a.ringing?"⏰ Ringing":("⏰ "+fmtAlarm(a.nextAt)));
      var p=document.getElementById("vok-clock-pill");
      if(!parts.length){if(p)p.remove();if(document.getElementById("vok-clock-panel"))clockClose();return}
      if(!p){p=document.createElement("div");p.id="vok-clock-pill";p.onclick=toggleClockPanel;document.body.appendChild(p)}
      p.textContent=parts.join(" · ");p.title="Phone clock: timer and next alarm";p.style.cssText=a.ringing?clockRingStyle:clockPillStyle;
      if(document.getElementById("vok-clock-panel"))updateClockPanel(t,a)};
    window.__vokTimer=function(s){window.__vokTimerState=s;clockPill()};
    window.__vokAlarm=function(s){window.__vokAlarmState=s;clockPill()};
    window.__vokTimerState={active:false};window.__vokAlarmState={active:false};
    /* Settings > Version info: an "English patch" section above vivo's own Check for updates button. */
    var settings=function(){var c=document.getElementById("copy-btn");if(!c||!c.parentElement||!c.parentElement.parentElement)return;
      var root=c.parentElement.parentElement.parentElement;if(!root||root.children.length<2)return;var bottom=root.children[1].firstElementChild||root.children[1];
      var i=window.__vokInfo||{},box=document.getElementById("vok-settings");
      if(!box){box=document.createElement("div");box.id="vok-settings";
        box.style.cssText="margin:0 auto 18px;max-width:440px;padding:12px 16px;border-radius:10px;border:1px solid rgba(127,127,127,.25);background:rgba(127,127,127,.08);font:12px/1.5 -apple-system,BlinkMacSystemFont,sans-serif;text-align:left;";
        var h=document.createElement("div");h.id="vok-settings-title";h.style.cssText="font-weight:600;font-size:13px;margin-bottom:4px";box.appendChild(h);
        var d=document.createElement("div");d.id="vok-settings-detail";d.style.cssText="opacity:.8";box.appendChild(d);
        var row=document.createElement("div");row.style.cssText="display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap";
        var b=document.createElement("button");b.id="vok-settings-check";b.textContent="Check for patch updates";
        b.style.cssText="font:inherit;font-size:12px;color:inherit;background:rgba(127,127,127,.2);border:0;border-radius:7px;padding:5px 12px;cursor:pointer";
        b.onclick=function(){b.disabled=true;b.style.opacity=".6";window.__vokPill("Checking for updates…","busy");console.log("__VOK_CHECK_UPDATES__")};
        var a=document.createElement("a");a.textContent="GitHub page ↗";a.href="#";a.style.cssText="color:#3a7afe;text-decoration:none;cursor:pointer";
        a.onclick=function(ev){ev.preventDefault();console.log("__VOK_OPEN_GITHUB__")};
        row.appendChild(b);row.appendChild(a);box.appendChild(row);
        var s=document.createElement("div");s.id="vok-settings-status";s.style.cssText="margin-top:6px;min-height:18px";box.appendChild(s);
        var n=document.createElement("div");n.style.cssText="margin-top:4px;font-size:11px;opacity:.6";n.textContent="Unofficial patch, made entirely by Claude (AI). Not affiliated with vivo.";box.appendChild(n);
        bottom.insertBefore(box,bottom.firstChild)}
      var title="English patch"+(i.patch?" v"+i.patch:"")+(i.mode==="full"?" · full English":i.mode==="basic"?" · basic mode":"");
      var det=(i.mode==="basic"?"This vivo Office Kit version has no full translation yet, so parts of the app stay in Chinese. ":"")+
        (i.full_versions&&i.full_versions.length?"Full translations available for vivo Office Kit "+i.full_versions.join(", ")+".":"")+
        (i.latest&&i.patch&&i.latest!==i.patch?" Latest patch: v"+i.latest+".":"")+
        (i.watcher?" Reapplied automatically after vivo updates.":" Automatic re-patching is off.");
      var T=document.getElementById("vok-settings-title"),D=document.getElementById("vok-settings-detail");
      if(T.textContent!==title)T.textContent=title;if(D.textContent!==det.trim())D.textContent=det.trim()};
    /* "Phone audio": a compact speaker button in the phone card, next to "Transfer history" and "Handoff
       connectivity". It is a copy of vivo's own button (same classes and the card's scoped-style attribute), so vivo's
       stylesheet styles it like the others. Off: click to play the phone's sound on this PC over Bluetooth, without
       mirroring the screen. On (green): click for a panel with a volume slider for the phone's sound and Turn off.
       Clicks go to the main process as console messages; it answers through window.__vokAudio(state). */
    var audioPill=function(){try{var rows=document.querySelectorAll(".buttom-btns-left");
      var a=window.__vokAudioState||{state:"off"},send=function(c){console.log("__VOK_AUDIO__"+c)};
      var key=JSON.stringify({s:a.state,n:a.name,e:a.error,d:a.devices,v:a.via,u:a.dup});
      for(var r=0;r<rows.length;r++){var row=rows[r],b=row.querySelector(".vok-audio-btn");
        if(!b){var ref=row.querySelector(".buttom-btn"),refText=ref&&ref.querySelector(".buttom-btn-text");if(!ref||!refText)continue;
          var scoped=[].slice.call(ref.attributes).filter(function(x){return x.name.indexOf("data-v-")===0});
          b=ref.cloneNode(false);b.classList.add("vok-audio-btn");b.removeAttribute("id");b.style.cssText+=";flex:none;width:28px;min-width:28px;padding:0";
          var ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");scoped.forEach(function(x){svg.setAttribute(x.name,x.value)});
          svg.setAttribute("class","svg-icon");svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("fill","none");svg.setAttribute("stroke","currentColor");
          svg.setAttribute("stroke-width","1.8");svg.setAttribute("stroke-linecap","round");svg.setAttribute("stroke-linejoin","round");svg.style.cssText="display:block;width:16px;height:16px;min-width:16px";
          ["M4 9.5h3.5L12 5.5v13l-4.5-4H4z","M15.5 9a4 4 0 0 1 0 6","M18 6.5a7.5 7.5 0 0 1 0 11"].forEach(function(d){var pth=document.createElementNS(ns,"path");pth.setAttribute("d",d);svg.appendChild(pth)});
          svg.classList.add("vok-spk");b.appendChild(svg);
          if(!document.getElementById("vok-audio-style")){var st=document.createElement("style");st.id="vok-audio-style";st.textContent="@keyframes vokspin{to{transform:rotate(360deg)}}.vok-spin{animation:vokspin .8s linear infinite}";document.head.appendChild(st)}
          var sp=document.createElementNS(ns,"svg");sp.setAttribute("viewBox","0 0 24 24");sp.setAttribute("class","vok-spin");sp.style.cssText="display:none;width:16px;height:16px;min-width:16px";
          var sc=document.createElementNS(ns,"circle");sc.setAttribute("cx","12");sc.setAttribute("cy","12");sc.setAttribute("r","8.5");sc.setAttribute("fill","none");sc.setAttribute("stroke","currentColor");sc.setAttribute("stroke-width","2.2");
          sc.setAttribute("stroke-linecap","round");sc.setAttribute("stroke-dasharray","40 14");sp.appendChild(sc);b.appendChild(sp);
          var t0=refText.cloneNode(false);t0.style.display="none";t0.textContent="Phone audio";b.appendChild(t0);
          b.onclick=function(ev){ev.stopPropagation();var s=(window.__vokAudioState||{}).state;if(s==="searching"||s==="connecting")return;
            if(s==="on"){if(document.querySelector(".vok-audio-panel"))return closePanel();return openPanel(this)}send("toggle")};
          row.appendChild(b)}
        var on=a.state==="on",busy=a.state==="searching"||a.state==="connecting"||a.state==="downloading";
        var pct=typeof a.volume==="number"&&a.volume>=0?Math.round(a.volume*100):null;
        var via=a.via==="wifi"?" over Wi-Fi":" over Bluetooth";b.title=a.state==="searching"?"Phone audio: looking for your phone…":a.state==="downloading"?"Phone audio: setting up Wi-Fi audio (one-time download)…":a.state==="connecting"?"Phone audio: connecting to "+a.name+via+"…":on?"Phone audio is on: "+a.name+" plays through this "+(a.platform==="darwin"?"Mac":"PC")+via+(pct!==null?" at "+pct+"%":"")+". Click for volume and settings.":a.state==="error"?"Phone audio: "+a.error+" Click to try again.":"Phone audio: play your phone's sound through this "+(a.platform==="darwin"?"Mac":"PC")+via+", without mirroring the screen";
        if(b.getAttribute("data-k")===key)continue;b.setAttribute("data-k",key);
        var col=on?"#1a8f3c":a.state==="error"?"#c0392b":"";var spk=b.querySelector(".vok-spk"),spin=b.querySelector(".vok-spin");
        spk.style.color=col;spk.style.display=busy?"none":"block";if(spin)spin.style.display=busy?"block":"none";b.style.opacity="";
        b.style.borderColor=on?"rgba(26,143,60,.45)":"";b.style.cursor=busy?"default":"";
        if(!on)closePanel();
        var old=document.querySelector(".vok-audio-menu");if(old)old.parentNode.removeChild(old);
        if(a.state==="choose"&&a.devices){var m=floating(b,"vok-audio-menu");m.style.padding="6px 0";
          var item=function(label,fn,dim){var d=document.createElement("div");d.textContent=label;d.style.cssText="padding:6px 14px;cursor:pointer;white-space:nowrap"+(dim?";opacity:.6":"");d.onmouseenter=function(){d.style.background="rgba(127,127,127,.12)"};d.onmouseleave=function(){d.style.background=""};d.onclick=function(ev){ev.stopPropagation();fn()};m.appendChild(d)};
          var head=document.createElement("div");head.textContent="Play audio from:";head.style.cssText="padding:4px 14px 6px;opacity:.6";m.appendChild(head);
          a.devices.forEach(function(dv,i){item(dv.name,function(){send("pick:"+i)})});item("Cancel",function(){send("stop")},!0)}}
      var op=document.querySelector(".vok-audio-panel"),ob=document.querySelector(".vok-audio-btn");if(op&&ob&&op.getAttribute("data-theme-bg")!==theme(ob).bg){closePanel();openPanel(ob)}
      var vs=document.querySelector(".vok-audio-panel input[type=range]");
      if(vs&&!vs.__drag&&typeof a.volume==="number"&&a.volume>=0){vs.value=Math.round(a.volume*100);vs.oninput&&vs.__label&&(vs.__label.textContent=vs.value+"%")}}catch(e){}};
    /* A small panel anchored under the button (fixed position, so the card's layout is untouched). */
    /* Colors come from vivo's own card (first ancestor with a background) and button text, so the panel follows
       light and dark mode. */
    var theme=function(btn){var bg="",fg="",el=btn.parentElement;while(el&&el!==document.documentElement){var s=getComputedStyle(el).backgroundColor;
        if(s&&(/^rgb\(/.test(s)||/,\s*1\)$/.test(s))){bg=s;break}el=el.parentElement}
      var t=btn.querySelector(".buttom-btn-text")||btn;fg=getComputedStyle(t).color||"";
      var n=(bg.match(/[\d.]+/g)||[255,255,255]).map(Number),dark=(0.299*n[0]+0.587*n[1]+0.114*n[2])<128;
      return{bg:bg||(dark?"#2b2b2e":"#fff"),fg:fg||(dark?"#eee":"#222"),dark:dark}};
    var floating=function(btn,cls){var q=btn.getBoundingClientRect(),m=document.createElement("div"),th=theme(btn);m.className=cls;m.setAttribute("data-theme-bg",th.bg);
      m.style.cssText="position:fixed;top:"+Math.round(q.bottom+6)+"px;left:"+Math.round(Math.max(8,q.right-220))+"px;width:220px;box-sizing:border-box;z-index:3000;border-radius:10px;"+
        "background:"+th.bg+";color:"+th.fg+";box-shadow:0 6px 24px rgba(0,0,0,"+(th.dark?".5":".18")+");border:1px solid "+(th.dark?"rgba(255,255,255,.12)":"rgba(127,127,127,.18)")+";"+
        "font:12px/1.4 \"Segoe UI\",sans-serif;text-align:left";m.onclick=function(ev){ev.stopPropagation()};document.body.appendChild(m);return m};
    var closePanel=function(){clearInterval(window.__vokThemeT);var p=document.querySelector(".vok-audio-panel");if(p)p.parentNode.removeChild(p);document.removeEventListener("mousedown",outside,true)};
    var outside=function(ev){var p=document.querySelector(".vok-audio-panel");if(p&&!p.contains(ev.target)&&!(ev.target.closest&&ev.target.closest(".vok-audio-btn")))closePanel()};
    var openPanel=function(btn){closePanel();var a=window.__vokAudioState||{},send=function(c){console.log("__VOK_AUDIO__"+c)};
      var p=floating(btn,"vok-audio-panel");p.style.padding="12px 14px";
      var h=document.createElement("div");h.textContent=(a.name||"Phone")+" audio";h.style.cssText="font-weight:600;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";p.appendChild(h);
      var mac=a.platform==="darwin";var row=document.createElement("div");row.style.cssText=mac?"display:none":"display:flex;align-items:center;gap:8px";
      var lo=document.createElementNS("http://www.w3.org/2000/svg","svg");lo.setAttribute("viewBox","0 0 24 24");lo.setAttribute("fill","none");lo.setAttribute("stroke","currentColor");lo.setAttribute("stroke-width","1.8");lo.setAttribute("stroke-linejoin","round");lo.style.cssText="width:14px;height:14px;flex:none;opacity:.7";
      var lp=document.createElementNS("http://www.w3.org/2000/svg","path");lp.setAttribute("d","M4 9.5h3.5L12 5.5v13l-4.5-4H4z");lo.appendChild(lp);row.appendChild(lo);
      var s=document.createElement("input");s.type="range";s.min="0";s.max="100";s.step="1";s.style.cssText="flex:1;min-width:0;accent-color:#3a7afe;cursor:pointer";
      s.value=typeof a.volume==="number"&&a.volume>=0?Math.round(a.volume*100):100;
      var lab=document.createElement("span");lab.style.cssText="width:34px;text-align:right;font-variant-numeric:tabular-nums;opacity:.8";lab.textContent=s.value+"%";s.__label=lab;
      var last=0,pendingV=null,flush=function(){if(pendingV!==null){send("vol:"+(pendingV/100));pendingV=null;last=Date.now()}};
      s.oninput=function(){lab.textContent=s.value+"%";pendingV=+s.value;if(Date.now()-last>60)flush();else setTimeout(flush,70)};
      s.onpointerdown=function(){s.__drag=true};s.onpointerup=s.onchange=function(){s.__drag=false;flush()};
      row.appendChild(s);row.appendChild(lab);p.appendChild(row);
      var note=document.createElement("div");note.textContent=mac?"Playing over Wi-Fi. Use your Mac's volume to change loudness.":"Controls only your phone's sound on this PC.";note.style.cssText="margin-top:6px;font-size:11px;opacity:.55";p.appendChild(note);
      /* Sound via: Bluetooth or Wi-Fi (lossless). Changing it reconnects. */
      var lab2=document.createElement("div");lab2.textContent="Sound via";if(mac)lab2.style.display="none";lab2.style.cssText="margin-top:12px;margin-bottom:6px;font-size:11px;opacity:.7";p.appendChild(lab2);
      var seg=document.createElement("div");seg.style.cssText="display:flex;border:1px solid rgba(127,127,127,.3);border-radius:7px;overflow:hidden";
      [["bt","Bluetooth"],["wifi","Wi-Fi (lossless)"]].forEach(function(o){var d=document.createElement("div");d.textContent=o[1];var sel=(a.via||"bt")===o[0];
        d.style.cssText="flex:1;text-align:center;padding:4px 6px;cursor:"+(sel?"default":"pointer")+";font-size:11.5px;"+(sel?"background:#3a7afe;color:#fff":"");
        d.onclick=function(){if(!sel){closePanel();send("via:"+o[0])}};seg.appendChild(d)});if(!mac)p.appendChild(seg);
      if(a.via==="wifi"){var dl=document.createElement("label");dl.style.cssText="display:flex;align-items:center;gap:6px;margin-top:8px;font-size:11.5px;cursor:pointer";
        var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!a.dup;cb.onchange=function(){closePanel();send("dup:"+(cb.checked?1:0))};
        dl.appendChild(cb);dl.appendChild(document.createTextNode("Also play on the phone"));p.appendChild(dl);
        var cr=document.createElement("div");cr.style.cssText="margin-top:6px;font-size:10.5px;opacity:.55;line-height:1.35";cr.appendChild(document.createTextNode("Wi-Fi audio uses "));
        var ca=document.createElement("a");ca.textContent="scrcpy by Genymobile";ca.href="#";ca.style.cssText="color:#3a7afe;text-decoration:none";ca.onclick=function(ev){ev.preventDefault();send("credits")};
        cr.appendChild(ca);cr.appendChild(document.createTextNode(" (Apache 2.0)."));p.appendChild(cr)}
      var off=document.createElement("div");off.textContent="Turn off phone audio";off.style.cssText="margin-top:10px;padding-top:8px;border-top:1px solid rgba(127,127,127,.18);color:#c0392b;cursor:pointer";
      off.onclick=function(){closePanel();send("toggle")};p.appendChild(off);
      document.addEventListener("mousedown",outside,true);
      /* Follow vivo's own light/dark switch while the panel is open. */
      clearInterval(window.__vokThemeT);window.__vokThemeT=setInterval(function(){var op=document.querySelector(".vok-audio-panel");if(!op||!document.body.contains(btn))return closePanel();if(op.getAttribute("data-theme-bg")!==theme(btn).bg){closePanel();openPanel(btn)}},800)};
    window.__vokAudio=function(s){window.__vokAudioState=s;audioPill()};
    try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){var b=document.querySelector(".vok-audio-btn");
      if(b&&document.querySelector(".vok-audio-panel")){closePanel();setTimeout(function(){openPanel(b)},50)}})}catch(e){}
    var render=function(){pending=false;pill();fmGuard();fmSidebar();settings();audioPill();var i=window.__vokInfo;if(!i||!i.full_versions)return;
      var eds=document.querySelectorAll(".edition");
      for(var k=0;k<eds.length;k++){var ed=eds[k],m=(ed.textContent||"").match(/\d+(?:\.\d+){1,3}/);if(!m||!ed.parentNode)continue;var ver=m[0];
        var box=ed.parentNode,line=box.querySelector(".vok-en-status");
        if(!line){line=document.createElement("div");line.className="vok-en-status";line.style.cssText="margin-top:8px;font-size:12px;line-height:1.45;white-space:normal;";box.appendChild(line)}
        var ok=i.full_versions.indexOf(ver)>=0,txt;
        if(ok)txt="✓ English translation ready for "+ver+(i.watcher?". The English patch will be reapplied after you update.":". After updating, run the English patch installer again.");
        else txt="⚠ No English translation for "+ver+" yet. If you update now, parts of the app will be in Chinese until one is published"+(i.watcher?" (you will get a popup when it is).":".");
        if(line.textContent!==txt){line.textContent=txt;line.style.color=ok?"#1a8f3c":"#c0392b"}}};
    window.__vokRender=render;
    new MutationObserver(function(){if(!pending){pending=true;setTimeout(render,250)}}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
    try{window.addEventListener("hashchange",function(){setTimeout(function(){try{window.__vokRender()}catch(e){}},80)})}catch(e){}
  }
  var p=document.getElementById("vok-patch-pill");if(p){p.removeAttribute("data-min")}
  window.__vokRender();
};
/* Google Photos replaces the visible Albums UI (see also openGooglePhotos below). */
var GPAGE=function(){
  try{
    if(!/\/index\.html$/.test(location.pathname))return;
    if(window.__vokGPInit){try{window.__vokGPRender()}catch(e){}return}
    window.__vokGPInit=true;
    var OPEN="__VOK_GOOGLE_PHOTOS__";
    var NAV_ID="vok-gphotos-nav",CARD_ID="vok-gphotos-home",STYLE_ID="vok-gphotos-style";
    var ICLOUD_NAV_ID="vok-icloud-main-nav",ICLOUD_CARD_ID="vok-icloud-home",ICLOUD_WRAP_ID="vok-icloud-card-wrap";
    var PIN='<svg class="vok-gp-mark" viewBox="0 0 24 24" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="vok-gp-paint" x1="1" y1="1" x2="23" y2="23" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#EA4335"/><stop offset=".34" stop-color="#FBBC05"/><stop offset=".67" stop-color="#34A853"/><stop offset="1" stop-color="#4285F4"/></linearGradient></defs><path fill="url(#vok-gp-paint)" d="M12.678 16.672c0 2.175.002 4.565-.001 6.494-.001.576-.244.814-.817.833-7.045.078-8.927-7.871-4.468-11.334-1.95.016-4.019.007-5.986.007-1.351 0-1.414-.01-1.405-1.351.258-6.583 7.946-8.275 11.323-3.936L11.308.928c-.001-.695.212-.906.906-.925 6.409-.187 9.16 7.308 4.426 11.326l6.131.002c1.097 0 1.241.105 1.228 1.217-.223 6.723-7.802 8.376-11.321 4.124zm.002-15.284l-.003 9.972c6.56-.465 6.598-9.532.003-9.972zm-1.36 21.224l-.001-9.97c-6.927.598-6.29 9.726.002 9.97zM1.4 11.315l9.95.008c-.527-6.829-9.762-6.367-9.95-.008zm11.238 1.365c.682 6.875 9.67 6.284 9.977.01z"/></svg>';
    var ICLOUD_PIN='<svg class="vok-gp-mark vok-icloud-mark" viewBox="0 0 24 24" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="vok-icloud-paint" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#57B8FF"/><stop offset="1" stop-color="#0A66FF"/></linearGradient></defs><path fill="url(#vok-icloud-paint)" d="M7.1 18.7h9.7a4.3 4.3 0 0 0 .6-8.56 6.2 6.2 0 0 0-11.8 1.6 3.7 3.7 0 0 0 1.5 6.96z"/><rect x="8.2" y="9.7" width="8.1" height="6.5" rx="1.4" fill="#fff" opacity=".95"/><circle cx="10.4" cy="11.9" r="1" fill="#5AB8FF"/><path fill="#5AB8FF" d="M8.6 15.1l2.2-2.4 1.6 1.6 1-1 1.9 1.8z"/></svg>';
    var CSS=[
      "html.vok-gp-redirect #app{visibility:hidden!important}",
      "#homeAlbum{display:none!important}",
      ".left-sidebar .menu-item.vok-gp-nav{cursor:pointer;position:relative;width:118px!important}",
      ".left-sidebar .menu-item.vok-gp-nav .icon.vok-gp-nav-icon{width:26px!important;height:26px!important;display:flex!important;align-items:center!important;justify-content:center!important;background:transparent!important;background-image:none!important;border-radius:7px}",
      ".left-sidebar .menu-item.vok-gp-nav .icon.vok-gp-nav-icon svg{width:23px;height:23px;display:block}",
      ".left-sidebar .menu-item.vok-gp-nav:hover .name,.left-sidebar .menu-item.vok-gp-nav:focus-visible .name{color:#1a73e8!important}",
      ".left-sidebar .menu-item.vok-gp-nav .name{font-size:12px!important;width:auto!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important;white-space:nowrap!important;letter-spacing:-.05px}",
      ".left-sidebar .menu-item.vok-gp-nav:focus-visible{outline:2px solid #1a73e8;outline-offset:3px;border-radius:7px}",
      "#vok-gphotos-home{box-sizing:border-box;width:100%;height:100%;min-height:200px;padding:22px 24px 18px;border-radius:16px;background:linear-gradient(152deg,#ffffff 0%,#f7faff 55%,#edf4ff 100%);color:#202124;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;display:flex;flex-direction:column;position:relative;overflow:hidden;cursor:pointer;border:1px solid rgba(66,133,244,.12);transition:box-shadow .2s ease,transform .2s ease;-webkit-user-select:none;user-select:none;text-align:left}",
      "#vok-gphotos-home:hover{box-shadow:0 10px 28px rgba(60,64,67,.14);transform:translateY(-1px)}",
      "#vok-gphotos-home:focus-visible{outline:3px solid rgba(26,115,232,.45);outline-offset:2px}",
      "#vok-gphotos-home:active{transform:translateY(0)}",
      ".vok-gp-orb{position:absolute;border-radius:50%;pointer-events:none}",
      ".vok-gp-orb-a{width:230px;height:230px;right:-85px;top:55px;background:radial-gradient(circle at 35% 35%,rgba(234,67,53,.17),rgba(251,188,5,.12) 45%,rgba(52,168,83,.05) 65%,transparent 72%)}",
      ".vok-gp-orb-b{width:240px;height:240px;left:-100px;bottom:-100px;background:radial-gradient(circle at 55% 45%,rgba(66,133,244,.2),rgba(66,133,244,.03) 68%,transparent 72%)}",
      ".vok-gp-home-head{display:flex;align-items:center;gap:10px;position:relative;z-index:1}",
      ".vok-gp-home-mark{width:30px;height:30px;display:flex;align-items:center;justify-content:center;flex:none}",
      ".vok-gp-home-mark .vok-gp-mark{width:29px;height:29px;display:block}",
      ".vok-gp-home-name{font-size:19px;font-weight:600;letter-spacing:-.2px;color:#202124;white-space:nowrap}",
      ".vok-gp-home-tag{margin-left:auto;font-size:11px;color:#5f6368;display:flex;align-items:center;gap:4px;white-space:nowrap}",
      ".vok-gp-home-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:8px 14px 0;position:relative;z-index:1;min-height:0}",
      ".vok-gp-home-hero{width:108px;height:108px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 38% 30%,#ffffff 0%,#f2f7ff 55%,#e5efff 100%);box-shadow:0 10px 26px rgba(26,115,232,.12),inset 0 0 0 1px rgba(255,255,255,.9);margin-bottom:18px;flex:none}",
      ".vok-gp-home-hero .vok-gp-mark{width:66px;height:66px;display:block;filter:drop-shadow(0 3px 5px rgba(60,64,67,.12))}",
      ".vok-gp-home-title{font-size:24px;line-height:1.22;font-weight:500;letter-spacing:-.55px;margin:0 0 8px;color:#202124;max-width:360px}",
      ".vok-gp-home-copy{font-size:13px;line-height:1.55;color:#5f6368;max-width:330px;margin:0}",
      ".vok-gp-home-cta{margin-top:18px;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:#1a73e8;color:#ffffff!important;border-radius:24px;padding:10px 21px;font-size:14px;font-weight:500;line-height:20px;box-shadow:0 2px 6px rgba(26,115,232,.27);transition:background .15s ease,box-shadow .15s ease}",
      "#vok-gphotos-home:hover .vok-gp-home-cta{background:#1765cc;box-shadow:0 4px 10px rgba(26,115,232,.3)}",
      ".vok-gp-home-arrow{display:inline-block;font-size:17px;line-height:1;transform:translateY(-.5px)}",
      ".vok-gp-home-foot{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:7px;color:#80868b;font-size:11.5px;line-height:1.4;padding-top:8px;white-space:nowrap}",
      ".vok-gp-dot{width:4px;height:4px;border-radius:50%;background:#a8b1bb;display:inline-block;flex:none}",
      "@keyframes vok-gp-spin{to{transform:rotate(360deg)}}",
      "@keyframes vok-gp-shimmer{0%{background-position:-800px 0}100%{background-position:800px 0}}",
      "@keyframes vok-gp-fade{from{opacity:0}to{opacity:1}}",
      "@keyframes vok-gp-slide{from{transform:translateX(-15%)}to{transform:translateX(165%)}}",
      "@keyframes vok-gp-toast-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}",
      "#vok-gphotos-loading{position:fixed;top:0;right:0;bottom:0;z-index:99998;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,#f8fafd 0%,#f0f4fa 100%);color:#202124;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;animation:vok-gp-fade .18s ease;text-align:left}",
      ".vok-gp-load-head{height:68px;flex:none;display:flex;align-items:center;gap:9px;padding:0 26px;box-sizing:border-box}",
      ".vok-gp-load-head .vok-gp-mark{width:29px;height:29px;flex:none}",
      ".vok-gp-load-brand{font-size:20px;font-weight:500;letter-spacing:-.4px;color:#5f6368;white-space:nowrap}",
      ".vok-gp-load-search{height:46px;max-width:720px;flex:1;margin-left:34px;border-radius:24px;background:linear-gradient(90deg,#e9eef6 25%,#f5f8fd 42%,#e9eef6 60%);background-size:960px 100%;animation:vok-gp-shimmer 1.8s linear infinite}",
      ".vok-gp-load-main{flex:1;display:flex;min-height:0;padding:0 26px 22px;gap:28px}",
      ".vok-gp-load-nav{width:228px;flex:none;padding-top:18px}",
      ".vok-gp-load-pill{height:42px;border-radius:24px;margin-bottom:14px;background:linear-gradient(90deg,#e4eaf3 25%,#f4f7fc 42%,#e4eaf3 60%);background-size:720px 100%;animation:vok-gp-shimmer 1.9s linear infinite}",
      ".vok-gp-load-pill.short{width:70%}",
      ".vok-gp-load-content{flex:1;min-width:0;border-radius:24px;background:rgba(255,255,255,.68);padding:24px;box-shadow:0 1px 2px rgba(60,64,67,.04)}",
      ".vok-gp-load-row{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-bottom:20px}",
      ".vok-gp-load-hero{height:190px;border-radius:18px;background:linear-gradient(110deg,#e2e8f2 25%,#f3f6fc 42%,#e2e8f2 60%);background-size:960px 100%;animation:vok-gp-shimmer 1.9s linear infinite}",
      ".vok-gp-load-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}",
      ".vok-gp-load-tile{aspect-ratio:1/1;border-radius:4px;background:linear-gradient(110deg,#e5eaf3 25%,#f5f8fd 43%,#e5eaf3 61%);background-size:720px 100%;animation:vok-gp-shimmer 2.1s linear infinite}",
      ".vok-gp-load-status{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;padding:28px 38px 26px;border-radius:28px;background:rgba(255,255,255,.93);box-shadow:0 12px 40px rgba(60,64,67,.16),0 0 0 1px rgba(255,255,255,.8);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);min-width:260px;text-align:center}",
      ".vok-gp-load-spin{width:64px;height:64px;margin-bottom:16px;animation:vok-gp-spin 1.15s linear infinite;filter:drop-shadow(0 4px 8px rgba(66,133,244,.18))}",
      ".vok-gp-load-spin .vok-gp-mark{width:64px;height:64px;display:block}",
      ".vok-gp-load-title{font-size:18px;font-weight:600;letter-spacing:-.2px;margin-bottom:5px}",
      ".vok-gp-load-sub{font-size:13px;color:#5f6368;line-height:1.5}",
      ".vok-gp-load-bar{width:160px;height:4px;border-radius:4px;background:#e5edf9;overflow:hidden;margin-top:16px}",
      ".vok-gp-load-bar i{display:block;height:100%;width:42%;border-radius:4px;background:linear-gradient(90deg,#4285f4,#34a853,#fbbc05,#ea4335);animation:vok-gp-slide 1.35s ease-in-out infinite alternate}",
      "#vok-gphotos-toast{position:fixed;right:28px;bottom:26px;z-index:100005;padding:11px 18px;border-radius:24px;background:#202124;color:#fff;font:500 13px/1.4 -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;box-shadow:0 6px 20px rgba(32,33,36,.28);animation:vok-gp-toast-in .2s ease;max-width:420px}"
,
      "#vok-gphotos-remote{position:fixed;top:0;right:0;bottom:0;z-index:2147483002;display:flex;flex-direction:column;overflow:hidden;background:#0f0f0f;color:#e8eaed;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif}",
      "#vok-gphotos-remote .vok-gp-remote-bar{height:42px;flex:none;display:flex;align-items:center;gap:9px;padding:0 14px 0 18px;box-sizing:border-box;background:#ffffff;border-bottom:1px solid #e4e8ee;color:#5f6368}",
      "#vok-gphotos-remote .vok-gp-remote-bar .vok-gp-mark{width:22px;height:22px;flex:none}",
      "#vok-gphotos-remote .vok-gp-remote-title{font-size:14px;font-weight:500;letter-spacing:-.1px;white-space:nowrap}",
      "#vok-gphotos-remote .vok-gp-remote-back{margin-left:auto;border:1px solid #d7dee8;background:#f8fafd;color:#1a73e8;border-radius:18px;padding:6px 13px;font-size:12px;font-weight:500;cursor:pointer}",
      "#vok-gphotos-remote .vok-gp-remote-back:hover{background:#eef4fe}",
      "#vok-gphotos-remote .vok-gp-remote-stage{flex:1;min-height:0;position:relative;background:#111;outline:none}",
      "#vok-gphotos-remote .vok-gp-remote-frame{display:block;width:100%;height:100%;object-fit:fill;background:#0f0f0f;-webkit-user-select:none;user-select:none}",
      "#vok-gphotos-remote .vok-gp-remote-msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(15,15,15,.92);color:#e8eaed;font-size:13px;text-align:center;padding:24px}"
,
      "#vok-gphotos-loading.vok-gp-dark{background:linear-gradient(180deg,#202124 0%,#121316 100%);color:#e8eaed}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-brand{color:#9aa0a6}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-search,#vok-gphotos-loading.vok-gp-dark .vok-gp-load-pill,#vok-gphotos-loading.vok-gp-dark .vok-gp-load-hero,#vok-gphotos-loading.vok-gp-dark .vok-gp-load-tile{background:linear-gradient(90deg,#292a2d 25%,#3b3d42 42%,#292a2d 60%)}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-search,#vok-gphotos-loading.vok-gp-dark .vok-gp-load-hero{background-size:960px 100%}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-pill,#vok-gphotos-loading.vok-gp-dark .vok-gp-load-tile{background-size:720px 100%}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-content{background:rgba(255,255,255,.035);box-shadow:0 1px 2px rgba(0,0,0,.6)}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-status{background:rgba(32,33,36,.96);box-shadow:0 12px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.06);color:#e8eaed}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-title{color:#e8eaed}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-sub{color:#9aa0a6}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-bar{background:#3c4043}",
      "#vok-gphotos-loading.vok-gp-dark .vok-gp-load-bar i{background:linear-gradient(90deg,#8ab4f8,#81c995,#fdd663,#f28b82)}",
      "#vok-gphotos-remote.vok-gp-dark .vok-gp-remote-bar{background:#202124;border-bottom-color:#3c4043;color:#e8eaed}",
      "#vok-gphotos-remote.vok-gp-dark .vok-gp-remote-title{color:#e8eaed}",
      "#vok-gphotos-remote.vok-gp-dark .vok-gp-remote-back{background:#303134;border-color:#5f6368;color:#8ab4f8}",
      "#vok-gphotos-remote.vok-gp-dark .vok-gp-remote-back:hover{background:#3c4043}"
,
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav{width:32px!important;height:32px!important;min-width:0!important;padding:0!important;justify-content:center!important;align-items:center!important}",
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav .name{display:none!important}",
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav .icon.vok-gp-nav-icon{width:32px!important;height:32px!important}",
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav .icon.vok-gp-nav-icon svg{width:27px;height:27px}"
,
      "#vok-gphotos-home.vok-gp-dark{background:linear-gradient(152deg,#202124 0%,#1b1d20 55%,#15171b 100%);color:#e8eaed;border-color:rgba(138,180,248,.16);box-shadow:none}",
      "#vok-gphotos-home.vok-gp-dark:hover{box-shadow:0 10px 28px rgba(0,0,0,.5)}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-name{color:#e8eaed}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-tag{color:#9aa0a6}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-hero{background:radial-gradient(circle at 38% 30%,#303338 0%,#25282d 55%,#1b1d21 100%);box-shadow:0 10px 26px rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.06)}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-title{color:#e8eaed}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-copy{color:#9aa0a6}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-foot{color:#9aa0a6}"
,
      "#vok-icloud-pill{display:none!important}",
      "#vok-icloud-card-wrap{flex:0 0 532px!important;height:532px!important;min-height:532px!important}",
      "#vok-icloud-home{box-sizing:border-box;width:100%;height:100%;min-height:200px;padding:22px 24px 18px;border-radius:16px;background:linear-gradient(152deg,#ffffff 0%,#f5f9ff 55%,#e7f0ff 100%);color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;display:flex;flex-direction:column;position:relative;overflow:hidden;cursor:pointer;border:1px solid rgba(0,122,255,.14);transition:box-shadow .2s ease,transform .2s ease;-webkit-user-select:none;user-select:none;text-align:left}",
      "#vok-icloud-home:hover{box-shadow:0 10px 28px rgba(0,80,180,.14);transform:translateY(-1px)}",
      "#vok-icloud-home:focus-visible{outline:3px solid rgba(0,122,255,.45);outline-offset:2px}",
      "#vok-icloud-home:active{transform:translateY(0)}",
      "#vok-icloud-home .vok-gp-home-cta{background:#007aff;box-shadow:0 2px 6px rgba(0,122,255,.27)}",
      "#vok-icloud-home:hover .vok-gp-home-cta{background:#0066d6;box-shadow:0 4px 10px rgba(0,122,255,.3)}",
      "#vok-icloud-home .vok-gp-orb-a{background:radial-gradient(circle at 35% 35%,rgba(0,122,255,.17),rgba(64,156,255,.12) 45%,rgba(90,200,250,.05) 65%,transparent 72%)}",
      "#vok-icloud-home .vok-gp-orb-b{background:radial-gradient(circle at 55% 45%,rgba(90,200,250,.2),rgba(0,122,255,.03) 68%,transparent 72%)}",
      "#vok-icloud-home .vok-gp-home-hero{background:radial-gradient(circle at 38% 30%,#ffffff 0%,#f4f9ff 55%,#e1efff 100%);box-shadow:0 10px 26px rgba(0,122,255,.14),inset 0 0 0 1px rgba(255,255,255,.9)}",
      "#vok-icloud-home.vok-gp-dark{background:linear-gradient(152deg,#1c1f24 0%,#171b21 55%,#12161d 100%);color:#f5f5f7;border-color:rgba(90,160,255,.18);box-shadow:none}",
      "#vok-icloud-home.vok-gp-dark:hover{box-shadow:0 10px 28px rgba(0,0,0,.5)}",
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-name{color:#f5f5f7}",
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-tag{color:#9aa0a6}",
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-title{color:#f5f5f7}",
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-copy{color:#9aa0a6}",
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-foot{color:#9aa0a6}",
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-hero{background:radial-gradient(circle at 38% 30%,#2b3038 0%,#22272f 55%,#191d24 100%);box-shadow:0 10px 26px rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.06)}"
    ].join("\n");
    try{if(!document.getElementById(STYLE_ID)){var st=document.createElement("style");st.id=STYLE_ID;st.textContent=CSS;(document.head||document.documentElement).appendChild(st)}}catch(e){}
    var isAlbum=function(){return /^#\/album(?:\/|$|\?)/.test(location.hash||"")};
    var LOADING_ID="vok-gphotos-loading",TOAST_ID="vok-gphotos-toast",toastTimer=null;
    var getInset=function(){try{var s=document.querySelector(".left-sidebar");if(s){var r=s.getBoundingClientRect();if(r.width>0&&r.right>0)return Math.ceil(r.right);if(r.width===0&&r.height===0)return 0}}catch(e){}return 149};
    var gpIsDark=function(){
      try{
        if(window.__isDarkMode===true)return true;
        if(window.__isDarkMode===false)return false;
        var cls=((document.documentElement&&document.documentElement.className)||"")+" "+((document.body&&document.body.className)||"");
        if(/(^|\s)(dark|dark_theme|theme-dark|dark-mode)(\s|$)/i.test(cls))return true;
        if(/(^|\s)(light|light_theme|theme-light|light-mode)(\s|$)/i.test(cls))return false;
        var starts=[document.querySelector(".left-sidebar"),document.body,document.documentElement];
        for(var i=0;i<starts.length;i++){
          var el=starts[i];
          while(el&&el!==document.documentElement){
            var c="";try{c=getComputedStyle(el).backgroundColor}catch(e){}
            if(c&&c!=="transparent"&&c!=="rgba(0, 0, 0, 0)"){
              var n=(c.match(/[\d.]+/g)||[]).map(Number);
              if(n.length>=3&&(n.length<4||n[3]>0.5))return (0.299*n[0]+0.587*n[1]+0.114*n[2])<128;
            }
            el=el.parentElement;
          }
        }
        if(window.matchMedia)return window.matchMedia("(prefers-color-scheme: dark)").matches;
      }catch(e){}
      return false;
    };
    var gpDark=gpIsDark();
    var hideLoading=function(){try{var el=document.getElementById(LOADING_ID);if(el&&el.parentNode)el.parentNode.removeChild(el)}catch(e){}};
    var hideToast=function(){try{var el=document.getElementById(TOAST_ID);if(el&&el.parentNode)el.parentNode.removeChild(el)}catch(e){}if(toastTimer){clearTimeout(toastTimer);toastTimer=null}};
    var showToast=function(text){hideToast();try{var el=document.createElement("div");el.id=TOAST_ID;el.setAttribute("role","status");el.textContent=text;document.body.appendChild(el);toastTimer=setTimeout(hideToast,4500)}catch(e){}};
    var showLoading=function(inset){
      try{
        if(document.getElementById(LOADING_ID))return;
        var el=document.createElement("div");el.id=LOADING_ID;el.style.left=(inset||getInset())+"px";el.setAttribute("role","status");el.setAttribute("aria-live","polite");if(gpDark)el.classList.add("vok-gp-dark");
        var nav="",tiles="";
        for(var i=0;i<6;i++)nav+='<div class="vok-gp-load-pill'+(i%3===2?" short":"")+'"></div>';
        for(var j=0;j<28;j++)tiles+='<div class="vok-gp-load-tile"></div>';
        el.innerHTML='<div class="vok-gp-load-head">'+PIN+'<span class="vok-gp-load-brand">Google Photos</span><div class="vok-gp-load-search"></div></div>'+
          '<div class="vok-gp-load-main"><div class="vok-gp-load-nav">'+nav+'</div><div class="vok-gp-load-content"><div class="vok-gp-load-row"><div class="vok-gp-load-hero"></div><div class="vok-gp-load-hero"></div><div class="vok-gp-load-hero"></div></div><div class="vok-gp-load-grid">'+tiles+'</div></div></div>'+
          '<div class="vok-gp-load-status"><div class="vok-gp-load-spin">'+PIN+'</div><div class="vok-gp-load-title">Opening Google Photos</div><div class="vok-gp-load-sub">Connecting to your library…</div><div class="vok-gp-load-bar"><i></i></div></div>';
        document.body.appendChild(el);
      }catch(e){}
    };

    var REMOTE_ID="vok-gphotos-remote";
    var remote=null;
    var remoteReady=function(){return !!(remote&&remote.ws&&remote.ws.readyState===1)};
    var remoteRpc=function(method,params,cb){
      if(!remoteReady())return;
      var r=remote,id=++r.nextId;if(cb)r.pending[id]=cb;
      try{r.ws.send(JSON.stringify({id:id,method:method,params:params||{}}))}catch(e){}
    };
    var remoteSendRaw=function(obj){try{if(remoteReady())remote.ws.send(JSON.stringify(obj))}catch(e){}};
    var remoteSetMetrics=function(force){
      if(!remote||!remote.img)return;
      try{if(remote.el&&remote.el.style.left!==getInset()+"px")remote.el.style.left=getInset()+"px"}catch(e){}
      var r=remote.img.getBoundingClientRect();var w=Math.max(80,Math.floor(r.width)),h=Math.max(80,Math.floor(r.height));
      var dsf=2;
      if(!force&&remote.w===w&&remote.h===h&&remote.dsf===dsf)return;
      remote.w=w;remote.h=h;remote.dsf=dsf;
      remoteRpc("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:dsf,mobile:false});
    };
    var remotePoint=function(ev){
      if(!remote||!remote.img)return null;
      var r=remote.img.getBoundingClientRect();
      var mw=(remote.meta&&remote.meta.deviceWidth)||remote.img.naturalWidth||r.width;
      var mh=(remote.meta&&remote.meta.deviceHeight)||remote.img.naturalHeight||r.height;
      if(!r.width||!r.height)return null;
      return {x:Math.round((ev.clientX-r.left)*mw/r.width),y:Math.round((ev.clientY-r.top)*mh/r.height)};
    };
    var hideRemote=function(){
      var r=remote;if(!r)return;
      remote=null;
      try{
        r.closing=true;
        if(r.ro){try{r.ro.disconnect()}catch(e){}}
        if(r.metricTimer){clearTimeout(r.metricTimer);r.metricTimer=null}
        if(r.ws){try{r.ws.close()}catch(e){}}
        if(r.el&&r.el.parentNode)r.el.parentNode.removeChild(r.el);
      }catch(e){}
    };
    var remoteKey=function(ev){
      if(!remote)return;
      var k=ev.key||"";
      if(k==="Shift"||k==="Control"||k==="Alt"||k==="Meta"||k==="CapsLock")return;
      var mods=(ev.altKey?1:0)|(ev.ctrlKey?2:0)|(ev.metaKey?4:0)|(ev.shiftKey?8:0);
      var mod=ev.metaKey||ev.ctrlKey||ev.altKey;
      var specials={Enter:[13,"Enter"],Backspace:[8,"Backspace"],Tab:[9,"Tab"],Escape:[27,"Escape"],ArrowUp:[38,"ArrowUp"],ArrowDown:[40,"ArrowDown"],ArrowLeft:[37,"ArrowLeft"],ArrowRight:[39,"ArrowRight"],Home:[36,"Home"],End:[35,"End"],PageUp:[33,"PageUp"],PageDown:[34,"PageDown"],Delete:[46,"Delete"],Insert:[45,"Insert"]};
      if(specials[k]){
        ev.preventDefault();
        var sp=specials[k],type=(k==="Enter")?"keyDown":"rawKeyDown";
        var p={type:type,key:k,code:ev.code||k,windowsVirtualKeyCode:sp[0],nativeVirtualKeyCode:sp[0],modifiers:mods};
        if(k==="Enter")p.text="\r";
        remoteRpc("Input.dispatchKeyEvent",p);
        remoteRpc("Input.dispatchKeyEvent",{type:"keyUp",key:k,code:ev.code||k,windowsVirtualKeyCode:sp[0],nativeVirtualKeyCode:sp[0],modifiers:mods});
        return;
      }
      if(!mod&&k.length===1){
        ev.preventDefault();
        remoteRpc("Input.insertText",{text:k});
        return;
      }
      if(mod&&k.length===1){
        if(ev.metaKey||ev.ctrlKey){
          var lk=k.toLowerCase();
          if(lk==="w"||lk==="q"||lk==="n"||lk==="t"||lk==="l"){ev.preventDefault();return}
        }
        ev.preventDefault();
        var code=ev.code||("Key"+k.toUpperCase());
        remoteRpc("Input.dispatchKeyEvent",{type:"rawKeyDown",key:k,code:code,windowsVirtualKeyCode:ev.keyCode||0,nativeVirtualKeyCode:ev.keyCode||0,modifiers:mods});
        remoteRpc("Input.dispatchKeyEvent",{type:"keyUp",key:k,code:code,windowsVirtualKeyCode:ev.keyCode||0,nativeVirtualKeyCode:ev.keyCode||0,modifiers:mods});
      }
    };
    var gpSyncInset=function(){
      var left=getInset()+"px";
      var l=document.getElementById(LOADING_ID);if(l&&l.style.left!==left)l.style.left=left;
      if(remote&&remote.el&&remote.el.style.left!==left){remote.el.style.left=left;remoteSetMetrics(true)}
    };
    var gpSendTheme=function(){
      if(remoteReady())remoteRpc("Emulation.setEmulatedMedia",{features:[{name:"prefers-color-scheme",value:gpDark?"dark":"light"}]});
    };
    var gpSyncTheme=function(){
      var d=gpIsDark();if(d===gpDark)return;
      gpDark=d;
      var l=document.getElementById(LOADING_ID);if(l){if(d)l.classList.add("vok-gp-dark");else l.classList.remove("vok-gp-dark")}
      var c=document.getElementById(CARD_ID);if(c){if(d)c.classList.add("vok-gp-dark");else c.classList.remove("vok-gp-dark")}
      var ic=document.getElementById(ICLOUD_CARD_ID);if(ic){if(d)ic.classList.add("vok-gp-dark");else ic.classList.remove("vok-gp-dark")}
      if(remote){if(d)remote.el.classList.add("vok-gp-dark");else remote.el.classList.remove("vok-gp-dark");gpSendTheme()}
    };
    var showRemote=function(wsUrl,targetId){
      hideRemote();hideLoading();hideToast();
      var el=document.createElement("div");el.id=REMOTE_ID;el.style.left=getInset()+"px";if(gpDark)el.classList.add("vok-gp-dark");
      el.innerHTML='<div class="vok-gp-remote-bar">'+PIN+'<span class="vok-gp-remote-title">Google Photos</span><button type="button" class="vok-gp-remote-back">Back to OfficeKit</button></div>'+
        '<div class="vok-gp-remote-stage" tabindex="0"><img class="vok-gp-remote-frame" alt="Google Photos" draggable="false"><div class="vok-gp-remote-msg">Connecting to Google Photos…</div></div>';
      document.body.appendChild(el);
      var stage=el.querySelector(".vok-gp-remote-stage"),img=el.querySelector(".vok-gp-remote-frame"),msg=el.querySelector(".vok-gp-remote-msg"),back=el.querySelector(".vok-gp-remote-back");
      var r=remote={el:el,img:img,stage:stage,msg:msg,ws:null,nextId:0,pending:{},meta:null,w:0,h:0,dsf:0,closing:false,ro:null,metricTimer:null};
      var ws;
      try{ws=new WebSocket(wsUrl)}catch(e){hideRemote();showToast("Could not open the in-app Google Photos view.");return}
      r.ws=ws;
      var finish=function(text){try{hideRemote();if(text)showToast(text)}catch(e){}};
      ws.addEventListener("open",function(){
        if(remote!==r)return;
        try{remoteRpc("Page.enable");gpSendTheme();remoteSetMetrics(true);remoteRpc("Page.startScreencast",{format:"jpeg",quality:92,maxWidth:4096,maxHeight:4096},function(res,err){if(err)finish("Could not start the Google Photos view.")})}catch(e){}
      });
      ws.addEventListener("message",function(ev){
        if(remote!==r)return;
        var m;try{m=JSON.parse(ev.data)}catch(e){return}
        if(m.id){
          var cb=r.pending[m.id];if(cb){delete r.pending[m.id];try{cb(m.result,m.error)}catch(e){}}
          return;
        }
        if(m.method==="Page.frameNavigated"&&m.params&&m.params.frame&&!m.params.frame.parentId){
          setTimeout(function(){if(remote===r){gpSendTheme();remoteSetMetrics(true)}},80);
          return;
        }
        if(m.method==="Page.screencastFrame"&&m.params){
          r.meta=m.params.metadata||null;
          try{img.src="data:image/jpeg;base64,"+m.params.data}catch(e){}
          if(msg&&msg.style.display!=="none")msg.style.display="none";
          if(r.meta&&(Math.abs(r.meta.deviceWidth-img.clientWidth)>2||Math.abs(r.meta.deviceHeight-img.clientHeight)>2)&&!r.metricTimer){
            r.metricTimer=setTimeout(function(){r.metricTimer=null;if(remote===r)remoteSetMetrics(true)},250);
          }
          remoteSendRaw({id:++r.nextId,method:"Page.screencastFrameAck",params:{sessionId:m.params.sessionId}});
        }
      });
      ws.addEventListener("close",function(){if(remote===r){hideRemote();showToast("Google Photos connection closed. Click Google Photos to reopen.")}});
      ws.addEventListener("error",function(){finish("Could not connect to the Google Photos view.")});
      back.addEventListener("click",function(ev){try{ev.preventDefault();ev.stopPropagation()}catch(e){}hideRemote();try{console.log("__VOK_GOOGLE_PHOTOS_CLOSE__")}catch(e){}});
      stage.addEventListener("mousedown",function(ev){
        try{stage.focus({preventScroll:true})}catch(e){}
        var p=remotePoint(ev);if(!p)return;
        var button=ev.button===2?"right":(ev.button===1?"middle":"left");
        var buttons=ev.button===2?2:(ev.button===1?4:(ev.button===0?1:0));
        ev.preventDefault();
        remoteRpc("Input.dispatchMouseEvent",{type:"mousePressed",x:p.x,y:p.y,button:button,buttons:buttons,clickCount:1});
      });
      stage.addEventListener("mouseup",function(ev){
        var p=remotePoint(ev);if(!p)return;
        var button=ev.button===2?"right":(ev.button===1?"middle":"left");
        ev.preventDefault();
        remoteRpc("Input.dispatchMouseEvent",{type:"mouseReleased",x:p.x,y:p.y,button:button,buttons:0,clickCount:1});
      });
      stage.addEventListener("mousemove",function(ev){
        if(!remote||!remote.meta||ev.buttons===0)return;
        var p=remotePoint(ev);if(!p)return;
        remoteRpc("Input.dispatchMouseEvent",{type:"mouseMoved",x:p.x,y:p.y,button:"none",buttons:ev.buttons,clickCount:0});
      });
      stage.addEventListener("wheel",function(ev){
        var p=remotePoint(ev);if(!p)return;
        ev.preventDefault();
        var dx=ev.deltaX||0,dy=ev.deltaY||0;
        if(ev.deltaMode===1){dx*=16;dy*=16}else if(ev.deltaMode===2){dx*=600;dy*=600}
        remoteRpc("Input.dispatchMouseEvent",{type:"mouseWheel",x:p.x,y:p.y,deltaX:dx,deltaY:dy,buttons:0});
      },{passive:false});
      stage.addEventListener("contextmenu",function(ev){ev.preventDefault()});
      stage.addEventListener("keydown",remoteKey);
      if(window.ResizeObserver){try{r.ro=new ResizeObserver(function(){remoteSetMetrics()});r.ro.observe(img)}catch(e){}}else window.addEventListener("resize",remoteSetMetrics);
    };
    window.__vokGPState=function(state,extra){
      if(state==="remote"&&extra&&extra.ws){showRemote(extra.ws,extra.id);return}
      if(state==="failed"||state==="standalone"){hideRemote();hideLoading();showToast(state==="standalone"?"Google Photos opened in a separate browser window.":"Google Photos opened outside OfficeKit.");return}
      if(state==="closed"||state==="idle"){hideRemote();hideLoading();hideToast();return}
      hideLoading();
    };
    var open=function(ev){
      if(ev){try{ev.preventDefault();ev.stopPropagation()}catch(e){}}
      if(remote||document.getElementById(LOADING_ID))return;
      var inset=getInset();
      hideToast();showLoading(inset);
      try{console.log(OPEN+":"+inset)}catch(e){}
    };
    var keyOpen=function(ev){if(!ev)return;var k=ev.key||ev.code||"";if(k==="Enter"||k===" "||k==="Spacebar"||k==="Space"){open(ev)}};
    var bind=function(el){if(!el||el.__vokGPBound)return;el.__vokGPBound=true;el.addEventListener("click",open);el.addEventListener("keydown",keyOpen)};
    var openICloud=function(ev){if(ev){try{ev.preventDefault();ev.stopPropagation()}catch(e){}}
      hideLoading();hideRemote();
      try{console.log("__VOK_GOOGLE_PHOTOS_CLOSE__")}catch(e){}
      setTimeout(function(){try{console.log("__VOK_OPEN_ICLOUD__")}catch(e){}},25)};
    var keyOpenICloud=function(ev){if(!ev)return;var k=ev.key||ev.code||"";if(k==="Enter"||k===" "||k==="Spacebar"||k==="Space")openICloud(ev)};
    var bindICloud=function(el){if(!el||el.__vokICloudBound)return;el.__vokICloudBound=true;el.addEventListener("click",openICloud);el.addEventListener("keydown",keyOpenICloud)};
    var hideNative=function(){
      var els=document.querySelectorAll('.left-sidebar #left_sidebar_list .menu-item[data-id="album"],.vivo-tab-nav-item');
      for(var i=0;i<els.length;i++){var el=els[i];if(el.classList.contains("vivo-tab-nav-item")&&(el.textContent||"").trim()!=="Albums")continue;try{el.style.setProperty("display","none","important")}catch(e){}}
      var card=document.getElementById("homeAlbum");if(card){try{card.style.setProperty("display","none","important")}catch(e){}}
    };
    var renderNav=function(){
      var orig=document.querySelector('.left-sidebar #left_sidebar_list .menu-item[data-id="album"]');
      if(!orig||!orig.parentNode)return;
      try{orig.style.setProperty("display","none","important")}catch(e){}
      var cur=document.getElementById(NAV_ID);
      if(cur&&cur.parentNode===orig.parentNode)return;
      if(cur&&cur.parentNode)cur.parentNode.removeChild(cur);
      var item=orig.cloneNode(true);
      item.id=NAV_ID;item.className="la-tooltip menu-item vok-gp-nav";
      item.removeAttribute("data-id");item.removeAttribute("aria-describedby");item.removeAttribute("style");
      item.setAttribute("role","button");item.setAttribute("tabindex","0");item.setAttribute("aria-label","Open Google Photos");item.title="Open Google Photos";
      item.innerHTML='<div class="icon vok-gp-nav-icon">'+PIN+'</div><p class="name">Google Photos</p>';
      item.__vokGPBound=false;bind(item);
      orig.parentNode.insertBefore(item,orig);
    };
    var renderICloudNav=function(){
      var orig=document.querySelector('.left-sidebar #left_sidebar_list .menu-item[data-id="album"]');
      if(!orig||!orig.parentNode)return;
      var cur=document.getElementById(ICLOUD_NAV_ID);
      if(cur&&cur.parentNode===orig.parentNode)return;
      if(cur&&cur.parentNode)cur.parentNode.removeChild(cur);
      var item=orig.cloneNode(true);
      item.id=ICLOUD_NAV_ID;item.className="la-tooltip menu-item vok-gp-nav vok-icloud-nav";
      item.removeAttribute("data-id");item.removeAttribute("aria-describedby");item.removeAttribute("style");
      item.setAttribute("role","button");item.setAttribute("tabindex","0");item.setAttribute("aria-label","Open iCloud Photos");item.title="Open iCloud Photos";
      item.innerHTML='<div class="icon vok-gp-nav-icon">'+ICLOUD_PIN+'</div><p class="name">iCloud Photos</p>';
      item.__vokICloudBound=false;bindICloud(item);
      var g=document.getElementById(NAV_ID);
      if(g&&g.parentNode===orig.parentNode)g.parentNode.insertBefore(item,g.nextSibling);
      else orig.parentNode.insertBefore(item,orig);
    };
    var renderICloudCard=function(){
      var native=document.getElementById("homeAlbum");if(!native||!native.parentElement)return;
      var right=native.parentElement.parentElement;if(!right)return;
      var wrap=document.getElementById(ICLOUD_WRAP_ID);
      if(wrap&&wrap.parentElement===right&&wrap.querySelector("#"+ICLOUD_CARD_ID))return;
      if(wrap&&wrap.parentNode)wrap.parentNode.removeChild(wrap);
      wrap=document.createElement("div");wrap.id=ICLOUD_WRAP_ID;wrap.className="album-card";
      var card=document.createElement("div");card.id=ICLOUD_CARD_ID;
      card.setAttribute("role","button");card.setAttribute("tabindex","0");card.setAttribute("aria-label","Open iCloud Photos");if(gpDark)card.classList.add("vok-gp-dark");
      card.innerHTML='<div class="vok-gp-orb vok-gp-orb-a"></div><div class="vok-gp-orb vok-gp-orb-b"></div>'+
        '<div class="vok-gp-home-head"><div class="vok-gp-home-mark">'+ICLOUD_PIN+'</div><span class="vok-gp-home-name">iCloud Photos</span><span class="vok-gp-home-tag">Opens in OfficeKit <span aria-hidden="true">↗</span></span></div>'+
        '<div class="vok-gp-home-body"><div class="vok-gp-home-hero">'+ICLOUD_PIN+'</div><div class="vok-gp-home-title">Your photos, on every Apple device.</div><div class="vok-gp-home-copy">Sign in with your Apple ID to browse your iCloud Photos library inside OfficeKit.</div><div class="vok-gp-home-cta">Open iCloud Photos <span class="vok-gp-home-arrow" aria-hidden="true">→</span></div></div>'+
        '<div class="vok-gp-home-foot"><span>Sign in with your Apple ID</span><span class="vok-gp-dot"></span><span>Stays signed in</span></div>';
      wrap.appendChild(card);right.appendChild(wrap);
      try{var hh=native.parentElement.getBoundingClientRect().height;if(hh>0){wrap.style.flex="0 0 "+hh+"px";wrap.style.height=hh+"px";wrap.style.minHeight=hh+"px"}}catch(e){}
      card.__vokICloudBound=false;bindICloud(card);
    };
    var renderCard=function(){
      var native=document.getElementById("homeAlbum");if(!native||!native.parentElement)return;
      try{native.style.setProperty("display","none","important")}catch(e){}
      var host=native.parentElement;
      var card=document.getElementById(CARD_ID);
      if(card&&card.parentElement===host)return;
      if(card&&card.parentNode)card.parentNode.removeChild(card);
      card=document.createElement("div");
      card.id=CARD_ID;card.setAttribute("role","button");card.setAttribute("tabindex","0");card.setAttribute("aria-label","Open Google Photos");if(gpDark)card.classList.add("vok-gp-dark");
      card.innerHTML='<div class="vok-gp-orb vok-gp-orb-a"></div><div class="vok-gp-orb vok-gp-orb-b"></div>'+
        '<div class="vok-gp-home-head"><div class="vok-gp-home-mark">'+PIN+'</div><span class="vok-gp-home-name">Google Photos</span><span class="vok-gp-home-tag">Opens in OfficeKit <span aria-hidden="true">↗</span></span></div>'+
        '<div class="vok-gp-home-body"><div class="vok-gp-home-hero">'+PIN+'</div><div class="vok-gp-home-title">Your memories, all in one place.</div><div class="vok-gp-home-copy">Sign in with your Google Account to browse your photos, albums and memories in Google Photos.</div><div class="vok-gp-home-cta">Open Google Photos <span class="vok-gp-home-arrow" aria-hidden="true">→</span></div></div>'+
        '<div class="vok-gp-home-foot"><span>Sign in with your Google Account</span><span class="vok-gp-dot"></span><span>Stays signed in</span></div>';
      host.appendChild(card);card.__vokGPBound=false;bind(card);
    };
    var render=function(){
      if(isAlbum()){
        try{document.documentElement.classList.add("vok-gp-redirect")}catch(e){}
        try{location.hash="#/home"}catch(e){}
        return;
      }
      try{document.documentElement.classList.remove("vok-gp-redirect")}catch(e){}
      hideNative();renderNav();renderICloudNav();renderCard();renderICloudCard();
    };
    window.__vokGPRender=render;window.__vokGPOpen=open;
    window.addEventListener("hashchange",function(){render();setTimeout(render,40)});
    try{document.addEventListener("click",function(ev){try{var t=ev.target;if(t&&t.closest&&t.closest(".left-sidebar .menu-item")&&!t.closest(".vok-gp-nav")){hideLoading();hideRemote();console.log("__VOK_GOOGLE_PHOTOS_CLOSE__")}}catch(e){}},true)}catch(e){}
    try{new MutationObserver(function(){if(window.__vokGPT){return}window.__vokGPT=setTimeout(function(){window.__vokGPT=null;render()},70)}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
    setInterval(render,1500);
    try{setInterval(gpSyncTheme,800);setInterval(gpSyncInset,150);if(window.matchMedia){window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){setTimeout(gpSyncTheme,50)})}}catch(e){}
    render();
  }catch(e){}
};
var mine=function(wc){try{return !wc.isDestroyed()&&/^file:/.test(wc.getURL())}catch(e){return false}};
var inject=function(wc){try{if(mine(wc)){wc.executeJavaScript("("+PAGE.toString()+")("+JSON.stringify(info)+")",true).catch(function(){});wc.executeJavaScript("("+GPAGE.toString()+")()",true).catch(function(){})}}catch(e){}};
var pill=function(wc,text,tone){try{if(mine(wc))wc.executeJavaScript("window.__vokPill&&window.__vokPill("+JSON.stringify(text)+","+JSON.stringify(tone)+")",true).catch(function(){})}catch(e){}};
var fetchInfo=function(cb){var done=function(ok){if(cb){var c=cb;cb=null;c(ok)}};try{https.get(STATUS_URL,{timeout:15000,headers:{"Cache-Control":"no-cache"}},function(r){if(r.statusCode!==200){r.resume();return done(false)}var b="";r.setEncoding("utf8");r.on("data",function(c){if(b.length<65536)b+=c});r.on("end",function(){try{var m=JSON.parse(b);if(!Array.isArray(m.full_versions))return done(false);
  info.full_versions=m.full_versions.filter(function(v){return typeof v==="string"&&/^[\d.]+$/.test(v)}).slice(0,500);info.latest=/^[\d.]+$/.test(m.version)?m.version:null;info.watcher=fs.existsSync(WATCHER);
  el.webContents.getAllWebContents().forEach(inject);done(true)}catch(e){done(false)}})}).on("timeout",function(){this.destroy()}).on("error",function(){done(false)})}catch(e){done(false)}};
/* The "Check for updates" button: check GitHub now; if there is a newer patch, wake the helper so its install popup
   appears right away (or open the download page if automatic re-patching is not set up). */
var wake=function(file){try{if(!fs.existsSync(WATCHER)||!fs.existsSync(WDIR))return false;fs.writeFileSync(path.join(WDIR,file),String(Date.now()));
  var c=spawn.call(cp,"/bin/launchctl",["kickstart","gui/"+process.getuid()+"/io.github.jacksonjones2003.vivo-english-watcher"],{stdio:"ignore",detached:true});c.on("error",function(){});c.unref();return true}catch(e){return false}};
var manualCheck=function(wc){fetchInfo(function(ok){
  if(!ok)return pill(wc,"Couldn't reach GitHub. Try again later.","err");
  if(!info.latest||!newer(info.latest,PATCH))return pill(wc,"English patch is up to date"+(PATCH?" (v"+PATCH+")":"")+".","ok");
  if(wake("manual-request"))return pill(wc,"Update v"+info.latest+" available. Follow the popup to install it.","warn");
  try{el.shell.openExternal(RELEASES_URL)}catch(e){}
  pill(wc,"Update v"+info.latest+" available. Opened the download page.","warn")})};
/* "Phone audio on Mac": plays the phone's sound through this Mac without mirroring, over Wi-Fi, using scrcpy by
   Genymobile (https://github.com/Genymobile/scrcpy, Apache License 2.0) in audio-only mode with lossless FLAC. A small
   bash helper (Contents/Resources/english-patch-wifi-audio.sh, installed by the patch) downloads the official scrcpy
   release once, checks it, and runs it; it reports its state as JSON lines and stops on "quit" or when the app quits. */
var AUDIOF=path.join(el.app.getPath("userData"),"english-patch-audio.json");
var audioCfg=(function(){var c={};try{c=JSON.parse(fs.readFileSync(AUDIOF,"utf8"))||{}}catch(e){}return{dup:!!c.dup}})();
var saveAudioCfg=function(){try{fs.writeFileSync(AUDIOF,JSON.stringify(audioCfg))}catch(e){}};
var audio={state:"off",name:"",error:"",devices:null,volume:null,via:"wifi",dup:audioCfg.dup,platform:"darwin"},aproc=null;
var WIFI_SH=path.join(process.resourcesPath,"english-patch-wifi-audio.sh");
var runWifi=function(env){return spawn.call(cp,"/bin/bash",[WIFI_SH],{env:Object.assign({},process.env,env),stdio:["pipe","pipe","ignore"]})};
var pushAudio=function(wcs){(wcs||el.webContents.getAllWebContents()).forEach(function(wc){try{if(mine(wc))wc.executeJavaScript("window.__vokAudio&&window.__vokAudio("+JSON.stringify(audio)+")",true).catch(function(){})}catch(e){}})};
var setAudio=function(s){for(var k in s)audio[k]=s[k];pushAudio()};
var readLines=function(p,cb){var buf="";p.stdout.setEncoding("utf8");p.stdout.on("data",function(d){buf+=d;var i;while((i=buf.indexOf("\n"))>=0){var l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(l){try{cb(JSON.parse(l))}catch(e){}}}})};
var audioStop=function(quiet){if(aproc){var p=aproc;aproc=null;try{p.stdin.write("quit\n")}catch(e){}setTimeout(function(){try{p.kill()}catch(e){}},2500)}if(!quiet)setAudio({state:"off",error:""})};
var audioToggle=function(){if(audio.state!=="off"&&audio.state!=="error")return audioStop();
  if(!fs.existsSync(WIFI_SH))return setAudio({state:"error",error:"Run the English patch installer again to add phone audio."});
  audioStop(true);setAudio({state:"connecting",name:phone.name||"Phone",error:""});
  var env={VOK_BT_PARENT:String(process.pid),VOK_RELAY_LOG:path.join(el.app.getPath("userData"),"log","relay_log","relay.log")};if(phone.ip)env.VOK_PHONE_IP=phone.ip;if(audio.dup)env.VOK_AUDIO_DUP="1";
  var p=aproc=runWifi(env);
  readLines(p,function(m){if(aproc!==p)return;
    if(m.state==="downloading"||m.state==="connecting")setAudio({state:m.state});else if(m.state==="connected")setAudio({state:"on"});
    else if(m.state==="closed")setAudio({state:"off"});else if(m.state==="error")setAudio({state:"error",error:m.error||"Could not connect."})});
  p.on("exit",function(){if(aproc===p){aproc=null;if(audio.state!=="error"&&audio.state!=="off")setAudio({state:"off"})}});
  p.on("error",function(){if(aproc===p){aproc=null;setAudio({state:"error",error:"Could not start the audio helper."})}})};
var audioMsg=function(c){if(c==="toggle")audioToggle();else if(c==="stop")audioStop();
  else if(c==="dup:1"||c==="dup:0"){var was=audio.state==="on"||audio.state==="connecting"||audio.state==="downloading";audioCfg.dup=c==="dup:1";saveAudioCfg();setAudio({dup:audioCfg.dup});
    if(was){audioStop(true);setAudio({state:"off"});setTimeout(audioToggle,700)}}
  else if(c==="credits"){try{el.shell.openExternal("https://github.com/Genymobile/scrcpy")}catch(e){}}};
/* Google Photos replaces the visible Albums UI on macOS too. Google rejects sign-in in Electron's
   embedded browser, so we start real installed Chrome/Edge with a dedicated persistent profile and
   a private DevTools port in headless mode, then show its page inside the OfficeKit content area.
   Clicks, wheel and keyboard input are forwarded to that real Chrome page. */
var gphotosProc=null,gphotosRunning=false,gphotosStarting=false,gphotosPort=0,gphotosTargetWs=null,gphotosTargetId=null,gphotosOwner=null,gphotosWant=false,gphotosQuitting=false;
var gphotosUrl="https://photos.google.com/login?hl=en";
var gphotosBrowser=function(){
  var home=os.homedir();
  var c=[path.join(home,"Applications","Google Chrome.app","Contents","MacOS","Google Chrome"),"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",path.join(home,"Applications","Microsoft Edge.app","Contents","MacOS","Microsoft Edge"),"/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge","/Applications/Chromium.app/Contents/MacOS/Chromium","/Applications/Brave Browser.app/Contents/MacOS/Brave Browser"];
  for(var i=0;i<c.length;i++){try{if(fs.existsSync(c[i]))return c[i]}catch(e){}}
  return "";
};
var gphotosProfile=function(){return path.join(el.app.getPath("userData"),"google-photos-browser")};
var setGPhotosUI=function(state,extra){try{if(gphotosOwner&&!gphotosOwner.isDestroyed())gphotosOwner.webContents.executeJavaScript("window.__vokGPState&&window.__vokGPState("+JSON.stringify(state)+","+JSON.stringify(extra||null)+")",true).catch(function(){})}catch(e){}};
var gphotosKillProfile=function(){
  try{
    var out=cp.execFileSync("/usr/bin/pgrep",["-f","--","--user-data-dir="+gphotosProfile()],{encoding:"utf8"});
    out.trim().split(/\s+/).forEach(function(v){if(v){try{process.kill(parseInt(v,10),"SIGTERM")}catch(e){}}});
  }catch(e){}
};
var gphotosPickPort=function(cb){
  var s=net.createServer();
  s.on("error",function(){cb(0)});
  s.listen(0,"127.0.0.1",function(){var p=s.address().port;s.close(function(){cb(p)})});
};
var gphotosFindTarget=function(port,cb){
  var n=0,done=false;
  var finish=function(v){if(done)return;done=true;cb(v||null)};
  var poll=function(){
    if(done)return;
    if(!gphotosRunning)return finish(null);
    var req=http.get({host:"127.0.0.1",port:port,path:"/json/list",timeout:1200},function(res){
      var b="";res.setEncoding("utf8");res.on("data",function(c){if(b.length<262144)b+=c});res.on("end",function(){
        var a;try{a=JSON.parse(b)}catch(e){}
        var t=a&&a.find(function(x){return x.type==="page"&&x.webSocketDebuggerUrl&&!/^chrome:|^devtools:/.test(x.url||"")});
        if(t)return finish(t);
        if(++n>80)return finish(null);
        setTimeout(poll,250);
      });
    });
    req.on("timeout",function(){try{req.destroy()}catch(e){}});
    req.on("error",function(){if(done)return;if(++n>80)return finish(null);setTimeout(poll,250)});
  };
  poll();
};
var gphotosFail=function(){
  gphotosStarting=false;
  setGPhotosUI("failed");
  try{el.shell.openExternal(gphotosUrl)}catch(e){}
};
var gphotosLaunch=function(){
  if(gphotosStarting)return;
  var browser=gphotosBrowser();
  if(!browser){gphotosStarting=false;gphotosFail();return}
  gphotosStarting=true;
  if(gphotosProc){try{gphotosProc.kill()}catch(e){}gphotosProc=null}
  gphotosRunning=false;gphotosPort=0;gphotosTargetWs=null;gphotosTargetId=null;
  try{gphotosKillProfile()}catch(e){}
  setTimeout(function(){
    if(!gphotosWant){gphotosStarting=false;return}
    gphotosPickPort(function(port){
      if(!port){gphotosStarting=false;gphotosFail();return}
      var profile=gphotosProfile();
      var args=["--headless=new","--force-device-scale-factor=2","--user-agent=Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36","--disable-blink-features=AutomationControlled","--user-data-dir="+profile,"--no-first-run","--no-default-browser-check","--disable-extensions","--disable-component-update","--window-size=1280,900","--remote-debugging-port="+port,"--remote-allow-origins=*","--disable-background-timer-throttling","--disable-backgrounding-occluded-windows","--disable-renderer-backgrounding",gphotosUrl];
      var gp;
      try{gp=spawn.call(cp,browser,args,{detached:true,stdio:"ignore"})}catch(e){gphotosStarting=false;gphotosFail();return}
      gphotosProc=gp;gphotosRunning=true;gphotosPort=port;
      gp.on("error",function(){if(gphotosProc!==gp)return;gphotosProc=null;gphotosRunning=false;gphotosStarting=false;gphotosPort=0;gphotosTargetWs=null;gphotosTargetId=null;if(!gphotosQuitting)gphotosFail()});
      gp.on("exit",function(){
        if(gphotosProc!==gp)return;
        var wasStarting=gphotosStarting;
        gphotosProc=null;gphotosRunning=false;gphotosStarting=false;gphotosPort=0;gphotosTargetWs=null;gphotosTargetId=null;
        if(gphotosQuitting)return;
        if(wasStarting)gphotosFail();else setGPhotosUI("closed");
      });
      gphotosFindTarget(port,function(t){
        if(gphotosProc!==gp||!gphotosRunning)return;
        if(!t){
          try{gphotosProc.kill()}catch(e){}gphotosProc=null;gphotosRunning=false;gphotosStarting=false;gphotosPort=0;gphotosTargetWs=null;gphotosTargetId=null;
          if(gphotosWant)gphotosFail();else setGPhotosUI("idle");
          return;
        }
        gphotosTargetWs=t.webSocketDebuggerUrl;gphotosTargetId=t.id;gphotosStarting=false;
        if(!gphotosWant){try{gp.kill()}catch(e){}gphotosProc=null;gphotosRunning=false;gphotosPort=0;gphotosTargetWs=null;gphotosTargetId=null;return}
        setGPhotosUI("remote",{ws:gphotosTargetWs,id:gphotosTargetId});
      });
    });
  },600);
};
var openGooglePhotos=function(sourceWc){
  try{
    gphotosOwner=sourceWc?el.BrowserWindow.fromWebContents(sourceWc):null;
    gphotosWant=true;
    if(gphotosRunning&&gphotosPort){
      gphotosFindTarget(gphotosPort,function(t){
        if(!gphotosWant||!gphotosRunning)return;
        if(t){gphotosTargetWs=t.webSocketDebuggerUrl;gphotosTargetId=t.id;setGPhotosUI("remote",{ws:gphotosTargetWs,id:gphotosTargetId});return}
        gphotosLaunch();
      });
      return;
    }
    if(gphotosStarting)return;
    gphotosLaunch();
  }catch(e){gphotosStarting=false;gphotosFail()}
};
el.app.on("before-quit",function(){audioStop(true);gphotosQuitting=true;gphotosWant=false;if(gphotosProc){try{gphotosProc.kill()}catch(e){}}});
el.app.on("web-contents-created",function(e,wc){wc.on("dom-ready",function(){inject(wc);pushAudio([wc])});wc.on("console-message",function(ev,level,msg){if(!mine(wc))return;
  if(typeof msg==="string"&&msg.indexOf("__VOK_AUDIO__")===0)audioMsg(msg.slice(13));else if(typeof msg==="string"&&msg.indexOf("__VOK_GOOGLE_PHOTOS__")===0)openGooglePhotos(wc);else if(msg==="__VOK_GOOGLE_PHOTOS_CLOSE__"){gphotosWant=false;if(gphotosStarting){if(gphotosProc){try{gphotosProc.kill()}catch(e){}}gphotosProc=null;gphotosRunning=false;gphotosStarting=false;gphotosPort=0;gphotosTargetWs=null;gphotosTargetId=null}setGPhotosUI("idle")}else if(msg==="__VOK_CHECK_UPDATES__")manualCheck(wc);else if(msg==="__VOK_OPEN_ICLOUD__"){try{openICloud(wc)}catch(e){}}else if(msg==="__VOK_OPEN_GITHUB__"){try{el.shell.openExternal(REPO_URL)}catch(e){}}})});
/* Ask the background helper (if installed) to look for a newer translation now that the app has started. */
var nudge=function(){wake("launch-request")};
el.app.whenReady().then(function(){fetchInfo();setInterval(fetchInfo,6*3600*1000);setTimeout(nudge,15000);
  setTimeout(addICloudMenu,2500);setInterval(addICloudMenu,10000);el.app.on("browser-window-focus",addICloudMenu);el.app.on("activate",addICloudMenu);
  setTimeout(startAlarmWatcher,2500)}).catch(function(){});
}catch(e){}})();
