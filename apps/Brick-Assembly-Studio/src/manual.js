import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist';
import {MANUAL_SHA256,manualRegions} from './manual-map.js';

const maxPdfBytes=25*1024*1024;

export function createManualReader({page=3,onPage,onRegion}){
 const $=id=>document.getElementById(id),decode=text=>Uint8Array.from(atob(text.trim()),c=>c.charCodeAt(0));
 const workerUrl=URL.createObjectURL(new Blob([decode($('pdf-worker').textContent)],{type:'text/javascript'}));
 GlobalWorkerOptions.workerSrc=workerUrl;
 let documentPdf=null,loading=null,renderTask=null,loadVersion=0,renderVersion=0,matched=false,selection=null,zoom=1,stepColumn=null,disposed=false;
 let pageNumber=Number.isInteger(page)&&page>=1&&page<=28?page:3;
 function controls(){
  $('pdf-page-number').value=pageNumber;$('pdf-page-number').max=documentPdf?.numPages||28;
  $('pdf-page-total').textContent=`/ ${documentPdf?.numPages||28}`;
  $('pdf-previous').disabled=!documentPdf||pageNumber<=1;$('pdf-next').disabled=!documentPdf||pageNumber>=documentPdf.numPages;
  $('pdf-page-number').disabled=!documentPdf;$('pdf-zoom').disabled=!documentPdf;
  $('pdf-zoom-out').disabled=!documentPdf||zoom===1;$('pdf-zoom-in').disabled=!documentPdf||zoom===2;
 }
 function highlight(){
  for(const b of $('pdf-hotspots').children){
   const r=manualRegions.find(r=>r.id===b.dataset.region);
   b.setAttribute('aria-pressed',!!selection&&r.step===selection.step&&(r.parts.length?r.parts.includes(selection.part):true));
  }
 }
 function overlays(){
  const focused=document.activeElement?.dataset.region;
  $('pdf-hotspots').replaceChildren();
  for(const r of matched?manualRegions.filter(r=>r.page===pageNumber):[]){
   const b=document.createElement('button');b.className='manual-hotspot';b.dataset.region=r.id;
   b.setAttribute('aria-label',`Explain ${r.label}`);b.title=r.label;
   const [x,y,w,h]=r.rect;Object.assign(b.style,{left:`${100*x}%`,top:`${100*y}%`,width:`${100*w}%`,height:`${100*h}%`});
   if(r.outline){
    b.classList.add('diagram-piece');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox',r.viewBox);svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
    const face=document.createElementNS(svg.namespaceURI,'polygon');face.setAttribute('points',r.outline);
    svg.append(face);b.append(svg);
   }
   b.onclick=()=>onRegion(r);$('pdf-hotspots').append(b);
  }
  highlight();if(focused)$('pdf-hotspots').querySelector(`[data-region="${focused}"]`)?.focus({preventScroll:true});
 }
 async function render(){
  if(!documentPdf||disposed)return;
  const version=++renderVersion,doc=documentPdf,n=pageNumber;
  renderTask?.cancel();$('pdf-page').setAttribute('aria-busy','true');
  if($('pdf-page').dataset.page!==String(n))$('pdf-hotspots').hidden=true;
  try{
   const pdfPage=await doc.getPage(n);if(version!==renderVersion)return;
   const focused=innerWidth<=900&&pageNumber>=22&&pageNumber<=25&&stepColumn!==null&&zoom===1;
   $('pdf-scroll').classList.toggle('step-focused',focused);$('pdf-page').style.setProperty('--step-column',stepColumn||0);
   $('pdf-zoom').options[0].textContent=focused?'Fit step':'Fit page';
   const base=pdfPage.getViewport({scale:1});
   if(![base.width,base.height].every(v=>Number.isFinite(v)&&v>0))throw new Error('Invalid page dimensions');
   const availableWidth=Math.max(240,$('pdf-scroll').clientWidth-32);
   const fitWidth=innerWidth>900?Math.min(availableWidth,Math.max(1,$('pdf-scroll').clientHeight-32)*base.width/base.height):availableWidth;
   const width=Math.min(4096,fitWidth*zoom*(focused?2:1));
   const viewport=pdfPage.getViewport({scale:width/base.width}),ratio=Math.min(devicePixelRatio||1,2);
   if(!Number.isFinite(viewport.height)||viewport.height*ratio>16384||viewport.width*viewport.height*ratio*ratio>32_000_000)throw new Error('Page is too large to display');
   const canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width*ratio);canvas.height=Math.ceil(viewport.height*ratio);
   canvas.setAttribute('role','img');canvas.setAttribute('aria-label',`Original building manual, page ${n}. Use the linked region buttons or the written connection help.`);
   const context=canvas.getContext('2d');if(!context)throw new Error('Canvas unavailable');
   renderTask=pdfPage.render({canvasContext:context,viewport,transform:ratio===1?null:[ratio,0,0,ratio,0,0]});
   await renderTask.promise;if(version!==renderVersion)return;
   $('pdf-page').style.width=`${width}px`;$('pdf-canvas').replaceChildren(canvas);
   $('pdf-page').dataset.page=n;$('pdf-page').dataset.ready='true';
   if($('pdf-hotspots').hidden){overlays();$('pdf-hotspots').hidden=false;}
   $('pdf-render-status').textContent='';
  }catch(error){if(version===renderVersion&&error.name!=='RenderingCancelledException'){$('pdf-hotspots').hidden=true;$('pdf-page').dataset.ready='false';$('pdf-canvas').replaceChildren();$('pdf-render-status').textContent='This page could not be displayed. Open the original PDF in your browser to keep reading.';}}
  finally{if(version===renderVersion)$('pdf-page').setAttribute('aria-busy','false');}
 }
 function goTo(next){
  if(!Number.isInteger(next)||next<1||next>(documentPdf?.numPages||28))return;
  const changed=next!==pageNumber;pageNumber=next;controls();
  if(changed){$('pdf-scroll').scrollTop=0;$('pdf-scroll').scrollLeft=0;render();if(documentPdf)onPage(pageNumber,matched);}
 }
 async function load(bytes,name){
  const version=++loadVersion;let task;
  try{
   if(!(bytes instanceof Uint8Array)||bytes.length>maxPdfBytes||new TextDecoder().decode(bytes.slice(0,5))!=='%PDF-')throw new Error('Invalid PDF.');
   $('help-source-status').textContent=`Opening ${name}…`;
   const digest=crypto.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join(''):'';
   if(version!==loadVersion||disposed)return;
   if(loading)await loading.destroy();
   if(version!==loadVersion||disposed)return;
   task=getDocument({data:bytes,isEvalSupported:false,enableXfa:false,useWasm:false,useWorkerFetch:false});loading=task;
   task.onPassword=()=>{task.destroy();};
   const doc=await task.promise;
   if(version!==loadVersion||disposed){await doc.loadingTask.destroy();return;}
   if(!Number.isInteger(doc.numPages)||doc.numPages<1||doc.numPages>1000)throw new Error('Invalid PDF page count.');
   ++renderVersion;renderTask?.cancel();if(documentPdf)await documentPdf.loadingTask.destroy();
   if(version!==loadVersion||disposed){await task.destroy();return;}
   documentPdf=doc;loading=null;matched=digest===MANUAL_SHA256&&doc.numPages===28;$('pdf-hotspots').hidden=true;
   pageNumber=Math.min(pageNumber,doc.numPages);zoom=1;$('pdf-zoom').value='1';
   document.body.classList.add('has-manual');$('manual-empty').hidden=true;
   $('help-source-status').textContent=matched?`${name} · linked to Set 40122.`:`${name} · reading only. Interactive regions match the original Set 40122 booklet.`;
   controls();onPage(pageNumber,matched);await render();
  }catch(error){
   if(version!==loadVersion||disposed)return;
   if(task&&task!==documentPdf?.loadingTask)await task.destroy().catch(()=>{});
   loading=null;$('manual-empty').hidden=false;
   $('help-source-status').textContent='The booklet could not be opened. Use the original PDF link to keep reading.';
  }
 }
 $('pdf-previous').onclick=()=>goTo(pageNumber-1);$('pdf-next').onclick=()=>goTo(pageNumber+1);
 $('pdf-page-number').onchange=e=>{goTo(Number(e.target.value));controls();};
 $('pdf-zoom').onchange=e=>{const value=Number(e.target.value);if([1,1.25,1.5,2].includes(value)){zoom=value;controls();render();}};
 for(const [id,direction] of [['pdf-zoom-out',-1],['pdf-zoom-in',1]])$(id).onclick=()=>{const values=[1,1.25,1.5,2];$('pdf-zoom').value=values[values.indexOf(zoom)+direction]??zoom;$('pdf-zoom').dispatchEvent(new Event('change'));};
 let resizeTimer;const observer=new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(render,100);});observer.observe($('pdf-scroll'));
 controls();
 return {
  get ready(){return !!documentPdf;},get matched(){return matched;},get page(){return pageNumber;},goTo,
  select(value){selection=value;highlight();},
  focusStep(step){
   const column=pageNumber>=22&&pageNumber<=25&&Number.isInteger(step)?(step-1)%2:null;
   if(column===stepColumn)return;
   const fitChanged=(column===null)!==(stepColumn===null);
   stepColumn=column;$('pdf-page').style.setProperty('--step-column',column??0);
   if(fitChanged&&innerWidth<=900&&zoom===1)render();
  },
  openEmbedded(){const text=$('manual-pdf').textContent.trim();return load(decode(text),'Trick or Treat manual');},
  dispose(){disposed=true;++loadVersion;++renderVersion;clearTimeout(resizeTimer);observer.disconnect();renderTask?.cancel();loading?.destroy();documentPdf?.loadingTask.destroy();URL.revokeObjectURL(workerUrl);}
 };
}
