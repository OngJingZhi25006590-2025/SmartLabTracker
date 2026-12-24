import assert from 'node:assert/strict'
import { before, after, test } from 'node:test'
import { createServer } from 'node:http'
import { createBackend, appBase } from '../server/backend.mjs'
import { buildGraph, shortestRoute, routeInstruction } from '../src/routing.ts'
import { createAppData } from '../src/model.ts'
import { comfortScore, mergeMinutes, occupancyLabel } from '../src/platform-logic.ts'

let backend,server,origin,student,second,admin
before(async()=>{
  backend=await createBackend({filename:':memory:',seed:true})
  server=createServer((req,res)=>{void backend.handle(req,res).then(handled=>{if(!handled){res.writeHead(404);res.end()}})})
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  origin=`http://127.0.0.1:${server.address().port}`
  student=await login('25006590','SmartLab1');second=await login('25006591','SmartLab2');admin=await login('90000001','FacultyLab1')
})
after(async()=>{await new Promise(resolve=>server.close(resolve));backend.close()})
async function request(path,cookie,body,method=body===undefined?'GET':'POST'){
  const headers={Origin:origin};if(cookie)headers.Cookie=cookie;if(body!==undefined)headers['Content-Type']='application/json'
  const response=await fetch(`${origin}${appBase}api${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body)})
  return{status:response.status,body:await response.json(),cookie:response.headers.get('set-cookie')?.split(';')[0]}
}
async function login(identifier,password){const result=await request('/login',null,{identifier,password});assert.equal(result.status,200);return{cookie:result.cookie,user:result.body.user}}
const command=(path,body)=>request(path,admin.cookie,body)
const getState=()=>request('/state',student.cookie)

test('Dijkstra chooses the least-time path, not the first edge',()=>{
  const nodes=['a','b','c','d'].map((id,index)=>({id,floor:'B1',label:id,x:index,y:0,kind:'place'}))
  const edges=[['a','d',50],['a','b',2],['b','c',2],['c','d',2]].map(([from,to,seconds])=>({from,to,seconds,meters:seconds,kind:'walk'}))
  const route=shortestRoute({nodes,edges},'a','d')
  assert.deepEqual(route.nodes.map(n=>n.id),['a','b','c','d']);assert.equal(route.seconds,6)
  assert.equal(shortestRoute({nodes,edges:[]},'a','d'),null)
})

test('campus routes cross floors and bridges, and step-free routing excludes stairs',()=>{
  const graph=buildGraph(createAppData().inventory)
  const start=graph.nodes.find(n=>n.floor==='B1'&&n.label==='Main Entrance').id
  const route=shortestRoute(graph,start,'room:A2-04',true)
  assert.ok(route);assert.ok(route.edges.some(e=>e.kind==='bridge'));assert.ok(route.edges.some(e=>e.kind==='lift'));assert.ok(route.edges.every(e=>e.kind!=='stairs'))
  assert.equal(shortestRoute(graph,start,'room:A3-04',true),null)
  assert.ok(shortestRoute(graph,start,'room:A3-04',false).edges.some(e=>e.kind==='stairs'))
  const nextClass=shortestRoute(graph,start,'room:B2-04',true)
  assert.ok(nextClass.nodes.every((node,i,list)=>!i||i===list.length-1||!routeInstruction(nextClass.edges[i],list[i+1],node,list[i-1]).startsWith('Turn around')))
})

test('comfort, occupancy bands, and utilization use bounded, overlap-aware calculations',()=>{
  assert.equal(comfortScore(23,50).score,100)
  assert.ok(comfortScore(31,80).score<55)
  assert.equal(comfortScore(-100,300).score,0)
  assert.equal(occupancyLabel(2,10),'Available');assert.equal(occupancyLabel(6,10),'Semi-Occupied');assert.equal(occupancyLabel(10,10),'Full')
  assert.equal(mergeMinutes([{start:540,end:600},{start:570,end:630}]),90)
  assert.equal(mergeMinutes([{start:540,end:600}],570,590),20)
})

test('route instructions describe left and right turns in floor-plan coordinates',()=>{
  const previous={id:'p',floor:'B1',label:'Entrance',kind:'place',x:0,y:0}
  const from={...previous,id:'f',x:10,y:0}
  const target={...previous,id:'t',label:'Corridor',kind:'corridor',x:10,y:10}
  const edge={from:'f',to:'t',kind:'walk',meters:5,seconds:5}
  assert.match(routeInstruction(edge,target,from,previous),/^Turn right/)
  assert.match(routeInstruction(edge,{...target,y:-10},from,previous),/^Turn left/)
  assert.match(routeInstruction(edge,{...target,x:20,y:0},from,previous),/^Follow the corridor/)
  assert.match(routeInstruction({...edge,kind:'lift'},{...target,floor:'B2'},from,previous),/^Take the lift/)
})

test('a staff maintenance status appears consistently in environment and access alerts',async()=>{
  const state=await request('/state',admin.cookie)
  const room=state.body.state.inventory.B3[3]
  assert.equal((await request('/rooms/B3/4',admin.cookie,{...room,status:'maintenance'},'PATCH')).status,200)
  const snapshot=await request('/platform',student.cookie)
  assert.equal(snapshot.body.readings['B3-04'].lockStatus,'Maintenance')
  assert.ok(snapshot.body.alerts.some(alert=>alert.roomId==='B3-04'&&alert.title==='Maintenance'))
  assert.equal((await request('/rooms/B3/4',admin.cookie,room,'PATCH')).status,200)
})

test('each logged-in student receives only their own timetable and a distinct next-class venue',async()=>{
  const a=await request('/platform',student.cookie),b=await request('/platform',second.cookie)
  assert.equal(a.status,200);assert.equal(a.body.simulation.source,'simulated')
  assert.equal(a.body.nextClass.code,'WIA2005');assert.equal(b.body.nextClass.roomId,'A2-01')
  assert.equal(a.body.admin,undefined);assert.equal(b.body.admin,undefined)
  const graph=buildGraph(createAppData().inventory),start=graph.nodes.find(n=>n.floor==='B1'&&n.label==='Main Entrance').id
  const route=await request(`/route?from=${encodeURIComponent(start)}&to=${encodeURIComponent(a.body.nextClass.venueNodeId)}`,student.cookie)
  assert.equal(route.status,200);assert.equal(route.body.nodes.at(-1).roomId,'B2-04');assert.equal(route.body.simulated,true)
})

test('automatic sensor simulation produces fresh readings and can be paused',async()=>{
  const before=await request('/platform',student.cookie)
  await new Promise(resolve=>setTimeout(resolve,5200))
  const after=await request('/platform',second.cookie)
  assert.ok(after.body.readings['B2-04'].updatedAt>before.body.readings['B2-04'].updatedAt)
  assert.equal((await command('/simulation',{autoSensors:false})).status,200)
  assert.equal((await request('/platform',student.cookie)).body.simulation.autoSensors,false)
})

test('manual simulated samples are shared, scored, and protected from student writes',async()=>{
  const body={roomId:'A2-04',temperature:30.5,humidity:78,occupancy:12,offline:false}
  assert.equal((await request('/simulation/readings',student.cookie,body)).status,403)
  assert.equal((await command('/simulation/readings',body)).status,200)
  const shared=await request('/platform',second.cookie)
  assert.equal(shared.body.readings['A2-04'].occupancyLabel,'Full');assert.ok(shared.body.readings['A2-04'].comfortScore<55)
  const state=await getState();assert.equal(state.body.state.inventory.A2[3].temp,30.5);assert.equal(state.body.state.inventory.A2[3].people,12)
  assert.equal((await command('/simulation/readings',{...body,offline:true})).status,200)
  const offline=await request('/platform',student.cookie)
  assert.equal(offline.body.readings['A2-04'].stale,true);assert.ok(offline.body.alerts.some(a=>a.id==='offline:A2-04'))
})

test('mobile passes enforce owner, reserved time, revocation, cancellation, and access permission',async()=>{
  const booked=await request('/reservations',student.cookie,{id:'B3-04',start:780,duration:30});assert.equal(booked.status,201)
  const key=booked.body.key
  assert.equal((await request(`/reservations/${key}/pass`,second.cookie,{})).status,403)
  const first=await request(`/reservations/${key}/pass`,student.cookie,{})
  assert.equal(first.status,200);assert.match(first.body.code,/^SLT-[A-F0-9]{12}$/)
  assert.equal((await request('/access/unlock',student.cookie,{code:first.body.code})).status,200)
  assert.equal((await request('/platform',student.cookie)).body.readings['B3-04'].lockStatus,'Unlocked')
  const rotated=await request(`/reservations/${key}/pass`,student.cookie,{})
  assert.equal((await request('/access/unlock',student.cookie,{code:first.body.code})).status,403)
  await command('/simulation',{minute:810})
  assert.equal((await request('/access/unlock',student.cookie,{code:rotated.body.code})).status,403)
  await command('/simulation',{minute:780})
  assert.equal((await request('/access/unlock',student.cookie,{code:rotated.body.code})).status,403)
  const current=await request(`/reservations/${key}/pass`,student.cookie,{})
  await command('/permissions',{userId:student.user.id,roomId:'B3-04',canBook:true,canAccess:false})
  assert.equal((await request('/access/unlock',student.cookie,{code:current.body.code})).status,403)
  await command('/permissions',{userId:student.user.id,roomId:'B3-04',canBook:true,canAccess:true})
  assert.equal((await request('/access/unlock',student.cookie,{code:current.body.code})).status,200)
  await request(`/reservations/${key}/cancel`,student.cookie,{})
  assert.equal((await request('/access/unlock',student.cookie,{code:current.body.code})).status,403)
  const hashes=backend.db.prepare('SELECT token_hash FROM access_passes').all();assert.ok(hashes.every(row=>row.token_hash!==current.body.code))
})

test('maintenance overrides are explicit and transactional, canceling affected access',async()=>{
  const booked=await request('/reservations',student.cookie,{id:'B3-05',start:840,duration:30});assert.equal(booked.status,201)
  const block={roomId:'B3-05',start:840,end:900,reason:'AC servicing',cancelConflicts:false}
  assert.equal((await request('/blockouts',student.cookie,block)).status,403)
  assert.equal((await command('/blockouts',block)).status,409)
  assert.equal((await getState()).body.state.reservations.find(r=>r.key===booked.body.key).cancelled,undefined)
  const applied=await command('/blockouts',{...block,cancelConflicts:true});assert.equal(applied.status,200)
  const cancelled=(await getState()).body.state.reservations.find(r=>r.key===booked.body.key)
  assert.equal(cancelled.cancelled,true);assert.match(cancelled.cancelReason,/Maintenance/)
  assert.equal((await request('/reservations',second.cookie,{id:'B3-05',start:840,duration:30})).status,409)
  const id=applied.body.platform.blockouts.find(b=>b.active&&b.roomId==='B3-05').id
  await command(`/blockouts/${id}/release`,{})
  const released=await request('/reservations',second.cookie,{id:'B3-05',start:840,duration:30});assert.equal(released.status,201)
  await request(`/reservations/${released.body.key}/cancel`,second.cookie,{})
})

test('restricted-room permissions, duration limits, buffers, and future passes are server enforced',async()=>{
  const rule={roomId:'A3-04',bookable:true,restricted:true,maxDuration:30,bufferMinutes:15,note:'Registered project groups only'}
  assert.equal((await request('/rules',student.cookie,rule)).status,403)
  assert.equal((await command('/rules',rule)).status,200)
  const denied=await request('/reservations',student.cookie,{id:'A3-04',start:1080,duration:30});assert.equal(denied.status,409);assert.match(denied.body.error,/permission/)
  await command('/permissions',{userId:student.user.id,roomId:'A3-04',canBook:true,canAccess:true})
  assert.equal((await request('/reservations',student.cookie,{id:'A3-04',start:1080,duration:60})).status,409)
  const valid=await request('/reservations',student.cookie,{id:'A3-04',start:1080,duration:30});assert.equal(valid.status,201)
  assert.equal((await request('/reservations',student.cookie,{id:'A3-04',start:1110,duration:30})).status,409)
  const future=await request(`/reservations/${valid.body.key}/pass`,student.cookie,{})
  assert.equal((await request('/access/unlock',student.cookie,{code:future.body.code})).status,403)
  await request(`/reservations/${valid.body.key}/cancel`,student.cookie,{})
})

test('schedule overrides cancel conflicting bookings only when requested and update the enrolled timetable',async()=>{
  const booking=await request('/reservations',student.cookie,{id:'A2-05',start:900,duration:30});assert.equal(booking.status,201)
  const course={id:'override-course',code:'WIX9999',title:'Prototype Data Lab',lecturer:'Test Lecturer',roomId:'A2-05',start:900,end:960,matricNos:['25006590'],cancelConflicts:false}
  assert.equal((await command('/timetable/classes',course)).status,409)
  assert.equal((await getState()).body.state.reservations.find(r=>r.key===booking.body.key).cancelled,undefined)
  assert.equal((await command('/timetable/classes',{...course,cancelConflicts:true})).status,200)
  assert.match((await getState()).body.state.reservations.find(r=>r.key===booking.body.key).cancelReason,/Schedule override/)
  assert.ok((await request('/platform',student.cookie)).body.classes.some(c=>c.id===course.id))
  assert.ok((await request('/platform',second.cookie)).body.classes.every(c=>c.id!==course.id))
  await command('/simulation',{minute:945})
  assert.equal((await request('/platform',student.cookie)).body.nextClass.id,course.id)
  assert.equal((await command(`/timetable/classes/${course.id}/cancel`,{})).status,200)
  assert.equal((await command('/timetable/sync',{})).body.platform.sync.status,'Verified')
  assert.equal((await request('/platform',student.cookie)).body.classes.find(c=>c.id===course.id).cancelled,true)
  await command('/simulation',{minute:780})
})

test('admin reports, normalized booking tables, and graph relationships remain consistent',async()=>{
  const report=await request('/platform',admin.cookie)
  assert.equal(report.body.admin.analytics.length,36);assert.equal(report.body.admin.peakHours.length,12)
  assert.ok(report.body.admin.analytics.every(row=>row.utilization>=0&&row.utilization<=100))
  assert.ok(report.body.admin.lockEvents.some(event=>event.outcome==='Denied'))
  const state=(await getState()).body.state
  assert.equal(backend.db.prepare('SELECT count(*) AS n FROM reservations').get().n,state.reservations.length)
  assert.equal(backend.db.prepare('SELECT count(*) AS n FROM rooms').get().n,36)
  assert.ok(backend.db.prepare('SELECT count(*) AS n FROM location_nodes').get().n>100)
  const graph=buildGraph(state.inventory)
  assert.equal(backend.db.prepare('SELECT count(*) AS n FROM location_nodes').get().n,graph.nodes.length)
  assert.equal(backend.db.prepare('SELECT count(*) AS n FROM location_edges').get().n,graph.edges.length)
  assert.deepEqual(backend.db.prepare('PRAGMA foreign_key_check').all(),[])
})
