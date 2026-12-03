import {validateSource} from './source.js';
const HOST='com.kiro.ik_explorer';
let native=null,jobTab=null,jobBusy=false,sourceKey='';
const save=(tabId,value)=>chrome.storage.session.set({['capture:'+tabId]:value});
const job=(value)=>jobTab===null?Promise.resolve():chrome.storage.session.set({['job:'+jobTab]:value});
chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.create({id:'explore-image',title:'Explore in 3D',contexts:['image']}));
function openPanel(tabId){return chrome.sidePanel.open({tabId}).catch(error=>save(tabId,{error:error.message}));}
async function capture(tabId,src,supplied){
  try{
    let raw=supplied;
    if(!raw){await chrome.scripting.executeScript({target:{tabId},files:['capture.js']});
    raw=(await chrome.scripting.executeScript({target:{tabId},func:src=>globalThis.ikCapture(src),args:[src]}))[0].result;}
    if(!raw.imageData){
      // shortcut: cross-origin images use visible pixels; scroll the entire image into view before capture.
      const r=raw.rect;
      if(r.x>=0&&r.y>=0&&r.x+r.width<=r.viewportWidth&&r.y+r.height<=r.viewportHeight){
        const tab=await chrome.tabs.get(tabId),active=(await chrome.tabs.query({active:true,windowId:tab.windowId}))[0];
        if(active?.id!==tabId)throw Error('Return to the source tab and select the image again.');
        const data=await chrome.tabs.captureVisibleTab(tab.windowId,{format:'png'});
        const bitmap=await createImageBitmap(await (await fetch(data)).blob());
        const sx=bitmap.width/r.viewportWidth,sy=bitmap.height/r.viewportHeight,scale=Math.min(1,1600/r.width,1200/r.height);
        const canvas=new OffscreenCanvas(Math.max(1,Math.round(r.width*scale)),Math.max(1,Math.round(r.height*scale)));
        canvas.getContext('2d').drawImage(bitmap,r.x*sx,r.y*sy,r.width*sx,r.height*sy,0,0,canvas.width,canvas.height);bitmap.close();
        const bytes=new Uint8Array(await (await canvas.convertToBlob({type:'image/png'})).arrayBuffer());
        let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
        raw.imageData='data:image/png;base64,'+btoa(binary);raw.captureMethod='visible image crop';
      }
    }
    await save(tabId,{source:validateSource(raw)});
  }catch(error){await save(tabId,{error:error.message});}
}
chrome.action.onClicked.addListener(tab=>{
  openPanel(tab.id);
  chrome.scripting.executeScript({target:{tabId:tab.id},files:['capture.js']}).then(()=>chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>globalThis.ikPick()})).catch(error=>save(tab.id,{error:'Image selection is unavailable on this browser page. '+error.message}));
});
chrome.contextMenus.onClicked.addListener((info,tab)=>{if(info.menuItemId==='explore-image'){openPanel(tab.id);capture(tab.id,info.srcUrl);}});
function connect(){
  if(native)return native;
  native=chrome.runtime.connectNative(HOST);
  native.onMessage.addListener(message=>{if(['ready','error'].includes(message.type))jobBusy=false;job({...message,sourceKey});});
  native.onDisconnect.addListener(()=>{
    const message=chrome.runtime.lastError?.message||'Local agent disconnected.';
    native=null;jobBusy=false;job({sourceKey,type:'error',message:message+' Install the local bridge using the README, then reconnect.'});
  });
  return native;
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.type==='select-image'&&sender.tab){
    openPanel(sender.tab.id);capture(sender.tab.id,message.src,message.source).then(()=>reply({ok:true}));return true;
  }
  // Only packaged extension pages can start an agent or approve a tool.
  if(!sender.url?.startsWith(chrome.runtime.getURL('')))return;
  if(message?.type==='agent-start'){
    if(jobBusy){reply({error:'An agent is already working. Stop or finish the current request first.'});return;}
    jobTab=message.tabId;jobBusy=true;
    chrome.storage.session.get('capture:'+jobTab).then(data=>{
      const source=validateSource(data['capture:'+jobTab]?.source,{requireImage:true});
      sourceKey=source.capturedAt+source.imageUrl;
      connect().postMessage({type:'generate',source,question:message.question,agent:message.agent});
      reply({ok:true});
    }).catch(error=>{jobBusy=false;reply({error:error.message});});return true;
  }
  if(message?.type==='agent-permission'||message?.type==='agent-cancel'){
    if(message.tabId!==jobTab){reply({error:'This job belongs to another tab.'});return;}
    native?.postMessage(message.type==='agent-cancel'?{type:'cancel'}:{type:'permission',id:message.id,optionId:message.optionId});reply({ok:true});
  }
});
