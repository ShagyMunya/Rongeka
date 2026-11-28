import {test} from 'node:test';import assert from 'node:assert/strict';import {forecast,allocate} from '../src/engine.js';
test('sequential funding',()=>assert.equal(forecast(400,200,[{target:300,saved:100},{target:600,saved:0}])[1].end,4));
test('no surplus',()=>assert.equal(forecast(200,200,[{target:300,saved:0}])[0].end,Infinity));
test('protect essentials',()=>assert.equal(allocate(300,200,[{target:300,saved:0}])[0].amount,100));
