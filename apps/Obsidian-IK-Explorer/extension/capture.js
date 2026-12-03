// Injected in the isolated extension world; page text is captured only as data.
if(!globalThis.ikCapture){
  let selected=null, picking=false, banner=null;
  function capture(img){
    const root=img.closest('figure')||img.parentElement;
    const all=[...document.querySelectorAll('h1,h2,h3,h4')];
    const heading=all.filter(h=>h.compareDocumentPosition(img)&Node.DOCUMENT_POSITION_FOLLOWING).at(-1);
    let caption=root.querySelector('figcaption')?.textContent||'';
    let node=root;
    const context=[];
    for(let i=0;i<5&&node;i++,node=node.nextElementSibling)context.push(node.textContent||'');
    for(let n=root.previousElementSibling,i=0;n&&i<2;i++,n=n.previousElementSibling)context.unshift(n.textContent||'');
    if(!caption)caption=context.find(t=>/Figure\s+1[.\s]/i.test(t))||context.find(t=>/Figure\s+\d+[.\s]/i.test(t))||'';
    const r=img.getBoundingClientRect();
    let imageData='';
    try{
      if(!img.naturalWidth)throw Error('Image not loaded');
      const scale=Math.min(1,1600/img.naturalWidth,1200/img.naturalHeight),canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
      imageData=canvas.toDataURL('image/png');
    }catch{}
    return {pageUrl:location.href,imageUrl:img.currentSrc||img.src,title:document.title,heading:heading?.textContent||'',caption:caption.slice(0,4000),alt:img.alt,selection:getSelection()?.toString()||'',context:context.join('\n\n').slice(0,14000),capturedAt:new Date().toISOString(),imageData,captureMethod:imageData?'image pixels':'',rect:{x:r.x,y:r.y,width:r.width,height:r.height,viewportWidth:innerWidth,viewportHeight:innerHeight}};
  }
  globalThis.ikCapture=(src)=>{
    const img=selected&&(!src||(selected.currentSrc||selected.src)===src)?selected:[...document.images].find(i=>(i.currentSrc||i.src)===src);
    if(!img)throw Error('The selected image is no longer on the page. Select it again.');
    return capture(img);
  };
  globalThis.ikPick=()=>{
    picking=true;banner?.remove();banner=document.createElement('div');
    banner.textContent='Click an image to explore it in 3D · Esc to cancel';
    Object.assign(banner.style,{position:'fixed',top:'12px',left:'50%',transform:'translateX(-50%)',zIndex:2147483647,background:'#202a30',color:'white',padding:'12px 20px',font:'14px Arial',pointerEvents:'none'});
    document.documentElement.append(banner);
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){picking=false;banner?.remove();}},true);
  document.addEventListener('contextmenu',e=>{selected=e.target.closest?.('img')||null;},true);
  document.addEventListener('click',e=>{
    const img=e.target.closest?.('img');
    if(!e.isTrusted||!img||(!picking&&location.hostname!=='motion.cs.illinois.edu'))return;
    selected=img;picking=false;banner?.remove();e.preventDefault();e.stopImmediatePropagation();
    chrome.runtime.sendMessage({type:'select-image',src:img.currentSrc||img.src,source:capture(img)}).catch(()=>{});
  },true);
}
