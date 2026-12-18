(() => {
  'use strict';
  const settings = window.INVITE_CONFIG;
  const defaults = {...settings.details};
  const copy = settings.text;
  const interpolate = (text, values) => text.replace(/\{(\w+)\}/g, (_, key) => values[key] ?? '');
  const storageKey = 'sacred-wedding-invitation-v1';
  const $ = id => document.getElementById(id);
  const configKeys = Object.keys(defaults);
  const storageKeyForConfig = storageKey + ':' + JSON.stringify(defaults);
  const readConfig = value => {
    if(!value || typeof value !== 'object') return {...defaults};
    return Object.fromEntries(configKeys.map(k=>[k,typeof value[k]==='string'?value[k].slice(0,2000):defaults[k]]));
  };
  const encode = value => {
    const bytes = new TextEncoder().encode(JSON.stringify(value));
    let binary = ''; for(const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  };
  const decode = value => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(value.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
  let config = {...defaults}, guest = !settings.features.editor || !!window.__INVITE_CONFIG;
  try {
    const embedded = window.__INVITE_CONFIG;
    const hash = new URLSearchParams(location.hash.slice(1));
    if(embedded) config=readConfig(embedded);
    else if(hash.has('invitation')) {config=readConfig(decode(hash.get('invitation')));guest=true;}
    else if(settings.features.editor){const saved=localStorage.getItem(storageKeyForConfig);if(saved)config=readConfig(JSON.parse(saved));}
  } catch(e) { console.warn('Using the sample invitation.',e); }
  const form = $('editor-form'), editor=$('editor'), overlay=$('editor-overlay'), main=$('invitation'), cover=$('cover');
  let opened = false, lastFocus = null;
  const formatDate = date => new Date(date+'T12:00:00Z').toLocaleDateString(settings.locale,{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(value+'T12:00:00Z').getTime());
  const formatTime = time => { const [h,m]=time.split(':').map(Number);return (h%12||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM'); };
  const safeUrl = value => { try{if(!value || !value.trim())return '';const u=new URL(value,document.baseURI);return (['https:','http:'].includes(u.protocol) || (u.protocol==='data:' && /^data:image\//i.test(value)))?u.href:'';}catch{return '';} };
  const dateObj = () => new Date(config.date+'T'+config.time+':00+05:30');
  function renderCalendar(){
    const d=new Date(config.date+'T12:00:00Z'), year=d.getUTCFullYear(), month=d.getUTCMonth(), day=d.getUTCDate();
    $('cal-title').textContent=d.toLocaleDateString(settings.locale,{month:'long',year:'numeric',timeZone:'UTC'});
    const parent=$('calendar'); parent.replaceChildren();
    for(const name of settings.weekdays) {const el=document.createElement('div');el.className='weekday';el.textContent=name;parent.append(el);}
    const first=new Date(Date.UTC(year,month,1)).getUTCDay(), days=new Date(Date.UTC(year,month+1,0)).getUTCDate();
    for(let i=0;i<first;i++){const el=document.createElement('div');el.setAttribute('aria-hidden','true');parent.append(el);}
    for(let n=1;n<=days;n++){const el=document.createElement('div');el.className='calday'+(n===day?' selected':'');el.textContent=n;if(n===day)el.setAttribute('aria-label',n+' — '+copy.weddingDay);parent.append(el);}
  }
  function tick(){
    const ms=dateObj()-Date.now(), remaining=Math.max(0,Math.floor(ms/1000));
    const nums=[Math.floor(remaining/86400),Math.floor(remaining%86400/3600),Math.floor(remaining%3600/60),remaining%60];
    ['days','hours','minutes','seconds'].forEach((k,i)=>$(k).textContent=String(nums[i]).padStart(2,'0'));
    $('count-status').textContent=ms<=0?copy.countdownComplete:'';
  }
  function render(){
    if(!validDate(config.date))config.date=defaults.date;
    if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(config.time))config.time=defaults.time;
    document.title=config.bride+' & '+config.groom+' | '+copy.titleSuffix;
    document.querySelectorAll('[data-bind]').forEach(el=>el.textContent=config[el.dataset.bind]||'');
    document.querySelectorAll('[data-date]').forEach(el=>el.textContent=formatDate(config.date));
    document.querySelectorAll('[data-time]').forEach(el=>el.textContent=formatTime(config.time));
    $('cover-date').textContent=config.date.split('-').reverse().join(' · ');
    $('bride-full').textContent=config.brideFull; $('groom-full').textContent=config.groomFull;
    $('blessing-copy').textContent=config.blessing; $('invitation-copy').textContent=config.invitation; $('traditional-detail').textContent=config.traditional;
    $('dinner-card').hidden=!config.dinner.trim();$('reception-card').hidden=!config.reception.trim();
    const map=safeUrl(config.map) || (config.venue.trim()?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(config.venue+' '+config.address):'');
    $('directions').hidden=!map;if(map)$('directions').href=map;else $('directions').removeAttribute('href');
    const photo=safeUrl(config.photo), photoWrap=$('couple-photo-wrap');photoWrap.hidden=!photo;
    $('couple-photo').onerror=()=>{photoWrap.hidden=true;};
    if(photo)$('couple-photo').src=photo;else $('couple-photo').removeAttribute('src');
    document.querySelector('meta[name="description"]').content=config.invitation;
    document.querySelectorAll('[data-text]').forEach(el=>el.textContent=copy[el.dataset.text] || '');
    document.querySelectorAll('[data-alt]').forEach(el=>el.alt=settings.imageAlt[el.dataset.alt] || '');
    document.querySelectorAll('[data-image]').forEach(el=>{const url=safeUrl(settings.images[el.dataset.image]);if(url)el.src=url;else el.removeAttribute('src');});
    for(const [key,path] of Object.entries(settings.images)){
      const url=safeUrl(path);document.documentElement.style.setProperty('--art-'+key,url?'url('+JSON.stringify(url)+')':'none');
    }
    for(const [key,value] of Object.entries({mar:settings.theme.maroon,bg:settings.theme.deep,bg2:settings.theme.maroon,goldL:settings.theme['light-gold'],paper2:settings.theme.ivory}))document.documentElement.style.setProperty('--'+key,value);
    for(const [key,value] of Object.entries(settings.theme))document.documentElement.style.setProperty('--'+key,value);
    for(const [key,image] of [['cover','cover'],['hero','hero']]){
      const url=safeUrl(settings.images[image]);
      document.documentElement.style.setProperty('--'+key+'-image',url?'url('+JSON.stringify(url)+')':'none');
    }
    $('calendar').hidden=!settings.features.calendar;
    $('calendar').setAttribute('aria-label',copy.calendarLabel);
    $('countdown-wrap').hidden=!settings.features.countdown;
    document.querySelector('.countdown').setAttribute('aria-label',copy.countdownLabel);
    musicButton.hidden=!settings.features.music;
    musicButton.querySelector('span').textContent=musicOn?copy.musicOn:copy.musicOff;
    musicButton.setAttribute('aria-label',musicOn?copy.turnMusicOff:copy.turnMusicOn);
    musicButton.title=musicOn?copy.turnMusicOff:copy.turnMusicOn;
    renderCalendar();tick();
  }
  function populateForm(){configKeys.forEach(k=>{const field=form.elements.namedItem(k);if(field)field.value=config[k];});}
  function showEditor(){lastFocus=document.activeElement;populateForm();editor.hidden=false;overlay.hidden=false;editor.scrollTop=0;$('editor-status').textContent='';document.body.style.overflow='hidden';$('editor-close').focus(); if(opened)main.inert=true; cover.inert=true;}
  function hideEditor(){editor.hidden=true;overlay.hidden=true;document.body.style.overflow='';main.inert=!opened;cover.inert=opened;if(lastFocus&&!lastFocus.hidden)lastFocus.focus();}
  function status(message){$('editor-status').textContent=message;}
  function save(data){config=readConfig(data);try{localStorage.setItem(storageKeyForConfig,JSON.stringify(config));}catch(e){console.warn('Local save unavailable.',e);} render();}
  function petals(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return; const parent=$('petals');parent.replaceChildren();for(let i=0;i<26;i++){const el=document.createElement('span');el.className='petal';el.style.setProperty('--x', Math.random()*100+'%');el.style.setProperty('--delay', Math.random()*1.8+'s');el.style.setProperty('--time', 2.5+Math.random()*3+'s');el.style.setProperty('--drift', (Math.random()-.5)*190+'px');el.style.setProperty('--color',['#ce5a65','#e8ba4d','#e98b39','#f1d1a6'][i%4]);parent.append(el);}setTimeout(()=>parent.replaceChildren(),7600);}
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('.hero-inner > *').forEach((el,index)=>el.style.setProperty('--i',index));
  document.querySelectorAll('.pair .person,.ev .frame,.duo .arch').forEach(el=>{
    el.classList.add('reveal-item');
    el.style.setProperty('--reveal-delay',Math.min([...el.parentElement.children].indexOf(el)*100,250)+'ms');
  });
  const revealElements = document.querySelectorAll('.reveal,.reveal-item');
  if('IntersectionObserver' in window && !reducedMotion.matches){
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}
    },{threshold:.08});
    revealElements.forEach(el=>observer.observe(el));
  } else revealElements.forEach(el=>el.classList.add('visible'));
  reducedMotion.addEventListener('change',event=>{if(event.matches)revealElements.forEach(el=>el.classList.add('visible'));});
  let scrollFrame = null;
  function updateProgress(){
    const height=document.documentElement.scrollHeight-innerHeight;
    $('bar').style.transform='scaleX('+(height>0?Math.min(1,Math.max(0,scrollY/height)):0)+')';
    scrollFrame=null;
  }
  window.addEventListener('scroll',()=>{if(scrollFrame===null)scrollFrame=requestAnimationFrame(updateProgress);},{passive:true});
  window.addEventListener('resize',updateProgress);
  updateProgress();
  function openInvitation(){
    if(opened)return;opened=true;startMusic();document.body.classList.add('opened');document.body.classList.remove('sealed');cover.classList.add('opening');cover.inert=true;main.inert=false;main.removeAttribute('aria-hidden');document.querySelector('.hero-inner').classList.add('visible');window.scrollTo(0,0);petals();setTimeout(()=>{cover.hidden=true;},2300);
  }
  $('open-btn').addEventListener('click',openInvitation);
  document.querySelectorAll('a[href="#blessings"],a[href="#home"]').forEach(link=>link.addEventListener('click',e=>{
    e.preventDefault();document.querySelector(link.getAttribute('href')).scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  }));
  $('edit-toggle').addEventListener('click',showEditor);
  $('editor-close').addEventListener('click',hideEditor);overlay.addEventListener('click',hideEditor);
  document.addEventListener('keydown',e=>{
    if(editor.hidden)return;
    if(e.key==='Escape')hideEditor();
    else if(e.key==='Tab'){
      const els=[...editor.querySelectorAll('button,input,textarea,a[href]')].filter(el=>!el.disabled&&!el.hidden);
      if(e.shiftKey&&document.activeElement===els[0]){els.at(-1).focus();e.preventDefault();}
      else if(!e.shiftKey&&document.activeElement===els.at(-1)){els[0].focus();e.preventDefault();}
    }
  });
  form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;save(Object.fromEntries(new FormData(form)));hideEditor();if(!opened)window.scrollTo(0,0);});
  $('reset-btn').addEventListener('click',()=>{if(!confirm('Reset the invitation to the details in config.js?'))return;save(defaults);populateForm();status('Configured details restored.');});
  function guestLink(){const url=new URL(location.href);url.hash='invitation='+encode(config);return url.href;}
  $('share-btn').addEventListener('click',async()=>{
    const link=guestLink();
    try {await navigator.clipboard.writeText(link);status('Guest link copied. It includes your saved details.');}
    catch {prompt('Copy this personalized guest link:',link);status('Guest link ready to copy.');}
  });
  function download(name,content,mime){const url=URL.createObjectURL(new Blob([content],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
  $('calendar-button').addEventListener('click',()=>{
    const iso=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
    const escapeIcs=x=>x.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
    const start=dateObj();
    const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Sacred Wedding//Invitation//EN','BEGIN:VEVENT','UID:'+Date.now()+'@wedding-invitation','DTSTAMP:'+iso(new Date()),'DTSTART:'+iso(start),'SUMMARY:'+escapeIcs(interpolate(copy.calendarSummary,config)),'LOCATION:'+escapeIcs(config.venue+', '+config.address),'DESCRIPTION:'+escapeIcs(interpolate(copy.calendarDescription,{...config,time:formatTime(config.time)})),'END:VEVENT','END:VCALENDAR',''].join('\r\n');
    download('wedding-invitation.ics',ics,'text/calendar;charset=utf-8');
  });
  async function toData(path){const resp=await fetch(path);if(!resp.ok)throw Error('Missing invitation asset');const blob=await resp.blob();return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});}
  $('download-btn').addEventListener('click',async()=>{
    const btn=$('download-btn');btn.disabled=true;status('Preparing the standalone invitation…');
    try {
      const fetchText=async path=>{const response=await fetch(path);if(!response.ok)throw Error('Missing '+path);return response.text();};
      const [html,css,js]=await Promise.all(['index.html','style.css','script.js'].map(fetchText));
      const exportSettings=JSON.parse(JSON.stringify({...settings,details:config,features:{...settings.features,editor:false}}));
      await Promise.all(Object.entries(exportSettings.images).map(async([key,path])=>{if(path)exportSettings.images[key]=await toData(path);}));
      if(config.photo)exportSettings.details.photo=await toData(config.photo);
      if(settings.features.music && settings.music.src)exportSettings.music.src=await toData(settings.music.src);
      const safeConfig=JSON.stringify(exportSettings).replace(/</g,'\\u003c');
      const content=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>')
        .replace('<script src="config.js"><\/script>',()=>'<script>window.INVITE_CONFIG='+safeConfig+';<\/script>')
        .replace('<script src="script.js"><\/script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'<\/script>');
      const filename=(config.bride+'-weds-'+config.groom).toLowerCase().replace(/[^a-z0-9-]+/g,'-')+'.html';
      download(filename,content,'text/html;charset=utf-8');status('Standalone wedding invitation downloaded.');
    } catch(err){status('Could not download the invitation. Please try again.');console.error(err);}
    finally{btn.disabled=false;}
  });
  const musicButton=$('sound-toggle'), backgroundMusic=$('background-music');
  let musicOn=false;
  backgroundMusic.src=settings.music.src;
  backgroundMusic.volume=Math.min(1,Math.max(0,Number(settings.music.volume) || 0));
  backgroundMusic.loop=settings.music.loop !== false;
  backgroundMusic.preload=settings.features.music?'metadata':'none';
  function syncMusicButton(){
    musicOn=!backgroundMusic.paused && !backgroundMusic.ended && !backgroundMusic.error;
    musicButton.setAttribute('aria-pressed',String(musicOn));
    musicButton.setAttribute('aria-label',musicOn?copy.turnMusicOff:copy.turnMusicOn);
    musicButton.title=musicOn?copy.turnMusicOff:copy.turnMusicOn;
    musicButton.querySelector('span').textContent=musicOn?copy.musicOn:copy.musicOff;
    musicButton.classList.toggle('playing',musicOn);
  }
  function startMusic(){
    if(!settings.features.music)return;
    // Start directly in the tap handler so mobile browsers allow playback.
    const playback=backgroundMusic.play();
    if(playback)playback.catch(error=>{
      syncMusicButton();
      if(error.name!=='AbortError')console.warn('Music playback unavailable.',error);
    });
  }
  ['play','pause','ended','error'].forEach(event=>backgroundMusic.addEventListener(event,syncMusicButton));
  musicButton.addEventListener('click',()=>{
    if(backgroundMusic.paused)startMusic();else backgroundMusic.pause();
  });
  if(guest){$('edit-toggle').hidden=true;editor.hidden=true;overlay.hidden=true;}
  render();setInterval(tick,1000);
})();

