'use client';
import { useState, useTransition, useMemo } from 'react';

type Expense = { id:number; date:string; vendor:string; amount:number; category:string; scope:string; hst_amount:number|null; flagged:number; notes?:string };
const CAD = (n:number) => new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:2}).format(n);
const glass = { background:'rgba(255,255,255,0.04)', backdropFilter:'blur(20px)', border:'0.5px solid rgba(255,255,255,0.08)', borderRadius:18 } as const;

/* ── Inline Scope Toggle ─────────────────────────────────────── */
function ScopeToggle({ id, scope, onChange }: { id:number; scope:string; onChange:(id:number,scope:string)=>void }) {
  const biz = scope === 'business';
  return (
    <div style={{ display:'flex', borderRadius:8, overflow:'hidden', border:'0.5px solid rgba(255,255,255,0.1)' }}>
      {['business','personal'].map(s => (
        <button key={s} onClick={()=>onChange(id,s)} style={{
          padding:'3px 9px', fontSize:11, fontWeight:600, cursor:'pointer', border:'none', transition:'all 0.15s',
          background: scope===s ? (s==='business'?'rgba(0,122,255,0.25)':'rgba(191,90,242,0.25)') : 'transparent',
          color: scope===s ? (s==='business'?'#5AC8FA':'#BF5AF2') : 'rgba(255,255,255,0.3)',
        }}>{s==='business'?'Biz':'Personal'}</button>
      ))}
    </div>
  );
}

/* ── HST Toggle ──────────────────────────────────────────────── */
function HSTToggle({ id, hstAmount, amount, onChange }: { id:number; hstAmount:number|null; amount:number; onChange:(id:number,on:boolean)=>void }) {
  const on = !!hstAmount && hstAmount > 0;
  return (
    <label style={{ display:'flex', alignItems:'center', gap:6, cursor:'pointer' }}>
      <div onClick={()=>onChange(id,!on)} style={{
        width:34, height:20, borderRadius:99, position:'relative', transition:'background 0.2s',
        background: on ? '#007AFF' : 'rgba(255,255,255,0.12)',
        border: `0.5px solid ${on ? 'rgba(0,122,255,0.4)' : 'rgba(255,255,255,0.1)'}`,
      }}>
        <div style={{
          position:'absolute', top:2, left: on ? 16 : 2, width:16, height:16, borderRadius:'50%',
          background:'#fff', boxShadow:'0 1px 4px rgba(0,0,0,0.4)', transition:'left 0.2s cubic-bezier(0.34,1.56,0.64,1)',
        }}/>
      </div>
      {on && <span style={{ fontSize:11, color:'#30D158', fontWeight:600 }}>{CAD(hstAmount!)}</span>}
    </label>
  );
}

/* ── Add Expense Modal ───────────────────────────────────────── */
function AddModal({ categories, onSave, onClose }: { categories:string[]; onSave:(e:Expense)=>void; onClose:()=>void }) {
  const [form, setForm] = useState({ date:new Date().toISOString().split('T')[0], vendor:'', amount:'', category:'Fuel', scope:'business', hst_included:false, notes:'' });
  const [saving, setSaving] = useState(false);
  const set = (k:string, v:unknown) => setForm(f => ({...f,[k]:v}));

  async function save() {
    if (!form.vendor || !form.amount) return;
    setSaving(true);
    const res = await fetch('/api/expenses',{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({...form, amount:parseFloat(form.amount)}) });
    const { data } = await res.json();
    onSave(data); setSaving(false); onClose();
  }

  const field = { background:'rgba(255,255,255,0.06)', border:'0.5px solid rgba(255,255,255,0.12)', borderRadius:10, padding:'9px 12px', color:'#fff', fontSize:13.5, width:'100%', outline:'none' } as const;

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(8px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:100 }} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{ ...glass, padding:28, width:440, display:'flex', flexDirection:'column', gap:16, boxShadow:'0 40px 80px rgba(0,0,0,0.6)' }}>
        <h2 style={{ fontSize:18, fontWeight:700, letterSpacing:'-0.02em', margin:0 }}>Add Expense</h2>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div><label style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', display:'block', marginBottom:5 }}>Date</label><input type="date" value={form.date} onChange={e=>set('date',e.target.value)} style={field}/></div>
          <div><label style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', display:'block', marginBottom:5 }}>Amount (CAD)</label><input type="number" step="0.01" placeholder="0.00" value={form.amount} onChange={e=>set('amount',e.target.value)} style={field}/></div>
        </div>
        <div><label style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', display:'block', marginBottom:5 }}>Vendor / Payee</label><input placeholder="e.g. Petro-Canada" value={form.vendor} onChange={e=>set('vendor',e.target.value)} style={field}/></div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
          <div><label style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', display:'block', marginBottom:5 }}>Category</label>
            <select value={form.category} onChange={e=>set('category',e.target.value)} style={{...field}}>
              {(['Fuel','Meals & Entertainment','Vehicle Maintenance','Insurance','Phone & Internet','Office Supplies','Professional Fees','Permits & Licenses','Freight & Courier','Other',...categories].filter((v,i,a)=>a.indexOf(v)===i).map(c=><option key={c} value={c}>{c}</option>))}
            </select>
          </div>
          <div><label style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', display:'block', marginBottom:5 }}>Scope</label>
            <select value={form.scope} onChange={e=>set('scope',e.target.value)} style={{...field}}>
              <option value="business">Business</option><option value="personal">Personal</option>
            </select>
          </div>
        </div>
        <label style={{ display:'flex', alignItems:'center', gap:10, cursor:'pointer', padding:'10px 12px', borderRadius:10, background:'rgba(255,255,255,0.04)', border:'0.5px solid rgba(255,255,255,0.08)' }}>
          <div onClick={()=>set('hst_included',!form.hst_included)} style={{ width:34, height:20, borderRadius:99, position:'relative', transition:'background 0.2s', background:form.hst_included?'#007AFF':'rgba(255,255,255,0.12)', border:`0.5px solid ${form.hst_included?'rgba(0,122,255,0.4)':'rgba(255,255,255,0.1)'}` }}>
            <div style={{ position:'absolute', top:2, left:form.hst_included?16:2, width:16, height:16, borderRadius:'50%', background:'#fff', boxShadow:'0 1px 4px rgba(0,0,0,0.4)', transition:'left 0.2s cubic-bezier(0.34,1.56,0.64,1)' }}/>
          </div>
          <div>
            <div style={{ fontSize:13, fontWeight:600 }}>HST Included (13%)</div>
            <div style={{ fontSize:11, color:'rgba(255,255,255,0.4)' }}>{form.hst_included && form.amount ? `ITC: ${CAD(parseFloat(form.amount||'0')*(13/113))}` : 'Toggle if HST was charged'}</div>
          </div>
        </label>
        <div><label style={{ fontSize:11, color:'rgba(255,255,255,0.4)', fontWeight:600, letterSpacing:'0.05em', textTransform:'uppercase', display:'block', marginBottom:5 }}>Notes (optional)</label><input placeholder="Any notes..." value={form.notes} onChange={e=>set('notes',e.target.value)} style={field}/></div>
        <div style={{ display:'flex', gap:10, justifyContent:'flex-end', marginTop:4 }}>
          <button onClick={onClose} style={{ padding:'9px 18px', borderRadius:10, background:'rgba(255,255,255,0.07)', border:'0.5px solid rgba(255,255,255,0.1)', color:'rgba(255,255,255,0.7)', fontSize:13, fontWeight:600, cursor:'pointer' }}>Cancel</button>
          <button onClick={save} disabled={saving||!form.vendor||!form.amount} style={{ padding:'9px 22px', borderRadius:10, background:'#007AFF', border:'none', color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer', opacity:(!form.vendor||!form.amount)?0.5:1, boxShadow:'0 0 20px rgba(0,122,255,0.35)' }}>{saving?'Saving…':'Save Expense'}</button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Expenses Client ────────────────────────────────────── */
export default function ExpensesClient({ initialExpenses, categories }: { initialExpenses:Expense[]; categories:string[] }) {
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [filterScope, setFilterScope] = useState<'all'|'business'|'personal'>('all');
  const [filterHST, setFilterHST] = useState(false);
  const [filterFlagged, setFilterFlagged] = useState(false);
  const [, startTransition] = useTransition();

  const filtered = useMemo(() => expenses.filter(e => {
    if (filterScope !== 'all' && e.scope !== filterScope) return false;
    if (filterHST && !(e.hst_amount && e.hst_amount > 0)) return false;
    if (filterFlagged && !e.flagged) return false;
    if (search && !e.vendor?.toLowerCase().includes(search.toLowerCase()) && !e.category?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }), [expenses, filterScope, filterHST, filterFlagged, search]);

  const totals = useMemo(() => ({
    total: filtered.reduce((s,e)=>s+e.amount,0),
    biz: filtered.filter(e=>e.scope==='business').reduce((s,e)=>s+e.amount,0),
    hst: filtered.reduce((s,e)=>s+(e.hst_amount||0),0),
  }), [filtered]);

  async function updateScope(id:number, scope:string) {
    setExpenses(prev=>prev.map(e=>e.id===id?{...e,scope}:e));
    startTransition(async()=>{ await fetch(`/api/expenses/${id}`,{ method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({scope}) }); });
  }

  async function updateHST(id:number, on:boolean) {
    startTransition(async()=>{
      const res = await fetch(`/api/expenses/${id}`,{ method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({hst_included:on}) });
      const { data } = await res.json();
      setExpenses(prev=>prev.map(e=>e.id===id?{...e,...data}:e));
    });
  }

  async function updateCategory(id:number, category:string) {
    setExpenses(prev=>prev.map(e=>e.id===id?{...e,category}:e));
    startTransition(async()=>{ await fetch(`/api/expenses/${id}`,{ method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({category}) }); });
  }

  async function toggleFlag(id:number, flagged:number) {
    const newFlag = flagged ? 0 : 1;
    setExpenses(prev=>prev.map(e=>e.id===id?{...e,flagged:newFlag}:e));
    await fetch(`/api/expenses/${id}`,{ method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({flagged:newFlag}) });
  }

  async function deleteExpense(id:number) {
    if (!confirm('Delete this expense?')) return;
    await fetch(`/api/expenses/${id}`,{ method:'DELETE' });
    setExpenses(prev=>prev.filter(e=>e.id!==id));
  }

  const pillBtn = (active:boolean, color='#007AFF') => ({
    padding:'5px 14px', borderRadius:99, fontSize:12, fontWeight:600, cursor:'pointer', border:`0.5px solid ${active?color:'rgba(255,255,255,0.1)'}`,
    background: active?`rgba(${color==='#007AFF'?'0,122,255':color==='#BF5AF2'?'191,90,242':'48,209,88'},0.18)`:'rgba(255,255,255,0.05)',
    color: active?color:'rgba(255,255,255,0.45)', transition:'all 0.15s',
  } as const);

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:22 }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:700, letterSpacing:'-0.03em', margin:0 }}>Expenses</h1>
          <p style={{ fontSize:13, color:'rgba(255,255,255,0.4)', marginTop:3 }}>{filtered.length} entries · {CAD(totals.total)} total</p>
        </div>
        <button onClick={()=>setShowAdd(true)} style={{ padding:'9px 20px', borderRadius:12, background:'#007AFF', border:'none', color:'#fff', fontSize:13.5, fontWeight:600, cursor:'pointer', boxShadow:'0 0 24px rgba(0,122,255,0.35)', display:'flex', alignItems:'center', gap:6 }}>
          + Add Expense
        </button>
      </div>

      {/* Summary chips */}
      <div style={{ display:'flex', gap:10 }}>
        {[
          { label:`Business: ${CAD(totals.biz)}`, color:'#5AC8FA' },
          { label:`Personal: ${CAD(totals.total-totals.biz)}`, color:'#BF5AF2' },
          { label:`HST ITC: ${CAD(totals.hst)}`, color:'#30D158' },
        ].map(chip=>(
          <div key={chip.label} style={{ padding:'6px 14px', borderRadius:99, background:'rgba(255,255,255,0.05)', border:'0.5px solid rgba(255,255,255,0.09)', fontSize:12, fontWeight:600, color:chip.color }}>
            {chip.label}
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:10, alignItems:'center', flexWrap:'wrap' }}>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search vendor or category…"
          style={{ flex:1, minWidth:200, background:'rgba(255,255,255,0.06)', border:'0.5px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'9px 14px', color:'#fff', fontSize:13, outline:'none' }}/>
        <button onClick={()=>setFilterScope('all')} style={pillBtn(filterScope==='all')}>All</button>
        <button onClick={()=>setFilterScope('business')} style={pillBtn(filterScope==='business','#5AC8FA')}>Business</button>
        <button onClick={()=>setFilterScope('personal')} style={pillBtn(filterScope==='personal','#BF5AF2')}>Personal</button>
        <button onClick={()=>setFilterHST(!filterHST)} style={pillBtn(filterHST,'#30D158')}>HST only</button>
        <button onClick={()=>setFilterFlagged(!filterFlagged)} style={pillBtn(filterFlagged,'#FF9F0A')}>⚠ Flagged</button>
      </div>

      {/* Table */}
      <div style={{ ...glass, overflow:'hidden' }}>
        <table style={{ width:'100%', borderCollapse:'collapse' }}>
          <thead>
            <tr>
              {['Date','Vendor','Category','Scope','HST','Amount','Actions'].map(h=>(
                <th key={h} style={{ padding:'11px 14px', textAlign:h==='Amount'?'right':'left', fontSize:10, fontWeight:600, letterSpacing:'0.06em', textTransform:'uppercase', color:'rgba(255,255,255,0.25)', borderBottom:'0.5px solid rgba(255,255,255,0.07)', whiteSpace:'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={7} style={{ padding:'32px', textAlign:'center', color:'rgba(255,255,255,0.3)', fontSize:14 }}>No expenses match your filters.</td></tr>
            )}
            {filtered.map(e=>(
              <tr key={e.id} style={{ borderBottom:'0.5px solid rgba(255,255,255,0.04)' }}>
                <td style={{ padding:'11px 14px', fontSize:12, color:'rgba(255,255,255,0.4)', fontVariantNumeric:'tabular-nums', whiteSpace:'nowrap' }}>
                  {new Date(e.date).toLocaleDateString('en-CA',{month:'short',day:'numeric',year:'2-digit'})}
                </td>
                <td style={{ padding:'11px 14px', maxWidth:180 }}>
                  <div style={{ fontSize:13.5, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.vendor||'—'}</div>
                  {!!e.flagged&&<span style={{ fontSize:10, background:'rgba(255,159,10,0.18)', color:'#FF9F0A', border:'0.5px solid rgba(255,159,10,0.3)', borderRadius:99, padding:'1px 6px', fontWeight:600 }}>Review needed</span>}
                </td>
                <td style={{ padding:'11px 14px' }}>
                  <select value={e.category||''} onChange={ev=>updateCategory(e.id,ev.target.value)}
                    style={{ background:'transparent', border:'none', color:'rgba(255,255,255,0.55)', fontSize:12, cursor:'pointer', outline:'none', maxWidth:140 }}>
                    {(['Fuel','Meals & Entertainment','Vehicle Maintenance','Insurance','Phone & Internet','Office Supplies','Professional Fees','Permits & Licenses','Freight & Courier','Other',...categories].filter((v,i,a)=>a.indexOf(v)===i).map(c=><option key={c} value={c} style={{ background:'#111' }}>{c}</option>))}
                  </select>
                </td>
                <td style={{ padding:'11px 14px' }}>
                  <ScopeToggle id={e.id} scope={e.scope} onChange={updateScope}/>
                </td>
                <td style={{ padding:'11px 14px' }}>
                  <HSTToggle id={e.id} hstAmount={e.hst_amount} amount={e.amount} onChange={updateHST}/>
                </td>
                <td style={{ padding:'11px 14px', textAlign:'right', fontSize:13.5, fontWeight:600, fontVariantNumeric:'tabular-nums', whiteSpace:'nowrap' }}>
                  {CAD(e.amount)}
                </td>
                <td style={{ padding:'11px 14px', whiteSpace:'nowrap' }}>
                  <div style={{ display:'flex', gap:6 }}>
                    <button onClick={()=>toggleFlag(e.id,e.flagged)} title={e.flagged?'Clear flag':'Flag for review'}
                      style={{ background:'none', border:'none', cursor:'pointer', fontSize:14, opacity:e.flagged?1:0.3, transition:'opacity 0.15s' }}>⚠</button>
                    <button onClick={()=>deleteExpense(e.id)} title="Delete"
                      style={{ background:'none', border:'none', cursor:'pointer', fontSize:13, opacity:0.35, color:'#FF453A', transition:'opacity 0.15s' }}>✕</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAdd && <AddModal categories={categories} onSave={e=>setExpenses(prev=>[e,...prev])} onClose={()=>setShowAdd(false)}/>}
    </div>
  );
}
