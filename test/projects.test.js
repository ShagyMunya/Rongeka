import {test} from 'node:test';import assert from 'node:assert/strict';import {schedule,projectXml} from '../src/projects.js';
test('parallel and dependent tasks',()=>{const rows=schedule([{id:'a',duration:2},{id:'b',duration:3},{id:'c',duration:1,dependencies:['a','b']}],'2026-01-01');assert.equal(rows[2].start,3);assert.equal(rows[2].finish,4)});
test('cycles rejected',()=>assert.throws(()=>schedule([{id:'a',duration:1,dependencies:['a']}],'2026-01-01'),/Circular/));
test('XML escapes names',()=>assert.match(projectXml('A&B',[{id:'a',name:'A<B',duration:1}],'2026-01-01'),/A&amp;B/));
