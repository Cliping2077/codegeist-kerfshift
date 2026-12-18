import React from 'react';
import {createRoot} from 'react-dom/client';
import {invoke,router} from '@forge/bridge';
import Board from './Board.jsx';
createRoot(document.getElementById('root')).render(<Board fetchPlan={args=>invoke('planRails',args)} openJob={key=>router.open('/browse/'+key)}/>);
