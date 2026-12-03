import {cp,mkdir,writeFile,chmod,rename} from 'node:fs/promises';
import {homedir,platform} from 'node:os';
import {join,dirname,resolve,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
const id=process.argv[2];
if(!/^[a-p]{32}$/.test(id||''))throw Error('Pass the extension ID shown in chrome://extensions: npm run install:bridge -w obsidian-ik-explorer -- EXTENSION_ID');
if(!['darwin','linux'].includes(platform()))throw Error('This local bridge installer currently supports macOS and Linux.');
const bridge=dirname(fileURLToPath(import.meta.url)),name='com.kiro.ik_explorer';
const dir=platform()==='darwin'?join(homedir(),'Library/Application Support/Google/Chrome/NativeMessagingHosts'):join(homedir(),'.config/google-chrome/NativeMessagingHosts');
let installedBridge=bridge;
if(platform()==='darwin'){
  // Chrome's native host can be denied access to a checkout on a removable volume.
  const root=resolve(bridge,'../../..'),install=join(homedir(),'Library/Application Support/IK Explorer');
  const app='apps/Obsidian-IK-Explorer';
  const skip=new Set(['.agent-jobs','node_modules','dist','artifacts','launch-host.sh','.DS_Store']);
  for(const path of [app,'skeleton','AGENTS.md','README.md','LICENSE','NOTICE.md']){
    await cp(join(root,path),join(install,path),{recursive:true,filter:src=>!skip.has(basename(src))});
  }
  for(const dep of ['three','playwright-core','rolldown','@rolldown','@oxc-project']){
    await cp(join(root,'node_modules',dep),join(install,'node_modules',dep),{recursive:true,verbatimSymlinks:true});
  }
  installedBridge=join(install,app,'bridge');
}
const launcher=resolve(installedBridge,'launch-host.sh'),quote=value=>"'"+value.replaceAll("'","'\\''")+"'";
await writeFile(launcher,'#!/bin/sh\nexec '+quote(process.execPath)+' '+quote(join(installedBridge,'host.mjs'))+' "$@"\n');await chmod(launcher,0o700);
await mkdir(dir,{recursive:true});
const manifest=join(dir,name+'.json'),staged=manifest+'.'+process.pid+'.tmp';
await writeFile(staged,JSON.stringify({name,description:'IK Explorer local coding-agent bridge',path:launcher,type:'stdio',allowed_origins:[`chrome-extension://${id}/`]},null,2));
await rename(staged,manifest);
console.log('Registered '+name+' for extension '+id+'. Reconnect from the sidebar. No agent credentials were changed.');
