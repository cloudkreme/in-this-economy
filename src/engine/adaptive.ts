import { prompts } from './momentPrompts'
import { paymentOptions } from './payment'
import { shortfallStories } from './shortfallStories'
import { results, firstResults, endings } from './momentResults'
import { stories } from './moments'
import type { GameState, ScenarioChoice, ScenarioEvent, SceneKey } from './types'

type Pair = [string, string]
function pair(s:string): Pair {
  const parts = s.split('/')
  if (parts.length !== 2 || parts.some(x=>!x.trim())) throw Error('Missing translation: '+s)
  return [parts[0], parts[1]]
}
const lines=stories.trim().split(/\r?\n/)
function parse(line:string) {
  const [story, paid, other]=line.split('|')
  const alternative = /^(\d+) (.+)$/.exec(other)
  const space=paid.indexOf(' ')
  return { story:pair(story), price:Number(paid.slice(0,space))*1000,
    paid:pair(paid.slice(space+1)), other:pair(alternative?.[2] ?? other),
    otherPrice: Number(alternative?.[1] ?? 0)*1000 }
}
export const arcs = lines.flatMap((line,i)=>{
  if(i%3) return []
  const [key,...rest]=line.split('|')
  const [topic, trigger]=key.split(' ')
  return [{topic,trigger, scenes:[parse(rest.join('|')),parse(lines[i+1]),parse(lines[i+2])]}]
})
import { voices as scripts, detours, otherRoutes, bridges } from './momentVoices'

function readRows(data: string, width: number) {
  const rows = new Map<string, Pair[]>()
  for (const line of data.trim().split(/\r?\n/)) {
    const [key, ...fields] = line.split('|')
    if (rows.has(key) || fields.length !== width) throw Error('Invalid story row: ' + key)
    rows.set(key, fields.map(pair))
  }
  return rows
}
// Only when none of the listed routes fits the current cash balance.
// Costs here are time or a concrete favor, never invented credit or a health penalty.
const shortfalls = readRows(shortfallStories.trimEnd() + `
kostrun-convenience-0|Tukar giliran jemur dengan teman kos/Trade laundry duties with a neighbor|Aku bisa angkat jemurannya pas dia kuliah./I’m free while they’re in class.|Dia kasih satu takaran. Besok aku yang angkat dan lipat cucian kami berdua./They share one dose. Tomorrow I bring in and fold both loads.
home-convenience-0|Minta sedikit sabun untuk malam ini/Ask to share a little soap tonight|Aku masih simpan botol kecil./I kept a travel bottle.|Teman dekat kampus mau berbagi. Aku mampir ambil dulu sebelum pulang./A friend near campus offers some. I take a detour to collect it.
study-convenience-0|Balik ke kelas dan pinjam pulpen pengawas/Go back and ask the proctor for a pen|Aku harus sampai sebelum soal dibagi./I need to arrive before the papers go out.|Pengawas nemu satu pulpen di laci. Aku harus balikin langsung setelah kuis./The proctor finds a pen in the drawer. It’s due back right after the quiz.
ride-discount-0|Jalan lewat gang belakang pasar/Walk via the lane behind the market|Aku perlu kabarin kelompok dulu./I should let my group know.|Aku sampai pas kelompok sudah mulai. Aku ambil bagian beresin ruangan setelahnya./The group has started by the time I arrive. I stay to clear the room.
ride-discount-2|Minta tumpangan sampai simpang pasar/Ask for a lift to the market junction|Dari situ aku bisa jalan kaki./I can walk from there.|Aku berangkat bareng teman yang masuk lebih pagi dan lanjut jalan kaki./I leave with a friend who starts early and walk the last stretch.
digital-fatigue-0|Gabung di layar teman untuk presentasi/Share a screen for the presentation|Aku perlu izin dosen dulu./I’ll need the lecturer’s permission.|Dosen mengizinkan. Kami gantian presentasi di satu laptop dan cek kehadiran manual./The lecturer agrees. We share a laptop and check attendance manually.
skincare-discount-0|Ambil sampel dengan isi survei toko/Complete the shop survey for a sample|Di meja promosi masih ada tester sekali pakai./The stand has sealed trial packs.|Aku isi survei sambil berdiri. Sachet kecilnya cukup sampai besok pagi./I fill in the survey standing up. The sample lasts through tomorrow morning.
teknik-convenience-0|Tukar jam demo dengan kelompok lain/Swap demo slots with another group|Aku bisa pakai kit setelah mereka selesai./I can use their kit afterwards.|Kami dapat giliran terakhir. Aku harus tinggal buat mengembalikan kedua kit lab./We go last. I stay behind to return both lab kits.
`,3)

export function shortfallChoice(event: ScenarioEvent): ScenarioChoice | undefined {
  const copy = shortfalls.get(event.moment ? event.id.slice(5) : event.id.replace(/-m\d+.*$/, ''))
  if (!copy) return
  const [[label,labelEn],[sublabel,sublabelEn],[outcomeText,outcomeTextEn]] = copy
  return {
    id: event.id+'-fallback-arrangement', category:'safe', label,labelEn,sublabel,sublabelEn,
    outcomeText,outcomeTextEn,outcomeSpeaker:'Aku',outcomeSpeakerEn:'Me',
    effect: event.id === 'shock-health-maag'
      ? {balanceDelta:0,stressDelta:6,healthRiskDelta:-22}
      : {balanceDelta:0,stressDelta:1}
  }
}

const summaries = new Map(prompts.trim().split(/\r?\n/).map(row=>{
  const [key,summary,extra] = row.split('|')
  return [key,{ summary:pair(summary), extra:extra ? pair(extra) : undefined }] as const
}))
const thoughts = readRows(scripts, 7)
const memories = readRows(bridges, 2)
const resolutions = readRows(results, 5)
const first = readRows(firstResults, 1)
const closing = readRows(endings, 1)
const majorsForReceipt = new Set(['teknik','dkv','soshum','bisnis','kedokteran','arsitektur','mipa'])
const alternatives = new Map<string, ScenarioChoice[]>()
for (const row of (detours.trim()+'\n'+otherRoutes.trim()).trim().split(/\r?\n/)) {
  const [key, values, action, motive, outcome] = row.split('|')
  const [cost, stressDelta, healthRiskDelta] = values.split(' ').map(Number)
  const [label, labelEn] = pair(action)
  const [sublabel, sublabelEn] = pair(motive)
  const [outcomeText, outcomeTextEn] = pair(outcome)
  const choices = alternatives.get(key) ?? []
  const cash = cost * 1000
  choices.push({
    id: 'life-' + key + '-side-' + choices.length, label, labelEn, sublabel, sublabelEn,
    outcomeText, outcomeTextEn, outcomeSpeaker: 'Aku', outcomeSpeakerEn: 'Me',
    category: cash > 0 && !/^(study|ride|home|errand|kostrun|market|food|digital-fatigue|skincare-discount)-/.test(key) && !majorsForReceipt.has(key.split('-')[0]) ? 'lifestyle' : 'safe',
    requiresBalance: Math.max(0,cash),
    effect: { balanceDelta: -cash, stressDelta, healthRiskDelta, vulnerabilityDelta: {} }
  })
  alternatives.set(key, choices)
}

// A costlier route can save time, protect a friendship, or simply be fun.
// The second column is the alternative, not a fixed penalty for spending less.
const pressures: Record<string, [number, number, number, number]> = {
  // Stress for each option, then fatigue for each option.
  friends: [-3, -1, 1, 0], scarcity: [-2, -1, 0, 0], fatigue: [-2, 1, -1, 1],
  reward: [-3, -2, 0, 0], status: [-1, -2, 0, 0], discount: [0, -1, 0, 0],
  convenience: [-2, 1, 0, 1], boredom: [-2, -2, 0, -1], care: [-1, -2, 0, 1],
  stress: [-3, -1, 0, -1]
}
const specificCosts: Record<string, [number,number,number,number]> = {
  'kostrun-convenience-0': [-1,0,0,0], 'kostrun-convenience-1':[0,0,0,0],
  'kostrun-convenience-2': [-1,1,0,0], 'home-convenience-0':[-1,0,0,0],
  'ride-discount-0':[0,0,0,0], 'ride-discount-2':[-1,1,0,0],
  'digital-fatigue-0':[-1,0,0,0], 'study-convenience-0':[0,0,0,0],
  'teknik-convenience-0':[-1,0,0,0], 'skincare-discount-0':[0,0,0,0],
  'gaming-friends-0': [-3,-2,1,0], 'gaming-friends-1': [-2,0,0,1],
  'gaming-friends-3': [-4,-1,2,0], 'kpop-scarcity-0': [-3,-2,0,0],
  'kpop-scarcity-1': [0,-1,0,0], 'kpop-scarcity-2': [-2,1,0,0],
  'ride-fatigue-0': [-2,0,-1,1], 'drink-fatigue-0': [-1,-1,0,0],
  'errand-care-0': [-1,0,0,0], 'errand-care-1': [1,-1,0,0],
  'market-discount-0': [-1,1,0,0], 'study-fatigue-0': [-2,-1,0,0]
}
const everyday=['drink','food','snack','ride','home','study','digital','social','market','errand','kostrun']
const majors=[...majorsForReceipt]
const friends=['friends','care']
const screens=['digital','gaming','teknologi','kpop','musik','anime','blindbox']
function scene(topic:string):SceneKey{
  if(['market','errand','kostrun'].includes(topic))return 'flashsale'
  if(screens.includes(topic))return 'pov-phone'
  if(majors.includes(topic))return ['dkv','arsitektur'].includes(topic)?'major-studio':'major-lab'
  if(['food','drink','kopi','snack','social'].includes(topic))return 'hangout-cafe'
  if(topic==='home'||topic==='masak')return 'kost'
  if(topic==='ride')return 'campus-town'
  if(topic==='work')return 'freelance'
  return 'weekend-healing'
}
export interface Observation {
  turn:number
  topic:string
  trigger:string
  paid:boolean
  comparable:boolean
  arc?:number
  stage?:number
  revisit?:number
  follow?:number
  likedSample?:boolean
  label: string
  tailored?:boolean
}
export type Moment = {arc:number,stage:number,tailored?:boolean}
const pick=<T,>(xs:T[])=>xs[Math.floor(Math.random()*xs.length)]
const extras = [
 parse('Kalau nunggu isi ulang gratis, masih empat puluh menit lagi. Fajar udah harus pergi sebelum itu. Katanya kalau aku nggak bisa ikut, dia bisa bagiin layar biar aku bantu kasih aba-aba./The free refill takes forty minutes. Fajar has to leave before then. He offers to share his screen so I can call out moves if I can’t join.|12 Beli energi/Refill now|Gantian jadi pengarah/Call plays for the team'),
 parse('Slot binder-ku agak kasar. Biasanya kupasang plastik pelindung dulu, tapi ternyata udah habis. Toko dekat kampus cuma jual satu pak. Amplop tebal tempat kartunya tadi masih ada, sih./The binder pockets feel rough. I usually sleeve my cards first, but I’m out. The campus shop only sells full packs. I still have the thick envelope the card came in.|18 Beli sleeve satu pak/Get a pack of sleeves|Simpan di amplop asli/Use original envelope')
]
const gameArc=arcs.findIndex(a=>a.topic==='gaming')
const albumArc=arcs.findIndex(a=>a.topic==='kpop')
export function momentEvent(arc:number,stage:number,month:number,day:number,tailored=false):ScenarioEvent{
  const a=arcs[arc]
  const {topic,trigger}=a
  const s=stage===3?extras[arc===gameArc?0:1]:a.scenes[stage]
  const id='life-'+topic+'-'+trigger+'-'+stage
  const social=friends.includes(trigger)
  const job=topic==='work'
  const [line,en]=s.story
  const key=topic+'-'+trigger
  const sceneId=key+'-'+stage
  const script=thoughts.get(key)!
  const context = stage===0 ? script[0] : stage===3
    ? arc===gameArc
      ? pair('Baru dua misi, ikon baterai di sebelah nama montirku berubah abu-abu. Fajar udah ngajak tiga orang lain buat raid terakhir sebelum dia berangkat les./Two missions in, the battery next to my mechanic goes gray. Fajar has three others ready for one last raid before tutoring.')
      : pair('Aku miringkan fotonya di bawah lampu. Ada efek pelangi di pinggir jaket Yuna yang nggak kelihatan di foto toko. Naila langsung ingetin aku soal binder./I tilt the card under a lamp. There’s a rainbow edge to Yuna’s jacket that never showed in the store photo. Naila reminds me about my binder.')
    : memories.get(key)![stage-1]
  const copy=summaries.get(sceneId)
  if (!copy) throw Error("Missing decision prompt: "+sceneId)
  const [title,titleEn] = copy.summary
  const options:ScenarioChoice[]=[s.paid,s.other].map(([label,labelEn],i)=>{
    const take=i===0
    const earned=take&&job
    const cost=take?s.price:s.otherPrice
    const [sublabel,sublabelEn] = stage===3
      ? pair(arc===gameArc
        ? take?'Sayang kalau pas raid terakhir malah nggak ikut main./I don’t want to sit out our last raid.':'Dari layar Fajar juga bisa kulihat kapan harus menghindar./I can call out when to dodge from Fajar’s screen.'
        : take?'Kalau di binder, bisa kulihat tiap buka koleksi./In my binder I’ll see it every time I look through my cards.':'Selama belum ketemu sleeve, amplopnya lumayan tebal, kok./The envelope’s thick enough until I find a spare sleeve.')
      : script[1+2*stage+i]
    const [outcomeText,outcomeTextEn] = stage===0 && take ? (closing.get(key)??first.get(key))![0]
      : stage===3 ? pair(arc===gameArc
        ? take?'Menang pas kapal kami tinggal sedikit lagi meledak. Fajar udah pamit les, tapi masih sempat ganti foto grup pakai screenshot kemenangan kami./We win with the ship a second from blowing up. Fajar signs off for tutoring but still changes the group photo to our victory screenshot.':'“Kiri, Jar!” Kapalnya lolos tipis. Pas energiku penuh Fajar udah pergi, tapi di grup dia nulis, “Besok kamu yang nyetir, ya.”/“Left, Fajar!” The ship barely makes it. By the refill he’s gone, but a message is waiting. “You’re driving tomorrow.”'
        : take?'Baru kuselipin ke binder, Naila minta lihat lagi. Ujung-ujungnya kami bongkar satu halaman biar warna birunya nyambung./The card goes in and Naila wants another look. We end up rearranging a whole page to match the blues.':'Amplopnya aman di tengah buku. Cuma baru baca dua halaman, aku udah buka lagi buat ngintip Yuna./The envelope’s safe in my book. Two pages into reading I’m already opening it for another look at Yuna.')
      : resolutions.get(key)![stage*2+i-1]
    const essential=['study','ride','food','home','market','errand','kostrun',...majors].includes(topic)
      || (stage===0 && ['digital-fatigue','skincare-discount'].includes(key))
    const costs=specificCosts[sceneId]??pressures[trigger]
    const socialEffect:Record<string,number>|undefined = arc===gameArc ? {fajar: take?2:1} :
      (arc===albumArc || key==='drink-friends') ? {naila: take?1:2} : undefined
    return {
      id:id+(take?'-take':'-alt'),label,labelEn,sublabel,sublabelEn,outcomeText,outcomeTextEn,
      outcomeSpeaker:'Aku',outcomeSpeakerEn:'Me',
      category:cost>0&&!essential?'lifestyle':'safe', requiresBalance:Math.max(0,cost),
      effect:{
        balanceDelta:-cost, stressDelta:earned?4:costs[i], healthRiskDelta:earned?2:costs[i+2],
        relationshipDelta:socialEffect,
        vulnerabilityDelta: take&&!essential&&!job&&stage>0
          ? (social?{social_fomo:3}:trigger==='stress'?{comfort_coping:3}:{impulse_micro:2}) : {}
      }
    }
  })
  options.push(...(alternatives.get(sceneId)??[]))
  // Vary order by scene, never by the player's wallet, locale or perceived risk.
  const shift=(arc+stage+trigger.length)%options.length
  const ordered=options.slice(shift).concat(options.slice(0,shift))
  const storyBeats=[{speaker:'Aku',speakerEn:'Me',text:context[0],textEn:context[1]},
    {speaker:key==='anime-friends'&&stage===0?'Dimas · Klub anime':key==='kpop-scarcity'&&stage===0?'Naila':'Aku',
      speakerEn:key==='anime-friends'&&stage===0?'Dimas · Anime club':key==='kpop-scarcity'&&stage===0?'Naila':'Me',text:line,textEn:en}]
  if(copy.extra) storyBeats.push({speaker:'Aku',speakerEn:'Me',text:copy.extra[0],textEn:copy.extra[1]})
  return {id,month,day,moment:{arc,stage,tailored},category:'everyday',theme:social?'hangout':'kost',
    sceneKey:scene(topic),sceneImage:'',tag:'',title,titleEn,body:line,bodyEn:en,
    storyBeats,promptSummary:title,promptSummaryEn:titleEn,choices:ordered}
}
const legacyTopics:[RegExp,string][]=[
 [/coffee|kopi/,'kopi'],[/boba|drink|tea/,'drink'],[/snack|indomaret/,'snack'],
 [/food|dinner|meal|warmindo|groceries|delivery/,'food'],[/gaming|steam/,'gaming'],
 [/wifi|subs|kuota/,'digital'],[/hangout|birthday|dating|party/,'social'],
 [/ojol|motor/,'ride'],[/laundry|kos-/,'home'],[/print|tugas|stationery/,'study']
]
export function observe(state:GameState,choice:ScenarioChoice):Observation {
  const ev=state.currentEvent!
  const m=ev.moment
  const a=m&&arcs[m.arc]
  const available=ev.choices.filter(c=>paymentOptions(state,c).plans.length>0)
  const price=(c:ScenarioChoice)=>Math.max(0,-(c.effect.balanceDelta??0))
  const topic=a?.topic??(ev.category!=='everyday'?ev.category:undefined)??legacyTopics.find(([r])=>r.test(ev.id))?.[1]??ev.majorOnly??state.profile.hobbies.find(h=>ev.id.includes(h))??ev.category
  const trigger=m?.stage===3?(m.arc===gameArc?'friends':'care'):m?.stage===1&&m.arc===gameArc?'discount':a?.trigger??(ev.theme==='hangout'?'friends':/promo|sale/.test(ev.id)?'discount':state.stress>=50?'stress':'routine')
  const paid=price(choice)>0
  const comparable=!choice.effect.savingsDelta&&topic!=='work'&&ev.category==='everyday'&&!choice.id.includes('-fallback-')&&!choice.effect.pinjolPrincipal&&!choice.effect.judolBet&&available.some(c=>price(c)>0)&&available.some(c=>price(c)===0&&!c.effect.pinjolPrincipal&&!c.effect.judolBet&&!c.effect.savingsDelta&&!c.effect.installmentDelta&&!c.id.includes('-fallback-'))
  const sample=choice.id==='life-kostrun-convenience-0-side-0'
  const likedSample=sample ? Math.random()<.5 : undefined
  const later=(m?.stage===0&&choice.id.endsWith('-alt'))||likedSample
  const follow=later?2:undefined
  const revisit=later&&(likedSample||Math.random()<.5)?state.turnIndex+3+Math.floor(Math.random()*2):undefined
  const label=state.language==='en'?choice.labelEn??choice.label:choice.label
  return {turn:state.turnIndex,topic,trigger,paid,comparable,...m,revisit,follow,label,likedSample}
}

// Resolve once at commitment. Advancing to a different errand on the same
// date still closes this scene. Never reroll when displaying the history.
export function momentReaction(o:Observation,choice:ScenarioChoice,next:Pick<ScenarioEvent,'moment'>|undefined,language:GameState['language']){
  if(o.stage!==0||o.arc===undefined)return
  const en=language==='en'
  if(choice.id.endsWith('-take')&&next?.moment?.arc===o.arc&&next.moment.stage===1){
    return first.get(o.topic+'-'+o.trigger)![0][en?1:0]
  }
  if(o.likedSample===false)return en
    ? 'The towel smells lovely on the line. One sniff against my face and my eyes water. The other two sachets can go on the doormat.'
    : 'Di jemuran sih wangi. Begitu kupakai buat ngelap muka, aduh, nyegrak banget. Dua sachet sisanya buat nyuci keset aja, deh.'
  if(choice.id==='life-kpop-scarcity-0-alt'&&o.revisit===undefined)return en
    ? 'Naila catches me copying Yuna’s pose. We end up taking our own version at the bus stop. Guess which photo’s on my lock screen now?'
    : 'Naila mergokin aku niruin pose Yuna. Pulangnya kami malah foto ulang di halte. Tebak sekarang foto siapa yang kupasang di layar HP?'
  if(choice.id==='life-food-convenience-0-take'&&Math.random()<.3)return en
    ? 'The filling slips out on the stairs. I catch it in the wrapper just in time! I make roll call, but half my breakfast has to wait for break.'
    : 'Di tangga, isi rotiku melorot. Untung ketangkep kertas bungkusnya! Aku keburu absen, tapi sisa setengah rotinya baru bisa kumakan pas jeda.'
  if(choice.id==='life-social-care-0-take'&&Math.random()<.3)return en
    ? 'My friend goes quiet and calls home. “Mum, look who stayed until I finished!” Suddenly I’m waving at the camera from behind the flowers.'
    : 'Dia malah diam terus video call ibunya. “Bu, lihat siapa yang nungguin sampai selesai!” Tahu-tahu aku ikut dadah ke kamera dari balik buket.'
}

// A liked trial can use the ordinary, optional delayed slot instead of
// the powder-specific follow-up. No recurring charge or extra turn.
export function refillMoment(arc:number,month:number,day:number):ScenarioEvent{
  const aisle=momentEvent(arc,0,month,day)
  const bottle=aisle.choices.find(c=>c.id.endsWith('-take'))!
  const id='life-kostrun-refill-2'
  const title='Deterjen yang kemarin kucoba tinggal satu sachet.'
  const titleEn='I’m down to my last sachet of that detergent.'
  const body='Di Indomaret aku nemu botol besar yang wanginya sama. Kalau cuma buat handuk, satu sachet di kos masih cukup buat cucian kali ini.'
  const bodyEn='I spot the big bottle in the same scent. If I just use it on towels, the sachet back in my room will cover this wash.'
  return {id,month,day,moment:{arc,stage:2,tailored:true},category:'everyday',theme:'kost',
    sceneKey:'flashsale',sceneImage:'',tag:'',title,titleEn,body,bodyEn,promptSummary:title,promptSummaryEn:titleEn,
    storyBeats:[
      {speaker:'Aku',speakerEn:'Me',text:'Tadi pas ambil handuk, aku masih bisa nyium wangi deterjen yang kucoba waktu itu. Untung bungkusnya sempat kufoto.',textEn:'My towel still smells like that detergent I tried. Good thing I took a photo of the wrapper.'},
      {speaker:'Aku',speakerEn:'Me',text:body,textEn:bodyEn}
    ],choices:[
      {...bottle,id:id+'-take',label:'Beli sebotol buat cucian rutin',labelEn:'Get a bottle for regular washes',
        sublabel:'Pengen kaosku sewangi handuk itu juga.',sublabelEn:'I want my shirts to smell like that towel too.',
        outcomeText:'Waktu jemur kaos, anak sebelah nyeletuk, “Eh, sekarang satu lorong wanginya sama!” Dia ngajarin aku pakai setengah tutup buat cucian kecil.',
        outcomeTextEn:'“The whole hall smells the same now!” my neighbor laughs as I hang my shirts. They show me how half a cap handles a small load.'},
      {id:id+'-alt',label:'Pakai sachet terakhir dulu',labelEn:'Use the last sachet',category:'safe',
        sublabel:'Sekalian lihat wanginya tahan berapa lama.',sublabelEn:'Let’s see how long the scent lasts.',
        outcomeSpeaker:'Aku',outcomeSpeakerEn:'Me',effect:{balanceDelta:0},
        outcomeText:'Satu sachet pas buat dua handuk. Pas gantung yang kedua, baru sadar aku sengaja nyisain yang lebih wangi buat dipakai duluan.',
        outcomeTextEn:'One sachet covers both towels. Hanging up the second, I realize I already set aside the better smelling one to use first.'}
    ]}
}
// Decay in calendar turns. Symmetric prior keeps sparse signals near neutral.
export function estimate(log:Observation[],turn:number,topic?:string,trigger?:string){
  let mass=0,yes=0
  for(const x of log){
    if(!x.comparable||(topic&&x.topic!==topic)||(trigger&&x.trigger!==trigger))continue
    const weight=2**((x.turn-turn)/6)
    mass+=weight
    if(x.paid)yes+=weight
  }
  return {confidence:mass/(2+mass),rate:(yes+1)/(mass+2)}
}
function pool(state:GameState,topics:readonly string[]){
  return arcs.map((a,i)=>({...a,i})).filter(a=>topics.includes(a.topic)
    && (a.topic!=='errand'||state.profile.living==='ortu')
    && (a.topic!=='kostrun'||state.profile.living==='kost')
    && !state.observations.some(o=>o.arc===a.i))
}
const LAST_OPENINGS_KEY = 'ite_last_openings_v1'
function getRecentOpeningArcs(): number[] {
  try {
    if (typeof sessionStorage === 'undefined') return []
    const raw = sessionStorage.getItem(LAST_OPENINGS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is number => typeof x === 'number') : []
  } catch {
    return []
  }
}
function recordOpeningArc(arcIdx: number) {
  try {
    if (typeof sessionStorage === 'undefined') return
    const cur = getRecentOpeningArcs().filter((x) => x !== arcIdx)
    cur.push(arcIdx)
    sessionStorage.setItem(LAST_OPENINGS_KEY, JSON.stringify(cur.slice(-8)))
  } catch {
    // ignore storage errors in headless tests
  }
}

function openingSlot(state:GameState,index:number):ScenarioEvent{
  const day=state.turnIndex+2
  const {hobbies,living}=state.profile
  const household=living==='ortu'?'errand':'kostrun'
  // Probe ALL selected hobbies (1 to 3) during Day 1-2 pretest before repeating any hobby!
  const seenHobbies = new Set(state.observations.map(o => o.topic).filter(t => hobbies.includes(t as typeof hobbies[number])))
  const unseenHobbies = hobbies.filter(h => !seenHobbies.has(h))
  const hobbyTarget = unseenHobbies.length > 0 ? unseenHobbies : hobbies

  const slots=day===2
    ? [
        [household,'market','food','ride','home'],
        hobbies.length >= 3 ? hobbyTarget : ['study','digital','social','snack'],
        hobbyTarget,
      ]
    : [
        ['ride','food','drink','snack'],
        ['study','home','social','market','digital',household],
        hobbyTarget,
      ]
  const all=pool(state,slots[index])
  const candidates=all.filter(a=>{
    if(index!==2 && !(day===2 && index===1 && hobbies.length>=3)) return true
    const text=thoughts.get(a.topic+'-'+a.trigger)![0][0]+' '+a.scenes[0].story[0]
    return !/(pagi ini|sebelum kuliah|siang ini|sebelum kelas|sebelum berangkat)/i.test(text)
  })
  const hadMeal=state.observations.some(o=>['food','drink','snack'].includes(o.topic))
  const recentArcs=getRecentOpeningArcs()
  const fresh=candidates.filter(c=>!state.observations.some(o=>o.topic===c.topic)
    && !(hadMeal&&['drink','snack'].includes(c.topic)))
  const nonRecentFresh=fresh.filter(c=>!recentArcs.includes(c.i))
  const nonRecentAll=candidates.filter(c=>!recentArcs.includes(c.i))
  const choices=nonRecentFresh.length?nonRecentFresh:fresh.length?fresh:nonRecentAll.length?nonRecentAll:candidates
  const chosen=pick(choices.length?choices:pool(state,['study','home']))
  recordOpeningArc(chosen.i)
  const event=momentEvent(chosen.i,0,1,day)
  const setting:Record<string,Pair>={
    errand:['Indomaret · Titipan Ibu','Indomaret · Mum’s errand'],
    market:['Indomaret · Meja kasir','Indomaret · Checkout'],
    kostrun:['Indomaret dekat kos','Store near my room'],
    ride:['Perjalanan ke kampus','On the way to campus'],
    study:['Sela kuliah','Between classes'],
    kpop:['Chat Naila','Naila’s chat'],gaming:['Discord · Fajar','Discord · Fajar'],
    snack:['Di sela kegiatan','Between activities']
  }
  const placeKey=chosen.i===gameArc||chosen.i===albumArc?chosen.topic:chosen.topic==='gaming'||chosen.topic==='kpop'?'':chosen.topic
  const [place,placeEn]=setting[placeKey]??['Aku','Me']
  event.storyBeats[0].speaker=place
  event.storyBeats[0].speakerEn=placeEn
  return event
}
export const opening=(state:GameState)=>openingSlot(state,0)
export function continueMoment(state:GameState,log:Observation[],choice:ScenarioChoice){
  const m=state.currentEvent?.moment
  if(!m)return
  const {arc,stage}=m
  const {month,day}=state.currentEvent!
  const take=choice.id.endsWith('-take')
  const deep=arc===gameArc||arc===albumArc
  const intro=state.turnIndex<2
  const count=log.filter(o=>o.turn===state.turnIndex && o.stage===0).length
  if((arc===gameArc&&stage===1)||(take&&arc===albumArc&&(stage===1||stage===2)))return momentEvent(arc,3,month,day)
  const quick= ['errand','market'].includes(arcs[arc].topic)
  // Only the full-size liquid detergent reaches this checkout offer.
  if(arcs[arc].topic==='kostrun' && stage===0 && take && Math.random()<.5){
    return momentEvent(arc,1,month,day)
  }
  const anchorsRemain=intro&&count<3
  if(take&&stage===0&&arcs[arc].topic!=='kostrun'&&(quick||deep||(!anchorsRemain&&(intro||Math.random()<.45)))){
    return momentEvent(arc,1,month,day)
  }
  if(anchorsRemain)return openingSlot({...state,observations:log},count)
}
export function chooseMoment(state:GameState,month:number,day:number,legacy:()=>ScenarioEvent|null):ScenarioEvent|null{
  const {observations:log,turnIndex:t,profile}=state
  const recent=log.filter(o=>t-o.turn<=2)
  const pending=log.filter(o=>o.arc!==undefined&&o.revisit!==undefined&&o.revisit<=t&&t-o.revisit<=5&&!log.some(x=>x.arc===o.arc&&x.stage===o.follow)&&!recent.some(x=>x.trigger===o.trigger))
  const rest=recent.some(o=>o.tailored||['escalation','shock','temptation','consequence_pinjol','consequence_judol'].includes(o.topic))
  const r=Math.random()

  const personal=[...profile.hobbies,profile.major]
  const match=r>=.65&&r<.8&&!rest
  // A delayed consequence can use a routine slot. The memory is the actual
  // selection, so a pass, a postponement and a purchase cannot be confused.
  if(!rest&&pending.length&&(match||(r<.45&&Math.random()<.45))){
    const o=pick(pending)
    const next=o.likedSample?refillMoment(o.arc!,month,day):momentEvent(o.arc!,o.follow!,month,day,true)
    return next
  }
  if(r<.45&&Math.random()<.5)return legacy()
  // Give a later comparison a chance without forcing the same product.
  if(t>=12&&t<=19&&r<.45){
    const baseline=log.filter(o=>o.turn<2&&o.comparable&&everyday.includes(o.topic)&&
      !log.some(x=>x.turn>=2&&x.topic===o.topic&&x.comparable))
    const comparable=pool(state,baseline.map(o=>o.topic)).filter(c=>c.scenes[0].otherPrice===0&&c.scenes[0].price<=state.balance)
    if(comparable.length)return momentEvent(pick(comparable).i,0,month,day)
  }
  const topics=r>=.9?['work']:match?[...personal,...everyday]:r>=.45&&r<.65?personal:everyday
  let candidates=pool(state,topics).filter(c=>!recent.some(o=>o.topic===c.topic||match&&o.trigger===c.trigger))
  if(!candidates.length)return legacy()
  if(r>=.8&&r<.9){
    const unseen=candidates.filter(c=>!log.some(o=>o.topic===c.topic&&o.comparable))
    if(unseen.length)candidates=unseen
  }
  // Focus adaptive hobby selection toward the hobby that provoked the strongest spending reaction in pretest!
  const reactiveHobby = [...profile.hobbies].sort(
    (a, b) => estimate(log, t, b).rate - estimate(log, t, a).rate
  )[0]
  const weights=candidates.map(c=>{
    const {topic,trigger}=c
    const base=estimate(log,t,topic).rate
    const hobbyBoost =
      profile.hobbies.includes(topic as typeof profile.hobbies[number]) && topic === reactiveHobby && log.some((o) => o.topic === topic && o.paid)
        ? 2.2
        : 1
    if(!match)return (.7+base)*hobbyBoost
    // A previously encountered trigger may turn up again in a different
    // activity in the same family, even though a root never repeats.
    const family=(key:string)=>['food','snack','drink','kopi','masak'].includes(key)?'meals':
      screens.includes(key)?'screen':profile.hobbies.some(h=>h===key)?'leisure':
      majors.includes(key)||key==='study'?'academic':key
    const combined=estimate(log.filter(o=>family(o.topic)===family(topic)),t,undefined,trigger).rate
    const context=estimate(log,t,undefined,trigger).rate
    const [root]=c.scenes
    const side=alternatives.get(topic+'-'+trigger+'-0')??[]
    const prices=[root.price,root.otherPrice,...side.map(x=>x.requiresBalance??0)]
    const affordable=prices.some(p=>p>0&&p<=state.balance)?1:.25
    return (.2+base+context+2*combined)**2*affordable*hobbyBoost
  })
  let draw=Math.random()*weights.reduce((a,b)=>a+b,0)
  const chosen=candidates.find((_,i)=>(draw-=weights[i])<=0)??candidates[0]
  return momentEvent(chosen.i,0,month,day,match)
}

export function reflection(state:GameState){
  const en=state.language==='en'
  const rows=state.observations.filter(o=>o.comparable)
  const labels:Record<string,Pair>={study:['keperluan kuliah','study supplies'],home:['perlengkapan rumah','household supplies'],digital:['layanan digital','digital services'],social:['kegiatan bersama','social plans'],drink:['minuman','drinks'],food:['makanan','meals'],ride:['transportasi','rides'],snack:['camilan','snacks']}
  const comparisons=Object.entries(labels).flatMap(([k,names])=>{
    const first=rows.filter(o=>o.topic===k&&o.turn<2)
    const later=rows.filter(o=>o.topic===k&&o.turn>=2)
    if(!first.length||!later.length)return []
    const count=(xs:Observation[])=>xs.filter(o=>o.paid).length+'/'+xs.length
    return [en?'You spent money on '+names[1]+' in '+count(first)+' decisions on Sep 2–3 and '+count(later)+' afterwards.':'Untuk '+names[0]+', kamu keluar uang di '+count(first)+' keputusan pada 2–3 September dan '+count(later)+' setelahnya.']
  })
  return comparisons.slice(0,2).join(' ')
}
