import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';

export async function runAgent({agent,executable,cwd,prompt,imageData,imagePath,onProgress,onPermission,signal,args}) {
  if(!['kiro','codex'].includes(agent))throw new Error('Choose Kiro or Codex.');
  if(signal?.aborted)throw new Error('Stopped by you.');
  const child=spawn(executable,args||(agent==='kiro'?['acp']:['exec','--json','--sandbox','workspace-write','--skip-git-repo-check','--image',imagePath,'-C',cwd,'-']),{cwd,detached:process.platform!=='win32',stdio:['pipe','pipe','pipe'],env:{...process.env,PATH:[process.env.PATH,'/opt/homebrew/bin','/usr/local/bin'].filter(Boolean).join(':')}});
  const kill=()=>{try{if(process.platform==='win32')child.kill('SIGTERM');else if(child.pid)process.kill(-child.pid,'SIGTERM');}catch{}};
  let stderr='',nextId=0,sessionId=null,settled=false;
  const pending=new Map();
  const write=message=>{if(!child.stdin.destroyed)child.stdin.write(JSON.stringify(message)+'\n');};
  const rpc=(method,params)=>new Promise((resolve,reject)=>{
    const id=++nextId;
    const timer=setTimeout(()=>{pending.delete(id);reject(new Error(method+' timed out.'));},method==='session/prompt'?30*60_000:60_000);
    pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});
    write({jsonrpc:'2.0',id,method,params});
  });
  let exitResolve,exitReject;
  const exited=new Promise((resolve,reject)=>{exitResolve=resolve;exitReject=reject;});
  exited.catch(()=>{});
  child.stderr.on('data',chunk=>{stderr=(stderr+chunk).slice(-8000);});
  const fail=error=>{for(const p of pending.values())p.reject(error);pending.clear();exitReject(error);};
  child.on('error',fail);child.stdin.on('error',fail);
  child.on('exit',code=>{
    const error=new Error(signal?.aborted?'Stopped by you.':`Agent exited (${code}). ${stderr||'Check your CLI login and permissions.'}`);
    if(!settled&&agent==='kiro')fail(error);
    if(code!==0)exitReject(error);else exitResolve();
  });
  const cancel=()=>{
    if(sessionId)write({jsonrpc:'2.0',method:'session/cancel',params:{sessionId}});
    fail(new Error('Stopped by you.'));kill();
  };
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted)cancel();
  const lines=createInterface({input:child.stdout});
  lines.on('line',line=>{
    if(line.length>2_000_000){fail(new Error('Agent response exceeds the local bridge limit.'));child.kill();return;}
    let message;try{message=JSON.parse(line);}catch{return;}
    if(agent==='codex'){
      if(message.type==='error'||message.type==='turn.failed'){fail(new Error(message.message||message.error?.message||'Codex could not finish the request.'));child.kill();return;}
      const item=message.item;
      if(item?.type==='agent_message'&&item.text)onProgress(item.text);
      else if(item?.type==='command_execution')onProgress(item.status==='completed'?'Agent checked the experience.':'Agent is working in the local study folder…');
      return;
    }
    if(message.id!==undefined&&pending.has(message.id)&&!message.method){
      const p=pending.get(message.id);pending.delete(message.id);
      message.error?p.reject(new Error(message.error.message||'Kiro request failed.')):p.resolve(message.result);return;
    }
    if(message.method==='session/request_permission'){
      Promise.resolve(onPermission(message.params,signal)).then(outcome=>write({jsonrpc:'2.0',id:message.id,result:{outcome}})).catch(()=>write({jsonrpc:'2.0',id:message.id,result:{outcome:{outcome:'cancelled'}}}));return;
    }
    if(message.method&&message.id!==undefined){write({jsonrpc:'2.0',id:message.id,error:{code:-32601,message:'Client capability not supported'}});return;}
    const update=message.params?.update;
    if(update?.sessionUpdate==='agent_message_chunk'&&update.content?.text)onProgress(update.content.text);
    else if(update?.sessionUpdate==='tool_call')onProgress(update.title||'Agent is working…');
    // Legacy Kiro servers use session/notification; final completion still comes from the prompt RPC.
    if(message.method==='session/notification'){
      const n=message.params;
      if(n?.type==='AgentMessageChunk'&&n.content?.text)onProgress(n.content.text);
      else if(n?.type==='ToolCall')onProgress(n.title||'Agent is working…');
    }
  });
  try{
    if(agent==='kiro'){
      const init=await rpc('initialize',{protocolVersion:1,clientInfo:{name:'ik-explorer',version:'0.1.0'},clientCapabilities:{fs:{readTextFile:false,writeTextFile:false},terminal:false}});
      if(!init?.agentCapabilities?.promptCapabilities?.image)throw new Error('This Kiro server does not accept images. Upgrade Kiro CLI or use the portable request.');
      sessionId=(await rpc('session/new',{cwd,mcpServers:[]})).sessionId;
      if(typeof sessionId!=='string')throw new Error('Kiro did not create a session. Run kiro-cli login and reconnect.');
      const content=[{type:'text',text:prompt},{type:'image',mimeType:'image/png',data:imageData.split(',')[1]}];
      let result;
      try{result=await rpc('session/prompt',{sessionId,prompt:content});}
      catch(error){
        // Legacy v2 expects content instead of standard ACP prompt. Retry only a schema rejection.
        if(!/invalid params|missing field.*content/i.test(error.message))throw error;
        result=await rpc('session/prompt',{sessionId,content});
      }
      if(result?.stopReason&&result.stopReason!=='end_turn')throw new Error('Kiro stopped: '+result.stopReason);
      settled=true;
    }else{child.stdin.end(prompt);await exited;}
  }finally{
    settled=true;signal?.removeEventListener('abort',cancel);lines.close();
    for(const p of pending.values())p.reject(new Error('Agent connection closed.'));pending.clear();
    kill();
  }
}
