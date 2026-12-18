import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
const dir='static/board/build';
await mkdir(dir,{recursive:true});
for (const f of ['index.html','app.css','icon.svg']) await copyFile('ui/'+f,dir+'/'+f);
await build({entryPoints:['ui/main.jsx'],bundle:true,minify:true,target:'es2020',define:{'process.env.NODE_ENV':'"production"'},outfile:dir+'/app.js'});
console.log('Built Kerfshift board');
