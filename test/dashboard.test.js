import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mountDashboard,weeklyNet} from '../src/dashboard.js';
test('dashboard module loads without syntax errors',()=>{assert.equal(typeof mountDashboard,'function')});
test('weekly chart uses actual cumulative net income less expense, including partial weeks',()=>{const daily=Array.from({length:9},(_,i)=>({income:i*10,expense:i*2}));assert.deepEqual(weeklyNet(daily),[{week:1,value:48},{week:2,value:64}]);assert.deepEqual(weeklyNet([]),[])});
