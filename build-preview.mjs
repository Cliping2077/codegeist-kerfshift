import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
const read=f=>readFile('ui/'+f,'utf8');
const result=await build({
  entryPoints:['ui/public.jsx'],bundle:true,write:false,minify:true,target:'es2020',legalComments:'inline',
  define:{'process.env.NODE_ENV':'"production"'},metafile:true
});
if(Object.keys(result.metafile.inputs).some(p=>p.includes('@forge/')))throw Error('Standalone preview cannot use the Jira bridge');
const icon='data:image/svg+xml;base64,'+Buffer.from(await read('icon.svg')).toString('base64');
const js=result.outputFiles[0].text.replaceAll('icon.svg',icon).replaceAll('</script','<\\/script');
const html=`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Try four editable stock-planning examples, including a published factory order. Find the shortest useful offcut and trace each piece back to its job.">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; connect-src 'none'">
<title>Kerfshift · Interactive stock planner</title><link rel="icon" href="${icon}">
<style>${await read('app.css')}
.evidence{max-width:860px;margin:0 auto;padding:16px 24px 40px}.evidence p{max-width:82ch}.evidence a{display:inline-block;margin:0 20px 8px 0;color:#005cab;font-weight:600;text-underline-offset:3px}
</style></head><body><div id="root"></div><script>${js}</script></body></html>`;
await writeFile('docs/index.html',html);
console.log('Built offline sample without Forge or live data.',Buffer.byteLength(html));
