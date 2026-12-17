;(function(){try{
/* English patch: the phone-mirroring and PC-mode helper apps (vivoScreen.exe, PCMode.exe) only load English when
   config.json has isExport=true at the moment they start. The connection service reads the same flag, so it is
   switched on just while a helper launches (by this app, or by the other helper when switching between phone
   mirroring and desktop mode) and switched back off afterwards.
   It also adds a line under vivo's "update available" window saying whether an English translation exists
   for the new version (from latest.json in the patch's GitHub repository), adds a "Check for updates" button to
   the main window, and asks the background helper to check for a newer translation each time the app starts. */
var cp=require("child_process"),fs=require("fs"),path=require("path"),os=require("os"),https=require("https"),el=require("electron");
var upd=function(fn){try{var p=path.join(el.app.getPath("userData"),"config.json"),d=JSON.parse(fs.readFileSync(p,"utf8")),before=JSON.stringify(d);fn(d);if(JSON.stringify(d)!==before){var tmp=p+".tmp-en";fs.writeFileSync(tmp,JSON.stringify(d,null,"\t"));fs.renameSync(tmp,p)}}catch(e){}};
var off=function(){upd(function(d){if(d.isExport===true)d.isExport=false})};
var timer=null,spawn=cp.spawn;
var english=function(){upd(function(d){if(d.isExport===true&&!timer)d.isExport=false;d.currentLanguage="en_US";d.isRtl=false})};
english();[2000,8000,20000,60000].forEach(function(ms){setTimeout(english,ms)});
var helperStarting=function(){upd(function(d){d.isExport=true;d.currentLanguage="en_US";d.isRtl=false});clearTimeout(timer);timer=setTimeout(function(){timer=null;off()},12000)};
cp.spawn=function(cmd){try{if(typeof cmd==="string"&&/[\\\/](vivoScreen|vScreen|PCMode)(\.exe)?$/i.test(cmd))helperStarting()}catch(e){}return spawn.apply(this,arguments)};
/* Switching between phone mirroring and desktop mode from inside those windows starts the other helper directly,
   not through this app. The app is told with a "switch_app_action" message, which it logs before acting on it,
   a moment before the new helper reads its language: switch English on at that point too. */
var phone={ip:"",name:""};
var hookLog=function(){try{var L=global.__log;if(!L||typeof L.info!=="function"||L.info.__vok)return;var info=L.info;
  L.info=function(m){try{if(typeof m==="string"&&m.indexOf("mobileDevice")>=0){var x=/mobileDeviceIp\\?":\\?"(\d{1,3}(?:\.\d{1,3}){3})/.exec(m),y=/mobileDeviceName\\?":\\?"([^"\\]+)/.exec(m);
if(x)phone.ip=x[1];if(y)phone.name=y[1]}if(typeof m==="string"&&m.indexOf("switch_app_action")>=0)helperStarting()}catch(e){}return info.apply(this,arguments)};L.info.__vok=true}catch(e){}};
setInterval(hookLog,500);
el.app.on("before-quit",function(){clearTimeout(timer);timer=null;off()});

var STATUS_URL="https://raw.githubusercontent.com/JacksonJones2003/vivo-office-kit-english/main/windows/latest.json";
var RELEASES_URL="https://github.com/JacksonJones2003/vivo-office-kit-english/releases?q=windows&expanded=true";
var WDIR=path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),"AppData","Local"),"vivo-office-kit-english-watcher");
var WATCHER=path.join(WDIR,"watcher-on");
var REPO_URL="https://github.com/JacksonJones2003/vivo-office-kit-english/tree/main/windows";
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
    var BASE="position:fixed;right:14px;bottom:10px;z-index:2147483000;display:flex;align-items:center;justify-content:center;font:11px/1.3 \"Segoe UI\",-apple-system,BlinkMacSystemFont,sans-serif;color:#8a8f99;background:rgba(127,127,127,.12);border:1px solid rgba(127,127,127,.18);-webkit-user-select:none;user-select:none;backdrop-filter:blur(6px);box-sizing:border-box;";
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
    /* Settings > Version info: an "English patch" section above vivo's own Check for updates button. */
    var settings=function(){var c=document.getElementById("copy-btn");if(!c||!c.parentElement||!c.parentElement.parentElement)return;
      var root=c.parentElement.parentElement.parentElement;if(!root||root.children.length<2)return;var bottom=root.children[1].firstElementChild||root.children[1];
      var i=window.__vokInfo||{},box=document.getElementById("vok-settings");
      if(!box){box=document.createElement("div");box.id="vok-settings";
        box.style.cssText="margin:0 auto 18px;max-width:440px;padding:12px 16px;border-radius:10px;border:1px solid rgba(127,127,127,.25);background:rgba(127,127,127,.08);font:12px/1.5 \"Segoe UI\",-apple-system,BlinkMacSystemFont,sans-serif;text-align:left;";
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
    var render=function(){pending=false;pill();settings();audioPill();var i=window.__vokInfo;if(!i||!i.full_versions)return;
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
      "#vok-gphotos-home{box-sizing:border-box;width:100%;height:100%;min-height:200px;padding:22px 24px 18px;border-radius:16px;background:linear-gradient(152deg,#ffffff 0%,#f7faff 55%,#edf4ff 100%);color:#202124;font-family:'Segoe UI',Roboto,Arial,sans-serif;display:flex;flex-direction:column;position:relative;overflow:hidden;cursor:pointer;border:1px solid rgba(66,133,244,.12);transition:box-shadow .2s ease,transform .2s ease;-webkit-user-select:none;user-select:none;text-align:left}",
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
      "#vok-gphotos-loading{position:fixed;top:0;right:0;bottom:0;z-index:99998;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(180deg,#f8fafd 0%,#f0f4fa 100%);color:#202124;font-family:'Segoe UI',Roboto,Arial,sans-serif;animation:vok-gp-fade .18s ease;text-align:left}",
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
      "#vok-gphotos-toast{position:fixed;right:28px;bottom:26px;z-index:100005;padding:11px 18px;border-radius:24px;background:#202124;color:#fff;font:500 13px/1.4 'Segoe UI',Roboto,Arial,sans-serif;box-shadow:0 6px 20px rgba(32,33,36,.28);animation:vok-gp-toast-in .2s ease;max-width:420px}"
,
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav{width:32px!important;height:32px!important;min-width:0!important;padding:0!important;justify-content:center!important;align-items:center!important}",
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav .name{display:none!important}",
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav .icon.vok-gp-nav-icon{width:32px!important;height:32px!important}",
      ".left-sidebar.collapse-layout .menu-item.vok-gp-nav .icon.vok-gp-nav-icon svg{width:27px;height:27px}",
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
      "#vok-gphotos-home.vok-gp-dark{background:linear-gradient(152deg,#202124 0%,#1b1d20 55%,#15171b 100%);color:#e8eaed;border-color:rgba(138,180,248,.16);box-shadow:none}",
      "#vok-gphotos-home.vok-gp-dark:hover{box-shadow:0 10px 28px rgba(0,0,0,.5)}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-name{color:#e8eaed}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-tag{color:#9aa0a6}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-hero{background:radial-gradient(circle at 38% 30%,#303338 0%,#25282d 55%,#1b1d21 100%);box-shadow:0 10px 26px rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.06)}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-title{color:#e8eaed}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-copy{color:#9aa0a6}",
      "#vok-gphotos-home.vok-gp-dark .vok-gp-home-foot{color:#9aa0a6}"
,
      "#vok-icloud-card-wrap{flex:0 0 532px!important;height:532px!important;min-height:532px!important}",
      "#vok-icloud-home{box-sizing:border-box;width:100%;height:100%;min-height:200px;padding:22px 24px 18px;border-radius:16px;background:linear-gradient(152deg,#ffffff 0%,#f5f9ff 55%,#e7f0ff 100%);color:#1d1d1f;font-family:'Segoe UI',Roboto,Arial,sans-serif;display:flex;flex-direction:column;position:relative;overflow:hidden;cursor:pointer;border:1px solid rgba(0,122,255,.14);transition:box-shadow .2s ease,transform .2s ease;-webkit-user-select:none;user-select:none;text-align:left}",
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
      "#vok-icloud-home.vok-gp-dark .vok-gp-home-hero{background:radial-gradient(circle at 38% 30%,#2b3038 0%,#22272f 55%,#191d24 100%);box-shadow:0 10px 26px rgba(0,0,0,.4),inset 0 0 0 1px rgba(255,255,255,.06)}",
      "#vok-icloud-loading{position:fixed;top:0;right:0;bottom:0;z-index:99998;display:flex;align-items:center;justify-content:center;background:linear-gradient(160deg,#f5f9ff 0%,#e7f0ff 100%);color:#1d1d1f;font-family:'Segoe UI',Roboto,Arial,sans-serif;animation:vok-gp-fade .18s ease;text-align:center}",
      "#vok-icloud-loading.vok-gp-dark{background:linear-gradient(160deg,#1c1f24 0%,#12161d 100%);color:#f5f5f7}",
      ".vok-icloud-load-card{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:34px 40px;border-radius:26px;background:rgba(255,255,255,.72);box-shadow:0 14px 42px rgba(60,64,67,.12);min-width:300px}",
      "#vok-icloud-loading.vok-gp-dark .vok-icloud-load-card{background:rgba(32,33,36,.92);box-shadow:0 14px 42px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.06)}",
      ".vok-icloud-load-spin{width:68px;height:68px;margin-bottom:18px}",
      ".vok-icloud-load-spin .vok-gp-mark{width:68px;height:68px;display:block}",
      ".vok-icloud-load-title{font-size:20px;font-weight:600;letter-spacing:-.25px;margin-bottom:6px}",
      ".vok-icloud-load-sub{font-size:13px;color:#5f6368;line-height:1.5}",
      "#vok-icloud-loading.vok-gp-dark .vok-icloud-load-sub{color:#9aa0a6}",
      ".vok-icloud-load-bar{width:170px;height:4px;border-radius:4px;background:#d7e6ff;overflow:hidden;margin-top:18px}",
      ".vok-icloud-load-bar i{display:block;height:100%;width:42%;border-radius:4px;background:linear-gradient(90deg,#57b8ff,#0a66ff);animation:vok-gp-slide 1.35s ease-in-out infinite alternate}",
      "#vok-icloud-loading.vok-gp-dark .vok-icloud-load-bar{background:#2a3442}"
    ].join("\n");
    try{if(!document.getElementById(STYLE_ID)){var st=document.createElement("style");st.id=STYLE_ID;st.textContent=CSS;(document.head||document.documentElement).appendChild(st)}}catch(e){}
    var isAlbum=function(){return /^#\/album(?:\/|$|\?)/.test(location.hash||"")};
    var LOADING_ID="vok-gphotos-loading",TOAST_ID="vok-gphotos-toast",toastTimer=null;
    var getInset=function(){try{var s=document.querySelector(".left-sidebar");if(s){var r=s.getBoundingClientRect();if(r.width>0&&r.right>0)return Math.ceil(r.right);if(r.width===0&&r.height===0)return 0}}catch(e){}return 149};
    var gpOpen=false,gpLastInset=0;
    var icloudOpen=false,icloudLastInset=0,ICLOUD_LOADING_ID="vok-icloud-loading";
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
    var hideICloudLoading=function(){try{var el=document.getElementById(ICLOUD_LOADING_ID);if(el&&el.parentNode)el.parentNode.removeChild(el)}catch(e){}};
    var showICloudLoading=function(inset){try{if(document.getElementById(ICLOUD_LOADING_ID))return;
      var el=document.createElement("div");el.id=ICLOUD_LOADING_ID;el.style.left=(inset||getInset())+"px";el.setAttribute("role","status");el.setAttribute("aria-live","polite");if(gpDark)el.classList.add("vok-gp-dark");
      el.innerHTML='<div class="vok-icloud-load-card"><div class="vok-icloud-load-spin">'+ICLOUD_PIN+'</div><div class="vok-icloud-load-title">Opening iCloud Photos</div><div class="vok-icloud-load-sub">Connecting to your iCloud library…</div><div class="vok-icloud-load-bar"><i></i></div></div>';
      document.body.appendChild(el)}catch(e){}};
    window.__vokICloudState=function(state){if(state==="failed"||state==="idle")icloudOpen=false;if(state==="docked")icloudOpen=true;hideICloudLoading();if(state==="failed")showToast("iCloud Photos opened outside OfficeKit.")};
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
    window.__vokGPState=function(state){
      if(state==="failed"||state==="idle")gpOpen=false;
      if(state==="docked")gpOpen=true;
      if(state==="failed"){hideLoading();showToast("Google Photos opened outside OfficeKit.");return}
      hideLoading();
    };
    var open=function(ev){
      if(ev){try{ev.preventDefault();ev.stopPropagation()}catch(e){}}
      gpOpen=true;gpLastInset=0;icloudOpen=false;hideICloudLoading();
      var inset=getInset();
      hideToast();showLoading(inset);
      try{console.log(OPEN+":"+inset)}catch(e){}
    };
    var keyOpen=function(ev){if(!ev)return;var k=ev.key||ev.code||"";if(k==="Enter"||k===" "||k==="Spacebar"||k==="Space"){open(ev)}};
    var bind=function(el){if(!el||el.__vokGPBound)return;el.__vokGPBound=true;el.addEventListener("click",open);el.addEventListener("keydown",keyOpen)};
    var openICloud=function(ev){if(ev){try{ev.preventDefault();ev.stopPropagation()}catch(e){}}
      gpOpen=false;hideLoading();hideToast();icloudOpen=true;icloudLastInset=0;
      var inset=getInset();showICloudLoading(inset);
      try{console.log("__VOK_GOOGLE_PHOTOS_CLOSE__")}catch(e){}
      try{console.log("__VOK_ICLOUD_WEB__:"+inset)}catch(e){}};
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
      var cur=document.getElementById(ICLOUD_NAV_ID);if(cur&&cur.parentNode===orig.parentNode)return;if(cur&&cur.parentNode)cur.parentNode.removeChild(cur);
      var item=orig.cloneNode(true);
      item.id=ICLOUD_NAV_ID;item.className="la-tooltip menu-item vok-gp-nav vok-icloud-nav";
      item.removeAttribute("data-id");item.removeAttribute("aria-describedby");item.removeAttribute("style");
      item.setAttribute("role","button");item.setAttribute("tabindex","0");item.setAttribute("aria-label","Open iCloud Photos");item.title="Open iCloud Photos";
      item.innerHTML='<div class="icon vok-gp-nav-icon">'+ICLOUD_PIN+'</div><p class="name">iCloud Photos</p>';
      item.__vokICloudBound=false;bindICloud(item);
      var g=document.getElementById(NAV_ID);
      if(g&&g.parentNode===orig.parentNode)g.parentNode.insertBefore(item,g.nextSibling);else orig.parentNode.insertBefore(item,orig);
    };
    var renderICloudCard=function(){
      var native=document.getElementById("homeAlbum");if(!native||!native.parentElement)return;
      var host=native.parentElement,right=host.parentElement;if(!right)return;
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
      try{var hh=host.getBoundingClientRect().height;if(hh>0){wrap.style.flex="0 0 "+hh+"px";wrap.style.height=hh+"px";wrap.style.minHeight=hh+"px"}}catch(e){}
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
    try{document.addEventListener("click",function(ev){try{var t=ev.target;if(t&&t.closest&&t.closest(".left-sidebar .menu-item")){
      if(!t.closest(".vok-gp-nav")){gpOpen=false;hideLoading();console.log("__VOK_GOOGLE_PHOTOS_CLOSE__")}
      if(!t.closest(".vok-icloud-nav")){icloudOpen=false;hideICloudLoading();console.log("__VOK_ICLOUD_CLOSE__")}
    }}catch(e){}},true)}catch(e){}
    try{new MutationObserver(function(){if(window.__vokGPT){return}window.__vokGPT=setTimeout(function(){window.__vokGPT=null;render()},70)}).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
    var gpSyncInset=function(){
      var left=getInset()+"px";
      var l=document.getElementById(LOADING_ID);if(l&&l.style.left!==left)l.style.left=left;
      if(gpOpen){var v=getInset();if(v!==gpLastInset){gpLastInset=v;try{console.log("__VOK_GOOGLE_PHOTOS_INSET__:"+v)}catch(e){}}}
      var il=document.getElementById(ICLOUD_LOADING_ID);if(il&&il.style.left!==left)il.style.left=left;
      if(icloudOpen){var iv=getInset();if(iv!==icloudLastInset){icloudLastInset=iv;try{console.log("__VOK_ICLOUD_INSET__:"+iv)}catch(e){}}}
    };
    var gpSyncTheme=function(){
      var d=gpIsDark();if(d===gpDark)return;
      gpDark=d;
      var l=document.getElementById(LOADING_ID);if(l){if(d)l.classList.add("vok-gp-dark");else l.classList.remove("vok-gp-dark")}
      var c=document.getElementById(CARD_ID);if(c){if(d)c.classList.add("vok-gp-dark");else c.classList.remove("vok-gp-dark")}
      var ic=document.getElementById(ICLOUD_CARD_ID);if(ic){if(d)ic.classList.add("vok-gp-dark");else ic.classList.remove("vok-gp-dark")}
      var il=document.getElementById(ICLOUD_LOADING_ID);if(il){if(d)il.classList.add("vok-gp-dark");else il.classList.remove("vok-gp-dark")}
    };
    setInterval(render,1500);
    setInterval(gpSyncInset,150);
    setInterval(gpSyncTheme,800);
    try{if(window.matchMedia){window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change",function(){setTimeout(gpSyncTheme,50)})}}catch(e){}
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
   appears right away (or open the download page if automatic re-patching is not set up). The helper watches its
   folder for these request files. */
var wake=function(file){try{if(!fs.existsSync(WATCHER))return false;fs.writeFileSync(path.join(WDIR,file),String(Date.now()));return true}catch(e){return false}};
var manualCheck=function(wc){fetchInfo(function(ok){
  if(!ok)return pill(wc,"Couldn't reach GitHub. Try again later.","err");
  if(!info.latest||!newer(info.latest,PATCH))return pill(wc,"English patch is up to date"+(PATCH?" (v"+PATCH+")":"")+".","ok");
  if(wake("manual-request"))return pill(wc,"Update v"+info.latest+" available. Follow the popup to install it.","warn");
  try{el.shell.openExternal(info.latest?"https://github.com/JacksonJones2003/vivo-office-kit-english/releases/tag/windows-v"+info.latest:RELEASES_URL)}catch(e){}
  pill(wc,"Update v"+info.latest+" available. Opened the download page.","warn")})};
/* "Phone audio on PC": plays the phone's sound through this PC without mirroring, either over Bluetooth (Windows'
   own receiver) or over Wi-Fi (scrcpy by Genymobile, https://github.com/Genymobile/scrcpy, Apache License 2.0, in
   audio-only mode with lossless FLAC). Both run in a small PowerShell helper (resources\english-patch-bt-audio.ps1,
   installed by the patch) that reports its state as JSON lines and takes "vol"/"quit" lines; it ends when vivo
   Office Kit quits. The choice, volume and "also play on phone" are remembered. */
var AUDIOF=path.join(el.app.getPath("userData"),"english-patch-audio.json");
var audioCfg=(function(){var c={};try{c=JSON.parse(fs.readFileSync(AUDIOF,"utf8"))||{}}catch(e){}
  return{volume:typeof c.volume==="number"&&c.volume>=0&&c.volume<=1?c.volume:null,via:c.via==="wifi"?"wifi":"bt",dup:!!c.dup}})();
var saveAudioCfg=function(){try{fs.writeFileSync(AUDIOF,JSON.stringify(audioCfg))}catch(e){}};
var audio={state:"off",name:"",error:"",devices:null,volume:audioCfg.volume,via:audioCfg.via,dup:audioCfg.dup},aproc=null;
var BT_PS=path.join(process.resourcesPath,"english-patch-bt-audio.ps1");
var PS_EXE=path.join(process.env.SystemRoot||"C:\\Windows","System32","WindowsPowerShell","v1.0","powershell.exe");
var runBt=function(env){return spawn.call(cp,PS_EXE,["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-WindowStyle","Hidden","-File",BT_PS],{env:Object.assign({},process.env,env),windowsHide:true,stdio:["pipe","pipe","ignore"]})};
var pushAudio=function(wcs){(wcs||el.webContents.getAllWebContents()).forEach(function(wc){try{if(mine(wc))wc.executeJavaScript("window.__vokAudio&&window.__vokAudio("+JSON.stringify(audio)+")",true).catch(function(){})}catch(e){}})};
var setAudio=function(s){for(var k in s)audio[k]=s[k];pushAudio()};
var readLines=function(p,cb){var buf="";p.stdout.setEncoding("utf8");p.stdout.on("data",function(d){buf+=d;var i;while((i=buf.indexOf("\n"))>=0){var l=buf.slice(0,i).trim();buf=buf.slice(i+1);if(l){try{cb(JSON.parse(l))}catch(e){}}}})};
/* Stop: ask the helper to quit (so it can close scrcpy), then make sure it is gone. */
var audioStop=function(quiet){if(aproc){var p=aproc;aproc=null;try{p.stdin.write("quit\n")}catch(e){}setTimeout(function(){try{p.kill()}catch(e){}},2500)}if(!quiet)setAudio({state:"off",devices:null,error:""})};
var audioRun=function(env,name){audioStop(true);setAudio({state:"connecting",name:name,error:"",devices:null});
  env.VOK_BT_PARENT=String(process.pid);if(typeof audio.volume==="number")env.VOK_BT_VOLUME=String(audio.volume);
  var p=aproc=runBt(env);
  readLines(p,function(m){if(aproc!==p)return;
    if(m.state==="downloading"||m.state==="connecting")setAudio({state:m.state});
    else if(m.state==="connected")setAudio({state:"on"});
    else if(m.state==="volume"&&typeof m.volume==="number"&&m.volume>=0)setAudio({volume:m.volume});
    else if(m.state==="closed")setAudio({state:"off"});
    else if(m.state==="error")setAudio({state:"error",error:m.error||"Could not connect."})});
  p.on("exit",function(){if(aproc===p){aproc=null;if(audio.state!=="error"&&audio.state!=="off")setAudio({state:"off"})}});
  p.on("error",function(){if(aproc===p){aproc=null;setAudio({state:"error",error:"Could not start the audio helper."})}})};
var audioConnect=function(dev){audioRun({VOK_BT_MODE:"connect",VOK_BT_ID:dev.id},dev.name)};
var audioConnectWifi=function(){var env={VOK_BT_MODE:"wifi"};if(phone.ip)env.VOK_PHONE_IP=phone.ip;if(audio.dup)env.VOK_AUDIO_DUP="1";audioRun(env,phone.name||"Phone")};
var audioToggle=function(){if(audio.state!=="off"&&audio.state!=="error"&&audio.state!=="choose")return audioStop();
  if(!fs.existsSync(BT_PS))return setAudio({state:"error",error:"Run the English patch installer again to add phone audio."});
  if(audio.via==="wifi")return audioConnectWifi();
  setAudio({state:"searching",error:"",devices:null});var p=runBt({VOK_BT_MODE:"list"}),got=false;
  readLines(p,function(m){got=true;var d=(m&&m.devices)||[];
    if(!d.length)return setAudio({state:"error",error:"No paired phone found. Pair your phone with this PC in Windows Bluetooth settings first."});
    if(d.length===1)return audioConnect(d[0]);setAudio({state:"choose",devices:d})});
  p.on("exit",function(){if(!got&&audio.state==="searching")setAudio({state:"error",error:"Could not check Bluetooth. Is Bluetooth on?"})});
  p.on("error",function(){setAudio({state:"error",error:"Could not start the audio helper."})})};
var audioVolume=function(v){v=Math.max(0,Math.min(1,+v));if(isNaN(v))return;audio.volume=audioCfg.volume=v;saveAudioCfg();
  if(aproc&&aproc.stdin&&!aproc.stdin.destroyed){try{aproc.stdin.write("vol "+v.toFixed(3)+"\n")}catch(e){}}};
/* Switching Bluetooth / Wi-Fi (or "also play on phone") while playing reconnects with the new choice. */
var audioSetting=function(k,v){var was=audio.state==="on"||audio.state==="connecting"||audio.state==="downloading";
  audioCfg[k]=v;saveAudioCfg();setAudio(k==="via"?{via:v}:{dup:v});
  if(was){audioStop(true);setAudio({state:"off"});setTimeout(audioToggle,700)}};
var audioMsg=function(c){if(c==="toggle")audioToggle();else if(c==="stop")audioStop();
  else if(c.indexOf("vol:")===0)audioVolume(c.slice(4));
  else if(c==="via:bt"||c==="via:wifi")audioSetting("via",c.slice(4));
  else if(c==="dup:1"||c==="dup:0")audioSetting("dup",c==="dup:1");
  else if(c==="credits"){try{el.shell.openExternal("https://github.com/Genymobile/scrcpy")}catch(e){}}
  else if(c.indexOf("pick:")===0){var d=audio.devices&&audio.devices[+c.slice(5)];if(d)audioConnect(d)}};
/* Google Photos replaces the visible Albums feature on Windows. Google rejects sign-in inside
   Electron's embedded browser ("This browser or app may not be secure"), so open the real
   Google Photos sign-in page through an installed browser instead. Edge or Chrome runs in
   standalone --app mode with a dedicated persistent profile: it is a normal browser to Google
   and keeps sign-in cookies across restarts. An experimental helper then docks that real browser
   window inside OfficeKit's window (beside its sidebar); if docking fails, the standalone window
   remains usable as a fallback. */
var gphotosProc=null,gphotosDock=null,gphotosDocked=false,gphotosLaunching=false,gphotosRunning=false,gphotosOwner=null;
var GPINSET_FILE=path.join(el.app.getPath("userData"),"google-photos-inset.txt");
var icloudProc=null,icloudDock=null,icloudDocked=false,icloudLaunching=false,icloudRunning=false,icloudOwner=null;
var ICLOUD_INSET_FILE=path.join(el.app.getPath("userData"),"icloud-photos-inset.txt");
var icloudUrl="https://www.icloud.com/photos/";
var gphotosUrl="https://photos.google.com/login?hl=en";
var GPDOCK_PS=path.join(process.resourcesPath,"english-patch-google-photos-dock.ps1");
var gphotosBrowser=function(){
  var pf=process.env.ProgramFiles||"C:\\Program Files";
  var pf86=process.env["ProgramFiles(x86)"]||"C:\\Program Files (x86)";
  var pw=process.env.ProgramW6432||"C:\\Program Files";
  var lad=process.env.LOCALAPPDATA||"";
  var c=[path.join(lad,"Google","Chrome","Application","chrome.exe"),path.join(pw,"Google","Chrome","Application","chrome.exe"),path.join(pf,"Google","Chrome","Application","chrome.exe"),path.join(pf86,"Google","Chrome","Application","chrome.exe"),path.join(pf86,"Microsoft","Edge","Application","msedge.exe"),path.join(pf,"Microsoft","Edge","Application","msedge.exe"),path.join(pw,"Microsoft","Edge","Application","msedge.exe")];
  for(var i=0;i<c.length;i++){try{if(fs.existsSync(c[i]))return c[i]}catch(e){}}
  return "";
};
var setGPhotosUI=function(state){try{if(gphotosOwner&&!gphotosOwner.isDestroyed())gphotosOwner.webContents.executeJavaScript("window.__vokGPState&&window.__vokGPState("+JSON.stringify(state)+")",true).catch(function(){})}catch(e){}};
var stopGooglePhotosDock=function(){
  var active=gphotosDocked||gphotosLaunching||(gphotosDock&&gphotosDock.exitCode===null);
  gphotosDocked=false;gphotosLaunching=false;
  try{if(gphotosDock&&gphotosDock.exitCode===null)gphotosDock.kill()}catch(e){}
  gphotosDock=null;
  if(active){
    gphotosRunning=false;
    try{if(gphotosProc&&gphotosProc.exitCode===null)gphotosProc.kill()}catch(e){}
    gphotosProc=null;
  }
  setGPhotosUI("idle");
};
var startGooglePhotosDock=function(owner,insetCss){
  try{
    if(!owner||owner.isDestroyed()||!gphotosProc||!gphotosRunning)return false;
    if(!fs.existsSync(GPDOCK_PS))return false;
    var h=owner.getNativeWindowHandle(),hval=h.length>=8?h.readBigUInt64LE(0).toString():String(h.readUInt32LE(0));
    var factor=1;try{factor=el.screen.getDisplayMatching(owner.getBounds()).scaleFactor||1}catch(e){}
    var inset=Math.max(0,Math.round((insetCss||149)*factor));
    var topClip=Math.round(30*factor);
    var gutter=Math.round(7*factor);
    try{fs.writeFileSync(GPINSET_FILE,String(inset))}catch(e){}
    var hp=spawn.call(cp,PS_EXE,["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-WindowStyle","Hidden","-File",GPDOCK_PS,"-Parent",hval,"-ChildPid",String(gphotosProc.pid),"-Inset",String(inset),"-InsetFile",GPINSET_FILE,"-TopClip",String(topClip),"-Gutter",String(gutter),"-TimeoutSeconds","20"],{windowsHide:true,stdio:["ignore","pipe","ignore"]});
    gphotosDock=hp;
    var got="";
    hp.stdout.setEncoding("utf8");
    hp.stdout.on("data",function(d){
      got+=d;
      if(gphotosDock===hp&&got.indexOf("DOCKED")>=0){gphotosDocked=true;gphotosLaunching=false;got="";setGPhotosUI("docked");return}
      if(gphotosDock===hp&&got.indexOf("FAILED no-browser-window")>=0){
        gphotosLaunching=false;gphotosRunning=false;
        try{if(gphotosProc&&gphotosProc.exitCode===null)gphotosProc.kill()}catch(e){}
        gphotosProc=null;
        try{el.shell.openExternal(gphotosUrl)}catch(e){}
        setGPhotosUI("failed");
        return;
      }
      if(gphotosDock===hp&&got.indexOf("FAILED")>=0&&gphotosLaunching){
        gphotosLaunching=false;
        setGPhotosUI("failed");
      }
    });
    hp.on("exit",function(){
      if(gphotosDock!==hp)return;
      gphotosDock=null;gphotosDocked=false;
      if(gphotosLaunching){
        gphotosLaunching=false;gphotosRunning=false;
        try{if(gphotosProc&&gphotosProc.exitCode===null)gphotosProc.kill()}catch(e){}
        gphotosProc=null;
        setGPhotosUI("failed");
        try{el.shell.openExternal(gphotosUrl)}catch(e){}
      }
    });
    hp.on("error",function(){
      if(gphotosDock!==hp)return;
      gphotosDock=null;gphotosDocked=false;
      if(gphotosLaunching){
        gphotosLaunching=false;gphotosRunning=false;
        try{if(gphotosProc&&gphotosProc.exitCode===null)gphotosProc.kill()}catch(e){}
        gphotosProc=null;
        try{el.shell.openExternal(gphotosUrl)}catch(e){}
        setGPhotosUI("failed");
      }
    });
    return true;
  }catch(e){gphotosDock=null;gphotosDocked=false;return false}
};
var openGooglePhotos=function(sourceWc,insetCss){
  try{
    if(icloudDocked||icloudLaunching||icloudRunning)try{stopICloudDock()}catch(e){}
    if(gphotosDocked||gphotosLaunching||gphotosRunning)return;
    gphotosOwner=sourceWc?el.BrowserWindow.fromWebContents(sourceWc):null;
    var browser=gphotosBrowser();
    if(!browser){setGPhotosUI("failed");el.shell.openExternal(gphotosUrl);return;}
    var profile=path.join(el.app.getPath("userData"),"google-photos-browser");
    var args=["--app="+gphotosUrl,"--user-data-dir="+profile,"--window-size=1280,900","--no-first-run","--no-default-browser-check","--disable-extensions","--disable-component-update"];
    var canDock=fs.existsSync(GPDOCK_PS)&&fs.existsSync(PS_EXE);
    if(canDock)args.push("--window-position=-32000,-32000");
    var gp=spawn.call(cp,browser,args,{detached:true,stdio:"ignore",windowsHide:false});
    gphotosProc=gp;
    gphotosRunning=true;gphotosLaunching=canDock;
    gp.on("error",function(){
      if(gphotosProc!==gp)return;
      gphotosProc=null;gphotosRunning=false;gphotosDocked=false;
      var wasLaunching=gphotosLaunching;gphotosLaunching=false;
      try{if(gphotosDock&&gphotosDock.exitCode===null)gphotosDock.kill()}catch(e){}
      if(wasLaunching){setGPhotosUI("failed");try{el.shell.openExternal(gphotosUrl)}catch(e){}}
      else setGPhotosUI("failed");
    });
    gp.on("exit",function(){
      if(gphotosProc!==gp)return;
      gphotosProc=null;gphotosRunning=false;
      var wasLaunching=gphotosLaunching;gphotosLaunching=false;gphotosDocked=false;
      try{if(gphotosDock&&gphotosDock.exitCode===null)gphotosDock.kill()}catch(e){}
      if(wasLaunching){setGPhotosUI("failed");try{el.shell.openExternal(gphotosUrl)}catch(e){}}
    });
    gp.unref();
    if(canDock){
      if(!startGooglePhotosDock(gphotosOwner,insetCss)){gphotosRunning=false;gphotosLaunching=false;gphotosProc=null;try{gp.kill()}catch(e){}setGPhotosUI("failed");try{el.shell.openExternal(gphotosUrl)}catch(e){}}
    }else setGPhotosUI("failed");
  }catch(e){gphotosProc=null;gphotosRunning=false;gphotosLaunching=false;setGPhotosUI("failed");try{el.shell.openExternal(gphotosUrl)}catch(_){}}
};

var setICloudUI=function(state){try{if(icloudOwner&&!icloudOwner.isDestroyed())icloudOwner.webContents.executeJavaScript("window.__vokICloudState&&window.__vokICloudState("+JSON.stringify(state)+")",true).catch(function(){})}catch(e){}};
var stopICloudDock=function(){
  var active=icloudDocked||icloudLaunching||(icloudDock&&icloudDock.exitCode===null);
  icloudDocked=false;icloudLaunching=false;
  try{if(icloudDock&&icloudDock.exitCode===null)icloudDock.kill()}catch(e){}
  icloudDock=null;
  if(active){
    icloudRunning=false;
    try{if(icloudProc&&icloudProc.exitCode===null)icloudProc.kill()}catch(e){}
    icloudProc=null;
  }
  setICloudUI("idle");
};
var startICloudDock=function(owner,insetCss){
  try{
    if(!owner||owner.isDestroyed()||!icloudProc||!icloudRunning)return false;
    if(!fs.existsSync(GPDOCK_PS))return false;
    var h=owner.getNativeWindowHandle(),hval=h.length>=8?h.readBigUInt64LE(0).toString():String(h.readUInt32LE(0));
    var factor=1;try{factor=el.screen.getDisplayMatching(owner.getBounds()).scaleFactor||1}catch(e){}
    var inset=Math.max(0,Math.round((insetCss||149)*factor));
    var topClip=Math.round(30*factor);
    var gutter=Math.round(7*factor);
    try{fs.writeFileSync(ICLOUD_INSET_FILE,String(inset))}catch(e){}
    var hp=spawn.call(cp,PS_EXE,["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-WindowStyle","Hidden","-File",GPDOCK_PS,"-Parent",hval,"-ChildPid",String(icloudProc.pid),"-Inset",String(inset),"-InsetFile",ICLOUD_INSET_FILE,"-TopClip",String(topClip),"-Gutter",String(gutter),"-TimeoutSeconds","20"],{windowsHide:true,stdio:["ignore","pipe","ignore"]});
    icloudDock=hp;
    var got="";
    hp.stdout.setEncoding("utf8");
    hp.stdout.on("data",function(d){
      got+=d;
      if(icloudDock===hp&&got.indexOf("DOCKED")>=0){icloudDocked=true;icloudLaunching=false;got="";setICloudUI("docked");return}
      if(icloudDock===hp&&got.indexOf("FAILED no-browser-window")>=0){
        icloudLaunching=false;icloudRunning=false;
        try{if(icloudProc&&icloudProc.exitCode===null)icloudProc.kill()}catch(e){}
        icloudProc=null;
        try{el.shell.openExternal(icloudUrl)}catch(e){}
        setICloudUI("failed");
        return;
      }
      if(icloudDock===hp&&got.indexOf("FAILED")>=0&&icloudLaunching){icloudLaunching=false;setICloudUI("failed")}
    });
    hp.on("exit",function(){
      if(icloudDock!==hp)return;
      icloudDock=null;icloudDocked=false;
      if(icloudLaunching){
        icloudLaunching=false;icloudRunning=false;
        try{if(icloudProc&&icloudProc.exitCode===null)icloudProc.kill()}catch(e){}
        icloudProc=null;
        setICloudUI("failed");
        try{el.shell.openExternal(icloudUrl)}catch(e){}
      }else if(icloudRunning){
        icloudRunning=false;
        try{if(icloudProc&&icloudProc.exitCode===null)icloudProc.kill()}catch(e){}
        icloudProc=null;
        setICloudUI("idle");
      }
    });
    hp.on("error",function(){
      if(icloudDock!==hp)return;
      icloudDock=null;icloudDocked=false;
      if(icloudLaunching){
        icloudLaunching=false;icloudRunning=false;
        try{if(icloudProc&&icloudProc.exitCode===null)icloudProc.kill()}catch(e){}
        icloudProc=null;
        try{el.shell.openExternal(icloudUrl)}catch(e){}
        setICloudUI("failed");
      }
    });
    return true;
  }catch(e){icloudDock=null;icloudDocked=false;return false}
};
var openICloudWeb=function(sourceWc,insetCss){
  try{
    if(icloudDocked){setICloudUI("docked");return}
    if(icloudLaunching||icloudRunning)return;
    if(gphotosDocked||gphotosLaunching||gphotosRunning)try{stopGooglePhotosDock()}catch(e){}
    icloudOwner=sourceWc?el.BrowserWindow.fromWebContents(sourceWc):null;
    var browser=gphotosBrowser();
    if(!browser){setICloudUI("failed");el.shell.openExternal(icloudUrl);return;}
    var profile=path.join(el.app.getPath("userData"),"icloud-photos-browser");
    var args=["--app="+icloudUrl,"--user-data-dir="+profile,"--window-size=1280,900","--no-first-run","--no-default-browser-check","--disable-extensions","--disable-component-update"];
    var canDock=fs.existsSync(GPDOCK_PS)&&fs.existsSync(PS_EXE);
    if(canDock)args.push("--window-position=-32000,-32000");
    var gp=spawn.call(cp,browser,args,{detached:true,stdio:"ignore",windowsHide:false});
    icloudProc=gp;
    icloudRunning=true;icloudLaunching=canDock;
    gp.on("error",function(){
      if(icloudProc!==gp)return;
      icloudProc=null;icloudRunning=false;icloudDocked=false;
      var wasLaunching=icloudLaunching;icloudLaunching=false;
      try{if(icloudDock&&icloudDock.exitCode===null)icloudDock.kill()}catch(e){}
      if(wasLaunching){setICloudUI("failed");try{el.shell.openExternal(icloudUrl)}catch(e){}}
      else setICloudUI("failed");
    });
    gp.on("exit",function(){
      if(icloudProc!==gp)return;
      icloudProc=null;icloudRunning=false;
      var wasLaunching=icloudLaunching;icloudLaunching=false;icloudDocked=false;
      try{if(icloudDock&&icloudDock.exitCode===null)icloudDock.kill()}catch(e){}
      if(wasLaunching){setICloudUI("failed");try{el.shell.openExternal(icloudUrl)}catch(e){}}
      else setICloudUI("idle");
    });
    gp.unref();
    if(canDock){
      if(!startICloudDock(icloudOwner,insetCss)){icloudRunning=false;icloudLaunching=false;icloudProc=null;try{gp.kill()}catch(e){}setICloudUI("failed");try{el.shell.openExternal(icloudUrl)}catch(e){}}
    }else setICloudUI("failed");
  }catch(e){icloudProc=null;icloudRunning=false;icloudLaunching=false;setICloudUI("failed");try{el.shell.openExternal(icloudUrl)}catch(_){}}
};

el.app.on("before-quit",function(){audioStop(true);try{stopGooglePhotosDock()}catch(e){}try{stopICloudDock()}catch(e){}});
el.app.on("web-contents-created",function(e,wc){wc.on("dom-ready",function(){inject(wc);pushAudio([wc])});wc.on("console-message",function(ev,level,msg){if(!mine(wc))return;
  if(typeof msg==="string"&&msg.indexOf("__VOK_AUDIO__")===0)audioMsg(msg.slice(13));else if(typeof msg==="string"&&msg.indexOf("__VOK_GOOGLE_PHOTOS_INSET__:")===0){
    if((gphotosDocked||gphotosLaunching)&&gphotosOwner&&!gphotosOwner.isDestroyed()){
      try{
        var ci=parseInt(msg.split(":")[1],10),cf=1;
        try{cf=el.screen.getDisplayMatching(gphotosOwner.getBounds()).scaleFactor||1}catch(e){}
        if(!isNaN(ci))fs.writeFileSync(GPINSET_FILE,String(Math.max(0,Math.round(ci*cf))));
      }catch(e){}
    }
  }else if(typeof msg==="string"&&msg.indexOf("__VOK_ICLOUD_WEB__")===0){var ipcs=msg.split(":");openICloudWeb(wc,parseInt(ipcs[1],10)||149)}else if(msg==="__VOK_ICLOUD_CLOSE__")stopICloudDock();else if(typeof msg==="string"&&msg.indexOf("__VOK_ICLOUD_INSET__:")===0){
    if((icloudDocked||icloudLaunching)&&icloudOwner&&!icloudOwner.isDestroyed()){
      try{
        var ici=parseInt(msg.split(":")[1],10),icf=1;
        try{icf=el.screen.getDisplayMatching(icloudOwner.getBounds()).scaleFactor||1}catch(e){}
        if(!isNaN(ici))fs.writeFileSync(ICLOUD_INSET_FILE,String(Math.max(0,Math.round(ici*icf))));
      }catch(e){}
    }
  }else if(typeof msg==="string"&&msg.indexOf("__VOK_GOOGLE_PHOTOS__")===0){var pcs=msg.split(":");openGooglePhotos(wc,parseInt(pcs[1],10)||149)}else if(msg==="__VOK_GOOGLE_PHOTOS_CLOSE__")stopGooglePhotosDock();else if(msg==="__VOK_CHECK_UPDATES__")manualCheck(wc);else if(msg==="__VOK_OPEN_GITHUB__"){try{el.shell.openExternal(REPO_URL)}catch(e){}}})});
/* Ask the background helper (if installed) to look for a newer translation now that the app has started. */
var nudge=function(){wake("launch-request")};
el.app.whenReady().then(function(){fetchInfo();setInterval(fetchInfo,6*3600*1000);setTimeout(nudge,15000)}).catch(function(){});
}catch(e){}})();
