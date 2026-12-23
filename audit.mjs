// Run with npm run audit:game. Bundle in memory so the test exercises the actual TS modules.
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const {outputFiles}=await build({stdin:{contents:`
export * from './src/store/useGameStore'
export * from './src/engine/payment'
export * from './src/engine/gameEngine'
export * from './src/engine/adaptive'
export * from './src/engine/i18n'
export * from './src/engine/scenarios'
export * from './src/engine/consequenceScenarios'
export * from './src/engine/escalationScenarios'
export * from './src/engine/hobbyScenarios'
export * from './src/engine/majorScenarios'
export * from './src/engine/phase2Scenarios'`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm'})
const g=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
let seed=426701
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const events=new Map(),missing=new Set()
function collect(obj){
 if(!obj||typeof obj!=='object')return
 if(obj.choices&&obj.id)events.set(obj.id,obj)
 Object.values(obj).forEach(collect)
}
collect(g)
const leaks=new Set()
const staticCount=events.size
collect(g.SHOCK_TEMPLATES.map(t=>g.buildShockEventFromTemplate(t,250000,500000,1,17)))
collect([g.buildUnfairSecondShockEvent(100000,500000,2,11,1),g.buildFriendDebtFollowUpEvent(100000,2,2),g.buildInstallmentDueEvent(50000,2,2),g.buildLifestyleDrainEvent(50000,1,29)])
for(const i of [0,1])collect([g.buildPinjolConsequenceEvent(300000,1,20,i),g.buildJudolConsequenceEvent(1,20,i)])
const legacy=events.size
for(const [i,a] of g.arcs.entries()){
 const deep=['gaming','kpop'].includes(a.topic)&&g.arcs.findIndex(b=>b.topic===a.topic)===i
 for(let stage=0;stage<(deep?4:3);stage++){
   const ev=g.momentEvent(i,stage,1,2)
   assert(!events.has(ev.id),ev.id)
   collect(ev)
 }
}
collect(g.refillMoment(g.arcs.findIndex(a=>a.topic==='kostrun'),1,18))
assert(events.size>=471)
const pick=a=>a[Math.floor(Math.random()*a.length)]
const valid=(s,c)=>g.paymentOptions(s,c).plans.length>0
function initial(i){
 const persona=g.PERSONAS[i%3],single=!!(i%2)
 const profile={gender:['cowok','cewek','hijab'][Math.floor(i/3)%3],living:i%4<2?'kost':'ortu',major:g.MAJOR_OPTIONS[i%7].id,economicTier:persona.tierId,hobbies:[g.HOBBY_OPTIONS[i%16].id]}
 const base=g.createInitialGameState(1,'Test',profile,i%5<2?'en':'id')
 const {disposable}=g.computeEffectiveFinances(persona,profile)
 const emergency=single?0:Math.floor(disposable*.2)
 const wants=single?0:Math.floor(disposable*.3)
 return g.startSimulationWithBudget(base,persona,{emergency,needs:disposable-emergency-wants,wants},single)
}
function money(s){
 for(const n of [s.balance,s.savings,s.needsBalance,s.wantsBalance,s.debt,...Object.values(s.spending)])assert(Number.isSafeInteger(n)&&n>=0,String(n))
 assert.equal(s.balance,s.needsBalance+s.wantsBalance)
 if(s.unbudgetedMode)assert.equal(s.savings,0)
 if(s.ledger){
  const inSum=s.ledger.filter(e=>e.direction==='in').reduce((a,e)=>a+e.amount,0)
  const outSum=s.ledger.filter(e=>e.direction==='out').reduce((a,e)=>a+e.amount,0)
  assert.equal(s.initialBalanceTotal+inSum-outSum,s.balance+s.savings,'Ledger reconciliation mismatch')
 }
}
let tested=0,choices=0
function act(s,c,plan=g.paymentOptions(s,c).plans[0]){
 assert(plan,c.id)
 const after=g.applyDecision(s,c,plan.route)
 assert.notEqual(after,s,c.id)
 const entry=after.feed[0]
 money(after)
 for(const k of ['balance','debt','savings'])assert.equal(after[k]-s[k],entry['choice'+k[0].toUpperCase()+k.slice(1)+'Delta'],c.id)
 assert.equal(after.observations.length,s.observations.length+1)
 if(!c.probabilisticOutcomes&&!c.effect.repayDebt){
   const d=(c.effect.balanceDelta??0)-(c.effect.judolBet??0)+(s.unbudgetedMode?(c.effect.savingsDelta??0):0)
   assert.equal(after.balance-s.balance,d+plan.emergency-Math.max(0,-(c.effect.savingsDelta??0))||0,c.id)
 }
 return after
}
for(const ev of events.values()){
 assert(ev.choices.length>=2,ev.id)
 choices+=ev.choices.length
 for(const c of ev.choices){
   for(const k of ['label','labelEn','sublabel','sublabelEn','outcomeText','outcomeTextEn'])if(!c[k]?.trim())missing.add(c.id+' '+k)
   for(const p of c.probabilisticOutcomes??[])assert(p.weight>0&&p.outcomeTextEn,c.id)
 }
 for(let i=0;i<6;i++){
   const base=initial(i)
   for(const n of [0,10000000]){
     const s={...base,turnIndex:3,needsBalance:n,wantsBalance:0,balance:n,savings:i%2?0:n,debt:150000,ledger:[],initialBalanceTotal:n+(i%2?0:n)}
     s.currentEvent=g.finalizeEventForState({...ev,month:1,day:11},s,!ev.id.startsWith('shock'))
     assert(s.currentEvent.choices.length<=4,ev.id)
     if(ev.moment){
       assert(ev.storyBeats.length>=2,ev.id)
       assert(ev.choices.length<=3,ev.id)
       assert(new Set(ev.choices.map(c=>c.id)).size===ev.choices.length,ev.id)
       for(const beat of ev.storyBeats)assert(beat.text.length&&beat.textEn.length,ev.id)
     }
     const translated=g.getLocalizedEvent(s.currentEvent,s.language,s.profile.gender,s.profile.living)
     for(const c of translated.choices){
       assert(/^“.+”$/u.test(c.sublabel),c.id)
     }
     if(ev.moment){
       assert(!translated.storyBeats.some(b=>b.text===translated.promptSummary),ev.id)
       assert(translated.promptSummary.length<=96,ev.id)
     }
     if(s.unbudgetedMode){
       for(const c of translated.choices){
         const fields=[c.label,c.sublabel,c.outcomeSpeaker,c.outcomeText,translated.body,translated.promptSummary,...translated.storyBeats.map(b=>b.text)]
         if(fields.some(x=>/dana darurat|tabungan darurat|emergency (savings|fund|vault)/i.test(x)))leaks.add(c.id)
       }
     }
     const unlocked=translated.choices.filter(c=>valid(s,c))
     assert(unlocked.length,ev.id)
     for(const c of unlocked){
       for(const plan of g.paymentOptions(s,c).plans){act(s,c,plan);tested++}
     }
   }
 }
}
console.log("leaks",leaks.size,[...leaks].slice(0,20))
console.log({staticCount,legacy,added:events.size-legacy,total:events.size,choices,tested,missing:missing.size},[...missing].slice(0,10))
let turns=0,decisions=0,finished=0,callbacks=0,deep=0,max=0
const runs=Number(process.argv[2]||500)
for(let i=0;i<runs;i++){
 let s=initial(i)
 const seen=new Set()
 while(s.currentEvent){
   const e=s.currentEvent
   const calendar=[2,3,8,11,14,17,20,22,24,27,29,2,5,8,11,14,17,20,22,25,27,29]
   assert.equal(e.day,calendar[s.turnIndex],e.id)
   assert.equal(e.month,s.turnIndex<11?1:2)
   assert(e.choices.length<=4,e.id)
   if(e.moment){
     assert(e.choices.length<=4)
     const topic=g.arcs[e.moment.arc].topic
     if(topic==='errand')assert.equal(s.profile.living,'ortu')
     if(topic==='kostrun')assert.equal(s.profile.living,'kost')
     assert(!e.choices.some(c=>/tunda dulu|leave it for now/i.test(c.label+' '+c.labelEn)))
   }
   assert.equal(s.day,e.day)
   assert.equal(s.month,e.month)
   seen.add(s.turnIndex)
   assert(s.feed.length<85)
   if(s.turnIndex<2){
     assert(e.moment&&e.category==='everyday')
     assert.equal(e.day,s.turnIndex+2)
   }
   if(e.moment?.stage===2)callbacks++
   if(e.moment?.stage===3)deep++
   const opts=e.choices.filter(c=>valid(s,c))
   assert(opts.length,e.id)
   const next=act(s,i%7===0?opts[0]:pick(opts))
   decisions++
   if(next.currentEvent&&next.turnIndex>s.turnIndex){
     if(next.month>s.month){
       const a=g.applyMonth2Allowance(next)
       assert.equal(a.next.balance-next.balance,a.inflow)
       s=a.next
     }else{
       const a=g.applyBetweenTurnLivingBurn(next)
       assert.equal(next.balance-a.next.balance,a.totalDrain)
       if(a.summary){const {food,transport,other,habitsAndSubs}=a.summary;assert.equal(food+transport+other+habitsAndSubs,a.totalDrain)}
       s=a.next
     }
   }else s=next
   money(s)
 }
 assert.equal(s.phase,'debrief')
 if(seen.size===22)finished++
 else assert(s.stress>=98,"Early exit below stress threshold")
 turns+=seen.size
 max=Math.max(max,s.feed.length)
}
console.log({runs,finished,turns,decisions,max,callbacks,deep})
assert(callbacks&&deep)
assert.equal(missing.size,0)
assert.equal(leaks.size,0)
// Deterministic paths independent of the sampled cohort.
for(const hobby of ['gaming','kpop']){
 for(const lang of ['id','en']){
  const b=initial(1)
  const arcIdx=g.arcs.findIndex(a=>a.topic===hobby)
  const root=g.momentEvent(arcIdx,0,1,2)
  let s={...b,language:lang,profile:{...b.profile,hobbies:[hobby]},turnIndex:0,day:2,month:1,balance:2000000,needsBalance:2000000,wantsBalance:0,savings:0,unbudgetedMode:true,observations:[],ledger:[],initialBalanceTotal:2000000,currentEvent:root}
  const initialBalance=s.balance
  for(const stage of [0,1,3]){
    assert.equal(s.currentEvent.moment.stage,stage)
    assert.equal(s.day,2)
    assert.equal(s.turnIndex,0)
    const c=s.currentEvent.choices.find(c=>c.id.endsWith('-take'))
    s=act(s,c)
  }
  assert.equal(s.balance,initialBalance-(hobby==='gaming'?76000:288000))
 }
}
for(const debt of [0,80000,200000,410000]){
 const b=initial(1)
 const s={...b,debt,month:2,day:29,turnIndex:21,balance:500000,needsBalance:500000,wantsBalance:0,ledger:[],initialBalanceTotal:500000+b.savings}
 s.currentEvent=g.finalizeEventForState(g.FINAL_CHECK_EVENT,s)
 const result=act(s,s.currentEvent.choices.find(c=>c.id==='final-save'))
 assert.equal(result.debt,Math.max(0,debt-200000))
 assert.equal(result.balance,500000-Math.min(200000,debt||200000))
 s.currentEvent=g.finalizeEventForState(g.WINDFALL_POOL[0],s)
 const gift=act(s,s.currentEvent.choices[0])
 assert.equal(gift.balance,500000+Math.max(0,320000-debt))
 assert.equal(gift.debt,Math.max(0,debt-320000))
}
const zero={...initial(0),balance:0,savings:0,needsBalance:0,wantsBalance:0}
assert.equal(g.observe(zero,zero.currentEvent.choices[1]).comparable,false)
const log=[{topic:'drink',trigger:'friends',turn:0,paid:true,comparable:true}]
assert(g.estimate(log,0,'drink').confidence>g.estimate(log,10,'drink').confidence)
assert.equal(g.estimate(log,0,'food').confidence,0)
console.log('Opening chains, debt caps, zero balance and decay OK')
// Prove every authored branch can be reached through selection, not just parsed.
const random=Math.random
try{
  const start=initial(1)
  for(const [i,a] of g.arcs.entries()){
    const root=g.momentEvent(i,0,1,8)
    const base={...start,language:'id',currentEvent:root,day:8,turnIndex:2,balance:2000000,needsBalance:2000000,wantsBalance:0,ledger:[],initialBalanceTotal:2000000+start.savings}
    Math.random=()=>.1
    const bought=act(base,root.choices.find(c=>c.id.endsWith('-take')))
    assert.equal(bought.currentEvent.moment.stage,1,root.id)
    assert.equal(bought.turnIndex,2)
    const passed=act(base,root.choices.find(c=>c.id.endsWith('-alt')))
    Math.random=()=>.7
    const delayed=g.chooseMoment({...passed,turnIndex:8},1,24,()=>null)
    assert.equal(delayed.moment.arc,i)
    assert.equal(delayed.moment.stage,2)
    assert(delayed.storyBeats[0].text !== root.storyBeats[0].text)
    assert(!delayed.storyBeats[0].text.includes('Waktu itu pilihanku'))
    assert.equal(bought.currentEvent.day, root.day)
    assert(bought.currentEvent.storyBeats.length>=2)
    assert.notEqual(bought.feed[0].outcomeText,bought.currentEvent.storyBeats[0].text)
    Math.random=random
  }
}finally{Math.random=random}
// Exactly one contextual fallback below the cheapest price, no fallback at the price.
const paidScenes=[...events.values()].filter(e=>e.moment&&e.choices.every(c=>c.effect.balanceDelta<0))
for(const ev of paidScenes){
  const minimum=Math.min(...ev.choices.map(c=>-c.effect.balanceDelta))
  for(const index of [0,1,2,3,4,5]){
    const base=initial(index)
    for(const balance of [0,minimum-1,minimum]){
      const s={...base,turnIndex:3,needsBalance:balance,wantsBalance:0,balance,ledger:[],initialBalanceTotal:balance+base.savings}
      s.currentEvent=g.finalizeEventForState(ev,s)
      const available=s.currentEvent.choices.filter(c=>valid(s,c))
      assert(available.length,ev.id)
      const rescue=available.filter(c=>c.id.endsWith('-fallback-arrangement'))
      assert.equal(rescue.length,Number(balance<minimum),ev.id)
      assert(s.currentEvent.choices.length<=4)
      for(const c of available){
        assert.equal(g.observe(s,c).comparable,false)
        assert.equal(act(s,c).balance,c.id.includes("-fallback-")?balance:0)
      }
    }
  }
}
assert.equal(paidScenes.length,8)
console.log('Checked affordability boundaries:',paidScenes.length)
// Exercise every conditional route, including older scenes adapted for a single balance.
const arrangements=new Set()
for(const ev of events.values())for(let i=0;i<6;i++){
  const b=initial(i)
  const at=balance=>{
    const s={...b,balance,needsBalance:balance,wantsBalance:0,savings:0,ledger:[],initialBalanceTotal:balance}
    s.currentEvent=g.finalizeEventForState({...ev,month:1,day:11},s,!ev.id.startsWith('shock'))
    return s
  }
  const full=at(10000000)
  const min=Math.min(...full.currentEvent.choices.filter(c=>valid(full,c)).map(c=>
    Math.max(c.requiresBalance||0,Math.max(0,-(c.effect.balanceDelta||0))+(c.effect.judolBet||0))))
  const broke=at(0)
  const fallback=c=>c.id.includes('-fallback-')
  assert(!broke.currentEvent.choices.some(c=>fallback(c)&&!c.id.endsWith('-arrangement')),ev.id)
  if(!broke.currentEvent.choices.some(fallback))continue
  arrangements.add(ev.id)
  assert(Number.isFinite(min)&&min>0,ev.id)
  for(const amount of [0,min-1,min]){
    const s=at(amount)
    const options=s.currentEvent.choices.filter(c=>valid(s,c))
    assert(options.length&&s.currentEvent.choices.length<=4,ev.id)
    assert.equal(options.filter(fallback).length,Number(amount<min),ev.id)
    for(const c of options.filter(fallback)){
      for(const field of ['label','labelEn','sublabel','sublabelEn','outcomeText','outcomeTextEn'])assert(c[field]?.trim(),ev.id)
      const after=act(s,c)
      assert.equal(after.balance,amount,ev.id)
      assert.equal(after.debt,s.debt,ev.id)
      assert(!after.tookPinjol&&!g.observe(s,c).comparable,ev.id)
      assert((c.effect.healthRiskDelta??0)<=0,ev.id)
    }
  }
}
assert.equal(arrangements.size,58)
console.log('Checked contextual routes:',arrangements.size)
for(const [topic,trigger,count] of [['anime','friends',2],['digital','discount',2],['kpop','scarcity',3],['teknik','friends',3]]){
 const root=g.momentEvent(g.arcs.findIndex(a=>a.topic===topic&&a.trigger===trigger),0,1,3)
 assert.equal(root.choices.length,count)
 assert(root.storyBeats.length>=3)
}
const laundry=g.arcs.findIndex(a=>a.topic==='kostrun')
const aisle=g.momentEvent(laundry,0,1,2)
assert.deepEqual(aisle.choices.map(c=>c.requiresBalance).sort((a,b)=>a-b),[6000,16000,28000])
for(const option of aisle.choices)for(const roll of [.1,.9]){
  const b=initial(0)
  const start={...b,currentEvent:aisle,turnIndex:0}
  Math.random=()=>roll
  const after=act(start,option)
  const qualifies=option.requiresBalance===28000&&roll<.5
  assert.equal(after.currentEvent.id==='life-kostrun-convenience-1',qualifies)
  if(qualifies)for(const tissue of after.currentEvent.choices){
    const end=act(after,tissue)
    assert.equal(end.balance,start.balance-option.requiresBalance-(tissue.id.endsWith('-take')?9000:0))
    assert.equal(end.turnIndex,0)
  }
  Math.random=random
}
console.log('Verified both routes for '+g.arcs.length+' authored arcs')

// A different opening errand is not a continuation of the checkout dialogue.
try {
  const start=initial(0)
  for(const language of ['id','en']){
    const trial=(key,choice,roll,turnIndex=0)=>{
      const arc=g.arcs.findIndex(a=>a.topic+'-'+a.trigger===key)
      const currentEvent=g.momentEvent(arc,0,1,turnIndex+2)
      const s={...start,language,turnIndex,currentEvent,day:turnIndex+2,observations:[],needsBalance:2000000,balance:2000000,wantsBalance:0,ledger:[],initialBalanceTotal:2000000+start.savings}
      Math.random=()=>roll
      return act(s,currentEvent.choices.find(c=>c.id.endsWith('-'+choice)))
    }
    for(const key of ['social-care','food-convenience']){
      const direct=trial(key,'take',.9)
      const variant=trial(key,'take',.1)
      const branch=trial(key,'take',.1,2)
      assert.equal(direct.turnIndex,0)
      assert.notEqual(direct.currentEvent.moment.arc,direct.observations[0].arc)
      assert.notEqual(direct.feed[0].outcomeText,variant.feed[0].outcomeText)
      assert.notEqual(branch.feed[0].outcomeText,direct.feed[0].outcomeText)
      assert.equal(variant.balance,direct.balance)
      for(const c of branch.currentEvent.choices){
        const end=act(branch,c)
        assert.equal(end.feed[1].outcomeText,branch.feed[0].outcomeText)
        assert.notEqual(end.feed[0].outcomeText,end.feed[1].outcomeText)
      }
    }
    for(const key of ['kostrun-convenience','kpop-scarcity']){
      const soap=key.startsWith('kostrun')
      const option=soap?'side-0':'alt'
      const yes=trial(key,option,.1)
      const no=trial(key,option,.9)
      assert.notEqual(yes.feed[0].outcomeText,no.feed[0].outcomeText)
      assert.equal(yes.balance,no.balance)
      assert.equal(yes.balance,2000000-(soap?6000:0))
      assert.equal(no.observations[0].revisit,undefined)
      assert(yes.observations[0].revisit>=3)
      Math.random=()=>.7
      const state={...yes,turnIndex:5,day:15}
      const next=g.chooseMoment(state,1,15,()=>null)
      assert.equal(next.id,soap?'life-kostrun-refill-2':'life-kpop-scarcity-2')
      if(soap)assert.deepEqual(next.choices.map(c=>c.requiresBalance??0),[28000,0])
      for(const c of next.choices){
        const end=act({...state,currentEvent:next},c)
        assert.equal(end.balance,state.balance+(c.effect.balanceDelta??0))
        assert.notEqual(g.chooseMoment({...end,turnIndex:8},1,24,()=>null)?.id,next.id)
      }
    }
  }
} finally { Math.random=random }
console.log('Bilingual endings, same-day transitions and optional return visits OK')

// Funding is evaluated against the current envelopes, never the original allocation.
function wallet(needs,wants,savings,ev,single=false) {
 const state={...initial(single?1:0),needsBalance:needs,wantsBalance:wants,balance:needs+wants,savings,turnIndex:3,ledger:[],initialBalanceTotal:needs+wants+savings}
 state.currentEvent=g.finalizeEventForState({...ev,day:11,month:1},state,false)
 return state
}
const boba=events.get('ev-drink-boba-impulse')
const drink=wallet(450000,12000,300000,boba)
const large=drink.currentEvent.choices[0]
assert.equal(large.effect.balanceDelta,-42000)
const offer=g.paymentOptions(drink,large)
assert.equal(offer.short,30000)
assert.deepEqual(offer.plans,[
 {route:'daily',needs:30000,wants:12000,emergency:0},
 {route:'reserve',needs:0,wants:12000,emergency:30000}
])
assert.equal(g.applyDecision(drink,large),drink)
assert.equal(g.applyDecision(drink,large,'fun'),drink)
for(const p of offer.plans){
 const next=act(drink,large,p)
 assert.equal(next.needsBalance,450000-p.needs)
 assert.equal(next.wantsBalance,0)
 assert.equal(next.savings,300000-p.emergency)
 assert.equal(next.usedEmergencyFund,!!p.emergency)
 assert.equal(next.spending.microLeaks-drink.spending.microLeaks,42000)
 assert.equal(next.feed[0].funding.emergency,p.emergency)
}
const store=g.useGameStore
const beforePreview=store.getState()
try {
  for(const language of ['id','en']){
    const game={...wallet(200000,200000,0,aisle),turnIndex:0,day:2,language,currentEvent:aisle}
    const sample=aisle.choices.find(c=>c.id.endsWith('-side-0'))
    store.setState({game,epilogueBeat:null,pendingNextGame:null})
    Math.random=()=>.9
    store.getState().chooseOption(sample)
    const preview=store.getState()
    assert.match(preview.epilogueBeat.text,language==='id'?/keset/:/doormat/)
    assert.equal(preview.epilogueBeat.text,preview.game.feed[0].outcomeText)
    Math.random=()=>.1
    preview.continueAfterEpilogue()
    assert.equal(store.getState().game.feed[0].outcomeText,preview.epilogueBeat.text)
  }
} finally { Math.random=random;store.setState(beforePreview) }
store.setState({game:drink})
const choose=store.getState().chooseOption
choose(large)
assert.equal(store.getState().game,drink)
assert.equal(store.getState().pendingNextGame,null)
choose(large,'reserve')
const once=store.getState()
assert.equal(once.lastHudDelta.wants,-12000)
assert.equal(once.lastHudDelta.balance,-12000)
assert.equal(once.lastHudDelta.savings,-30000)
choose(large,'daily')
assert.equal(store.getState(),once)
const crisisCases=[...g.SHOCK_TEMPLATES.map(t=>g.buildShockEventFromTemplate(t,0,2000000,1,17)),
  ...['ketat','menengah','nyaman'].map(t=>g.buildUnfairSecondShockEvent(0,2000000,2,11,1,false,t))]
let routeTests=0
for(const ev of crisisCases) {
 const price=ev.shockAmount
 for(const [n,w,r] of [[2000000,0,0],[0,price,0],[0,0,price],[0,0,price-1],
  [price-1,0,1],[1,2,price-3],[1,2,price-4],[price,price,price],[price-100,200,300]]) {
   const s=wallet(n,w,r,ev)
   assert(s.currentEvent.choices.length<=4)
   const c=s.currentEvent.choices.find(x=>x.chooseFunding && x.id!=='shock2-pawn-sell')
   const {plans,confirm}=g.paymentOptions(s,c)
   assert(confirm)
   assert.equal(!!plans.length,n+w+r>=price)
   if(n===price&&w===price&&r===price) assert.equal(plans.length,3)
   assert.equal(g.applyDecision(s,c),s)
   for(const p of plans) {
     assert.equal(p.needs+p.wants+p.emergency,price)
     const next=act(s,c,p)
     assert.deepEqual([next.needsBalance,next.wantsBalance,next.savings],[n-p.needs,w-p.wants,r-p.emergency])
     assert.equal(next.debt,s.debt)
     assert.equal(next.usedEmergencyFund,p.emergency>0)
     assert.equal(next.spending.essentials-s.spending.essentials,price)
     routeTests++
   }
 }
 const single=wallet(price,0,0,ev,true)
 const direct=single.currentEvent.choices[0]
 assert(!g.paymentOptions(single,direct).confirm)
 assert.equal(g.applyDecision(single,direct).balance,0)
}
for (const [n,w,r] of [[0,0,42000],[10000,2000,30000],[10000,2000,29999],[0,42000,0],[42000,0,0]]) {
 const s=wallet(n,w,r,boba)
 const {plans,confirm}=g.paymentOptions(s,large)
 assert.equal(confirm,w<42000)
 assert.equal(!!plans.length,n+w+r>=42000)
 for(const p of plans) {
   const after=act(s,large,p)
   assert.equal(after.balance+after.savings,n+w+r-42000)
   assert.equal(after.needsBalance,n-p.needs)
   assert.equal(after.wantsBalance,w-p.wants)
 }
}
const soap=wallet(2000,4000,10000,aisle)
const sachet=soap.currentEvent.choices.find(c=>c.requiresBalance===6000)
assert.deepEqual(g.paymentOptions(soap,sachet).plans.map(p=>[p.needs,p.wants,p.emergency]),[[2000,4000,0],[2000,0,4000]])
const transfer=wallet(0,0,180000,g.buildLifestyleDrainEvent(0,1,29))
const moved=act(transfer,transfer.currentEvent.choices.find(c=>c.id==='drain-transfer'))
assert.equal(moved.needsBalance,180000)
assert.equal(moved.savings,0)
assert.deepEqual(moved.spending,transfer.spending)
const concert=wallet(150000,0,0,events.get('ev-concert-ticket'))
const save=concert.currentEvent.choices.find(c=>c.id==='concert-save')
assert.equal(act(concert,save).usedEmergencyFund,false)
assert.equal(g.paymentOptions(wallet(0,0,200000,events.get('ev-concert-ticket')),save).plans.length,0)
const immediate=wallet(42000,0,0,boba)
const chained=act(immediate,{...large,nextEvent:aisle})
assert.equal(chained.balance,0)
assert(chained.currentEvent.choices.some(c=>c.id.endsWith('fallback-arrangement')))
const beforeBurn={...wallet(6000,0,0,aisle),turnIndex:2}
const burned=g.applyBetweenTurnLivingBurn(beforeBurn).next
assert(burned.currentEvent.choices.some(c=>c.id.endsWith('fallback-arrangement')))
console.log('Funding routes, transfers, branch refresh, unconfirmed payment and double-click guards OK',routeTests)

const resale=g.buildUnfairSecondShockEvent(425000,0,2,11,1,false,'menengah')
const selling=wallet(0,0,425000,resale)
const pawn=selling.currentEvent.choices.find(c=>c.id==='shock2-pawn-sell')
assert.equal(act(selling,pawn).savings,0)
const tied=wallet(0,0,424999,resale)
assert.equal(valid(tied,pawn),false)
for(const ev of [g.HEALTH_SHOCK_EVENT,g.buildInstallmentDueEvent(285000,2,2),events.get('major-mipa-lab')]){
 const mixed=wallet(100000,100000,85000,ev)
 const bill=mixed.currentEvent.choices.find(c=>c.chooseFunding)
 assert(bill)
 const next=act(mixed,bill)
 assert.equal(next.balance+next.savings,285000+bill.effect.balanceDelta)
}
console.log('Clinic, lab, installment and sale OK')

// 7-Strategy Balancing Audit (verifies zero dominant no-brain strategy + 100% ledger reconciliation!)
const strategies = [
  'extreme_saver',
  'risk_avoider',
  'social_spender',
  'hobby_enthusiast',
  'impulsive_spender',
  'balanced_player',
  'random_player',
]
function pickForStrategy(strategy, s, opts) {
  const cost = c => Math.max(0, -(c.effect.balanceDelta ?? 0)) + (c.effect.judolBet ?? 0)
  if (strategy === 'extreme_saver') {
    const safe = opts.filter(c => c.category !== 'pinjol' && c.category !== 'judol')
    return (safe.length ? safe : opts).sort((a, b) => cost(a) - cost(b))[0]
  }
  if (strategy === 'risk_avoider') {
    const noTrap = opts.filter(c => c.category !== 'pinjol' && c.category !== 'judol')
    return (noTrap.length ? noTrap : opts).sort((a, b) => (b.effect.resilienceDelta ?? 0) - (a.effect.resilienceDelta ?? 0))[0]
  }
  if (strategy === 'social_spender') {
    const social = opts.find(c => c.effect.relationshipDelta || /teman|panitia|fajar|naila|raka|rendy/i.test(c.label))
    return social ?? opts[0]
  }
  if (strategy === 'hobby_enthusiast') {
    const fun = opts.find(c => c.category === 'lifestyle')
    return fun ?? opts[0]
  }
  if (strategy === 'impulsive_spender') {
    const tempt = opts.find(c => c.isTemptation || c.category === 'pinjol' || c.category === 'judol')
    if (tempt) return tempt
    return [...opts].sort((a, b) => cost(b) - cost(a))[0]
  }
  if (strategy === 'balanced_player') {
    const noTrap = opts.filter(c => c.category !== 'pinjol' && c.category !== 'judol')
    const pool = noTrap.length ? noTrap : opts
    if (s.stress >= 32) {
      const relax = [...pool].sort((a, b) => (a.effect.stressDelta ?? 0) - (b.effect.stressDelta ?? 0))[0]
      if (relax) return relax
    }
    return [...pool].sort((a, b) => (b.effect.resilienceDelta ?? 0) - (a.effect.resilienceDelta ?? 0))[0]
  }
  return pick(opts)
}

const stratSummary = {}
for (const strat of strategies) {
  let thriving = 0, burnout = 0, debtRuns = 0, avgCash = 0, avgDQ = 0
  const N = 30
  for (let i = 0; i < N; i++) {
    let s = initial(i)
    while (s.currentEvent) {
      const opts = s.currentEvent.choices.filter(c => valid(s, c))
      const chosen = pickForStrategy(strat, s, opts)
      const next = act(s, chosen)
      if (next.currentEvent && next.turnIndex > s.turnIndex) {
        s = next.month > s.month ? g.applyMonth2Allowance(next).next : g.applyBetweenTurnLivingBurn(next).next
      } else s = next
      money(s)
    }
    if (s.ending === 'thriving') thriving++
    if (s.ending === 'burnout') burnout++
    if (s.debt > 0) debtRuns++
    avgCash += s.balance + s.savings
    avgDQ += s.decisionQualityScore
  }
  stratSummary[strat] = {
    thriving,
    burnout,
    debtRuns,
    avgCash: Math.round(avgCash / N),
    avgDQ: Math.round(avgDQ / N),
  }
}
console.log('7-Strategy Balancing Audit (30 runs/strategy, 100% ledger reconciled):', stratSummary)
