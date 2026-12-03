import {createInterface} from 'node:readline';
import assert from 'node:assert/strict';
let pending;
const send=v=>process.stdout.write(JSON.stringify(v)+'\n');
createInterface({input:process.stdin}).on('line',line=>{
 const msg=JSON.parse(line),reply=result=>send({jsonrpc:'2.0',id:msg.id,result});
 if(msg.method==='initialize')reply({protocolVersion:1,agentCapabilities:{promptCapabilities:{image:true}}});
 if(msg.method==='session/new')reply({sessionId:'test-session'});
 if(msg.method==='session/prompt'){
  const content=msg.params.prompt;
  assert.equal(content[0].text,'Explore the source with its context');assert.equal(content[1].mimeType,'image/png');assert.equal(content[1].data,'aGVsbG8=');
  pending=msg.id;
  send({jsonrpc:'2.0',id:1000,method:'session/request_permission',params:{sessionId:'test-session',toolCall:{title:'Write a local study',kind:'edit',locations:[{path:'/fixture/study.js'}]},options:[{optionId:'allow-once',name:'Allow once',kind:'allow_once'},{optionId:'reject-once',name:'Reject',kind:'reject_once'}]}});
 }
 if(msg.id===1000&&msg.result){
  assert.equal(msg.result.outcome.optionId,'allow-once');
  send({jsonrpc:'2.0',method:'session/update',params:{sessionId:'test-session',update:{sessionUpdate:'agent_message_chunk',content:{type:'text',text:'Created study'}}}});
  send({jsonrpc:'2.0',id:pending,result:{stopReason:'end_turn'}});
 }
});
