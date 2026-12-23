import { useEffect, useRef } from 'react'
import type { GameState, ScenarioChoice } from '../../engine/types'
import { paymentOptions, type PaymentRoute } from '../../engine/payment'
import { formatIDR } from '../../engine/gameEngine'

export default function FundingDialog({game,choice,onCancel,onSelect}:{
  game: GameState
  choice: ScenarioChoice
  onCancel: ()=>void
  onSelect: (route:PaymentRoute)=>void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const el = dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  const en = game.language === 'en'
  const {plans, cost, short, crisis, primary} = paymentOptions(game,choice)
  const names = en ? { needs:'Essentials', wants:'Fun', emergency:'Emergency fund' }
    : {needs:'Makan & Kuliah', wants:'Jajan', emergency:'Dana Darurat'}
  const amounts = { needs:game.needsBalance, wants:game.wantsBalance, emergency:game.savings }
  const origin = primary === 'wants' ? 'wants' : 'needs'
  const keys = ['needs','wants','emergency'] as const
  return (
    <dialog ref={dialog} className="funding" aria-labelledby="funding-heading"
      onCancel={onCancel} style={{margin:'auto',background:'#111720',color:'#F8FAFC',width:'min(354px, 94vw)',padding:18,
        maxHeight:'90dvh',overflowY:'auto',borderRadius:3,border:'1px solid #36404F',fontFamily:'inherit'}}>
      <style>{'.funding::backdrop{background:rgba(0,0,0,.72)} .funding button{font:inherit;color:inherit;cursor:pointer;width:100%} .funding button:focus-visible{outline:2px solid #94A3B8}'}</style>
      <div style={{display:'flex',gap:8,justifyContent:'space-between',alignItems:'baseline',fontSize:12,color:'#CBD5E1'}}>
        <span>{choice.label}</span><strong style={{whiteSpace:'nowrap'}}>{formatIDR(cost)}</strong>
      </div>
      <h2 id="funding-heading" style={{fontSize:17,fontWeight:600,lineHeight:1.4,margin:'14px 0 6px'}}>
        {crisis ? (en?'How do you want to pay?':'Bayar dari pos mana?')
          : en ? names[origin]+' is short by '+formatIDR(short) : 'Pos '+names[origin]+' kurang '+formatIDR(short)}
      </h2>
      <div style={{fontSize:12.5,lineHeight:1.5,color:'#C4CFDC',marginBottom:14}}>
        {crisis ? (en?'Check what you’ll have left before confirming.':'Cek sisa tiap pos sebelum membayar.')
          : (en?'Choose how to cover the difference.':'Pilih sumber untuk menutup kekurangannya.')}
      </div>
      {plans.map(p=>{
        const sources = keys.filter(k=>p[k]>0)
        const backup = sources.filter(k=>crisis || k!==origin)
        const first = p.route==='fun' ? 'wants' : p.route==='reserve' ? 'emergency' : 'needs'
        backup.sort((a,b)=>Number(b===first)-Number(a===first))
        return <button key={p.route} type="button" className="glass-btn" onClick={()=>onSelect(p.route)}
          style={{display:'block',padding:12,marginBottom:9,textAlign:'left',background:'#1B2430',border:'1px solid #414B58',borderRadius:3}}>
          <div style={{fontSize:13,fontWeight:600,marginBottom:6}}>
            {en ? (crisis?'Pay from ':'Cover from ') : (crisis?'Bayar dari ':'Ambil dari ')}
            {backup.map(k=>names[k]).join(' + ')}
          </div>
          {sources.map(k=><div key={k} style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:5,marginTop:6,fontSize:11.5,color:'#CBD5E1'}}>
            <span>{names[k]}<br/>{en?'Left ':'Sisa '}{formatIDR(amounts[k]-p[k])}</span>
            <span className="tabular-nums" style={{color:'#F8FAFC'}}>-{formatIDR(p[k])}</span>
          </div>)}
        </button>
      })}
      <button type="button" autoFocus onClick={onCancel}
        style={{display:'block',border:0,background:'transparent',padding:'12px 0 6px',fontSize:13}}>
        {en?'Back to choices':'Kembali ke pilihan'}
      </button>
    </dialog>
  )
}
