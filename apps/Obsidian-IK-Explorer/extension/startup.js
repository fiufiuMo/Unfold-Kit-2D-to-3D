import('./panel.js').catch(error=>{
  document.getElementById('notice').textContent='The explorer files could not load. Run “npm run build -w obsidian-ik-explorer” from the project, then reload this extension in chrome://extensions.';
  console.error('IK Explorer could not start:',error);
});
