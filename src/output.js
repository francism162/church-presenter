  const stage = document.getElementById('stage');
  const holder = document.getElementById('holder');
  let state = null;
  function layout() {
    const s = Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.style.transform = `scale(${s})`;
    holder.style.left = ((innerWidth - 1920 * s) / 2) + 'px';
    holder.style.top = ((innerHeight - 1080 * s) / 2) + 'px';
  }
  addEventListener('resize', layout); layout();
  window.api.on('output:state', (st) => { state = st; SlideRender.render(stage, state); });
  // Let a presentation clicker work even when the projector window has focus
  addEventListener('keydown', (e) => { window.api.send('output:key', e.key); e.preventDefault(); });
  SlideRender.render(stage, null);
