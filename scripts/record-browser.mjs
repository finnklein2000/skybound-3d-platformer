import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { Browser } from './browser-cdp.mjs';

// Records original compositor frames and their real timestamps. Encoding happens
// afterwards so a software GPU cannot make a live video encoder drop the take.
// No cuts, speed changes, annotations or generated frames are applied.
const b=await new Browser().connect();
await b.ready();
await b.send('Emulation.setDeviceMetricsOverride',{width:960,height:600,deviceScaleFactor:1,mobile:false});
await b.send('Page.stopScreencast');
const directory='/tmp/opencode/skyforge-recording-'+Date.now();
await fs.mkdir(directory,{recursive:true});
const frames=[];
const writes=[];
b.on('Page.screencastFrame',frame=>{
  const index=frames.length;
  const file=path.join(directory,String(index).padStart(5,'0')+'.jpg');
  frames.push({file,time:frame.metadata.timestamp});
  writes.push(fs.writeFile(file,Buffer.from(frame.data,'base64')));
  void b.send('Page.screencastFrameAck',{sessionId:frame.sessionId});
});
await b.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:960,maxHeight:600,everyNthFrame:1});
const demo=spawn(process.execPath,['scripts/record-demo.mjs'],{stdio:'inherit',env:process.env});
const code=await new Promise(resolve=>demo.on('exit',resolve));
await b.send('Page.stopScreencast');
await Promise.all(writes);
if(code!==0||frames.length<10){b.close();throw new Error('Aufnahme nicht vollständig.');}
const lines=[];
for(let i=0;i<frames.length;i++){
  lines.push(`file '${frames[i].file}'`);
  if(i+1<frames.length)lines.push(`duration ${Math.max(.001,frames[i+1].time-frames[i].time).toFixed(6)}`);
}
lines.push(`file '${frames.at(-1).file}'`);
const list=path.join(directory,'frames.txt');await fs.writeFile(list,lines.join('\n'));
await b.send('Page.setWebLifecycleState',{state:'frozen'});
const output='public/results/skyforge-gameplay.webm';
const ffmpeg=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',list,'-fps_mode','vfr','-c:v','libvpx-vp9','-crf','32','-b:v','0','-deadline','realtime','-cpu-used','8','-row-mt','1','-threads','2','-an',output],{stdio:'inherit'});
const encoded=await new Promise(resolve=>ffmpeg.on('exit',resolve));
await b.send('Page.setWebLifecycleState',{state:'active'});
if(encoded!==0){b.close();throw new Error('Video konnte nicht codiert werden.');}
const metadata={file:output,frames:frames.length,durationSeconds:frames.at(-1).time-frames[0].time,unedited:true,audio:false,method:'Originale Chrome-Compositor-Frames mit unveränderten Aufnahmezeitstempeln; anschließend als WebM codiert',reason:'Die Live-Aufnahme brach wegen Encoder-Rückstand ab. Die direkte Bildschirmaufnahme meldete eine beendete Sitzung.'};
await fs.writeFile('public/results/recording.json',JSON.stringify(metadata,null,2));
console.log(JSON.stringify(metadata,null,2));
b.close();
