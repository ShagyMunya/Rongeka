import {test} from 'node:test';import assert from 'node:assert/strict';import {normalizeChats,filterThreads} from '../src/coach-chat.js';
const msg={id:'m',role:'assistant',text:'Budget advice',time:'2026-11-28T04:00:00Z'};
const threads=[{id:'a',name:'Savings',created:'2026-11-27',messages:[msg],pinned:true},{id:'b',name:'Business',created:'2026-11-28',messages:[]},{id:'c',name:'Old chat',archived:true,messages:[]}];
test('restore active conversation and discard invalid messages',()=>{const s=normalizeChats({active:'a',threads:[...threads,{id:'bad',name:'Bad',messages:[null,{role:'invalid'}]}]});assert.equal(s.active,'a');assert.equal(s.threads[0].messages.length,1);assert.deepEqual(s.threads[3].messages,[])});
test('search includes message text and pinned chats remain first',()=>{assert.equal(filterThreads(threads)[0].id,'a');assert.deepEqual(filterThreads(threads,'budget').map(t=>t.id),['a']);assert.deepEqual(filterThreads(threads,'',true).map(t=>t.id),['c'])});
