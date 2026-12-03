const form=document.getElementById('episode-form');
const result=document.getElementById('episode-result');
const empty=document.getElementById('empty-state');
const actions=document.getElementById('output-actions');
const subtitle=document.getElementById('output-subtitle');
const readButton=document.getElementById('read-button');
const downloadButton=document.getElementById('download-button');
let currentEpisode=null;
const characters=['Nubi','Tita','Pipo'];
const lessonText={amistad:'La amistad crece cuando nos ayudamos.',colores:'Los colores hacen que el mundo sea divertido.',numeros:'Contar juntos puede ser una aventura.',naturaleza:'La naturaleza necesita nuestro cariño.',emociones:'Todas las emociones merecen ser escuchadas.',compartir:'Compartir hace felices a nuestros amigos.'};
function cleanTopic(value){return value.trim().replace(/[.!?]+$/,'');}
function createScenes(topic,lesson,tone,duration){
 const idea=cleanTopic(topic);
 const calm=tone==='calmado';
 const musical=tone==='musical';
 const mood=calm?'con una sonrisa tranquila':musical?'dando una pequeña vuelta de baile':'muy emocionados';
 const scenes=[
  {title:'Una idea brillante',stage:'Inicio · Un lugar lleno de magia',lines:[['Nubi',`¡Hola, amigos! Hoy tengo una idea: ${idea.toLowerCase()}.`],['Tita','¡Qué emocionante! ¿Lo descubrimos juntos?'],['Pipo','¡Sííí! ¡Vamos, vamos!']]},
  {title:'Comienza la aventura',stage:'Exploración · Todos participan',lines:[['Tita',`Primero vamos a mirar con atención ${mood}.`],['Nubi','¡Miren lo que encontramos! Cada detalle nos enseña algo nuevo.'],['Pipo','¡Yo también quiero probar!']]},
  {title:'Un pequeño reto',stage:'Descubrimiento · Aprender jugando',lines:[['Pipo','¡Oh! ¿Y si no nos sale a la primera?'],['Tita','No pasa nada. Podemos intentarlo despacito y ayudarnos.'],['Nubi','¡Juntos somos un gran equipo!']]},
  {title:'La gran solución',stage:'Momento especial · Cooperación',lines:[['Nubi','¡Lo conseguimos! ¡Miren qué bonito quedó!'],['Tita',lessonText[lesson]],['Pipo','¡Otra vez! ¡Aprendimos jugando!']]},
  {title:'Hasta la próxima',stage:'Final · Despedida cariñosa',lines:[['Tita','Hoy descubrimos que cada aventura tiene algo bonito que enseñarnos.'],['Nubi','Gracias por acompañarnos, amiguitos.'],['Pipo','¡Adiós! ¡Hasta la próxima aventura!']]}
 ];
 if(duration==='1')return scenes.slice(0,3);
 if(duration==='5')return scenes.concat([{title:'Un recuerdo feliz',stage:'Cierre · Repetimos lo aprendido',lines:[['Nubi','¿Qué fue lo que más te gustó?'],['Tita','Recuerda: aprender puede ser muy divertido.'],['Pipo','¡Choca esos cinco! ¡Hasta pronto!']]}]);
 return scenes;
}
function renderEpisode(episode){
 result.innerHTML='';
 const title=document.createElement('h3');title.className='episode-title';title.textContent=episode.title;result.appendChild(title);
 const intro=document.createElement('p');intro.className='episode-intro';intro.textContent=`Episodio para niños de 2 a 4 años · ${episode.duration} minuto(s) aproximados · Enseñanza: ${episode.lessonLabel}`;result.appendChild(intro);
 const list=document.createElement('div');list.className='scene-list';
 episode.scenes.forEach((scene,index)=>{
  const card=document.createElement('article');card.className='scene-card';
  const number=document.createElement('div');number.className='scene-number';number.textContent=String(index+1).padStart(2,'0');
  const body=document.createElement('div');
  const stage=document.createElement('div');stage.className='stage';stage.textContent=scene.stage;
  const heading=document.createElement('h3');heading.textContent=scene.title;body.append(stage,heading);
  scene.lines.forEach(([speaker,line])=>{const p=document.createElement('p');p.className='dialogue';const b=document.createElement('b');b.textContent=speaker+': ';p.append(b,document.createTextNode(line));body.appendChild(p)});
  card.append(number,body);list.appendChild(card);
 });
 result.appendChild(list);
 const foot=document.createElement('div');foot.className='scene-footer';foot.innerHTML='<span>✦ Guion creado con CreatorContent</span><span>Personajes: Nubi · Tita · Pipo</span>';result.appendChild(foot);
}
form.addEventListener('submit',event=>{
 event.preventDefault();
 const idea=document.getElementById('idea').value;
 const duration=document.getElementById('duration').value;
 const lesson=document.getElementById('lesson').value;
 const tone=document.getElementById('tone').value;
 if(!idea.trim())return;
 const labels={amistad:'Amistad',colores:'Colores y formas',numeros:'Números',naturaleza:'Naturaleza',emociones:'Emociones',compartir:'Compartir'};
 currentEpisode={title:idea.trim().replace(/^./,c=>c.toUpperCase()),idea,duration,lessonLabel:labels[lesson],scenes:createScenes(idea,lesson,tone,duration)};
 renderEpisode(currentEpisode);empty.hidden=true;result.hidden=false;actions.hidden=false;
 subtitle.textContent='Tu guion está listo. Puedes escucharlo o descargarlo.';
 document.getElementById('library').scrollIntoView({behavior:'smooth',block:'start'});
});
function episodeText(){if(!currentEpisode)return '';return currentEpisode.title+'\n\n'+currentEpisode.scenes.map((s,i)=>'ESCENA '+(i+1)+': '+s.title+'\n'+s.lines.map(([name,line])=>name+': '+line).join('\n')).join('\n\n')}
readButton.addEventListener('click',()=>{
 if(!currentEpisode)return;
 if(!('speechSynthesis'in window)){alert('La narración por voz no está disponible en este navegador.');return}
 window.speechSynthesis.cancel();
 const utterance=new SpeechSynthesisUtterance(episodeText());
 utterance.lang='es-ES';utterance.rate=.88;utterance.pitch=1.12;
 const voices=window.speechSynthesis.getVoices();
 const spanish=voices.find(v=>v.lang.toLowerCase().startsWith('es'));
 if(spanish)utterance.voice=spanish;
 window.speechSynthesis.speak(utterance);
});
downloadButton.addEventListener('click',()=>{
 if(!currentEpisode)return;
 const blob=new Blob([episodeText()],{type:'text/plain;charset=utf-8'});
 const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='creatorcontent-guion.txt';a.click();URL.revokeObjectURL(url);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&'speechSynthesis'in window)window.speechSynthesis.pause()});
const videoButton=document.getElementById('video-button');
const coverButton=document.getElementById('cover-button');
const videoWorkspace=document.getElementById('video-workspace');
const videoStatus=document.getElementById('video-status');
const sceneCanvas=document.getElementById('scene-canvas');
const sceneCtx=sceneCanvas.getContext('2d');
const finalVideo=document.getElementById('final-video');
let renderedVideoUrl=null;
function drawIllustratedScene(sceneIndex,progress=0){
 const w=sceneCanvas.width,h=sceneCanvas.height,scene=currentEpisode.scenes[sceneIndex];
 const grad=sceneCtx.createLinearGradient(0,0,w,h);
 grad.addColorStop(0,['#30285f','#3c6380','#4c7c83','#534879','#35506e','#72558d'][sceneIndex%6]);
 grad.addColorStop(1,'#e6b7c5');sceneCtx.fillStyle=grad;sceneCtx.fillRect(0,0,w,h);
 sceneCtx.fillStyle='#ffe8a8';sceneCtx.beginPath();sceneCtx.arc(1040,145,76+Math.sin(progress*6)*5,0,Math.PI*2);sceneCtx.fill();
 sceneCtx.fillStyle='#ffffffaa';for(let i=0;i<14;i++){sceneCtx.beginPath();sceneCtx.arc((i*137+70)%w,(i*83+40)%330,3+(i%3),0,Math.PI*2);sceneCtx.fill()}
 sceneCtx.fillStyle='#80c7a5';sceneCtx.beginPath();sceneCtx.ellipse(640,760,850,180,0,Math.PI,Math.PI*2);sceneCtx.fill();
 sceneCtx.textAlign='center';sceneCtx.font='150px "Apple Color Emoji","Segoe UI Emoji",sans-serif';
 ['🐻','🐰','🐥'].forEach((emoji,i)=>sceneCtx.fillText(emoji,[390,640,890][i],540+Math.sin(progress*6+i)*9));
 sceneCtx.fillStyle='#201b45cc';sceneCtx.beginPath();sceneCtx.roundRect(70,65,1140,135,28);sceneCtx.fill();
 sceneCtx.fillStyle='#fff';sceneCtx.font='bold 43px Arial';sceneCtx.fillText(scene.title,640,125);
 sceneCtx.font='25px Arial';sceneCtx.fillStyle='#fff5db';sceneCtx.fillText('Nubi · Tita · Pipo',640,170);
 const line=scene.lines[Math.min(2,Math.floor(progress*3))];
 sceneCtx.fillStyle='#fff';sceneCtx.font='bold 25px Arial';
 const caption=(line[0]+': '+line[1]).slice(0,82);sceneCtx.fillText(caption,640,650);
}
function downloadGenerated(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
coverButton.addEventListener('click',()=>{
 if(!currentEpisode)return;
 videoWorkspace.hidden=false;drawIllustratedScene(0,0);
 sceneCanvas.toBlob(blob=>{if(blob)downloadGenerated(blob,'creatorcontent-portada.png')},'image/png');
 videoStatus.textContent='Portada PNG lista';
});
videoButton.addEventListener('click',async()=>{
 if(!currentEpisode)return;
 videoWorkspace.hidden=false;finalVideo.hidden=true;
 if(!sceneCanvas.captureStream||!window.MediaRecorder){videoStatus.textContent='Tu navegador no admite exportación WebM. Actualiza Chrome o Edge.';return}
 videoButton.disabled=true;videoStatus.textContent='Preparando video…';
 const stream=sceneCanvas.captureStream(24);
 let mime='video/webm;codecs=vp9';if(!MediaRecorder.isTypeSupported(mime))mime='video/webm';
 let recorder;
 try{recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2200000})}
 catch(error){stream.getTracks().forEach(t=>t.stop());videoStatus.textContent='No se pudo iniciar la exportación.';videoButton.disabled=false;return}
 const chunks=[];recorder.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
 const finished=new Promise(resolve=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||'video/webm'}))});
 recorder.start();
 for(let i=0;i<currentEpisode.scenes.length;i++){
  videoStatus.textContent='Creando escena '+(i+1)+' de '+currentEpisode.scenes.length;
  const start=performance.now();
  await new Promise(resolve=>{function tick(now){const p=Math.min(1,(now-start)/2400);drawIllustratedScene(i,p);if(p<1)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)});
 }
 recorder.stop();const blob=await finished;stream.getTracks().forEach(t=>t.stop());
 if(renderedVideoUrl)URL.revokeObjectURL(renderedVideoUrl);
 renderedVideoUrl=URL.createObjectURL(blob);finalVideo.src=renderedVideoUrl;finalVideo.hidden=false;
 downloadGenerated(blob,'creatorcontent-episodio.webm');
 videoStatus.textContent='¡Video creado y descargado!';videoButton.disabled=false;
});
