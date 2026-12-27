(()=>{
const section=document.querySelector('#installation-film'),video=section?.querySelector('video');if(!video)return;
const langs=['tr','en','de','fr'];
function local(){const q=new URLSearchParams(location.search).get('lang'),h=(document.documentElement.lang||'').slice(0,2);return langs.includes(q)?q:langs.includes(h)?h:'tr'}
function leave(){video.pause();try{if(video.webkitDisplayingFullscreen)video.webkitExitFullscreen()}catch{}}
function updateSource(){const l=local(),path='images/installation/werkar-'+l+(l==='tr'?'':'-v16')+'.mp4',poster='images/installation/poster-'+l+(l==='tr'?'':'-v13')+'.webp';const source=video.querySelector('source');if(source.getAttribute('src')!==path){leave();video.removeAttribute('src');source.setAttribute('src',path);video.poster=poster;video.load();}section.dataset.videoLanguage=l;}
window.addEventListener('pagehide',leave);document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});document.addEventListener('click',e=>{if(e.target.closest('.wk-picker a,.nav-tools a.lang'))leave()},true);window.addEventListener('werkar:languagechange',updateSource);window.addEventListener('pageshow',updateSource);updateSource();
})();