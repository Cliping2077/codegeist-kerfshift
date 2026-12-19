import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const code=await build({entryPoints:['ui/Board.jsx'],bundle:true,platform:'node',format:'cjs',external:['react'],write:false});
const mod={exports:{}};
new Function('module','exports','require',code.outputFiles[0].text)(mod,mod.exports,require);
function render(props){
  return renderToStaticMarkup(React.createElement(mod.exports.default,props));
}
test('The public preview is self-contained and offers no Jira access controls',()=>{
 const html=render({standalone:true});
 assert.ok(!html.includes('Use Jira jobs'));
 assert.match(html,/Sample only/);
 assert.match(html,/Source/);
 assert.match(html,/Two jobs/);
 assert.match(html,/Frame kits/);
 const factory=render({standalone:true,start:'factory'});
 assert.match(factory,/11,242/);
 assert.match(factory,/FACTORY_CASE.md/);
 assert.match(factory,/2,?049 mm/);
 const pair=render({standalone:true,start:'pair'});
 assert.match(pair,/Three jobs/);
 const frames=render({standalone:true,start:'frames'});
 assert.match(frames,/without drilling or tapping labels/);
 assert.ok(!frames.includes('unmachined'));
});
test('The installed app keeps the original first-minute path and editable examples',()=>{
 const html=render({});
 assert.match(html,/Use Jira jobs/);
 assert.match(html,/Try a \+1 mm revision/);
 assert.match(html,/599 mm/);
 assert.match(html,/600 mm/);
 assert.match(html,/Sample scenario/);
 assert.match(html,/Entry arch part 2/);
 assert.ok(!html.includes('github.com/'));
});
