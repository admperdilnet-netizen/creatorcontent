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