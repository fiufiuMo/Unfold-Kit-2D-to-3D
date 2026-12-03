import {cp,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {basename,join} from 'node:path';
import {linkedFigure} from '../extension/source.js';

export async function copyStudy(root,app,study,source){
  const mode=linkedFigure(source),template=mode?app:join(root,'skeleton/starter');
  await mkdir(study,{recursive:true});
  for(const name of await readdir(template)){
    if(['node_modules','dist','.agent-jobs','bridge'].includes(name))continue;
    await cp(join(template,name),join(study,name),{recursive:true,filter:path=>!['node_modules','artifacts'].includes(basename(path))});
  }
  if(!mode)return 'Adapt the enclosure starter to the selected mechanism.';
  await mkdir(join(study,'bridge'),{recursive:true});
  await cp(join(app,'bridge/agent.mjs'),join(study,'bridge/agent.mjs'));
  const sheet=join(study,'src/sheet.html');
  let html=(await readFile(sheet,'utf8')).replace('<body>', '<body data-mode="'+mode+'">');
  if(mode==='2r-construction'){
    const packageFile=join(study,'package.json'),pkg=JSON.parse(await readFile(packageFile,'utf8'));
    pkg.scripts={'build':pkg.scripts.build,'test':pkg.scripts.test,'test:e2e':'node test/figure-two.mjs','dev':pkg.scripts.dev};
    await writeFile(packageFile,JSON.stringify(pkg,null,2)+'\n');
    const reference='<details class="panel source-figure"><summary>Figure 2 · source drawing</summary><img alt="Two elbow bends and their corresponding shoulder rotations" src="'+source.imageData+'"><p class="small">Illustrative lengths: L₁ = 1 and L₂ = 1.33.</p></details>';
    html=html.replace('<!-- Selected source figure -->',()=>reference);
  }
  await writeFile(sheet,html);
  const lesson=mode==='2r'?'Figure 1 compares the two poses for one target.':'Figure 2 first sets elbow bend with the shoulder at zero, then turns the shoulder to reach the target. Keep the supplied shoulder animation and branch comparison. After building, run npm run test:e2e from apps/study to check the turn midway and at the target.';
  return 'Use the supplied IK Explorer and its mechanical arm, lighting, 2D/3D controls, annotations and pose selector. Adapt the lesson in place. '+lesson;
}
