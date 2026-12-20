const puppeteer=require('puppeteer-core');const fs=require('fs');const {spawn}=require('child_process');
(async()=>{
 const [,,mode,out,...ids]=process.argv;
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu']});
 const p=await b.newPage(); await p.setViewport({width:1920,height:1080});
 p.on('console',m=>console.log('PAGE',m.text())); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('file://'+__dirname+'/page.html');
 const list=await p.evaluate(()=>list()); fs.mkdirSync(out,{recursive:true});
 const sel=list.filter(s=>!ids.length||ids.includes(s.id));
 for(const s of sel){
  if(mode==='still'){const t0=Date.now();const d=await p.evaluate((id)=>frame(id,0,12,'image/jpeg',0.92),s.id);fs.writeFileSync(`${out}/${s.id}.jpg`,Buffer.from(d.split(',')[1],'base64'));console.log(s.id,Date.now()-t0,'ms');}
  else if(mode==='video'&&s.video){
   const T=12,fps=30,N=T*fps;const t0=Date.now();
   const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-preset','slow','-crf',process.env.CRF||'23','-pix_fmt','yuv420p','-profile:v','high','-movflags','+faststart','-an',`${out}/${s.id}.mp4`],{stdio:['pipe','inherit','inherit']});
   for(let i=0;i<N;i++){const d=await p.evaluate((id,t)=>frame(id,t,12,'image/jpeg',0.95),s.id,i*T/N);if(!ff.stdin.write(Buffer.from(d.split(',')[1],'base64')))await new Promise(r=>ff.stdin.once('drain',r));}
   ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(s.id,'video',(Date.now()-t0)/1000,'s');
  }
 }
 await b.close();
})();
