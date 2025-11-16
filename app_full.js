
(function(){
const e = React.createElement;
const { useState, useEffect, useRef } = React;

function App(){
  const [mode,setMode]=useState('taichi');
  const [running,setRunning]=useState(false);
  const [secondsLeft,setSecondsLeft]=useState(600);
  const timerRef=useRef(null);
  const [reminders,setReminders]=useState(()=>{ try { return JSON.parse(localStorage.getItem('ea_reminders_full')||'[]'); } catch(e){ return []; } });
  const [tick,setTick]=useState(Date.now());
  const audioStart=useRef(null); const audioEnd=useRef(null);
  const [spotifyUser,setSpotifyUser]=useState(null);
  const [accessToken,setAccessToken]=useState(null);
  const [playback,setPlayback]=useState(null);

  useEffect(()=>{ if(running){ timerRef.current=setInterval(()=>setSecondsLeft(s=>s>0?s-1:0),1000);} else clearInterval(timerRef.current); return ()=>clearInterval(timerRef.current); },[running]);
  useEffect(()=>{ localStorage.setItem('ea_reminders_full', JSON.stringify(reminders)); },[reminders]);
  useEffect(()=>{ const id=setInterval(()=>setTick(Date.now()),15000); return ()=>clearInterval(id); },[]);
  useEffect(()=>{ const now=new Date(); reminders.forEach(r=>{ if(r.enabled){ const [h,m]=r.time.split(':').map(x=>parseInt(x,10)); if(now.getHours()===h && now.getMinutes()===m){ const key=`ea_notified_${r.id}_${now.toDateString()}`; if(!sessionStorage.getItem(key)){ sessionStorage.setItem(key,'1'); notifyUser('Hora de tu rutina', `Es momento de ${r.mode}`); if(audioStart.current) audioStart.current.play(); } } } }); },[tick,reminders]);
  useEffect(()=>{ audioStart.current=document.getElementById('start_beep'); audioEnd.current=document.getElementById('end_beep'); },[]);

  // Spotify init (handle redirect)
  useEffect(()=>{
    SpotifyPKCE.handleRedirect().then(payload=>{
      if(payload && payload.access_token){ setAccessToken(payload.access_token); fetchProfile(payload.access_token); }
      else { const stored=JSON.parse(localStorage.getItem('ea_spotify_tokens')||'null'); if(stored && stored.access_token){ setAccessToken(stored.access_token); fetchProfile(stored.access_token); } }
    });
    const id = setInterval(()=>{ if(accessToken) fetchPlayback(accessToken); },8000);
    return ()=>clearInterval(id);
  },[accessToken]);

  async function fetchProfile(token){ try{ const r = await fetch('https://api.spotify.com/v1/me', { headers: { Authorization: 'Bearer ' + token }}); if(r.ok){ const d = await r.json(); setSpotifyUser(d); } } catch(e){ console.error(e); } }
  async function fetchPlayback(token){ try{ const r = await fetch('https://api.spotify.com/v1/me/player', { headers: { Authorization: 'Bearer ' + token }}); if(r.status===204){ setPlayback(null); return; } if(r.ok){ const d = await r.json(); setPlayback(d); } } catch(e){ console.error(e); } }

  function notifyUser(title, body){ if('Notification' in window && Notification.permission === 'granted'){ new Notification(title, { body }); } speak(body); }
  function requestNotif(){ if('Notification' in window){ Notification.requestPermission().then(p=>alert('Permiso: '+p)); } else alert('Notifs no soportadas'); }
  function speak(text){ if(!('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text); u.rate = 0.95; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); }

  function toggleTimer(){ if(!running){ if(audioStart.current) audioStart.current.play(); speak('Iniciando rutina de diez minutos. Mantén respiración controlada.'); } else speak('Rutina pausada.'); setRunning(r=>!r); }
  function resetTimer(){ setSecondsLeft(600); setRunning(false); if(audioEnd.current) audioEnd.current.play(); }

  function addReminder(time, modeSel){ const id = Math.random().toString(36).slice(2,9); setReminders(r=>[...r,{id,time,mode:modeSel,enabled:true}]); }
  function toggleReminder(id){ setReminders(r=>r.map(it=>it.id===id?{...it,enabled:!it.enabled}:it)); }
  function removeReminder(id){ setReminders(r=>r.filter(it=>it.id!==id)); }

  function startSpotifyLogin(){ SpotifyPKCE.initAuth(); }
  function logoutSpotify(){ SpotifyPKCE.logout(); setSpotifyUser(null); setAccessToken(null); setPlayback(null); }

  async function playOnActiveDevice(){ if(!accessToken) return alert('Inicia sesión en Spotify primero'); try{ const body = JSON.stringify({ uris: ['spotify:track:6rqhFgbbKwnb9MLmUQDhG6'] }); await fetch('https://api.spotify.com/v1/me/player/play', { method:'PUT', headers:{ Authorization: 'Bearer ' + accessToken, 'Content-Type':'application/json' }, body }); fetchPlayback(accessToken); } catch(e){ console.error(e); } }
  async function togglePlay(){ if(!accessToken) return alert('Inicia sesión en Spotify primero'); if(!playback) return alert('No hay reproducción activa'); try{ if(playback.is_playing){ await fetch('https://api.spotify.com/v1/me/player/pause', { method:'PUT', headers:{ Authorization: 'Bearer ' + accessToken }}); } else { await fetch('https://api.spotify.com/v1/me/player/play', { method:'PUT', headers:{ Authorization: 'Bearer ' + accessToken }}); } fetchPlayback(accessToken); } catch(e){ console.error(e); } }

  const routines = {
    taichi: [
      { title: 'Tai Chi — Balance básico', steps: ['Párate erguido','Respira profundo','Paso lento y controlado'], video:'videos/taichi1.mp4' },
      { title: 'Tai Chi — Círculo de brazos', steps: ['Coordina brazos y pasos','Respira abdomen'], video:'videos/taichi2.mp4' }
    ],
    military: [
      { title: 'Sentadillas controladas', steps: ['Pies al ancho','Baja con control','Sube sin bloqueo'], video:'videos/squat.mp4' },
      { title: 'Flexiones modificadas', steps: ['Manos ancho hombros','Apoya rodillas si hace falta'], video:'videos/pushup.mp4' }
    ]
  };

  return e('div',{className:'app'},
    e('header', null, e('img',{src:'icon-192.png', className:'logo', alt:'logo'}), e('div', null, e('h1', null, 'Ejercicios Andrés'), e('div',{className:'small'},'10 min diarios — Tai Chi & Fuerza'))),
    e('div',{className:'controls'}, e('button',{className:'button', onClick:()=>setMode('taichi')}, 'Tai Chi'), e('button',{className:'secondary', onClick:()=>setMode('military')}, 'Fuerza'), e('button',{className:'secondary', onClick:requestNotif}, 'Permitir Notifs')),

    e('div',{className:'card'}, e('div',{className:'timer'}, formatTime(secondsLeft)), e('div',{className:'row'}, e('button',{className:'button', onClick:toggleTimer}, running? 'Pausar' : 'Iniciar'), e('button',{className:'secondary', onClick:resetTimer}, 'Reiniciar'), e('button',{className:'secondary', onClick:()=>speak('Calienta dos minutos antes.')}, 'Guía de audio'))),

    e('div',{className:'card'}, e('h2', null, 'Rutinas'), e('ul',{className:'routine-list'}, routines[mode].map((r,i)=> e('li',{key:i}, e('strong',null,r.title), e('div',null,r.steps.join(' • ')), e('div',{className:'video-placeholder'}, 'Video placeholder — reemplaza con MP4 real'), e('div', null, e('button',{className:'secondary', onClick:()=>speak('Ahora: '+r.title+'. '+r.steps.join('. '))}, 'Guía de audio')))))),
    
    e('div',{className:'card'}, e('h2', null, 'Recordatorios — Calendario avanzado'), e(ReminderForm,{onAdd:addReminder}), e('div', {style:{marginTop:10}}, reminders.map(r=> e('div',{key:r.id,className:'reminder-item'}, e('div', null, e('strong', null, r.time), ' — ', r.mode), e('div', null, e('button',{className:'secondary', onClick:()=>toggleReminder(r.id)}, r.enabled? 'Apagar': 'Encender'), e('button',{className:'secondary', onClick:()=>removeReminder(r.id)}, 'Eliminar')))))),
    
    e('div',{className:'card'}, e('h2', null, 'Spotify — Integración'), spotifyUser ? e('div', null, e('strong', null, 'Conectado: '+spotifyUser.display_name), e('div', null, e('button',{className:'secondary', onClick:logoutSpotify}, 'Cerrar sesión'))) : e('div', null, e('button',{className:'button', onClick:startSpotifyLogin}, 'Conectar con Spotify (login)')), e('div',{className:'spotify-controls'}, e('button',{className:'secondary', onClick:playOnActiveDevice}, 'Iniciar reproducción ejemplo'), e('button',{className:'secondary', onClick:togglePlay}, 'Play/Pause')), e('div', {className:'small'}, playback && playback.device? 'Reproduciendo en: '+playback.device.name : 'Ningún dispositivo activo')),

    e('footer',{className:'footer'}, 'Consejo: consulta a tu médico si tienes condiciones crónicas.'),
    e('audio',{id:'start_beep', src:'audio/start_beep.wav', preload:'auto'}),
    e('audio',{id:'end_beep', src:'audio/end_beep.wav', preload:'auto'})
  );
}

function ReminderForm({onAdd}){
  const [time,setTime]=React.useState('07:00');
  const [mode,setMode]=React.useState('taichi');
  return React.createElement('div',{className:'row'}, React.createElement('input',{type:'time', value:time, onChange:e=>setTime(e.target.value)}), React.createElement('select',{value:mode,onChange:e=>setMode(e.target.value)}, React.createElement('option',{value:'taichi'},'Tai Chi'), React.createElement('option',{value:'military'},'Fuerza')), React.createElement('button',{className:'button', onClick:()=>onAdd(time,mode)}, 'Agregar') );
}

function formatTime(s){ const mm = Math.floor(s/60).toString().padStart(2,'0'); const ss = (s%60).toString().padStart(2,'0'); return `${mm}:${ss}`; }

ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(App));
})();