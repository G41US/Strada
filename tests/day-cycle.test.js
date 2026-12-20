import test from 'node:test'
import assert from 'node:assert/strict'
import {dayLight} from '../src/day-cycle.js'

test('Zone day cycle runs day, sunset, night and back to day',()=>{
  assert.deepEqual(dayLight(.1),{dusk:0,night:0})
  assert.equal(dayLight(.4).night,0);assert.ok(dayLight(.4).dusk>0)
  assert.deepEqual(dayLight(.75),{dusk:1,night:1})
  assert.ok(dayLight(.999).night<.01)
  for(let p=0;p<1;p+=.01){const {dusk,night}=dayLight(p);assert.ok(dusk>=0&&dusk<=1&&night>=0&&night<=1)}
})
