import {validateSource,linkedFigure,authoringPrompt} from './source.js';
import {validateState} from './session.js';
const $=id=>document.getElementById(id),ownOrigin=location.origin;
let stateReply=null;
let tabId=null,source=null,snapshot=null,generatedUrl=null,signature='',busy=false;
$('extension-id').textContent=chrome.runtime.id;
const message=data=>chrome.runtime.sendMessage({...data,tabId});
function fail(error){$('agent-status').textContent=error.message||String(error);}
async function active(){
  tabId=(await chrome.tabs.query({active:true,currentWindow:true}))[0]?.id;
  if(tabId===undefined)return;
  const data=await chrome.storage.session.get(['capture:'+tabId,'job:'+tabId]);render(data['capture:'+tabId]);renderJob(data['job:'+tabId]);
}
function render(value){
  if(value?.error){$('notice').textContent=value.error;return;}
  if(!value?.source){source=null;signature='';snapshot=null;generatedUrl=null;$('source-card').hidden=true;$('experience').hidden=true;$('generate').disabled=true;$('export').disabled=true;$('viewer').removeAttribute('src');$('notice').textContent='Click a textbook image, or use the extension button to select one.';return;}
  try{source=validateSource(value.source);}catch(error){fail(error);return;}
  const next=source.capturedAt+source.imageUrl;
  if(next===signature)return;signature=next;snapshot=null;generatedUrl=null;
  $('source-card').hidden=false;$('source-image').src=source.imageData||source.imageUrl;
  $('source-image').alt=source.alt||'Selected source figure';$('source-title').textContent=source.caption||source.alt||'Selected image';
  $('caption').textContent=source.caption;$('page-url').textContent=source.pageUrl;$('heading').textContent=source.heading||'No heading found';$('context').textContent=source.context;
  $('source-link').href=source.pageUrl;$('generate').disabled=!source.imageData;$('export').disabled=!source.imageData;
  const linked=linkedFigure(source)==='2r';
  $('experience').hidden=!linked;$('notice').textContent=linked?'Linked to Figure 1 · compare the two bends':source.imageData?'Image captured. Describe the experience to create with your agent.':'Bring the whole image into view and select it again to capture its pixels.';
  if(linked){
    $('experience-title').textContent='One target, two solutions';$('provenance').textContent='Choose a destination → move with Solution A or B';$('model-note').hidden=false;
    $('viewer').removeAttribute('sandbox');$('viewer').src='explorer.html?mode=2r&embed=1';
  }else{$('viewer').removeAttribute('src');}
}
addEventListener('message',e=>{
  if(e.source!==$('viewer').contentWindow||e.origin!==ownOrigin||e.data?.type!=='ik-state')return;
  try{snapshot=validateState(e.data.state,true);stateReply?.(snapshot);stateReply=null;}catch{}
});
$('popout').onclick=async()=>{
  try{
    if(generatedUrl){await chrome.windows.create({url:generatedUrl,type:'popup',width:1400,height:950});return;}
    await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{stateReply=null;reject(Error('The interactive view is not responding.'));},1500);stateReply=()=>{clearTimeout(timeout);resolve();};$('viewer').contentWindow.postMessage({type:'ik-state-request'},ownOrigin);});
    if(!snapshot)throw Error('Wait for the interactive view to load.');
    const url=chrome.runtime.getURL('explorer.html')+'?mode=2r#state='+encodeURIComponent(JSON.stringify(snapshot));
    await chrome.windows.create({url,type:'popup',width:1440,height:1000});
  }catch(error){fail(error);}
};
function syncViewerLayout(){
  if(!generatedUrl||source&&linkedFigure(source)==='2r-construction'){
    $('viewer').contentWindow?.postMessage({type:'ik-layout',compact:!document.body.classList.contains('expanded')},generatedUrl?'*':ownOrigin);
  }
}
$('viewer').addEventListener('load',syncViewerLayout);
$('expand').onclick=()=>{
  const expanded=document.body.classList.toggle('expanded');
  $('expand').textContent=expanded?'Collapse':'Expand';$('expand').setAttribute('aria-pressed',expanded);
  syncViewerLayout();
};
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('expanded'))$('expand').click();});
$('generate').onclick=async()=>{
  try{
    authoringPrompt($('question').value);validateSource(source,{requireImage:true});
    $('agent-status').textContent='Connecting to your local agent…';$('generate').disabled=true;
    const response=await message({type:'agent-start',question:$('question').value,agent:$('agent').value});
    if(response?.error)throw Error(response.error);
  }catch(error){fail(error);$('generate').disabled=false;}
};
$('cancel').onclick=()=>message({type:'agent-cancel'}).catch(fail);
function renderJob(event){
  if(!event||event.sourceKey!==signature)return;
  busy=['working','permission'].includes(event.type);
  $('cancel').hidden=!busy;$('generate').disabled=busy||!source?.imageData;
  $('permission').hidden=event.type!=='permission';
  if(event.message)$('agent-status').textContent=event.message;
  if(event.type==='permission'){
    $('permission-detail').textContent=JSON.stringify(event.toolCall,null,2);
    $('permission-options').replaceChildren(...event.options.map(option=>{
      const button=document.createElement('button');button.textContent=option.name;
      button.onclick=()=>{message({type:'agent-permission',id:event.id,optionId:option.optionId}).catch(fail);$('permission').hidden=true;};
      return button;
    }));
  }
  if(event.type==='ready'){
    const url=new URL(event.url);if(url.protocol!=='http:'||url.hostname!=='127.0.0.1')return;
    generatedUrl=url.href;$('experience').hidden=false;$('experience-title').textContent='Your agent’s explanation';$('provenance').textContent='Generated locally · review the model’s assumptions';$('model-note').hidden=true;
    $('viewer').setAttribute('sandbox','allow-scripts');$('viewer').src=generatedUrl;
  }
}
$('export').onclick=()=>{
  try{
    const request={version:1,question:$('question').value,instructions:authoringPrompt($('question').value),source:validateSource(source,{requireImage:true})};
    const blob=new Blob([JSON.stringify(request,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='3d-explanation-request.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }catch(error){fail(error);}
};
chrome.storage.onChanged.addListener((changes,area)=>{if(area!=='session')return;if(changes['capture:'+tabId])render(changes['capture:'+tabId].newValue);if(changes['job:'+tabId])renderJob(changes['job:'+tabId].newValue);});
chrome.tabs.onActivated.addListener(active);
active().catch(fail);
