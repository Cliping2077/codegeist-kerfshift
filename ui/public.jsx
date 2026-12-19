import React from 'react';
import {createRoot} from 'react-dom/client';
import Board from './Board.jsx';

const root=createRoot(document.getElementById('root'));
function showSample(){
 const hash=location.hash.slice(1);
 const start=['frames','pair','factory'].includes(hash)?hash:'exhibit';
 root.render(<>
 <Board key={start} standalone start={start}/>
 <div className="evidence">
  <h2>What changes a stock decision?</h2>
  <p><a href="#factory">Replay a published factory order</a>Ten pieces from three order lines. Does a 2,049 mm offcut work?</p>
  <p>In 2,000 synthetic batches, pooling reduced the new bar count in 1,139. A matching offcut helped in 891, including some of those same batches. In 465, neither helped. Actual stock and order patterns vary.</p>
  <a href="https://github.com/Cliping2077/codegeist-kerfshift/blob/main/docs/BATCH_STUDY.md">Reproduce the comparison</a>
  <a href="https://github.com/Cliping2077/codegeist-kerfshift/blob/main/docs/FRAME_CASE.md">Check the published frame dimensions</a>
  <a href="https://github.com/Cliping2077/codegeist-kerfshift#plan-with-jira">Plan with Jira and Rovo</a>
 </div>
</>);
}
window.addEventListener('hashchange',showSample);
showSample();
