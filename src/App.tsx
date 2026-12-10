import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Archive, CalendarDays, Camera, Check, ChevronDown, Download, Edit3, Gift, Heart, ImagePlus, Menu, Music2, Plus, RefreshCw, Shuffle, Sparkles, Trash2, Upload, X } from 'lucide-react'
import { chapterMeta, initialAdventures, retiredAdventureIds } from './data'
import { loadState, saveState } from './db'
import type { Adventure, AppState, Chapter } from './types'

const defaultState: AppState = { adventures: initialAdventures, started: false, musicOn: false }
const chapterOrder: Chapter[] = ['romance', 'family', 'farewell']
type Filter = 'all' | 'romance' | 'family' | 'free' | 'home'

function daysUntil2027() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = (type: string) => Number(parts.find(p => p.type === type)?.value)
  const today = Date.UTC(get('year'), get('month') - 1, get('day'))
  return Math.max(0, Math.ceil((Date.UTC(2027, 0, 1) - today) / 86400000))
}

function useCountdown() {
  const [value, setValue] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      const target = new Date('2027-01-01T00:00:00-05:00')
      let diff = Math.max(0, target.getTime() - now.getTime())
      const days = Math.floor(diff / 86400000); diff -= days * 86400000
      const hours = Math.floor(diff / 3600000); diff -= hours * 3600000
      const minutes = Math.floor(diff / 60000); diff -= minutes * 60000
      setValue({ days, hours, minutes, seconds: Math.floor(diff / 1000) })
    }
    tick(); const id = window.setInterval(tick, 1000); return () => clearInterval(id)
  }, [])
  return value
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(String(r.result)); r.onerror = reject; r.readAsDataURL(file) })
}

function Confetti({ visible }: { visible: boolean }) {
  if (!visible) return null
  return <div className="confetti" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ '--i': i } as React.CSSProperties}>✦</i>)}</div>
}

function ChristmasTree({ completed, total }: { completed: number; total: number }) {
  const ornaments = Array.from({ length: Math.min(completed, 35) })
  return <div className="tree-wrap" aria-label={`Árbol con ${completed} adornos de ${total} aventuras`}>
    <div className="tree-star">★</div>
    <div className="tree-layer l1"/><div className="tree-layer l2"/><div className="tree-layer l3"/><div className="tree-trunk"/>
    {ornaments.map((_, i) => <span key={i} className="ornament" style={{ '--x': `${22 + ((i * 37) % 58)}%`, '--y': `${20 + ((i * 53) % 62)}%`, '--delay': `${(i % 6) * .08}s` } as React.CSSProperties}/>) }
    <div className="tree-caption"><strong>{completed}</strong><span>adornos encendidos</span></div>
  </div>
}

function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  useEffect(() => { const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', key); return () => removeEventListener('keydown', key) }, [onClose])
  return <motion.div className="modal-backdrop" role="presentation" onMouseDown={e => e.target === e.currentTarget && onClose()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
    <motion.section role="dialog" aria-modal="true" aria-label={title} className="modal" initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -8 }} transition={{ type: 'spring', duration: .42, bounce: 0 }}>
      <button className="icon-btn modal-close" onClick={onClose} aria-label="Cerrar"><X/></button>{children}
    </motion.section>
  </motion.div>
}

function AdventureEditor({ adventure, onSave, onDelete, onClose }: { adventure: Adventure; onSave: (a: Adventure) => void; onDelete: (id: string) => void; onClose: () => void }) {
  const [draft, setDraft] = useState(adventure)
  const onPhotos = async (files: FileList | null) => { if (!files) return; const photos = await Promise.all([...files].map(fileToDataUrl)); setDraft(d => ({ ...d, photos: [...d.photos, ...photos] })) }
  return <Modal title="Editar aventura" onClose={onClose}>
    <span className="eyebrow">Guardar este momento</span>
    <h2>Detalles de la aventura</h2>
    <label>Actividad<input value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })}/></label>
    <label>Fecha<input type="date" value={draft.date || ''} onChange={e => setDraft({ ...draft, date: e.target.value })}/></label>
    <label>Una pequeña anécdota<textarea rows={4} placeholder="¿Qué queremos recordar de este momento?" value={draft.note || ''} onChange={e => setDraft({ ...draft, note: e.target.value })}/></label>
    <label className="photo-upload"><ImagePlus/> Agregar fotografías<input hidden type="file" accept="image/*" multiple onChange={e => onPhotos(e.target.files)}/></label>
    {draft.photos.length > 0 && <div className="photo-strip">{draft.photos.map((src, i) => <div key={i}><img src={src} alt="Recuerdo de esta aventura"/><button aria-label="Quitar foto" onClick={() => setDraft({ ...draft, photos: draft.photos.filter((_, n) => n !== i) })}><X/></button></div>)}</div>}
    <div className="modal-actions"><button className="danger-text" onClick={() => { onDelete(draft.id); onClose() }}><Trash2/> Eliminar</button><button className="primary" onClick={() => { onSave(draft); onClose() }}>Guardar recuerdo</button></div>
  </Modal>
}

function AdventureCard({ item, onToggle, onEdit }: { item: Adventure; onToggle: (a: Adventure) => void; onEdit: (a: Adventure) => void }) {
  return <article className={`adventure-card ${item.completed ? 'done' : ''}`}>
    <button className="check-btn" onClick={() => onToggle(item)} aria-label={item.completed ? 'Marcar como pendiente' : 'Marcar como completada'} aria-pressed={item.completed}>{item.completed ? <Check/> : <span/>}</button>
    <div className="card-copy"><h3>{item.title}</h3><div className="card-meta">{item.date && <span><CalendarDays/> {new Date(`${item.date}T12:00`).toLocaleDateString('es-EC', { day: 'numeric', month: 'short' })}</span>}{item.photos.length > 0 && <span><Camera/> {item.photos.length}</span>}{item.note && <span>Hay una historia</span>}</div></div>
    <button className="icon-btn edit-btn" onClick={() => onEdit(item)} aria-label="Editar aventura"><Edit3/></button>
  </article>
}

function SnowGlobe({ pending, onReveal }: { pending: Adventure[]; onReveal: (filter: Filter) => void }) {
  const [filter, setFilter] = useState<Filter>('all')
  const [shaking, setShaking] = useState(false)
  const surprise = () => { setShaking(true); window.setTimeout(() => { setShaking(false); onReveal(filter) }, 850) }
  return <section className="surprise-section" id="sorpresa">
    <div className="section-heading light"><span className="eyebrow">La esfera mágica</span><h2>¿Qué aventura hacemos hoy?</h2><p>Dejemos que un poco de azar elija por nosotros.</p></div>
    <motion.div className={`snow-globe ${shaking ? 'shaking' : ''}`} animate={shaking ? { rotate: [0, -4, 4, -3, 3, 0], x: [0, -3, 3, -2, 2, 0] } : {}} transition={{ duration: .8 }}>
      <div className="globe-glass"><span className="globe-moon">✦</span><div className="globe-house"><i/><i/></div>{Array.from({ length: 16 }, (_, i) => <b key={i} style={{ '--i': i } as React.CSSProperties}>•</b>)}</div><div className="globe-base"><span>Nuestra aventura</span></div>
    </motion.div>
    <div className="filter-pills" aria-label="Tipo de aventura">{([['romance','Plan romántico'],['family','Plan familiar'],['all','Cualquier aventura'],['free','Sin gastar'],['home','En casa']] as [Filter,string][]).map(([value,label]) => <button key={value} className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}</button>)}</div>
    <button className="gold-button" onClick={surprise} disabled={!pending.length}><Shuffle/> {pending.length ? 'Sorpréndenos' : 'Ya hicimos todas las aventuras'}</button>
  </section>
}

function App() {
  const [state, setState] = useState<AppState>(defaultState)
  const [ready, setReady] = useState(false)
  const [editing, setEditing] = useState<Adventure | null>(null)
  const [adding, setAdding] = useState(false)
  const [revealed, setRevealed] = useState<Adventure | null>(null)
  const [celebrate, setCelebrate] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const importRef = useRef<HTMLInputElement>(null)
  const reduced = useReducedMotion()
  const countdown = useCountdown()

  useEffect(() => {
    if (!state.musicOn) return
    const AudioCtx = window.AudioContext || (window as typeof window & { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const audio = new AudioCtx()
    const notes = [523.25, 659.25, 587.33, 392, 493.88, 523.25, 440, 493.88]
    let step = 0
    const play = () => {
      const osc = audio.createOscillator(); const gain = audio.createGain()
      osc.type = 'sine'; osc.frequency.value = notes[step++ % notes.length]
      gain.gain.setValueAtTime(.0001, audio.currentTime)
      gain.gain.exponentialRampToValueAtTime(.035, audio.currentTime + .04)
      gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .8)
      osc.connect(gain).connect(audio.destination); osc.start(); osc.stop(audio.currentTime + .85)
    }
    play(); const id = window.setInterval(play, 900)
    return () => { window.clearInterval(id); void audio.close() }
  }, [state.musicOn])

  useEffect(() => { loadState().then(saved => { if (saved) setState(saved); setReady(true) }).catch(() => setReady(true)) }, [])
  useEffect(() => { if (ready) saveState(state) }, [state, ready])

  const activeAdventures = state.adventures.filter(a => !retiredAdventureIds.has(a.id))
  const completed = activeAdventures.filter(a => a.completed).length
  const pending = activeAdventures.filter(a => !a.completed)
  const percent = activeAdventures.length ? Math.round((completed / activeAdventures.length) * 100) : 0

  const update = (adventure: Adventure) => setState(s => ({ ...s, adventures: s.adventures.map(a => a.id === adventure.id ? adventure : a) }))
  const toggle = (adventure: Adventure) => {
    update({ ...adventure, completed: !adventure.completed, date: !adventure.completed && !adventure.date ? new Date().toISOString().slice(0,10) : adventure.date })
    if (!adventure.completed) { setCelebrate(true); window.setTimeout(() => setCelebrate(false), reduced ? 200 : 1700) }
  }
  const remove = (id: string) => setState(s => ({ ...s, adventures: s.adventures.filter(a => a.id !== id) }))
  const add = (adventure: Adventure) => setState(s => ({ ...s, adventures: [...s.adventures, adventure] }))

  const reveal = (filter: Filter) => {
    const pool = pending.filter(a => filter === 'all' || a.chapter === filter || a.tags.includes(filter as 'free' | 'home'))
    setRevealed(pool[Math.floor(Math.random() * pool.length)] || null)
  }
  const memories = useMemo(() => state.adventures.filter(a => a.completed && (a.photos.length || a.note)), [state.adventures])
  const exportBackup = () => { const blob = new Blob([JSON.stringify(state)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href=url; a.download='nuestra-aventura-2026.json'; a.click(); URL.revokeObjectURL(url) }
  const importBackup = async (file?: File) => { if (!file) return; try { const next = JSON.parse(await file.text()) as AppState; if (!Array.isArray(next.adventures)) throw new Error(); setState(next) } catch { alert('Este respaldo no parece válido.') } }
  const exportPdf = () => { document.body.classList.add('printing-album'); window.print(); window.setTimeout(() => document.body.classList.remove('printing-album'), 500) }

  if (!ready) return <div className="loading"><Sparkles/> Abriendo nuestro libro…</div>
  return <>
    <a className="skip-link" href="#aventuras">Ir a las aventuras</a>
    <Confetti visible={celebrate}/>
    <header className="topbar">
      <a className="brand" href="#inicio"><span>✦</span><strong>Nuestra aventura</strong></a>
      <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen} aria-label="Abrir navegación"><Menu/></button>
      <nav className={menuOpen ? 'open' : ''} onClick={() => setMenuOpen(false)}><a href="#aventuras">Aventuras</a><a href="#sorpresa">Sorpresa</a><a href="#album">Álbum</a><a href="#progreso">Progreso</a></nav>
      <button className="sound-button" onClick={() => setState(s => ({ ...s, musicOn: !s.musicOn }))} aria-pressed={state.musicOn} title="Música navideña opcional"><Music2/><span>{state.musicOn ? 'Música encendida' : 'Música'}</span></button>
    </header>

    <main>
      <section className="hero" id="inicio" data-enter>
        <div className="hero-lights" aria-hidden="true">{Array.from({ length: 11 }, (_, i) => <i key={i}/>)}</div>
        <div className="hero-copy">
          <span className="eyebrow"><Sparkles/> 22 días · 5 corazones · 1 familia</span>
          <h1>Nuestra última aventura <em>del 2026</em></h1>
          <p>Las mejores cosas de la vida no son cosas, son momentos que vivimos juntos.</p>
          <div className="countdown" aria-label="Cuenta regresiva al primero de enero de 2027">{Object.entries(countdown).map(([key,value]) => <div key={key}><strong>{String(value).padStart(2,'0')}</strong><span>{{days:'días',hours:'horas',minutes:'min',seconds:'seg'}[key]}</span></div>)}</div>
          <a className="primary hero-cta" href="#aventuras" onClick={() => setState(s => ({ ...s, started: true }))}>Comencemos nuestra aventura <span>→</span></a>
        </div>
        <div className="hero-art"><img src="/hero-family.jpg" alt="Antonio, Flor, Juanma, José Martín y Agustín reunidos junto al árbol de Navidad"/><div className="paper-note">Para Antonio, Flor,<br/>Juanma, José Martín<br/>y Agustín <Heart/></div></div>
        <div className="scroll-note">Abramos nuestro libro <ChevronDown/></div>
      </section>

      <section className="intro-story">
        <p className="handwritten">Este diciembre tenemos una misión:</p>
        <h2>llenar los últimos días del año de historias que queramos volver a contar.</h2>
        <div className="family-names"><span>Antonio</span><i/> <span>Flor</span><i/> <span>Juanma</span><i/> <span>José Martín</span><i/> <span>Agustín</span></div>
      </section>

      <section className="adventures" id="aventuras">
        <div className="section-heading"><span className="eyebrow">Nuestro checklist</span><h2>Tres capítulos. Una sola historia.</h2><p>Elijamos una fecha, guardemos una foto y escribamos lo que no queremos olvidar.</p></div>
        {chapterOrder.map((chapter, ci) => { const meta = chapterMeta[chapter]; const items = activeAdventures.filter(a => a.chapter === chapter); const done = items.filter(a => a.completed).length; return <div className={`chapter chapter-${chapter}`} key={chapter}>
          <div className="chapter-head"><div className="chapter-number">0{ci+1}</div><div><span>{meta.kicker}</span><h2>{meta.title} <i>{meta.icon}</i></h2><p>{meta.blurb}</p></div><div className="chapter-progress"><strong>{done}/{items.length}</strong><span>vividas</span></div></div>
          <div className="adventure-list">{items.map(item => <AdventureCard key={item.id} item={item} onToggle={toggle} onEdit={setEditing}/>)}</div>
        </div> })}
        <button className="add-button" onClick={() => setAdding(true)}><Plus/> Agregar nuestra propia aventura</button>
      </section>

      <SnowGlobe pending={pending} onReveal={reveal}/>

      <section className="progress-section" id="progreso">
        <div className="progress-copy"><span className="eyebrow">Nuestro camino</span><h2>Cada aventura enciende una luz.</h2><p>Nuestro árbol crece con cada aventura. Cada vez que completamos una, encendemos un adorno para recordar lo que vivimos juntos.</p>
          <div className="stats"><div><strong>{completed}</strong><span>completadas</span></div><div><strong>{pending.length}</strong><span>pendientes</span></div><div><strong>{daysUntil2027()}</strong><span>días restantes</span></div><div><strong>{percent}%</strong><span>del camino</span></div></div>
          <div className="progress-track"><span style={{ transform: `scaleX(${percent/100})` }}/></div><div className="milestones"><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
        </div><ChristmasTree completed={completed} total={activeAdventures.length}/>
      </section>

      <section className="album-section" id="album">
        <div className="section-heading"><span className="eyebrow">Nuestro álbum</span><h2>Recuerdos para volver.</h2><p>Aquí guardamos las fotos y anécdotas de las aventuras que ya vivimos.</p></div>
        <div className="scrapbook">{memories.length ? memories.map((m,i) => <article className="memory" key={m.id} style={{ '--r': `${(i%2 ? 2.2 : -2.2)}deg` } as React.CSSProperties}><span className="tape"/>{m.photos[0] ? <img src={m.photos[0]} alt={`Recuerdo: ${m.title}`}/> : <div className="memory-placeholder"><Heart/></div>}<h3>{m.title}</h3>{m.date && <time>{new Date(`${m.date}T12:00`).toLocaleDateString('es-EC',{day:'numeric',month:'long',year:'numeric'})}</time>}{m.note && <p>{m.note}</p>}</article>) : <div className="empty-album"><Archive/><h3>La primera página nos espera</h3><p>Cuando completemos una aventura, guardemos una foto o una anécdota.</p></div>}</div>
        <div className="album-actions"><button className="secondary" onClick={exportPdf}><Download/> Exportar álbum como PDF</button><button className="text-button" onClick={exportBackup}><Download/> Guardar respaldo</button><button className="text-button" onClick={() => importRef.current?.click()}><Upload/> Importar respaldo</button><input ref={importRef} hidden type="file" accept="application/json" onChange={e => importBackup(e.target.files?.[0])}/></div>
      </section>

      <section className="final-message"><span>✦</span><blockquote>“Nuestra única regla: no importa cuánto dinero gastemos ni cuántas aventuras completemos. Lo importante es terminar el año con más risas, más abrazos y más historias que contar juntos.”</blockquote><p>Que nuestros hijos recuerden una infancia llena de momentos felices y que nosotros nunca dejemos de enamorarnos.</p><div className="signature">Siempre juntos, nuestra familia</div></section>
    </main>
    <footer><div className="footer-mark">Nuestra aventura <span>2026</span></div><p>Nuestra familia: Antonio, Flor, Juanma, José Martín y Agustín.</p><button className="text-button" onClick={exportBackup}>Guardar una copia</button></footer>

    <AnimatePresence>
      {editing && <AdventureEditor adventure={editing} onSave={update} onDelete={remove} onClose={() => setEditing(null)}/>} 
      {adding && <AdventureEditor adventure={{ id: crypto.randomUUID(), title: '', chapter: 'family', tags: [], completed: false, photos: [], createdAt: Date.now() }} onSave={add} onDelete={() => {}} onClose={() => setAdding(false)}/>} 
      {revealed && <Modal title="Aventura elegida" onClose={() => setRevealed(null)}><div className="reveal"><Sparkles/><span>La esfera eligió…</span><h2>{revealed.title}</h2><p>Una historia nueva está a punto de comenzar.</p><button className="primary" onClick={() => { setEditing(revealed); setRevealed(null) }}>Elegir fecha</button><button className="text-button" onClick={() => reveal('all')}><RefreshCw/> Elegir otra</button></div></Modal>}
      {percent === 100 && <Modal title="Todas las aventuras completadas" onClose={() => setState(s => ({ ...s, started: true }))}><div className="reveal complete"><Gift/><h2>Lo logramos.</h2><p>No solamente terminamos una lista, construimos recuerdos que vivirán para siempre en nuestra familia.</p></div></Modal>}
    </AnimatePresence>
  </>
}

export default App
