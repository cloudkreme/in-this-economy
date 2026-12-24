import FundingDialog from './FundingDialog'
import MBankingModal from './MBankingModal'
import { paymentOptions, type PaymentRoute } from '../../engine/payment'
import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Calendar, Frown, History, Landmark, Lock, Meh, Shield, Smile, Wallet, X } from 'lucide-react'
import { formatIDR } from '../../engine/gameEngine'
import { UI_COPY, formatSimDate, getLocalizedEvent } from '../../engine/i18n'
import type { ChoiceEffect, GameState, Language, ScenarioChoice, SceneKey, StoryLine } from '../../engine/types'
import { useGameStore } from '../../store/useGameStore'
import RobloxDiorama, { type TimeOfDay } from '../RobloxDiorama'
import { getSceneScrimGradient } from '../sceneGradient'
import InsiderTrapModal from './InsiderTrapModal'

interface StoryInterlude {
  title: string
  beats: StoryLine[]
  sceneKey: SceneKey
  /** Optional Chekhov's Gun foreshadowing flag planted when this interlude finishes! */
  setsFlag?: string
}

interface HudPopup {
  id: number
  balance: number
  wants: number
  savings: number
  debt: number
  stress: number
}

function useTypewriter(fullText: string, speedMs = 14) {
  const [shown, setShown] = useState('')
  const [done, setDone] = useState(false)
  const [canAdvance, setCanAdvance] = useState(false)

  useEffect(() => {
    setShown('')
    setDone(false)
    setCanAdvance(false)
    if (!fullText) {
      setDone(true)
      const t0 = window.setTimeout(() => setCanAdvance(true), 500)
      return () => window.clearTimeout(t0)
    }
    let idx = 0
    let unlockTimer: number | null = null
    const timer = window.setInterval(() => {
      idx += 1
      if (idx >= fullText.length) {
        setShown(fullText)
        setDone(true)
        window.clearInterval(timer)
        // Strict 0.5s pause AFTER full dialogue finishes loading before advancing is allowed
        unlockTimer = window.setTimeout(() => {
          setCanAdvance(true)
        }, 500)
      } else {
        setShown(fullText.slice(0, idx))
      }
    }, speedMs)
    return () => {
      window.clearInterval(timer)
      if (unlockTimer !== null) window.clearTimeout(unlockTimer)
    }
  }, [fullText, speedMs])

  return { shown, done, canAdvance }
}

/** Strips redundant parenthesized price tags like "(Rp510rb)", "(Total Rp200rb)", "(Rp0 hari ini)" since the right-aligned amount is already shown! */
function cleanChoiceLabel(label: string): string {
  return label
    .replace(/\s*\((?:total\s+|biaya\s+|modal\s+|est\.?\s*)?[+\-]?Rp[\d.,]+(?:rb|jt|k)?(?:\s+[^)]*)?\)/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

/** Compact right-aligned financial impact label (never spoils disguised scams with "+Pinjaman"!) */
function formatPrimaryFinancialTag(effect: ChoiceEffect, lang: Language, isDisguisedScam = false): string {
  const t = UI_COPY[lang]
  if (isDisguisedScam) {
    if (effect.balanceDelta && effect.balanceDelta !== 0) {
      const pos = effect.balanceDelta > 0
      return `${pos ? '+' : ''}${formatIDR(effect.balanceDelta)}`
    }
    return 'Rp0'
  }
  if (effect.pinjolPrincipal) {
    return lang === 'en' ? '+Loan' : '+Pinjaman'
  }
  if (effect.judolBet) {
    return `-${formatIDR(effect.judolBet)}`
  }
  if (effect.savingsDelta && effect.savingsDelta !== 0 && (!effect.balanceDelta || effect.balanceDelta === 0)) {
    const pos = effect.savingsDelta > 0
    return `${t.savings} ${pos ? '+' : ''}${formatIDR(effect.savingsDelta)}`
  }
  if (effect.balanceDelta && effect.balanceDelta !== 0) {
    const pos = effect.balanceDelta > 0
    return `${pos ? '+' : ''}${formatIDR(effect.balanceDelta)}`
  }
  if (effect.debtDelta && effect.debtDelta !== 0) {
    const pos = effect.debtDelta > 0
    return `${t.debt} ${pos ? '+' : ''}${formatIDR(effect.debtDelta)}`
  }
  return 'Rp0'
}

function renderMoodIcon(stressLevel: number, size = 12) {
  if (stressLevel >= 65) return <Frown size={size} color="#FCA5A5" />
  if (stressLevel >= 35) return <Meh size={size} color="#FCD34D" />
  return <Smile size={size} color="#6EE7B7" />
}

/** Immersive Multi-Beat Slice-of-Life Interludes with Real Dialogue (adapts to Kost/Ortu + ID/EN) */
function getStoryInterludeForTurn(game: GameState, turnIndex: number): StoryInterlude | null {
  const isEn = game.language === 'en'
  const isOrtu = game.profile.living === 'ortu'
  const name = game.playerName.trim() || (isEn ? 'Me' : 'Aku')

  if (turnIndex === 0) {
    if (isOrtu) {
      return {
        title: isEn ? 'Morning at Home' : 'Pagi Sebelum Berangkat',
        sceneKey: 'campus-town',
        beats: [
          {
            speaker: isEn ? 'Bedroom at Home · Morning' : 'Kamar di Rumah · Pagi',
            text: isEn
              ? 'Monthly pocket money just landed. Living with parents means zero rent, though commuting and major supplies still add up fast.'
              : 'Uang saku bulanan baru saja masuk. Tinggal sama orang tua bikin aku nggak bayar sewa kos, tapi ongkos PP dan biaya kuliah tetap jalan tiap minggu.',
          },
          {
            speaker: name,
            text: isEn
              ? '"Semester officially starts today. Let’s see how the next two months go."'
              : '"Semester baru resmi jalan. Lihat aja gimana rasanya dua bulan ke depan."',
          },
        ],
      }
    }
    if (game.persona.tierId === 'ketat') {
      return {
        title: isEn ? 'Scholarship Portal Notice' : 'Notifikasi Portal Beasiswa',
        sceneKey: 'campus-fee',
        beats: [
          {
            speaker: isEn ? 'Campus Library · Morning' : 'Perpustakaan Kampus · Pagi',
            text: isEn
              ? 'This month’s scholarship stipend just cleared. Margins are tight while keeping GPA ≥ 3.50.'
              : 'Tunjangan beasiswa bulan ini resmi cair. Nominalnya ketat banget, tapi ini satu-satunya peganganku sambil jaga IPK ≥ 3,50.',
          },
          {
            speaker: name,
            text: isEn
              ? '"No room for careless slip-ups this month. Every rupiah has to count."'
              : '"Nggak ada ruang buat salah langkah bulan ini. Setiap pengeluaran harus beneran aku hitung."',
          },
        ],
      }
    }
    return {
      title: isEn ? 'First Day of the Month' : 'Hari Pertama di Kos',
      sceneKey: 'kost',
      beats: [
        {
          speaker: isEn ? 'Dorm Room · Morning' : 'Kamar Kos · Pagi',
          text: game.unbudgetedMode
            ? isEn
              ? 'Monthly allowance just arrived. Everything sits together in one account with no strict buckets—just spending as life comes.'
              : 'Kiriman bulanan dari orang tua baru masuk. Semua uangnya aku biarkan gabung di satu rekening tanpa dibagi pos — lihat nanti aja sesuai kebutuhan.'
            : isEn
              ? 'Monthly allowance just arrived and your budget buckets are locked in.'
              : 'Kiriman bulanan dari orang tua baru masuk dan sudah aku bagi rapi sesuai posnya.',
        },
        {
          speaker: name,
          text: isEn
            ? '"Alright, keep a steady pace this month—no scrambling for meal money before month-end."'
            : '"Oke, bulan ini aku harus beneran jaga ritme. Jangan sampai akhir bulan malah bingung cari makan."',
        },
      ],
    }
  }

  if (turnIndex === 3) {
    // Diverse randomized mid-game interlude pool — includes Foreshadowing ("Chekhov's Gun") interludes that plant seeds for later turns!
    const pool: StoryInterlude[] = [
      {
        title: isEn ? 'Sponsored Ad: "0% Student Fast Cash"' : 'Iklan Reels: "DanaKilat 0% Khusus Mahasiswa"',
        sceneKey: 'pov-phone',
        setsFlag: 'seen_danakilat_ad',
        beats: [
          {
            speaker: isEn ? 'Instagram Reels · Afternoon' : 'Instagram Reels · Sore',
            text: isEn
              ? 'Between lecture breaks, a super glossy ad plays on loop: "DanaKilat Student — Instant Rp2,000,000 limit with just your Student ID & KTP! 0% interest for your first 7 days!"'
              : 'Lagi istirahat antar kelas, lewat iklan Reels yang tampilannya rapi banget: "DanaKilat Mahasiswa — Limit instan Rp2.000.000 cukup KTM & KTP! Bunga 0% untuk 7 hari pertama!"',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Huh, loan apps really target college students this directly now... Whatever, I am not touching that stuff anyway." I swipe past it—though the bright 0% banner sticks in the back of my head.'
              : '"Hah, sekarang aplikasi dana kilat terang-terangan nyasar anak kuliah gini ya... Ya nggak bakal aku pakai juga sih." Aku langsung skip videonya, walau tulisan "0% 7 hari" itu sempat nempel di kepala.',
          },
        ],
      },
      {
        title: isEn ? 'Campus Noticeboard · Part-Time Flyer' : 'Papan Pengumuman Fakultas · Info Part-Time',
        sceneKey: 'campus-town',
        setsFlag: 'seen_parttime_board',
        beats: [
          {
            speaker: isEn ? 'Faculty Hallway · Noon' : 'Lorong Fakultas · Siang',
            text: isEn
              ? 'Walking out of class, a small printed flyer on the corner of the faculty noticeboard catches your eye: "Part-Time Library & Catalog Helper Needed — 6 hrs/week, Rp350k stipend."'
              : 'Pas jalan keluar ruang kelas, selembar poster kecil di pojok papan pengumuman fakultas bikin mataku berhenti sebentar: "Dicari Part-Time Perpustakaan & Input Katalog — 6 jam/minggu, honor Rp350rb."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Hmm, my schedule feels packed this week so I probably will not apply right now... Let me snap a quick photo anyway, just in case I need extra cash later."'
              : '"Hmm, minggu ini jadwalku masih penuh banget sih... tapi aku foto dulu aja deh posternya, siapa tahu nanti pas lagi butuh tambahan uang masih buka."',
          },
        ],
      },
      {
        title: isEn ? 'FYP Tech & Desk-Setup Ad' : 'Iklan FYP · Earphone & Lampu Meja',
        sceneKey: 'pov-phone',
        setsFlag: 'seen_flashsale_ad',
        beats: [
          {
            speaker: isEn ? 'For You Page · Evening' : 'For You Page · Malam',
            text: isEn
              ? 'A super clean desk-setup video pops up showing sleek wireless earbuds and a warm study lamp (Rp350k). The creator captions it: "Save this for the upcoming Flash Sale—price drops almost in half!"'
              : 'Lagi santai malam-malam, lewat video review desk-setup super rapi lengkap sama earphone wireless & lampu belajar estetik Rp350rb. Caption-nya: "Tandai dulu buat Flash Sale minggu depan, turun hampir setengah harga!"',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Okay that actually looks really nice... nah, my old stuff still works fine, I do not need it." I close the app without saving it—yet the image stays weirdly vivid.'
              : '"Eh, keren juga sih sebenernya... ah tapi punyaku yang lama masih nyala kok, nggak butuh-butuh amat." Aku tutup aplikasinya, walau bayangan barangnya agak nempel di otak.',
          },
        ],
      },
      {
        title: isEn ? 'Influencer Flex on FYP' : 'Video Viral "Modal Receh Jadi Mobil Sport"',
        sceneKey: 'pov-phone',
        beats: [
          {
            speaker: isEn ? 'For You Page · Evening' : 'For You Page · Malam',
            text: isEn
              ? 'A viral streamer clip pops up showing off a brand-new sports car and stacks of cash: "Started with just Rp100k during a 15-minute break, cashed out Rp40M—anyone can do it if you know when to stop!"'
              : 'Video streamer viral lewat di FYP pamer mobil sport baru dan tumpukan uang: "Gue mulai cuma dari modal receh Rp100rb pas istirahat 15 menit, langsung WD 40 juta! Yang penting tau kapan berhenti!"',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Wait... hundreds of people in the comments swear it worked for them too? Obviously it sounds sketchy, yet for one split second I caught myself wondering what it would feel like to win once and walk away..."'
              : '"Tunggu... ratusan orang di kolom komentar ngaku ikut menang juga? Jelas kedengarannya mencurigakan sih, tapi jujur sempat terlintas sedetik di kepalaku — gimana ya rasanya kalau sekali hoki terus langsung berhenti..."',
          },
        ],
      },
      {
        title: isEn ? 'Friend’s Smooth PayLater Business Story' : 'Cerita Teman yang Lancar Pakai Pinjaman Modal',
        sceneKey: 'hangout-cafe',
        beats: [
          {
            speaker: isEn ? 'Campus Canteen · Lunch' : 'Kantin Kampus · Siang',
            text: isEn
              ? 'Over lunch, a senior from the business faculty casually shares how they funded their batch hoodie pre-order.'
              : 'Di kantin siang ini, senior dari fakultas sebelah cerita santai soal cara dia cari modal jualan hoodie angkatan kemarin.',
          },
          {
            speaker: isEn ? 'Senior · Canteen Table' : 'Senior Fakultas Sebelah',
            text: isEn
              ? '"Honestly, fast credit is not always scary—I used a quick PayLater loan for pre-order capital, flipped the hoodies in 2 weeks, and paid it off clean with zero stress. Just gotta be smart about it!"'
              : '"Jujur ya, PayLater atau dana kilat tuh nggak selalu serem kok — kemarin gue pakai buat modal jualan PO hoodie, 2 minggu balik modal langsung gue lunasin tanpa drama. Asal pinter ngatur mah aman!"',
          },
          {
            speaker: name,
            text: isEn
              ? '"Wait, really? I thought the fees and interest would eat up all the profit right away..."'
              : '"Seriusan Kak? Kirain potongannya langsung gede banget sampai bikin rugi..."',
          },
          {
            speaker: isEn ? 'Senior · Canteen Table' : 'Senior Fakultas Sebelah',
            text: isEn
              ? '"Not if you pay it back fast! Most people only get burned because they miss the due date."'
              : '"Enggak lah kalau lo lunasin cepat! Yang ribet tuh biasanya yang telat bayar aja."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Huh... hearing someone actually pull it off without drama makes \'just once when I am stuck\' sound way less scary than all the horror stories online."'
              : '"Hmm... denger langsung cerita orang yang beneran lancar melunasinya tuh aneh ya — kalimat \'cuma sekali pas kepepet\' mendadak terdengar jauh lebih masuk akal daripada berita horor di internet."',
          },
        ],
      },
      {
        title: isEn ? 'Viral Thread on X' : 'Utas Viral di X (Twitter)',
        sceneKey: 'pov-phone',
        beats: [
          {
            speaker: isEn ? 'Timeline X · Afternoon' : 'Timeline X · Sore',
            text: isEn
              ? 'While waiting for class, a viral thread pops up: an anonymous 6th-semester student sharing how a Rp400k "bridge loan" snowballed across 5 apps in 4 months.'
              : 'Lagi nunggu dosen masuk, lewat utas viral di X: mahasiswa semester 6 curhat gimana niat awal pinjam Rp400rb buat nutup kurang bulanan malah jadi gali lubang tutup lubang di 5 aplikasi.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Gosh... thousands of replies telling the exact same story. Scary to realize it started from just Rp400k—an amount I would normally think is super easy to pay back next month..."'
              : '"Aduh, merinding bacanya... ribuan balasan di bawahnya cerita hal yang persis sama. Ngeri banget mikir semuanya mulai cuma dari Rp400rb — padahal aku sendiri kadang mikir nominal segitu gampang ditutup bulan depan..."',
          },
        ],
      },
      {
        title: isEn ? 'Campus Hallway Chat' : isOrtu ? 'Obrolan Kantin Kampus' : 'Obrolan Lorong Kos',
        sceneKey: 'campus-town',
        beats: [
          {
            speaker: isEn
              ? isOrtu
                ? 'Campus Canteen · Afternoon'
                : 'Dorm Hallway · Afternoon'
              : isOrtu
                ? 'Kantin Kampus · Sore'
                : 'Lorong Kos · Sore',
            text: isEn
              ? 'I bumped into Reza sitting outside shaking his head at his phone screen.'
              : isOrtu
                ? 'Pas lagi nunggu hujan reda di kantin, aku ketemu Reza — teman seangkatan — yang lagi geleng-geleng kepala lihat HP.'
                : 'Pas lagi keluar beli galon, aku ketemu Reza — tetangga sebelah kamar — yang lagi duduk di teras sambil geleng-geleng kepala lihat HP.',
          },
          {
            speaker: isEn ? 'Reza · Classmate' : isOrtu ? 'Reza · Teman Kampus' : 'Reza · Tetangga Kos',
            text: isEn
              ? '"Heard about Yoga from 5th semester? He had to take academic leave after getting trapped in 4 loan apps just from covering a broken phone."'
              : '"Eh, tau si Yoga anak semester 5 nggak? Barusan dia chat grup, katanya mau cuti kuliah gara-gara kejerat pinjol 4 aplikasi cuma gara-gara awalnya nutup kurang servis HP."',
          },
          {
            speaker: name,
            text: isEn
              ? '"Wait, seriously?! Last time I saw him at the canteen he looked totally fine—how did it snowball to four apps?"'
              : '"Hah, seriusan?! Padahal minggu lalu ketemu di kantin kelihatan santai-santai aja — kok bisa sampai 4 aplikasi gitu?"',
          },
          {
            speaker: isEn ? 'Reza · Classmate' : isOrtu ? 'Reza · Teman Kampus' : 'Reza · Tetangga Kos',
            text: isEn
              ? '"Yeah, he borrowed from a second app to pay the first one before the due date, then another one... before he knew it, collectors were messaging his contacts."'
              : '"Iya, katanya pas jatuh tempo pertama dia belum pegang duit, jadi gali lubang tutup lubang ke aplikasi lain. Tahu-tahu udah bengkak dan mulai diteror."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"No wonder he suddenly disappeared from class... terrifying how fast one \'small\' emergency loan can spiral out of control."'
              : '"Pantesan belakangan dia jarang kelihatan di kelas... ngeri banget ya, ternyata awalnya cuma dari satu nominal kecil yang kelihatan sepele."',
          },
        ],
      },
    ]
    const seed = (game.attemptNumber + game.profile.major.length + game.profile.hobbies.length) % pool.length
    return pool[seed]
  }

  if (turnIndex === 5) {
    // Hobby-personalized & general foreshadowing pool (every setsFlag matches its callback 100% verbatim!)
    const hasMusicHobby = game.profile.hobbies.includes('kpop') || game.profile.hobbies.includes('musik')
    const hasCafeHobby =
      game.profile.hobbies.includes('kopi') ||
      game.profile.hobbies.includes('travel') ||
      game.profile.hobbies.includes('masak') ||
      game.profile.hobbies.includes('fashion')

    const midPool: StoryInterlude[] = []
    if (hasMusicHobby) {
      midPool.push({
        title: isEn ? 'Timeline Rumor: Tour & Comeback' : 'Rumor Timeline · Tur & Comeback',
        sceneKey: 'pov-phone',
        setsFlag: 'seen_tour_rumor',
        beats: [
          {
            speaker: isEn ? 'Timeline X · Evening' : 'Timeline X · Malam',
            text: isEn
              ? 'Scrolling X before bed, an insider account leaks that your favorite artist’s agency is announcing a local concert & comeback bundle presale in two weeks.'
              : 'Lagi scroll X sebelum tidur, akun insider bocorin kalau agensi artis favoritmu bakal buka presale tiket konser & paket comeback resmi dalam dua minggu ke depan.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Wait—no way!! Still just a rumor for now, though if presale really drops next month I am going to be torn if my balance is low..."'
              : '"Hah, seriusan?! Masih rumor sih, tapi kalau bulan depan beneran rilis presale, bakal nyesek banget kalau saldoku pas lagi kosong..."',
          },
        ],
      })
    }
    if (hasCafeHobby) {
      midPool.push({
        title: isEn ? 'Soft-Opening Teaser: New Cafe Nearby' : 'Story Teman · Kafe Estetik Baru Mau Buka',
        sceneKey: 'hangout-cafe',
        setsFlag: 'seen_cafe_opening',
        beats: [
          {
            speaker: isEn ? 'Instagram Story · Afternoon' : 'Instagram Story · Sore',
            text: isEn
              ? 'A friend reposts a sleek teaser Reel for a brand-new aesthetic study cafe opening right next to campus next week—grand opening promo drink + cake set Rp85k.'
              : 'Teman sekelasmu nge-repost Reel teaser kafe estetik baru yang bakal grand opening persis di sebelah kampus minggu depan — spot nugasnya cakep banget.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Whoa, that place looks super cozy... guarantee the group chat is going to drag everyone there the second it opens."'
              : '"Wih, tempatnya kelihatan nyaman banget buat nugas... yakin banget begitu resmi buka anak-anak grup kelas pasti langsung ngajak ke sana."',
          },
        ],
      })
    }
    midPool.push(
      {
        title: isEn ? 'Campus Noticeboard · Part-Time Flyer' : 'Papan Pengumuman Fakultas · Info Part-Time',
        sceneKey: 'campus-town',
        setsFlag: 'seen_parttime_board',
        beats: [
          {
            speaker: isEn ? 'Faculty Hallway · Noon' : 'Lorong Fakultas · Siang',
            text: isEn
              ? 'Passing the faculty noticeboard after class, a fresh recruitment flyer catches your eye: "Part-Time Library & Catalog Helper — 6 hrs/wk, Rp350k stipend."'
              : 'Lewat papan pengumuman fakultas sepulang kelas, mataku menangkap poster baru: "Dibutuhkan Part-Time Perpustakaan & Katalog — 6 jam/minggu, honor Rp350rb."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Snap a quick photo first—maybe I will need this once Month 2 rolls around."'
              : '"Foto dulu ah buru-buru... siapa tahu nanti pas masuk bulan depan aku butuh tambahan uang."',
          },
        ],
      },
      {
        title: isEn ? 'Late-Night Hangout Talk' : 'Obrolan Santai "Cuma Sekali Kok Aman"',
        sceneKey: 'hangout-cafe',
        setsFlag: 'seen_danakilat_ad',
        beats: [
          {
            speaker: isEn ? 'Campus Hangout · Night' : 'Warung Dekat Kampus · Malam',
            text: isEn
              ? 'An older student laughs casually while recounting last semester’s crunch week.'
              : 'Seorang kating di meja sebelah ketawa santai cerita pengalamannya semester lalu pas lagi kepepet tanggal tua.',
          },
          {
            speaker: isEn ? 'Senior Student' : 'Kakak Tingkat',
            text: isEn
              ? '"Relax, I used a fast loan once when my laptop died, paid it back the day my allowance hit, and uninstalled it right away. Zero issues if you have self-control!"'
              : '"Santai aja, gue dulu sekali pernah pakai dana kilat pas kepepet, pas kiriman masuk langsung gue lunasin terus uninstall. Aman banget kok asal lo kuat kontrol diri!"',
          },
          {
            speaker: name,
            text: isEn
              ? '"Really? They did not keep spamming you with new offers after you paid it off?"'
              : '"Beneran aman Kak? Habis dilunasin nggak terus-terusan ditawarin limit lagi?"',
          },
          {
            speaker: isEn ? 'Senior Student' : 'Kakak Tingkat',
            text: isEn
              ? '"Oh they definitely text you new limit promos every week, haha—you just gotta ignore them."'
              : '"Ya ditawarin naik limit terus sih tiap minggu, haha — tinggal lo tahan aja jangan diklik."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Sounds easy enough while sitting here relaxed... no idea if I would actually have that much self-control if a real emergency hit me."'
              : '"Kedengarannya gampang banget pas lagi santai begini... tapi entah gimana kalau aku beneran kena kejadian mendadak nanti."',
          },
        ],
      }
    )
    return midPool[(game.attemptNumber + game.profile.hobbies.length) % midPool.length]
  }

  // Post-Crisis #1 Emotional Aftermath Interlude (Turn 6 — driven by hidden emotionalMemory & actual run history!)
  if (turnIndex === 6) {
    if (game.parentsHelpUsed >= 1 || game.emotionalMemory.familyPressure >= 25) {
      return {
        title: isEn ? 'Quiet Call From Home' : 'Pesan Singkat dari Ibu',
        sceneKey: 'npc-parent',
        beats: [
          {
            speaker: isEn ? 'WhatsApp · Mom (Evening)' : 'WhatsApp · Ibu (Malam)',
            text: isEn
              ? '"Hey dear, hope your week settled down. Dad’s overtime shifts got trimmed a little this month, though don’t worry—focus on your classes and eat properly."'
              : '"Nak, semoga urusan kemarin udah tenang ya. Bulan ini jam lembur Ayah di kantor memang agak berkurang, tapi kamu nggak usah kepikiran — fokus kuliah sama jaga makan aja."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Mom never brings up money unless things are genuinely tight at home... Reading that message makes my chest feel a little heavier tonight."'
              : '"Ibu nggak pernah cerita soal kerjaan Ayah kecuali di rumah memang lagi ketat... Baca chat itu bikin dadaku agak sesak malam ini."',
          },
        ],
      }
    }
    if (game.socialDeclineCount >= 2 || game.emotionalMemory.unmetDesires >= 25) {
      return {
        title: isEn ? 'Close Friends Story' : 'Story Close Friends Malam Ini',
        sceneKey: 'pov-phone',
        beats: [
          {
            speaker: isEn ? 'Instagram Story · 21:30' : 'Instagram Story · 21:30',
            text: isEn
              ? 'Before bed you tap through Instagram Stories and see classmates laughing over late-night noodles together—the exact group whose last two invites you turned down.'
              : 'Sebelum tidur, kamu lihat Story Close Friends teman-teman kelas yang lagi ketawa bareng makan malam — tepat setelah dua ajakan terakhir mereka kamu tolak.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"My balance looks decent, yet sitting alone in a quiet room watching everyone bond feels lonelier than I expected..."'
              : '"Saldoku memang masih terjaga, tapi duduk sendirian di kamar lihat mereka makin akrab ternyata agak nyesek juga..."',
          },
        ],
      }
    }
    // Varian A: Akademik — terlalu banyak ambil kerja sampingan / begadang
    if (game.emotionalMemory.academicStrain >= 28) {
      return {
        title: isEn ? 'Midterm Grade Posted' : 'Nilai UTS Baru Keluar',
        sceneKey: 'npc-lecturer',
        beats: [
          {
            speaker: isEn ? 'Academic Portal · 21:38' : 'Portal Akademik · 21:38',
            text: isEn
              ? 'Your midterm score for the highest-credit course finally loaded. You refresh twice hoping you misread the row.'
              : 'Nilai UTS mata kuliah paling banyak SKS-nya akhirnya keluar. Kamu sampai refresh dua kali, siapa tahu tadi salah lihat baris.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Just remembered I was still grinding revisions at 3 AM the night before that exam... Last semester I never dropped below a B."'
              : '"Baru ingat malam sebelum ujian itu aku masih begadang ngerjain kerjaan sampingan sampai hampir jam tiga pagi. Padahal semester lalu nilaiku nggak pernah di bawah B."',
          },
        ],
      }
    }
    // Warm positive callback for caring players — specifically remembers graduation flowers!
    const boughtGradFlowers = game.ledger.some((e) => e.eventId?.includes('social-care') && e.direction === 'out')
    const gaveSocialGift = game.ledger.some((e) => e.direction === 'out' && e.category === 'social_family')
    if (boughtGradFlowers || gaveSocialGift) {
      return {
        title: isEn ? 'Unexpected Kindness' : 'Kejutan Kecil di Depan Pintu',
        sceneKey: 'npc-friend',
        beats: [
          {
            speaker: isEn ? 'WhatsApp · Friend (Afternoon)' : 'WhatsApp · Teman (Sore)',
            text: isEn
              ? '"Hey, are you on campus? My mom cooked way too much—bringing you a warm container!"'
              : '"Eh, lo di kampus nggak? Nyokap gue masak kebanyakan. Gue bawain sekalian ya."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: boughtGradFlowers
              ? isEn
                ? 'On top of the lunchbox sits a tiny note: "Thanks again for the flowers after my defense. Still keeping them on my desk, btw."'
                : 'Pas kubuka, di atas kotak makannya ada kertas kecil: "Makasih ya buat bunganya waktu itu. Masih gue simpen, btw."'
              : isEn
                ? '"Funny how small gestures of showing up for friends come back around on the exact week you feel exhausted."'
                : '"Lucu ya, hal kecil buat teman yang kemarin nggak pernah aku hitung-hitung malah balik jadi penghangat di minggu yang lagi capek."',
          },
        ],
      }
    }
    // Varian D: Personal — sudah disiplin & hemat tapi tetap terkena krisis!
    const hobbyOut = game.ledger.filter((e) => e.direction === 'out' && e.category === 'hobby_fun').reduce((s, e) => s + e.amount, 0)
    if (hobbyOut < 250000) {
      return {
        title: isEn ? 'Scrolling Old Photos' : 'Buka Galeri Sebelum Tidur',
        sceneKey: 'protagonist-think',
        beats: [
          {
            speaker: isEn ? 'Room · 22:15' : 'Kamar · 22:15',
            text: isEn
              ? 'Idly scrolling your photo gallery, you notice the last photo of you going out with friends was nearly a month ago.'
              : 'Aku iseng buka galeri HP. Foto terakhir waktu aku pergi santai bareng teman-teman ternyata udah hampir sebulan lalu.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"All this time I thought if I stayed disciplined enough, at least I wouldn’t have to stress over money anymore. Turns out life still hits anyway."'
              : '"Selama ini aku pikir kalau cukup disiplin, setidaknya aku nggak perlu khawatir soal uang lagi. Ternyata masih aja begini."',
          },
        ],
      }
    }
  }

  if (turnIndex === 8) {
    // Late Month 1 atmospheric & major-aware heads-up interlude
    const latePool: StoryInterlude[] = [
      {
        title: isEn ? 'Late-Night For You Page' : 'Scroll Tengah Malam',
        sceneKey: 'pov-phone',
        beats: [
          {
            speaker: isEn ? 'Bedroom · 22:30' : 'Kamar · 22:30',
            text: isEn
              ? 'Before sleeping, your feed alternates endlessly between "20-year-old saves Rp100M" flexing clips and midnight checkout promo banners.'
              : 'Sebelum tidur, layar HP isinya silih berganti: video "Umur 20 udah punya tabungan 100 juta" disambung iklan diskon tengah malam dan promo paylater.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Ugh, half the internet yells at me to save aggressively, the other half begs me to check out right now. Closing my phone before I buy anything dumb..."'
              : '"Duh, setengah timeline nyuruh nabung ekstrem, setengah lagi godain checkout sekarang biar nggak ketinggalan. Mending matiin HP dulu deh sebelum keburu gatal..."',
          },
        ],
      },
      {
        title: isEn ? 'Senior Heads-Up Before Midterms' : 'Obrolan Kating Soal Bulan Depan',
        sceneKey: 'campus-town',
        beats: [
          {
            speaker: isEn ? 'Faculty Corridor · Afternoon' : 'Koridor Fakultas · Sore',
            text: isEn
              ? 'While packing up after class, a senior from your major warns you casually about midterm season next month.'
              : 'Pas lagi beres-beres keluar kelas, kating satu jurusanmu nyeletuk santai soal jadwal bulan depan.',
          },
          {
            speaker: isEn ? 'Senior · Same Major' : 'Kating Satu Jurusan',
            text: isEn
              ? '"Heads up—next month is midterm crunch plus mandatory admin & project fees all hitting at once. Keep extra cash ready because surprises love piling up in October."'
              : '"Siap-siap ya buat bulan depan — biasanya pas mendekati UTS biaya administrasi, tugas jurusan, sama urusan tak terduga suka datang barengan. Jangan sampai saldo kosong banget."',
          },
          {
            speaker: name,
            text: isEn
              ? '"Oof, thanks for the heads-up—I will try to keep a cushion going into October."'
              : '"Aduh, makasih infonya Kak — aku coba jaga pegangan deh pas masuk Oktober nanti."',
          },
        ],
      },
    ]
    return latePool[game.attemptNumber % latePool.length]
  }

  if (turnIndex === 11) {
    return {
      title: isEn ? 'Start of Month 2' : 'Awal Bulan 2',
      sceneKey: 'campus-town',
      beats: [
        {
          speaker: isEn ? 'Month 2 · Morning' : 'Pagi Awal Bulan 2',
          text: isEn
            ? 'Your Month 2 allowance notification just popped up. One full month survived—now midterm season begins.'
            : 'Notifikasi kiriman bulanan akhirnya masuk lagi. Satu bulan penuh berhasil dilewati — sekarang musim UTS dimulai.',
        },
        {
          speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
          text:
            game.debt > 0
              ? isEn
                ? `"I should feel relieved, yet carrying ${formatIDR(game.debt)} in debt from last month makes every rupiah feel already spoken for..."`
                : `"Harusnya aku lega, tapi dadaku malah sesak karena masih ada tanggungan utang ${formatIDR(game.debt)} dari bulan lalu yang terus membayangi..."`
              : isEn
                ? '"Month 2 feels calmer so far—still, the senior warned me October surprises tend to hit harder than September."'
                : '"Masuk bulan kedua rasanya lumayan lebih paham ritmenya — tapi tetep nggak boleh lengah, bulan UTS biasanya jauh lebih berat."',
        },
      ],
    }
  }

  if (turnIndex === 14) {
    return {
      title: isEn ? 'Midterm Storm Clouds' : 'Mendung Menjelang UTS',
      sceneKey: isOrtu ? 'campus-town' : 'kost',
      beats: [
        {
          speaker: isEn ? 'Morning · Overcast Sky' : 'Pagi · Langit Mendung',
          text: isEn
            ? 'Exam cards open tomorrow and the campus chat is already chaotic. Your phone vibrates twice in a row with urgent notifications.'
            : 'Pencetakan kartu UTS mulai besok dan grup kampus udah rame sejak subuh. HP-mu mendadak bergetar dua kali berturut-turut dengan notifikasi mendesak.',
        },
        {
          speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
          text: isEn
            ? '"Ugh, why do I have a terrible feeling about today..."'
            : '"Duh, kok perasaanku mendadak nggak enak banget ya pagi ini..."',
        },
      ],
    }
  }

  if (turnIndex === 15) {
    // Post-Crisis #2 Subtle Emotional Aftermath + Desperation Thought when cash is critically low!
    if (game.balance < 150000 || game.debt > 0) {
      return {
        title: isEn ? 'Restless Midnight Thought' : 'Lamunan Tengah Malam',
        sceneKey: 'protagonist-think',
        beats: [
          {
            speaker: isEn ? 'Room · 23:45' : 'Kamar · 23:45',
            text: isEn
              ? `Staring at your banking app (${formatIDR(game.balance)} left), your mind wanders to every viral payout clip and friend’s lucky streak you saw earlier this semester.`
              : `Menatap layar M-Banking (sisa ${formatIDR(game.balance)}), entah kenapa kepala malah teringat lagi semua cerita orang yang katanya sekali muter duit langsung tembus.`,
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Man... when cash is this razor-thin, I finally understand why desperate people fall for shortcuts. One lucky hit sounds so tempting right now—even though I know how it usually ends."'
              : '"Jir... pas saldo lagi semepet ini, aku baru beneran paham kenapa orang kepepet bisa kepikiran judol atau jalan pintas. Rasanya cuma butuh sekali hoki buat napas — meski aku tahu risikonya..."',
          },
        ],
      }
    }
    const hadShockStress = game.stress >= 45 || game.externalHardship > 0
    if (hadShockStress) {
      return {
        title: isEn ? 'Morning After the Storm' : 'Pagi Setelah Kejadian Kemarin',
        sceneKey: isOrtu ? 'campus-town' : 'kost',
        beats: [
          {
            speaker: isEn ? 'Morning · Quiet Room' : 'Pagi · Kamar yang Sepi',
            text: isEn
              ? 'Yesterday’s rush left your shoulders stiff and your head foggy. Checking your schedule, lectures and deadlines still keep moving as if nothing happened.'
              : 'Kejadian beruntun kemarin bikin bahu terasa berat dan kepala masih agak penuh. Pas cek jadwal, kelas dan tenggat tugas tetap berjalan seperti biasa seolah nggak terjadi apa-apa.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"One step at a time. Still two weeks left in October—just need to steady my breathing and keep moving."'
              : '"Pelan-pelan aja satu per satu. Masih ada dua minggu lagi di Oktober — tarik napas dulu, yang penting tetap jalan."',
          },
        ],
      }
    }
  }

  if (turnIndex === 18) {
    // Probabilistic Everyday Gacha Interlude (side-job rejection / asking a friend for extra noodles when broke!)
    const roll = (game.attemptNumber + game.feed.length + game.day) % 3
    if (game.balance < 180000 && roll === 0) {
      const friendShared = (game.attemptNumber + game.stress) % 2 === 0
      return {
        title: isEn ? 'Late-Night Knock Next Door' : 'Ketuk Pintu Teman Sebelah',
        sceneKey: 'npc-friend',
        beats: [
          {
            speaker: isEn ? 'Hallway · 21:20' : 'Koridor · 21:20',
            text: friendShared
              ? isEn
                ? 'Stomach growling and pantry nearly bare, you awkwardly text a friend asking if they have a spare pack of instant noodles. Five minutes later they show up grinning with two packs and an egg.'
                : 'Perut bunyi padahal stok di kamar lagi kosong banget. Kamu memberanikan diri chat teman sebelah nanya ada sisa mie instan nggak — lima menit kemudian dia malah nongol bawa dua bungkus plus telur.'
              : isEn
                ? 'Stomach growling, you text a friend asking if they can spare a pack of instant noodles. They reply apologetically that their own stash ran out yesterday too.'
                : 'Perut bunyi padahal stok kamar lagi tipis. Kamu sempat chat teman sebelah nanya boleh minta mie instan sebungkus nggak — dia balas minta maaf karena stoknya sendiri baru habis kemarin.',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: friendShared
              ? isEn
                ? '"Saved tonight... reminding myself to return the favor once next month’s allowance arrives."'
                : '"Selamat malam ini... besok kalau saldo udah aman, aku pasti ganti traktir dia."'
              : isEn
                ? '"Everyone else is stretched thin near the end of the month too. Guess it is just warm water and early sleep tonight."'
                : '"Ternyata anak-anak lain juga sama-sama lagi tanggal tua. Ya udah, minum air hangat terus cepat tidur aja malam ini."',
          },
        ],
      }
    }
    if (roll === 1) {
      return {
        title: isEn ? 'Part-Time Application Update' : 'Balasan Lamaran Part-Time',
        sceneKey: 'pov-phone',
        beats: [
          {
            speaker: isEn ? 'WhatsApp · Coffee Shop Near Campus' : 'WhatsApp · Kedai Kopi Dekat Kampus',
            text: isEn
              ? '"Hi! Thanks for sending your CV for the weekend barista shift. Unfortunately our student slots are full for this month—we will keep your number for next semester."'
              : '"Halo Kak! Makasih udah kirim CV buat shift part-time akhir pekan. Maaf banget slot mahasiswa bulan ini sudah penuh — nomornya kami simpan buat semester depan ya."',
          },
          {
            speaker: isEn ? `${name} (internally)` : `${name} (dalam hati)`,
            text: isEn
              ? '"Oof, rejected—even part-time gigs near campus have way more applicants than openings. Good thing I did not count on income before it actually landed."'
              : '"Yah, belum rezeki... cari kerja sampingan di sekitar kampus ternyata persaingannya ketat juga. Untung nggak keburu ngandelin pemasukan yang belum pasti."',
          },
        ],
      }
    }
  }

  return null
}

/** Per-beat visual director: dynamically switches the 3D Roblox scene based on WHO is speaking right now! */
function resolveBeatScene(
  speaker: string | undefined,
  baseSceneKey: SceneKey,
  isFirstEstablishingBeat: boolean
): SceneKey {
  if (!speaker) return baseSceneKey
  const s = speaker.toLowerCase()

  // Internal monologue ("Aku (dalam hati)" / "Me (internally)") -> Thought-bubble protagonist
  if (s.includes('dalam hati') || s.includes('internally') || s.includes('thinking')) {
    return 'protagonist-think'
  }
  // Parents / family -> Warm living room parent character
  if (
    s.includes('ibu') ||
    s.includes('ayah') ||
    s.includes('orang tua') ||
    s.includes('tante') ||
    s.includes('mom') ||
    s.includes('dad') ||
    s.includes('aunt') ||
    s.includes('parent')
  ) {
    return 'npc-parent'
  }
  // Service staff (technician, mechanic, doctor, print operator, cashier, vet clinic, seller, barista, creator booth, vendor) -> Counter + staff NPC
  if (
    s.includes('teknisi') ||
    s.includes('technician') ||
    s.includes('servis') ||
    s.includes('repair') ||
    s.includes('bengkel') ||
    s.includes('dokter') ||
    s.includes('doctor') ||
    s.includes('operator') ||
    s.includes('kasir') ||
    s.includes('konter') ||
    s.includes('klinik') ||
    s.includes('vet') ||
    s.includes('penjual') ||
    s.includes('seller') ||
    s.includes('barista') ||
    s.includes('mekanik') ||
    s.includes('mechanic') ||
    s.includes('print shop') ||
    s.includes('cashier') ||
    s.includes('concession') ||
    s.includes('kreator') ||
    s.includes('creator') ||
    s.includes('host live') ||
    s.includes('livestream') ||
    s.includes('manusia silver') ||
    s.includes('vendor') ||
    s.includes('toko') ||
    s.includes('shop')
  ) {
    return 'npc-staff'
  }
  // Lecturer / TA / Grade Portal -> Whiteboard + lecturer NPC
  if (
    s.includes('dosen') ||
    s.includes('bu sari') ||
    s.includes('prof.') ||
    s.includes('asisten') ||
    s.includes('portal') ||
    s.includes('papan pengumuman') ||
    s.includes('notice board') ||
    s.includes('lecturer') ||
    s.includes('jury') ||
    s.includes('lab ta') ||
    s.includes('grade')
  ) {
    return 'npc-lecturer'
  }
  // Phone notifications, apps, chat groups, scams, DCs -> Glowing Smartphone POV
  if (
    s.includes('notifikasi') ||
    s.includes('aplikasi') ||
    s.includes('telegram') ||
    s.includes('instagram') ||
    s.includes('tiktok') ||
    s.includes('m-banking') ||
    s.includes('banking') ||
    s.includes('e-wallet') ||
    s.includes('paylater') ||
    s.includes('sms') ||
    s.includes('hr agensi') ||
    s.includes('agency') ||
    s.includes('notification') ||
    s.includes('alert') ||
    s.includes('billing') ||
    s.includes('banner') ||
    s.includes('promo') ||
    s.includes('email') ||
    s.includes('layar hp') ||
    s.includes('phone screen') ||
    s.includes('timeline') ||
    s.includes('for you page') ||
    s.includes('homepage') ||
    s.includes('admin') ||
    s.includes('whatsapp') ||
    s.includes('discord') ||
    s.includes('grup ') ||
    s.includes('group') ||
    s.includes('chat') ||
    s.includes('app') ||
    s.includes('insider')
  ) {
    return 'pov-phone'
  }
  // Named friends, squad, classmates, partner -> Expressive Friend NPC
  if (
    s.includes('fajar') ||
    s.includes('raka') ||
    s.includes('dito') ||
    s.includes('bagas') ||
    s.includes('aldi') ||
    s.includes('dina') ||
    s.includes('reza') ||
    s.includes('bima') ||
    s.includes('aldi') ||
    s.includes('tasya') ||
    s.includes('nadia') ||
    s.includes('dimas') ||
    s.includes('budi') ||
    s.includes('naila') ||
    s.includes('rendy') ||
    s.includes('dika') ||
    s.includes('kevin') ||
    s.includes('reno') ||
    s.includes('sasa') ||
    s.includes('tia') ||
    s.includes('ardi') ||
    s.includes('rina') ||
    s.includes('teman') ||
    s.includes('pacar') ||
    s.includes('kenalan') ||
    s.includes('ketua') ||
    s.includes('senior') ||
    s.includes('kating') ||
    s.includes('kakak tingkat') ||
    s.includes('mahasiswa') ||
    s.includes('student') ||
    s.includes('partner') ||
    s.includes('friend') ||
    s.includes('buddy') ||
    s.includes('classmate') ||
    s.includes('teammate') ||
    s.includes('member') ||
    s.includes('squad') ||
    s.includes('adik tingkat')
  ) {
    return 'npc-friend'
  }

  // Establishing location beat (e.g. "Percetakan Digital · Sore", "Kamar Kos · Pagi") keeps the full scene!
  if (isFirstEstablishingBeat) return baseSceneKey
  return baseSceneKey
}

/** Relatable slice-of-life backstory bridge shown on the Day Transition Slide so scenes never jump abruptly! */
function getDayTransitionBackstory(game: GameState, month: number, day: number): { subtitle: string; text: string } {
  const isEn = game.language === 'en'
  const isOrtu = game.profile.living === 'ortu'
  const turn = game.turnIndex

  if (turn === 0) {
    return {
      subtitle: isEn ? 'Semester Begins' : 'Awal Semester Baru',
      text: game.unbudgetedMode
        ? isEn
          ? 'Your allowance just landed in one combined account with no strict budget rules. Between classes and daily routines, your first real dilemma arrives...'
          : 'Uang bulan ini baru masuk semua di satu rekening tanpa aturan budget ketat. Di sela jadwal kelas yang mulai padat, situasi pertamamu muncul...'
        : isEn
          ? 'Your budget is locked in and the first week of classes feels light and energetic. Between lectures and settling in, your first real dilemma arrives...'
          : 'Alokasi bulan ini sudah dikunci dan minggu pertama kuliah terasa cukup santai. Di sela jadwal kelas yang mulai padat, situasi pertamamu muncul...',
    }
  }
  if (turn === 1) {
    return {
      subtitle: isEn ? 'Week 1 · Daily Rhythm' : 'Minggu Pertama · Keseharian',
      text: isEn
        ? 'Classes are rolling and daily routines—meals, drinks, commuting—start stacking up quietly between lectures...'
        : 'Jadwal kuliah mulai padat dan rutinitas harian seperti makan, minum, dan ongkos mulai terasa di sela-sela kelas...',
    }
  }
  if (turn === 2) {
    return {
      subtitle: isEn ? 'Week 2 · Campus Rhythm' : 'Minggu Kedua · Ritme Kuliah',
      text: isEn
        ? 'A few fun days passed hanging out after class and catching up on readings. Suddenly, campus life and your interests start knocking...'
        : 'Beberapa hari berlalu cukup cepat di antara kuliah, ngobrol di kantin, dan adaptasi jadwal. Hari ini muncul satu pilihan lagi...',
    }
  }
  if (turn === 3) {
    return {
      subtitle: isEn ? 'Mid-September · Settling In' : 'Pertengahan September',
      text: isEn
        ? isOrtu
          ? 'Days blur between commuting back and forth from home and campus activities. Right when your week slows down, something new comes up...'
          : 'Dorm life is settling into a steady groove between classes and evening errands. Then right before the weekend, a new moment catches your attention...'
        : isOrtu
          ? 'Hari-hari berlalu cepat antara PP rumah–kampus dan tugas kelompok. Pas jadwal baru agak longgar, muncul kabar baru...'
          : 'Hidup di kos mulai terasa ritmenya di antara kelas, nugas, dan makan bareng teman. Menjelang akhir pekan, ada hal baru yang bikin kamu kepikiran...',
    }
  }
  if (turn === 4) {
    return {
      subtitle: isEn ? 'Week 3 · Small Temptations' : 'Minggu Ketiga · Ritme Harian',
      text: isEn
        ? 'Half the month is already behind you. Small daily conveniences and social invites keep popping up while your wallet quietly thins...'
        : 'Setengah bulan pertama sudah lewat. Hal-hal kecil sehari-hari — dari makan sampai ajakan teman — terus berdatangan tanpa terasa...',
    }
  }
  if (turn === 5) {
    return {
      subtitle: isEn ? 'Week 3 · Unexpected Turn' : 'Minggu Ketiga · Kejutan Tak Terduga',
      text: isEn
        ? 'The past few days felt ordinary—grabbing meals, attending lectures, scrolling before sleep. Then out of nowhere, today puts your plans to the test...'
        : 'Beberapa hari terakhir terasa biasa saja — kuliah pagi, makan siang di kantin, dan istirahat malam. Tiba-tiba hari ini datang kejadian di luar rencana...',
    }
  }
  if (turn === 6) {
    return {
      subtitle: isEn ? 'Late September · Night Crowd' : 'Akhir September · Pergaulan Kampus',
      text: isEn
        ? 'After getting through mid-month, evenings with classmates pick back up—and shortcuts start looking tempting...'
        : 'Setelah melewati pertengahan bulan, obrolan malam bareng teman kembali ramai — dan tawaran jalan pintas mulai bermunculan...',
    }
  }
  if (turn === 7) {
    return {
      subtitle: isEn ? 'Late September · Ripples' : 'Pekan Keempat · Dampak Pilihan',
      text: isEn
        ? 'The ripples from your earlier decisions start showing up right alongside your remaining balance...'
        : 'Dampak dari beberapa keputusanmu di awal bulan mulai bermunculan bersamaan dengan sisa saldo...',
    }
  }
  if (turn === 8) {
    return {
      subtitle: isEn ? 'Week 4 · Everyday Grind' : 'Minggu Keempat · Rutinitas',
      text: isEn
        ? 'Lectures, errands, and everyday small expenses keep ticking along as September winds down...'
        : 'Kuliah, tugas, dan pengeluaran harian terus berputar sementara September tinggal hitungan hari...',
    }
  }
  if (turn === 9) {
    return {
      subtitle: isEn ? 'Late September · Pushing Limits' : 'Akhir September · Batas Tenaga',
      text: isEn
        ? 'Nearly a full month of classes and tight decisions is starting to show in both your energy and your account...'
        : 'Hampir sebulan penuh kuliah dan menahan berbagai godaan mulai terasa di tenaga maupun di rekening...',
    }
  }
  if (turn === 10) {
    return {
      subtitle: isEn ? 'End of Month 1 · Tanggal Tua' : 'Penghujung Bulan Pertama',
      text: isEn
        ? 'Only a couple days left until Month 2 allowance arrives. Every rupiah left feels twice as heavy as week one...'
        : 'Tinggal selangkah lagi menuju kiriman bulan kedua. Setiap rupiah yang tersisa terasa jauh lebih berat dibanding awal bulan...',
    }
  }
  if (turn === 11) {
    return {
      subtitle: isEn ? 'New Month · Allowance Arrived' : 'Bulan Baru · Kiriman Masuk',
      text: isEn
        ? 'You made it to October and a fresh monthly allowance just landed! Still, a few commitments from September are waiting right behind it...'
        : 'Akhirnya masuk Oktober dan kiriman bulanan baru saja masuk! Tapi beberapa tanggungan dan cerita dari September ikut menyusul hari ini...',
    }
  }
  if (turn === 12) {
    return {
      subtitle: isEn ? 'Early October · Fresh Start' : 'Awal Oktober · Awal Baru',
      text: isEn
        ? 'With fresh cash in your account, it is easy to relax again. Everyday cravings and campus plans immediately test your rhythm...'
        : 'Dengan saldo yang baru terisi lagi, godaan paling halus biasanya justru datang dari hal-hal kecil sehari-hari...',
    }
  }
  if (turn === 13) {
    return {
      subtitle: isEn ? 'Mid-October · Echoes & Temptations' : 'Pertengahan Oktober · Gelombang Baru',
      text: isEn
        ? 'Things you spotted earlier—promos, rumors, peer invites—start resurfacing just as midterm weeks heat up...'
        : 'Hal-hal yang sempat kamu lihat sebelumnya — promo, rumor, dan ajakan teman — mulai bermunculan lagi menjelang UTS...',
    }
  }
  if (turn === 14) {
    return {
      subtitle: isEn ? 'Midterm Crisis · Double Blow' : 'Pekan UTS · Krisis Beruntun',
      text: isEn
        ? 'Sometimes student life does not play fair. Right before exams, everything that could go wrong decides to happen at once...'
        : 'Kadang hidup mahasiswa memang nggak adil. Tepat menjelang ujian, masalah besar memilih datang beruntun di hari yang sama...',
    }
  }
  if (turn === 15) {
    return {
      subtitle: isEn ? 'Aftermath · Picking Up the Pieces' : 'Pasca Krisis · Bertahan Hidup',
      text: isEn
        ? 'The dust from yesterday’s shock has barely settled—now you have to live with whatever path you chose to survive it...'
        : 'Sisa ketegangan kemarin belum hilang — sekarang saatnya menghadapi konsekuensi dari jalan keluar yang kamu ambil...',
    }
  }
  if (turn === 16) {
    return {
      subtitle: isEn ? 'Mid-Late October · Keeping Up' : 'Akhir Pekan UTS · Ritme Berjalan',
      text: isEn
        ? 'Classes and campus life do not pause just because your wallet took a hit. Daily decisions keep coming...'
        : 'Kuliah dan kehidupan kampus nggak ikut berhenti cuma karena dompetmu baru terguncang. Pilihan harian tetap jalan...',
    }
  }
  if (turn === 17) {
    return {
      subtitle: isEn ? 'Late October · Strain Shows' : 'Akhir Oktober · Tekanan Meningkat',
      text: isEn
        ? 'Weeks of balancing exams, social life, and tight cash start catching up with your stamina and focus...'
        : 'Berminggu-minggu menyeimbangkan ujian, relasi, dan saldo mulai terasa di fisik maupun pikiran...',
    }
  }
  if (turn === 18) {
    return {
      subtitle: isEn ? 'Late October · Looking for Breathing Room' : 'Akhir Oktober · Cari Jalan Napas',
      text: isEn
        ? 'With one week left in October, a chance to earn back ground or catch your breath opens up...'
        : 'Dengan sisa seminggu di Oktober, muncul kesempatan buat memperbaiki posisi atau mengatur ulang napas...',
    }
  }
  if (turn === 19) {
    return {
      subtitle: isEn ? 'Final Stretch · Tanggal Tua' : 'Putaran Terakhir · Tanggal Tua',
      text: isEn
        ? 'Final days of Month 2. Every habit—good or bad—from the past seven weeks now shows its real weight...'
        : 'Hari-hari terakhir Bulan 2. Semua kebiasaan kecil selama tujuh minggu terakhir kini terasa betul beratnya...',
    }
  }
  if (turn === 20) {
    return {
      subtitle: isEn ? 'Almost Done · One More Curveball' : 'Hampir Selesai · Ujian Penutup',
      text: isEn
        ? 'Just before closing out October, campus life throws one last everyday moment your way...'
        : 'Tepat sebelum menutup bulan Oktober, masih ada satu momen keseharian lagi yang mampir...',
    }
  }
  return {
    subtitle: isEn ? `End of ${month === 2 ? 'October' : 'September'} · Day ${day}` : 'Penutup Dua Bulan',
    text: isEn
      ? 'Nearly two full months of student life have flown by. Before closing out the semester chapter, one final choice awaits...'
      : 'Nggak terasa hampir dua bulan penuh sudah kamu lewati sambil mengatur uang sendiri. Sebelum menutup periode ini, tinggal satu keputusan lagi...',
  }
}

/** Builds a clear, context-aware transition card bridging ANY slice-of-life interlude into the main scenario! */
function getInterludeToScenarioBridge(
  interlude: StoryInterlude,
  firstScenarioSpeaker: string | undefined,
  lang: Language
): { eyebrow: string; heading: string; text: string } {
  const isEn = lang === 'en'
  const interludeContext = `${interlude.title} ${interlude.beats[0]?.speaker ?? ''}`.toLowerCase()
  const isLateInterlude = /\b(malam|tengah malam|night|evening|late-night)\b|(?:20|21|22|23):\d{2}/.test(interludeContext)

  // Extract a clean location/setting label from the scenario's establishing beat speaker (e.g. "Klinik Dekat Kampus · Malam" -> "Klinik Dekat Kampus")
  const rawSpeaker = (firstScenarioSpeaker ?? '').trim()
  const primaryPart = rawSpeaker.split('·')[0]?.trim() ?? ''
  const isLocationLike =
    rawSpeaker.includes('·') &&
    primaryPart.length >= 4 &&
    !/^(aku|me|teman|friend|senior|kating|ibu|mom|ayah|dad|dokter|doctor|teknisi|dosen|lecturer)/i.test(primaryPart)

  const heading = isLocationLike
    ? rawSpeaker
    : isLateInterlude
      ? isEn
        ? 'The Next Moment'
        : 'Di Momen Berikutnya'
      : isEn
        ? 'Later That Day'
        : 'Kemudian di Hari Itu'

  if (isLateInterlude) {
    return {
      eyebrow: isEn ? 'Scene Transition · Later On' : 'Peralihan Adegan · Selanjutnya',
      heading,
      text: isEn
        ? 'That quiet moment passes. Soon after, a real situation demands your call...'
        : 'Momen tadi berlalu begitu saja. Tak lama berselang, giliran situasi nyata yang menuntut keputusanmu...',
    }
  }

  return {
    eyebrow: isEn ? 'Scene Transition · Later That Day' : 'Peralihan Adegan · Beberapa Saat Kemudian',
    heading,
    text: isEn
      ? 'Your routine rolls on as usual—until something unexpected interrupts the day...'
      : 'Aktivitas harianmu berjalan seperti biasa — sampai satu situasi baru muncul di hadapanmu...',
  }
}

export default function PlayScreen() {
  const { game, lastHudDelta, epilogueBeat, betweenTurnSummary, chooseOption, continueAfterEpilogue, setStoryFlag } = useGameStore()
  const lang = game.language
  const t = UI_COPY[lang]
  const rawEv = game.currentEvent
  const ev = rawEv ? getLocalizedEvent(rawEv, lang, game.profile.gender, game.profile.living) : null

  const interlude = ev?.isSameDayBranch ? null : getStoryInterludeForTurn(game, game.turnIndex)
  const [vnStep, setVnStep] = useState<'day_card' | 'interlude' | 'scene_bridge' | 'read' | 'decide'>('day_card')
  const [dayCardReady, setDayCardReady] = useState(false)
  const [bridgeReady, setBridgeReady] = useState(false)
  const [choicesReady, setChoicesReady] = useState(false)
  const [interludeIdx, setInterludeIdx] = useState(0)
  const [beatIdx, setBeatIdx] = useState(0)
  const [hudPopup, setHudPopup] = useState<HudPopup | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [showMBanking, setShowMBanking] = useState(false)
  const historyScrollRef = useRef<HTMLDivElement | null>(null)
  const [pendingInsiderChoice, setPendingInsiderChoice] = useState<ScenarioChoice | null>(null)

  const [pendingFunding, setPendingFunding] = useState<ScenarioChoice | null>(null)
  const [insiderRoute, setInsiderRoute] = useState<PaymentRoute>()

  // Free-plan-safe guarded AI light narrative framing (STRICT cap: max 2 everyday scenes per playthrough, session-cached, zero typewriter jank)
  const aiCallsRunRef = useRef<{ attempt: number; count: number; requestedIds: Set<string> }>({
    attempt: game.attemptNumber,
    count: 0,
    requestedIds: new Set<string>(),
  })
  const [aiFramedOpenings, setAiFramedOpenings] = useState<Record<string, string>>({})
  const [lockedOpeningForScene, setLockedOpeningForScene] = useState<{ key: string; text: string | null }>({
    key: '',
    text: null,
  })

  const handleChoiceClick = (choice: ScenarioChoice, route?: PaymentRoute) => {
    if (!route && paymentOptions(game, choice).confirm) {
      setPendingFunding(choice)
      return
    }
    const shouldShowPinjolInsider =
      choice.category === 'pinjol' &&
      Boolean(choice.effect.pinjolPrincipal) &&
      !ev?.id.startsWith('scam-') &&
      ev?.id !== 'followup-scam-desperate' &&
      !choice.id.startsWith('scam-') &&
      choice.id !== 'acq-fup-share' &&
      choice.id !== 'pinjol-joki-scam'
    const shouldShowJudolInsider =
      choice.category === 'judol' && Boolean(choice.effect.judolBet)

    if (shouldShowPinjolInsider || shouldShowJudolInsider) {
      setInsiderRoute(route)
      setPendingInsiderChoice(choice)
      return
    }
    chooseOption(choice, route)
  }

  useEffect(() => {
    // Same-day multi-stage branches flow straight into dialogue without a new Day Transition Slide!
    if (ev?.isSameDayBranch) {
      setVnStep('read')
      setDayCardReady(true)
    } else {
      setVnStep('day_card')
      setDayCardReady(false)
    }
    setInterludeIdx(0)
    setBeatIdx(0)
    setBridgeReady(false)
    setLockedOpeningForScene({ key: '', text: null })
  }, [ev?.id, ev?.isSameDayBranch, game.turnIndex])

  // Background guarded AI framing on at most 2 light everyday turns per run while the player reads Day Card / Interlude
  useEffect(() => {
    if (aiCallsRunRef.current.attempt !== game.attemptNumber) {
      aiCallsRunRef.current = { attempt: game.attemptNumber, count: 0, requestedIds: new Set<string>() }
    }
    if (!ev || ev.isSameDayBranch || ev.category !== 'everyday') return
    // Only trigger on spaced everyday turns (turn 2 and turn 10+) to stay well within Gemini free-plan limits (max 2 calls/run)
    const isTargetTurn =
      (aiCallsRunRef.current.count === 0 && game.turnIndex >= 2) ||
      (aiCallsRunRef.current.count === 1 && game.turnIndex >= 10)
    if (!isTargetTurn || aiCallsRunRef.current.count >= 2) return

    const baseOpening = ev.storyBeats && ev.storyBeats.length > 0 ? ev.storyBeats[0].text : ev.body
    if (!baseOpening || baseOpening.length < 30) return

    const cacheKey = `${ev.id}:${lang}:${game.persona.id}:${game.profile.living}`
    if (aiCallsRunRef.current.requestedIds.has(cacheKey)) return

    try {
      const cached = window.sessionStorage.getItem(`ite_ai_ev_v1:${cacheKey}`)
      if (cached) {
        aiCallsRunRef.current.requestedIds.add(cacheKey)
        aiCallsRunRef.current.count += 1
        setAiFramedOpenings((prev) => ({ ...prev, [cacheKey]: cached }))
        return
      }
    } catch {
      // Ignore storage access errors in private browsing
    }

    aiCallsRunRef.current.requestedIds.add(cacheKey)
    aiCallsRunRef.current.count += 1

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 2800)

    fetch('/api/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        language: lang,
        baseOpening,
        personaName: game.persona.name,
        living: game.profile.living,
        major: game.profile.major,
        month: game.month,
        balance: game.balance,
        debt: game.debt,
        stress: game.stress,
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.opening && typeof data.opening === 'string') {
          try {
            window.sessionStorage.setItem(`ite_ai_ev_v1:${cacheKey}`, data.opening)
          } catch {
            // Ignore quota/private mode errors
          }
          setAiFramedOpenings((prev) => ({ ...prev, [cacheKey]: data.opening }))
        }
      })
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timeoutId)
      })

    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [ev?.id, ev?.category, ev?.isSameDayBranch, game.turnIndex, game.attemptNumber, lang, game.persona.id, game.persona.name, game.profile.living, game.profile.major, game.month, game.balance, game.debt, game.stress])

  // Strict 0.55s anti-skip lock on Day Transition Slide after animated entrance!
  useEffect(() => {
    if (vnStep !== 'day_card' || epilogueBeat) return
    setDayCardReady(false)
    const timer = window.setTimeout(() => {
      setDayCardReady(true)
    }, 550)
    return () => window.clearTimeout(timer)
  }, [vnStep, epilogueBeat, ev?.id])

  // Strict 0.55s anti-skip lock on Interlude -> Main Scenario Scene Bridge Slide!
  useEffect(() => {
    if (vnStep !== 'scene_bridge' || epilogueBeat) {
      setBridgeReady(false)
      return
    }
    setBridgeReady(false)
    const timer = window.setTimeout(() => {
      setBridgeReady(true)
    }, 550)
    return () => window.clearTimeout(timer)
  }, [vnStep, epilogueBeat, ev?.id])

  // Smart anti-misclick lock: 1.1s on ordinary everyday choices, 2.0s full pause on crises/temptations/traps!
  useEffect(() => {
    if (vnStep !== 'decide' || epilogueBeat) {
      setChoicesReady(false)
      return
    }
    setChoicesReady(false)
    const isHighStakes =
      ev?.category === 'shock' ||
      ev?.category === 'temptation' ||
      ev?.category === 'escalation' ||
      ev?.category === 'consequence_pinjol' ||
      ev?.category === 'consequence_judol'
    const delayMs = isHighStakes ? 2000 : 1100
    const timer = window.setTimeout(() => {
      setChoicesReady(true)
    }, delayMs)
    return () => window.clearTimeout(timer)
  }, [vnStep, epilogueBeat, ev?.id, ev?.category])

  // Auto-scroll History drawer straight to the newest entry at the bottom every time it opens!
  useEffect(() => {
    if (!showHistory) return
    const raf = window.requestAnimationFrame(() => {
      if (historyScrollRef.current) {
        historyScrollRef.current.scrollTop = historyScrollRef.current.scrollHeight
      }
    })
    return () => window.cancelAnimationFrame(raf)
  }, [showHistory, game.feed.length, vnStep, beatIdx, interludeIdx])

  useEffect(() => {
    if (!lastHudDelta) return
    setHudPopup({
      id: lastHudDelta.id,
      balance: lastHudDelta.balance - lastHudDelta.wants,
      wants: lastHudDelta.wants,
      savings: lastHudDelta.savings,
      debt: lastHudDelta.debt,
      stress: lastHudDelta.stress,
    })
    const timer = window.setTimeout(() => {
      setHudPopup((cur) => (cur?.id === lastHudDelta.id ? null : cur))
    }, 1700)
    return () => window.clearTimeout(timer)
  }, [lastHudDelta])

  const aiCacheKey = ev ? `${ev.id}:${lang}:${game.persona.id}:${game.profile.living}` : ''

  const effectiveAiOpening =
    lockedOpeningForScene.key === aiCacheKey ? lockedOpeningForScene.text : null

  const baseBeats =
    ev?.storyBeats && ev.storyBeats.length > 0
      ? ev.storyBeats
      : ev
        ? [{ speaker: ev.sender ?? 'Cerita', text: ev.body }]
        : []

  const beats =
    effectiveAiOpening && baseBeats.length > 0
      ? [{ ...baseBeats[0], text: effectiveAiOpening }, ...baseBeats.slice(1)]
      : baseBeats

  const currentInterludeBeat = interlude?.beats[Math.min(interludeIdx, interlude.beats.length - 1)]
  const currentScenarioBeat = beats[Math.min(beatIdx, Math.max(0, beats.length - 1))]

  const currentSpeaker = epilogueBeat
    ? epilogueBeat.speaker
    : vnStep === 'interlude' && currentInterludeBeat
      ? currentInterludeBeat.speaker
      : currentScenarioBeat?.speaker

  const activeText = epilogueBeat
    ? epilogueBeat.text
    : vnStep === 'day_card' || vnStep === 'scene_bridge'
      ? ''
      : vnStep === 'interlude' && currentInterludeBeat
        ? currentInterludeBeat.text
        : currentScenarioBeat?.text ?? ''

  const { shown, done, canAdvance } = useTypewriter(activeText, 13)

  if (!ev) return null

  const baseSceneKey: SceneKey = epilogueBeat
    ? epilogueBeat.sceneKey
    : vnStep === 'interlude' && interlude
      ? interlude.sceneKey
      : ev.sceneKey

  // Decision-step visual: keep crisis/phone tension, or show contemplative thinking character (NEVER snap back to waving/smiling!)
  const resolveDecisionScene = (): SceneKey => {
    const crisisScenes: SceneKey[] = [
      'shock-laptop',
      'shock-phone',
      'shock-kost',
      'shock-medical',
      'shock-phishing',
      'shock-fieldtrip',
      'lifestyle-drain',
      'pinjol',
      'judol',
      'motor-tire',
    ]
    if (crisisScenes.includes(ev.sceneKey)) return ev.sceneKey
    const lastBeat = beats[beats.length - 1]
    const lastResolved = resolveBeatScene(lastBeat?.speaker, ev.sceneKey, false)
    if (lastResolved === 'pov-phone' || lastResolved === 'npc-staff' || lastResolved === 'npc-parent') {
      return lastResolved
    }
    return 'protagonist-think'
  }

  // Per-beat dynamic 3D illustration!
  // During aftermath (epilogueBeat), preserve the exact contextual aftermath 3D diorama (e.g. aftermath-unbox, aftermath-fomo, aftermath-relief, aftermath-debt)!
  const sceneKey: SceneKey = epilogueBeat
    ? epilogueBeat.sceneKey
    : vnStep === 'day_card'
      ? interlude
        ? interlude.sceneKey
        : ev.sceneKey
      : vnStep === 'scene_bridge'
        ? ev.sceneKey
        : vnStep === 'decide'
          ? resolveDecisionScene()
          : resolveBeatScene(
              currentSpeaker,
              baseSceneKey,
              (vnStep === 'interlude' && interludeIdx === 0) || (vnStep === 'read' && beatIdx === 0)
            )

  const handleDayCardContinue = () => {
    if (!dayCardReady) return
    if (!interlude && aiCacheKey) {
      setLockedOpeningForScene({ key: aiCacheKey, text: aiFramedOpenings[aiCacheKey] ?? null })
    }
    setVnStep(interlude ? 'interlude' : 'read')
    setInterludeIdx(0)
    setBeatIdx(0)
  }

  const handleSceneBridgeContinue = () => {
    if (!bridgeReady) return
    if (aiCacheKey) {
      setLockedOpeningForScene({ key: aiCacheKey, text: aiFramedOpenings[aiCacheKey] ?? null })
    }
    setVnStep('read')
    setBeatIdx(0)
  }

  const handleDialogueTap = () => {
    // Strictly block skipping until 100% of dialogue is loaded + 0.5s reading cooldown!
    if (!done || !canAdvance) {
      return
    }
    if (epilogueBeat) {
      continueAfterEpilogue()
      return
    }
    if (vnStep === 'interlude' && interlude) {
      if (interludeIdx + 1 < interlude.beats.length) {
        setInterludeIdx(interludeIdx + 1)
      } else {
        // Plant Chekhov's Gun foreshadowing seed if this interlude unlocks a future callback!
        if (interlude.setsFlag) {
          setStoryFlag(interlude.setsFlag)
        }
        setVnStep('scene_bridge')
        setBeatIdx(0)
      }
      return
    }
    if (vnStep === 'read') {
      if (beatIdx + 1 < beats.length) {
        setBeatIdx(beatIdx + 1)
      } else {
        setVnStep('decide')
      }
    }
  }

  const formattedCompactDate = formatSimDate(ev.month, ev.day, lang, true)
  const formattedFullDate = formatSimDate(ev.month, ev.day, lang, false)
  const dayBackstory = getDayTransitionBackstory(game, ev.month, ev.day)

  const activeTotalDots = epilogueBeat
    ? 0
    : vnStep === 'interlude' && interlude
      ? interlude.beats.length
      : vnStep === 'read'
        ? beats.length
        : 0
  const activeDotIdx = vnStep === 'interlude' ? interludeIdx : beatIdx

  // Complete chronological history: all past turns (oldest -> newest) + current scene!
  const chronologicalPastTurns = [...game.feed].reverse()

  // Strict context-isolated Time-of-Day & Weather detector (NEVER leaks upcoming scenario weather into morning interludes, and uses word boundaries so "train"/"brain" never triggers rain!)
  const inferTimeOfDay = (): TimeOfDay => {
    const ownText = `${currentSpeaker ?? ''} ${activeText}`
    const ownHasExplicitTime = /\b(pagi|siang|sore|malam|tengah malam|morning|noon|midday|afternoon|evening|night|midnight)\b/.test(
      ownText.toLowerCase()
    )
    const scopeText = epilogueBeat
      ? `${epilogueBeat.speaker} ${epilogueBeat.text}`
      : vnStep === 'day_card' && interlude
        ? `${interlude.beats[0]?.speaker ?? ''} ${interlude.beats[0]?.text ?? ''}`
        : vnStep === 'interlude'
          ? ownText
          : vnStep === 'scene_bridge'
            ? `${beats[0]?.speaker ?? ''} ${beats[0]?.text ?? ''}`
            : vnStep === 'decide'
              ? `${beats[0]?.speaker ?? ''} ${beats[0]?.text ?? ''} ${ev.sender ?? ''} ${ev.promptSummary ?? ''}`
              : ownHasExplicitTime
                ? ownText
                : `${beats[0]?.speaker ?? ''} ${beats[0]?.text ?? ''} ${ownText}`

    const s = scopeText.toLowerCase()
    const hasExplicitMorningOrDay = /\b(pagi|siang|morning|noon|midday|lunch)\b/.test(s)
    const isRain = /\b(hujan|rain|raining|pouring|storm|kehujanan)\b/.test(s)
    const isNight =
      !hasExplicitMorningOrDay &&
      /(?:\b(?:malam|tengah malam|begadang|lounge|night|midnight)\b|(?:20|21|22|23|00|01|02):\d{2}|\b(?:10|11|12)\s*pm\b|\b(?:1|2)\s*am\b)/.test(
        s
      )

    if (isNight && isRain) return 'rain-night'
    if (isNight) return 'night'
    if (isRain) return 'rain-night'
    if (hasExplicitMorningOrDay) return 'day'
    if (/\b(sore|senja|afternoon|evening)\b|(?:16|17|18):\d{2}|\b(?:4|5|6)\s*pm\b/.test(s)) {
      return 'afternoon'
    }
    return 'day'
  }
  const activeTimeOfDay: TimeOfDay = inferTimeOfDay()

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden' }}>
      {/* Full-Bleed Uncropped 3D Roblox World (with dynamic Night & Rain Lighting!) */}
      <RobloxDiorama sceneKey={sceneKey} gender={game.profile.gender} timeOfDay={activeTimeOfDay} fullBleed />

      {/* Scene-Matched Deep-Tinted Top + Bottom Gradient (darker & taller on decision step for crisp contrast!) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: getSceneScrimGradient(
            sceneKey,
            !epilogueBeat && vnStep === 'decide' ? 'tall' : 'normal'
          ),
        }}
      />

      {/* Foreground */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {/* Borderless Top HUD over Top Scene-Tinted Gradient */}
        <div style={{ padding: '14px 16px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Row 1 (Consistent 2-group symmetry): [Calendar dd/mm + Stress %] left, [History + M-Banking] right */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
              <span
                className="tabular-nums"
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  color: '#F4F4F5',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                <Calendar size={13} color="#5EEAD4" />
                {`${String(game.day).padStart(2, '0')}/${String(game.month === 1 ? 9 : 10).padStart(2, '0')}`}
              </span>

              <div
                key={hudPopup && hudPopup.stress !== 0 ? `stress-${hudPopup.id}` : 'stress-idle'}
                className={hudPopup && hudPopup.stress !== 0 ? 'hud-flash' : ''}
                style={{
                  position: 'relative',
                  fontSize: 12,
                  fontWeight: 600,
                  color: game.stress >= 65 ? '#FCA5A5' : game.stress >= 35 ? '#FCD34D' : '#6EE7B7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  whiteSpace: 'nowrap',
                }}
              >
                {renderMoodIcon(game.stress, 13)}
                <span className="tabular-nums">{game.stress}%</span>
                {hudPopup && hudPopup.stress !== 0 && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 20,
                      fontSize: 11,
                      fontWeight: 600,
                      color: hudPopup.stress < 0 ? '#6EE7B7' : '#FCD34D',
                      textShadow: '0 1px 4px rgba(0,0,0,0.85)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {t.stress} {hudPopup.stress > 0 ? '+' : ''}
                    {hudPopup.stress}%
                  </span>
                )}
              </div>
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
              <button
                type="button"
                onClick={() => {
                  setShowMBanking(false)
                  setShowHistory(true)
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '2px 0',
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#E4E4E7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <History size={13} color="#5EEAD4" />
                {t.history}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowHistory(false)
                  setShowMBanking(true)
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: '2px 0',
                  fontSize: 12,
                  fontWeight: 500,
                  color: '#E4E4E7',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                <Landmark size={13} color="#5EEAD4" />
                {t.mbanking}
              </button>
            </div>
          </div>

          {/* Row 2: Unbudgeted = Saldo (left) + Utang (right) | Budgeted = 4 compact columns (Makan, Jajan, Darurat, Utang) */}
          {game.unbudgetedMode ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div
                key={hudPopup && hudPopup.balance !== 0 ? `needs-${hudPopup.id}` : 'needs-idle'}
                className={hudPopup && hudPopup.balance !== 0 ? 'hud-flash' : ''}
                style={{ position: 'relative' }}
              >
                <div style={{ fontSize: 10, color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Wallet size={9.5} color="#38BDF8" /> {t.balance}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: game.balance < 150000 ? '#FCA5A5' : '#7DD3FC',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatIDR(game.balance)}
                </div>
                {hudPopup && hudPopup.balance !== 0 && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 34,
                      fontSize: 11,
                      fontWeight: 600,
                      color: hudPopup.balance > 0 ? '#6EE7B7' : '#FCA5A5',
                      textShadow: '0 1px 5px rgba(0,0,0,0.9)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hudPopup.balance > 0 ? '+' : ''}
                    {formatIDR(hudPopup.balance)}
                  </span>
                )}
              </div>

              <div
                key={hudPopup && hudPopup.debt !== 0 ? `debt-${hudPopup.id}` : 'debt-idle'}
                className={hudPopup && hudPopup.debt !== 0 ? 'hud-flash' : ''}
                style={{ position: 'relative', textAlign: 'right' }}
              >
                <div style={{ fontSize: 10, color: game.debt > 0 ? '#FECACA' : '#CBD5E1', display: 'inline-flex', alignItems: 'center', justifyContent: 'flex-end', gap: 3 }}>
                  <AlertTriangle size={9.5} color={game.debt > 0 ? '#FCA5A5' : '#94A3B8'} /> {t.debt}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 12.5,
                    fontWeight: 600,
                    color: game.debt > 0 ? '#FCA5A5' : '#E2E8F0',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatIDR(game.debt)}
                </div>
                {hudPopup && hudPopup.debt !== 0 && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 34,
                      fontSize: 11,
                      fontWeight: 600,
                      color: hudPopup.debt > 0 ? '#FCA5A5' : '#6EE7B7',
                      textShadow: '0 1px 5px rgba(0,0,0,0.9)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hudPopup.debt > 0 ? '+' : ''}
                    {formatIDR(hudPopup.debt)}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                gap: 6,
              }}
            >
              <div
                key={hudPopup && hudPopup.balance !== 0 ? `needs-${hudPopup.id}` : 'needs-idle'}
                className={hudPopup && hudPopup.balance !== 0 ? 'hud-flash' : ''}
                style={{ position: 'relative', minWidth: 0 }}
              >
                <div style={{ fontSize: 9.5, color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                  <Wallet size={9} color="#38BDF8" /> {lang === 'en' ? 'Essentials' : 'Makan'}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: game.needsBalance < 150000 ? '#FCA5A5' : '#7DD3FC',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatIDR(game.needsBalance)}
                </div>
                {hudPopup && hudPopup.balance !== 0 && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 30,
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: hudPopup.balance > 0 ? '#6EE7B7' : '#FCA5A5',
                      textShadow: '0 1px 5px rgba(0,0,0,0.9)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hudPopup.balance > 0 ? '+' : ''}
                    {formatIDR(hudPopup.balance)}
                  </span>
                )}
              </div>

              <div
                className={hudPopup?.wants ? 'hud-flash' : ''}
                key={hudPopup && hudPopup.wants !== 0 ? `wants-${hudPopup.id}` : 'wants-idle'}
                style={{ position: 'relative', minWidth: 0 }}
              >
                <div style={{ fontSize: 9.5, color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                  <Wallet size={9} color="#FB923C" /> {lang === 'en' ? 'Fun' : 'Jajan'}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: game.wantsBalance <= 0 ? '#A1A1AA' : '#FDBA74',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatIDR(game.wantsBalance)}
                </div>
                {!!hudPopup?.wants && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 30,
                      fontSize: 10.5,
                      fontWeight: 600,
                      whiteSpace: 'nowrap',
                      color: hudPopup.wants > 0 ? '#6EE7B7' : '#FCA5A5',
                    }}
                  >
                    {hudPopup.wants > 0 ? '+' : ''}
                    {formatIDR(hudPopup.wants)}
                  </span>
                )}
              </div>

              <div
                key={hudPopup && hudPopup.savings !== 0 ? `sav-${hudPopup.id}` : 'sav-idle'}
                className={hudPopup && hudPopup.savings !== 0 ? 'hud-flash' : ''}
                style={{ position: 'relative', minWidth: 0 }}
              >
                <div style={{ fontSize: 9.5, color: '#CBD5E1', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                  <Shield size={9} color="#34D399" /> {t.savings}
                </div>
                <div className="tabular-nums" style={{ fontSize: 10.5, fontWeight: 600, color: '#6EE7B7', marginTop: 2, whiteSpace: 'nowrap' }}>
                  {formatIDR(game.savings)}
                </div>
                {hudPopup && hudPopup.savings !== 0 && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 30,
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: '#5EEAD4',
                      textShadow: '0 1px 5px rgba(0,0,0,0.9)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hudPopup.savings > 0 ? '+' : ''}
                    {formatIDR(hudPopup.savings)}
                  </span>
                )}
              </div>

              <div
                key={hudPopup && hudPopup.debt !== 0 ? `debt-${hudPopup.id}` : 'debt-idle'}
                className={hudPopup && hudPopup.debt !== 0 ? 'hud-flash' : ''}
                style={{ position: 'relative', minWidth: 0 }}
              >
                <div style={{ fontSize: 9.5, color: game.debt > 0 ? '#FECACA' : '#CBD5E1', display: 'flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
                  <AlertTriangle size={9} color={game.debt > 0 ? '#FCA5A5' : '#94A3B8'} /> {t.debt}
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    color: game.debt > 0 ? '#FCA5A5' : '#E2E8F0',
                    marginTop: 2,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatIDR(game.debt)}
                </div>
                {hudPopup && hudPopup.debt !== 0 && (
                  <span
                    key={hudPopup.id}
                    className="float-delta tabular-nums"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 30,
                      fontSize: 10.5,
                      fontWeight: 600,
                      color: hudPopup.debt > 0 ? '#FCA5A5' : '#6EE7B7',
                      textShadow: '0 1px 5px rgba(0,0,0,0.9)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {hudPopup.debt > 0 ? '+' : ''}
                    {formatIDR(hudPopup.debt)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Borderless Visual Novel Overlay (dialogue floats cleanly on gradient; only options are cards!) */}
        <div style={{ padding: '0 16px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {!epilogueBeat && (vnStep === 'day_card' || vnStep === 'scene_bridge') ? null : epilogueBeat || vnStep === 'interlude' || vnStep === 'read' ? (
            <button
              key={epilogueBeat ? `epilogue-${epilogueBeat.speaker}` : `${ev.id}-${vnStep}-${activeDotIdx}`}
              type="button"
              onClick={handleDialogueTap}
              className="animate-in"
              style={{
                background: 'transparent',
                border: 'none',
                textAlign: 'left',
                padding: '10px 2px 4px',
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
                cursor: canAdvance ? 'pointer' : 'default',
                minHeight: 96,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#5EEAD4' }}>
                  {epilogueBeat
                    ? epilogueBeat.speaker
                    : vnStep === 'interlude' && currentInterludeBeat
                      ? currentInterludeBeat.speaker
                      : currentScenarioBeat?.speaker ?? 'Story'}
                </div>

                {activeTotalDots > 1 && (
                  <div style={{ display: 'flex', gap: 4 }}>
                    {Array.from({ length: activeTotalDots }).map((_, i) => (
                      <span
                        key={i}
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: 1,
                          background: i <= activeDotIdx ? '#F4F4F5' : 'rgba(255,255,255,0.25)',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: 14,
                  lineHeight: 1.58,
                  color: '#F4F4F5',
                  whiteSpace: 'pre-line',
                }}
              >
                {shown}
                {!done && (
                  <span style={{ display: 'inline-block', width: 6, marginLeft: 2, color: '#5EEAD4' }}>▍</span>
                )}
                {canAdvance && (
                  <span style={{ display: 'inline-block', marginLeft: 6, color: '#5EEAD4', opacity: 0.85 }}>▸</span>
                )}
              </p>
            </button>
          ) : (
            /* DECISION SCENE — BORDERLESS PROMPT SUMMARY ON GRADIENT + CRISP CHOICE CARDS */
            <div key={`${ev.id}-decide`} className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                style={{
                  padding: '2px 2px 4px',
                  fontSize: 13.5,
                  fontWeight: 500,
                  color: '#F4F4F5',
                  lineHeight: 1.45,
                }}
              >
                {ev.promptSummary}
              </div>

              {ev.choices.map((choice: ScenarioChoice) => {
                const e = choice.effect
                const repayment = Math.min(game.debt, e.repayDebt ?? 0)
                const isDisguisedScam =
                  choice.id.startsWith('scam-') || choice.id === 'acq-fup-share'
                const financialTag = choice.id === 'drain-transfer' ? (lang==='en'?'Transfer':'Pindah pos')
                  : game.unbudgetedMode && e.savingsDelta
                  ? formatPrimaryFinancialTag({balanceDelta: (e.balanceDelta ?? 0) + e.savingsDelta - repayment}, lang, isDisguisedScam)
                  : e.savingsDelta && e.savingsDelta > 0 && repayment && !e.balanceDelta
                    ? formatPrimaryFinancialTag({debtDelta: -repayment}, lang, isDisguisedScam)
                    : formatPrimaryFinancialTag(e, lang, isDisguisedScam)

                const {plans,cost,reserveCost} = paymentOptions(game, choice)
                const isDisabled = !plans.length
                const lockReason = choice.disabledReason ?? (reserveCost
                  ? t.lackSavings(formatIDR(reserveCost))
                  : t.lackBalance(formatIDR(Math.max(cost,choice.requiresBalance??0))))

                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={isDisabled || !choicesReady}
                    onClick={() => !isDisabled && choicesReady && handleChoiceClick(choice)}
                    className="glass-btn"
                    style={{
                      textAlign: 'left',
                      padding: '11px 12px',
                      opacity: isDisabled ? 0.44 : !choicesReady ? 0.62 : 1,
                      cursor: isDisabled ? 'not-allowed' : !choicesReady ? 'wait' : 'pointer',
                      transition: 'opacity 0.25s ease, background 0.15s ease, border-color 0.15s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 10,
                        width: '100%',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13,
                          fontWeight: 600,
                          color: '#FFFFFF',
                          lineHeight: 1.32,
                        }}
                      >
                        {cleanChoiceLabel(choice.label)}
                      </span>
                      <span
                        className="tabular-nums"
                        style={{
                          fontSize: 11.5,
                          fontWeight: 600,
                          color: '#D4D4D8',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          paddingTop: 1,
                        }}
                      >
                        {financialTag}
                      </span>
                    </div>

                    {choice.sublabel && (
                      <span
                        style={{
                          fontSize: 11.5,
                          fontStyle: 'normal',
                          fontWeight: 400,
                          color: '#A1A1AA',
                          lineHeight: 1.35,
                          whiteSpace: 'normal',
                          overflowWrap: 'anywhere',
                          display: 'block',
                          width: '100%',
                        }}
                      >
                        {choice.sublabel}
                      </span>
                    )}

                    {isDisabled && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 500,
                          color: '#FCA5A5',
                          marginTop: 1,
                        }}
                      >
                        <Lock size={10} />
                        {lockReason}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Cinematic Day Transition Slide + Staggered Entrance Animation + Strict 0.5s Anti-Skip Lock */}
      {!epilogueBeat && vnStep === 'day_card' && (
        <button
          key={`day-slide-${ev.id}`}
          type="button"
          onClick={handleDayCardContinue}
          className="animate-in"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 15,
            border: 'none',
            background: 'rgba(8, 12, 16, 0.88)',
            backdropFilter: 'blur(18px)',
            WebkitBackdropFilter: 'blur(18px)',
            padding: '28px 26px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            gap: 10,
            textAlign: 'left',
            cursor: dayCardReady ? 'pointer' : 'default',
          }}
        >
          <div
            className="day-slide-item"
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              color: '#5EEAD4',
              letterSpacing: '0.02em',
              animationDelay: '0.04s',
            }}
          >
            {dayBackstory.subtitle}
          </div>
          <div
            className="day-slide-item"
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: '#FFFFFF',
              letterSpacing: '-0.025em',
              lineHeight: 1.15,
              animationDelay: '0.14s',
            }}
          >
            {formattedFullDate}
          </div>
          <p
            className="day-slide-item"
            style={{
              margin: '6px 0 0',
              fontSize: 13.5,
              lineHeight: 1.6,
              color: '#D4D4D8',
              maxWidth: 320,
              animationDelay: '0.26s',
            }}
          >
            {dayBackstory.text}
            {dayCardReady && (
              <span style={{ display: 'inline-block', marginLeft: 7, color: '#5EEAD4', opacity: 0.9 }}>▸</span>
            )}
          </p>

          {/* Realistic Between-Days Spending / Month-2 Allowance Breakdown */}
          {betweenTurnSummary && (betweenTurnSummary.total > 0 || (betweenTurnSummary.month2Inflow ?? 0) > 0) && (
            <div
              className="day-slide-item"
              style={{
                marginTop: 12,
                paddingTop: 11,
                borderTop: '1px solid rgba(255,255,255,0.12)',
                width: '100%',
                maxWidth: 320,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                animationDelay: '0.34s',
              }}
            >
              {betweenTurnSummary.month2Inflow && betweenTurnSummary.month2Inflow > 0 ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                  <span style={{ color: '#A1A1AA' }}>
                    {lang === 'en' ? 'Month 2 Allowance Received' : 'Kiriman Bulan 2 Masuk'}
                  </span>
                  <span className="tabular-nums" style={{ color: '#6EE7B7' }}>
                    +{formatIDR(betweenTurnSummary.month2Inflow)}
                  </span>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                    <span style={{ color: '#E4E4E7' }}>
                      {lang === 'en' ? 'Spent since last scene' : 'Pengeluaran selama jeda hari'}
                    </span>
                    <span className="tabular-nums" style={{ color: '#FCA5A5' }}>
                      -{formatIDR(betweenTurnSummary.total)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: '#A1A1AA' }}>
                    {betweenTurnSummary.food > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{lang === 'en' ? 'Daily meals' : 'Makan harian'}</span>
                        <span className="tabular-nums">-{formatIDR(betweenTurnSummary.food)}</span>
                      </div>
                    )}
                    {betweenTurnSummary.transport > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{lang === 'en' ? 'Commute & transport' : 'Transport & ongkos'}</span>
                        <span className="tabular-nums">-{formatIDR(betweenTurnSummary.transport)}</span>
                      </div>
                    )}
                    {betweenTurnSummary.other > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span>{lang === 'en' ? 'Other daily needs' : 'Kebutuhan lainnya'}</span>
                        <span className="tabular-nums">-{formatIDR(betweenTurnSummary.other)}</span>
                      </div>
                    )}
                    {betweenTurnSummary.habitsAndSubs > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', color: '#FDBA74' }}>
                        <span>{lang === 'en' ? 'Recurring habits & subs' : 'Kebiasaan & langganan rutin'}</span>
                        <span className="tabular-nums">-{formatIDR(betweenTurnSummary.habitsAndSubs)}</span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </button>
      )}

      {/* Cinematic Scene Bridge Slide separating Interlude -> Main Scenario across ALL interludes */}
      {!epilogueBeat && vnStep === 'scene_bridge' && interlude && (() => {
        const bridge = getInterludeToScenarioBridge(interlude, beats[0]?.speaker, lang)
        return (
          <button
            key={`scene-bridge-${ev.id}`}
            type="button"
            onClick={handleSceneBridgeContinue}
            className="animate-in"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 15,
              border: 'none',
              background: 'rgba(8, 12, 16, 0.86)',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
              padding: '28px 26px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              justifyContent: 'center',
              gap: 10,
              textAlign: 'left',
              cursor: bridgeReady ? 'pointer' : 'default',
            }}
          >
            <div
              className="day-slide-item"
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                color: '#5EEAD4',
                letterSpacing: '0.02em',
                animationDelay: '0.04s',
              }}
            >
              {bridge.eyebrow}
            </div>
            <div
              className="day-slide-item"
              style={{
                fontSize: 22,
                fontWeight: 700,
                color: '#FFFFFF',
                letterSpacing: '-0.02em',
                lineHeight: 1.25,
                animationDelay: '0.14s',
              }}
            >
              {bridge.heading}
            </div>
            <p
              className="day-slide-item"
              style={{
                margin: '4px 0 0',
                fontSize: 13.5,
                lineHeight: 1.6,
                color: '#D4D4D8',
                maxWidth: 320,
                animationDelay: '0.26s',
              }}
            >
              {bridge.text}
              {bridgeReady && (
                <span style={{ display: 'inline-block', marginLeft: 7, color: '#5EEAD4', opacity: 0.9 }}>▸</span>
              )}
            </p>
          </button>
        )
      })()}

      {pendingFunding && (
        <FundingDialog game={game} choice={pendingFunding} onCancel={()=>setPendingFunding(null)}
          onSelect={route=>{
            setPendingFunding(null)
            handleChoiceClick(pendingFunding, route)
          }}/>
      )}

      {/* Interactive Insider Pinjol Permission & Judol Honeymoon Trap Modal */}
      {pendingInsiderChoice && (
        <InsiderTrapModal
          choice={pendingInsiderChoice}
          lang={lang}
          onCancel={() => setPendingInsiderChoice(null)}
          onConfirm={(extraFlags) => {
            const mergedChoice: ScenarioChoice = extraFlags
              ? {
                  ...pendingInsiderChoice,
                  effect: {
                    ...pendingInsiderChoice.effect,
                    setFlags: { ...pendingInsiderChoice.effect.setFlags, ...extraFlags },
                  },
                }
              : pendingInsiderChoice
            setPendingInsiderChoice(null)
            chooseOption(mergedChoice, insiderRoute)
          }}
        />
      )}

      {/* Minimalist M-Banking Statement & Account Modal */}
      {showMBanking && <MBankingModal game={game} onClose={() => setShowMBanking(false)} />}

      {/* Complete Chronological Read-Only History Modal — headers outside boxes, every dialogue line in its own box! */}
      {showHistory && (
        <div
          className="animate-in"
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 20,
            background: 'rgba(10, 10, 13, 0.92)',
            backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '13px 14px',
              borderBottom: '1px solid rgba(255,255,255,0.12)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 14, fontWeight: 600, color: '#FFFFFF' }}>
              <History size={15} color="#5EEAD4" />
              {t.historyTitle}
            </div>
            <button
              type="button"
              onClick={() => setShowHistory(false)}
              className="glass-btn"
              style={{ width: 30, height: 30, display: 'grid', placeItems: 'center' }}
            >
              <X size={15} />
            </button>
          </div>

          <div
            ref={historyScrollRef}
            className="phone-scroll"
            style={{ padding: '14px 14px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}
          >
            {/* All past turns in full chronological order (grouped cleanly by calendar day so same-day branches never shift interludes!) */}
            {(() => {
              const seenDays = new Set<string>()
              let uniqueDayIdx = 0
              return chronologicalPastTurns.map((entry) => {
                const dayKey = `${entry.month}-${entry.day}`
                const isSameDayContinuation = seenDays.has(dayKey)
                const thisDayIdx = isSameDayContinuation ? uniqueDayIdx - 1 : uniqueDayIdx
                if (!isSameDayContinuation) {
                  seenDays.add(dayKey)
                  uniqueDayIdx += 1
                }
                const pastInterlude = isSameDayContinuation ? null : getStoryInterludeForTurn(game, thisDayIdx)
                const entryDateLabel = formatSimDate(entry.month, entry.day, lang, false)

                return (
                  <div key={entry.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {pastInterlude && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#A1A1AA', paddingLeft: 2 }}>
                          {lang === 'en' ? 'Daily Moment' : 'Kilas Keseharian'} · {pastInterlude.title}
                        </div>
                        {pastInterlude.beats.map((b, i) => (
                          <div
                            key={i}
                            style={{
                              padding: '9px 11px',
                              borderRadius: 2,
                              background: 'rgba(255,255,255,0.035)',
                              border: '1px solid rgba(255,255,255,0.09)',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 3,
                            }}
                          >
                            <div style={{ fontSize: 11, fontWeight: 600, color: '#D4D4D8' }}>{b.speaker}</div>
                            <div style={{ fontSize: 12, lineHeight: 1.45, color: '#A1A1AA' }}>{b.text}</div>
                          </div>
                        ))}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            margin: '6px 0 2px',
                          }}
                        >
                          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.12)' }} />
                          <span style={{ fontSize: 10, fontWeight: 500, color: '#71717A', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                            {lang === 'en' ? 'Next Scene' : 'Adegan Berikutnya'}
                          </span>
                          <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.12)' }} />
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#A1A1AA', paddingLeft: 2 }}>
                        {isSameDayContinuation
                          ? `${entryDateLabel} · ${lang === 'en' ? 'Same-Day Follow-up' : 'Lanjutan Hari yang Sama'}`
                          : entryDateLabel}
                      </div>

                      {entry.storyBeats?.map((b, i) => (
                        <div
                          key={i}
                          style={{
                            padding: '9px 11px',
                            borderRadius: 2,
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.1)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#D4D4D8' }}>{b.speaker}</div>
                          <div style={{ fontSize: 12, lineHeight: 1.45, color: '#A1A1AA' }}>{b.text}</div>
                        </div>
                      ))}

                      <div
                        style={{
                          padding: '9px 11px',
                          borderRadius: 2,
                          background: 'rgba(15, 118, 110, 0.22)',
                          border: '1px solid rgba(94, 234, 212, 0.28)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 3,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#5EEAD4' }}>
                            {lang === 'en' ? 'Your Choice' : 'Pilihanmu'}
                          </div>
                          {(() => {
                            const balD = (entry.choiceBalanceDelta ?? 0) + (entry.funding ? Math.min(0, entry.choiceSavingsDelta ?? 0) : 0)
                            const savD = entry.choiceSavingsDelta ?? 0
                            const debtD = entry.choiceDebtDelta ?? 0
                            let deltaLabel = 'Rp0'
                            let deltaColor = '#A1A1AA'
                            if (savD && savD === -(entry.choiceBalanceDelta??0)) {
                              deltaLabel = (lang==='en'?'Transfer ':'Pindah pos ')+formatIDR(Math.abs(savD))
                            } else if (balD !== 0) {
                              deltaLabel = `${balD > 0 ? '+' : ''}${formatIDR(balD)}`
                              deltaColor = balD > 0 ? '#6EE7B7' : '#FCA5A5'
                            } else if (savD !== 0) {
                              deltaLabel = `${t.savings} ${savD > 0 ? '+' : ''}${formatIDR(savD)}`
                              deltaColor = savD > 0 ? '#6EE7B7' : '#FCD34D'
                            } else if (debtD !== 0) {
                              deltaLabel = `${t.debt} ${debtD > 0 ? '+' : ''}${formatIDR(debtD)}`
                              deltaColor = debtD > 0 ? '#FCA5A5' : '#6EE7B7'
                            }
                            return (
                              <span
                                className="tabular-nums"
                                style={{
                                  fontSize: 11,
                                  fontWeight: 600,
                                  color: deltaColor,
                                }}
                              >
                                {deltaLabel}
                              </span>
                            )
                          })()}
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: '#FFFFFF' }}>{entry.choiceLabel}</div>
                        {entry.funding && (entry.funding.emergency > 0 || (entry.funding.needs > 0 && entry.funding.wants > 0) ||
                          (entry.fundingPurpose==='wants' && entry.funding.needs>0) ||
                          (entry.fundingPurpose==='needs' && entry.funding.wants>0)) && (
                          <div style={{fontSize:11.5,lineHeight:1.5,color:'#CBD5E1'}}>
                            {[entry.funding.needs && (lang==='en'?'Essentials ':'Makan ')+formatIDR(entry.funding.needs),
                              entry.funding.wants && (lang==='en'?'Fun ':'Jajan ')+formatIDR(entry.funding.wants),
                              entry.funding.emergency && t.savings+' '+formatIDR(entry.funding.emergency)].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </div>

                      {entry.outcomeSpeaker && (
                        <div
                          style={{
                            padding: '9px 11px',
                            borderRadius: 2,
                            background: 'rgba(255,255,255,0.05)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 3,
                          }}
                        >
                          <div style={{ fontSize: 11, fontWeight: 600, color: '#5EEAD4' }}>{entry.outcomeSpeaker}</div>
                          <div style={{ fontSize: 12, lineHeight: 1.45, color: '#D4D4D8' }}>{entry.outcomeText}</div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })
            })()}

            {/* Current Scene Interlude (hidden during epilogueBeat because the completed turn is ALREADY in chronologicalPastTurns!) */}
            {!epilogueBeat && interlude && vnStep !== 'day_card' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#A1A1AA', paddingLeft: 2 }}>
                  {lang === 'en' ? 'Daily Moment' : 'Kilas Keseharian'} · {interlude.title}
                </div>
                {interlude.beats
                  .slice(0, vnStep === 'interlude' ? interludeIdx + 1 : interlude.beats.length)
                  .map((b, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 2,
                        background: 'rgba(255, 255, 255, 0.04)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#E4E4E7' }}>{b.speaker}</div>
                      <div style={{ fontSize: 12, lineHeight: 1.45, color: '#A1A1AA' }}>{b.text}</div>
                    </div>
                  ))}
                {(vnStep === 'read' || vnStep === 'decide') && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      margin: '6px 0 2px',
                    }}
                  >
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.14)' }} />
                    <span style={{ fontSize: 10, fontWeight: 500, color: '#71717A', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                      {lang === 'en' ? 'Next Scene' : 'Adegan Berikutnya'}
                    </span>
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.14)' }} />
                  </div>
                )}
              </div>
            )}

            {/* Current Ongoing Scenario (hidden during epilogueBeat to prevent duplicate history entries, and never spoiling upcoming beats!) */}
            {!epilogueBeat && (vnStep === 'read' || vnStep === 'decide') && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#5EEAD4', paddingLeft: 2 }}>
                  {ev.isSameDayBranch
                    ? `${formattedFullDate} · ${lang === 'en' ? 'Same-Day Follow-up' : 'Lanjutan Hari yang Sama'}`
                    : `${formattedFullDate} · ${t.ongoing}`}
                </div>
                {beats
                  .slice(0, vnStep === 'read' ? beatIdx + 1 : beats.length)
                  .map((b, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 2,
                        background: 'rgba(255, 255, 255, 0.07)',
                        border: '1px solid rgba(255, 255, 255, 0.16)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                      }}
                    >
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#FFFFFF' }}>{b.speaker}</div>
                      <div style={{ fontSize: 12, lineHeight: 1.45, color: '#E4E4E7' }}>{b.text}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
