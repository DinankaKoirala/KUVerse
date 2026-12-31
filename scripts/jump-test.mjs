import {createSite} from '../src/site.ts'
import {createPhysics} from '../src/physics.ts'
import {places,worlds} from '../src/types.ts'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const site=createSite(JSON.parse(fs.readFileSync("public/data/world.json")))
function travel(x,z,vx,vz,jump,ticks){
 const p=createPhysics(site,[x,z])
 let q
 for(let i=0;i<ticks;i++)q=p.step(vx,vz,i===0&&jump>0,jump||1)
 console.log(x,z,jump,q.x,q.z,q.y)
 return q
}
for(const p of places)assert(site.clear(...p.pos),p.name)
for(const w of Object.values(worlds))for(const p of w.route)assert(site.clear(...p))
assert(travel(74.6,-117,-2.8,0,0,80).x>73)
assert(travel(74.6,-117,-2.8,0,1,65).x<72.3)
assert(travel(70,-113,-2.8,0,1,65).x<67.5)
assert(travel(72,-215,5.7,3,0,70).x<75)
assert(travel(72,-215,5.7,3,2,70).x>77)
assert(travel(84,-217,0,8,8,140).z>-201)
assert(travel(86,-108,0,5.7,8,125).z<-99)

