import test from 'node:test'
import assert from 'node:assert/strict'
import { avatarInitials, avatarPresentation, avatarGroupPresentation } from '../dist/index.js'

test('initials preserve Unicode, custom text and normalized names', () => {
  assert.equal(avatarInitials('  Александр   Морозов '), 'АМ')
  assert.equal(avatarInitials('A\u0301da Lovelace'), 'ÁL')
  assert.equal(avatarInitials('𐐷 person'), '𐐏P')
  assert.equal(avatarInitials('Ada'), 'A')
  assert.equal(avatarInitials('Ada Lovelace', ' XY '), 'XY')
  assert.equal(avatarInitials(' '), '')
  assert.deepEqual(avatarPresentation({src:'  /portrait.svg  '}), {name:'',src:'/portrait.svg',initials:'',size:'md',shape:'circle',tone:undefined})
})
test('group limits, overflow names and explicit labels are stable', () => {
  const items = Object.freeze([{id:1,name:'Ada'}, {id:2,name:' Grace '}, {id:3,name:' '}])
  const group = avatarGroupPresentation({items,max:1.9,moreLabel:n=>n+' more'})
  assert.deepEqual(group.visible,[items[0]])
  assert.deepEqual(group.hidden,[items[1],items[2]])
  assert.equal(group.overflowName,'2 more. Grace')
  assert.equal(avatarGroupPresentation({items,max:-1}).visible.length,0)
  assert.equal(avatarGroupPresentation({items,max:NaN}).visible.length,3)
  assert.equal(avatarGroupPresentation({items,max:Infinity}).hidden.length,0)
  assert.equal(avatarGroupPresentation({items,max:3,moreLabel:()=>{throw new Error('not called')}}).overflowName,'')
})

test('group rejects duplicate keys, including hidden items, before invoking the overflow label',()=>{
  let called=false
  const items=[{id:1,name:'First'},{id:1,name:'Duplicate'}]
  assert.throws(()=>avatarGroupPresentation({items,max:1,moreLabel:()=>{called=true;return 'More'}}),/Duplicate avatar id/)
  assert.equal(called,false)
})

test('initials retain complete grapheme clusters for combining marks and emoji sequences',()=>{
  assert.equal(avatarInitials('किरण शर्मा'),'किश')
  assert.equal(avatarInitials('👩🏽‍💻 Developer'),'👩🏽‍💻D')
  assert.equal(avatarInitials('🇸🇪'),'🇸🇪')
  assert.equal(avatarInitials('q\u0301 Test'),'Q\u0301T')
  assert.equal(avatarInitials('👩🏽‍💻 Developer','Custom'),'Custom')
})
