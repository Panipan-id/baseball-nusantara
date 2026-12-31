import { POWER, ACCOUNT, DERBY, GOALS, PHASE, PITCH, type Level } from './data/balance'
import { CITIES, STADIUM_NAME, clubById } from './data/clubs'
import { makeSquad, type HeroId } from './data/players'
import { mix, pick, stream } from './core/rng'
import { inZone, planPitch, PITCH_NAME } from './core/pitch'
import { openingScene } from './core/fixture'
import { batterNow, boostNow, batter, commitOutcome, createMatch, currentPlan, findPlayer, isAvatarUp, resolvePitch, score, simPlateAppearance, type MatchState, type Outcome, type PaSummary } from './core/match'
import { wearing } from './ui/figure'
import type { Hand, PitchPlan, PitchType, Player } from './core/types'
import { windowsFor } from './core/timing'
import { carry, derbyPlan, homeRuns, type DerbyMark } from './core/derby'
import * as K from './career/career'
import { allStarMatch, completeCup, cupMatch, newCup, nextTie, regionOf, withAvatar, type Region } from './career/cup'
import { AVATAR_ID, artOf, avatarPlayer, startAttrs, type Attr, type Profile } from './career/roster'
import { loadSave, writeSave, type ActiveMatch, type SaveData, type Settings, type TurnRecord } from './storage/save'
import { Director, type Phase } from './game/director'
import { Arena } from './game/arena'
import { bindSwing } from './game/input'
import { nowPlaying, play as sound, setFocus, setMuted, setScene, setVolumes, suspendAudio, tickAmbience, unlockAudio, type Vol } from './game/audio'
import { crowdLevel, isTense } from './game/mood'
import { placeOf } from './game/soundtrack'
import { load } from './game/assets'
import type { PitchRunner } from './game/pitchRunner'
import type { View } from './game/view'
import { $, esc } from './ui/dom'
import { countdown, pauseMenu } from './ui/pause'
import { FX } from './game/art/fx'
import { applyJurus } from './core/rival'
import { boostColor, renderPower, renderThreat, showFoeJurus, showUltimate, ultId } from './ui/power'
import { isUlt, powerOf, spendsBoost, toggleBoost, type BoostId } from './core/power'
import { BOOSTS } from './data/ultimates'
import * as H from './ui/hud'
import { result } from './ui/result'
import * as B from './ui/derby'
import * as T from './ui/drill'
import * as S from './ui/screens'
import * as M from './ui/modes'
import * as U from './ui/home'
import { shop } from './ui/shop'
import { openPacks, releasePlayer } from './career/deck'
import { cancelDrill, claimDrill, maxEnergy, mastery, readyPrograms, running, startDrill, trainedAttrs, type ProgramId } from './career/gym'
import { gym, gymWindow, leftText } from './ui/gym'
import { squad } from './ui/club'
import { season, type SeasonTab } from './ui/season'
import { allstar } from './ui/allstar'
import { play } from './ui/play'
import { quick, type QuickCfg, type QuickTab } from './ui/quick'
import { cup, shelf } from './ui/trophies'
import { runDrillArt } from './ui/drillArt'
import { avatarLook } from './game/looks'
import { dayKey, energyNow, levelOf, spendEnergy } from './career/account'
import { runPreview } from './ui/preview'
import { ONLINE, RANK } from './data/online'
import { cleanCode, duelSeed, duelState, swingsOf, tally, type DuelPlayer, type DuelResult } from './core/duel'
import { DuelSession } from './online/session'
import { CloudSync } from './online/sync'
import type { Account, Online } from './online/firebase'
import * as A from './ui/account'
import * as D from './ui/duel'
import { freshSave } from './storage/save'

type Mode = 'menu' | 'latihan' | 'tutorial' | 'adegan' | 'baca' | 'laga' | 'derbi'
const LOCS: Record<string, [number, number]> = { '0': [-0.7, -0.65], '1': [0, -0.65], '2': [0.7, -0.65], '3': [-0.7, 0], '4': [0, 0], '5': [0.7, 0], '6': [-0.7, 0.65], '7': [0, 0.65], '8': [0.7, 0.65], kiri: [-1.4, 0], kanan: [1.4, 0], atas: [0, -1.35], bawah: [0, 1.35] }

export class App {
  save: SaveData
  readonly director: Director
  readonly view: View
  readonly arena: Arena
  mode: Mode = 'menu'
  private state: MatchState | null = null
  private active: ActiveMatch | null = null
  private timers: Array<{ at: number; fn: () => void }> = []
  private simLog: PaSummary[] = []
  private simSpeed = 1
  private simNext = 0
  private simulating = false
  private draft: Profile
  private sel: string | null = null
  private pausedByUser = false
  private countdown = 0
  // Latihan
  private cfg: T.DrillCfg = { type: 'acak', loc: 'acak', speed: 1, seed: 2026 }
  private drillNo = 0
  private lastPlan: PitchPlan | null = null
  private repeatNext = false
  private tutor = { step: 0, balls: [] as PitchPlan[], ix: 0, right: 0, deltas: [] as number[], total: 0, marks: [] as boolean[] }
  private reread: { rec: TurnRecord; ix: number } | null = null
  private storageOk = true
  private practiceOpen = false
  private drill = T.newDrillStats()
  private seasonTab: SeasonTab = 'klasemen'
  private seasonRound: number | null = null
  private starTab: Region = 'barat'
  /** Seed pilihan pemain All Star, dipakai layar susunan dan laganya. */
  private starSeed: number | null = null
  private quickTab: QuickTab = 'lawan'
  private quickCfg: QuickCfg = { opp: '', side: 1, level: 'pesisir', stadium: '' }
  private derby = { seed: 0, marks: [] as DerbyMark[], far: 0 }
  private shopView: U.ShopView = { bag: false, tab: 'gear', slot: 'semua', n: 1 }
  private statTab: 'musim' | 'total' = 'musim'
  private strip = 0
  private gymLast: ProgramId | null = null
  private gymOpen: { id: ProgramId; pick: string } | null = null
  private gymReady = ''
  private pendingStart: (() => void) | null = null
  // Akun dan duel. Semuanya kosong bila fitur online belum disiapkan.
  private net: Online | null = null
  private authMessage: (e: unknown) => string | null = () => null
  private cloud: CloudSync | null = null
  private duel: DuelSession | null = null
  private user: Account | null = null
  private authReady = false
  private authBusy = false
  private dueling = false
  private duelCode = ''
  private duelTab: D.DuelTab = 'duel'
  private ranks: D.RankView & { at: number } = { step: 'muat', rows: [], mine: null, at: 0 }
  private question: { cloud: SaveData | null; at: number } | null = null

  constructor() {
    const l = loadSave(this.storage())
    this.save = l.data; wearing(l.data.career?.equipped)
    // Beranda selalu punya skuad. Klub masih bisa diganti sampai musim pertama dimulai.
    if (!this.save.career) this.save.career = K.newCareer(this.save.profile, this.newSeed())
    this.draft = { ...l.data.profile }
    this.director = new Director({
      onPhase: (p) => this.onPhase(p),
      onVerdict: (o) => { const g = o.verdict.grade, at = this.director.contactAt; if (at != null && (g === 'PERFECT' || g === 'GOOD' || g === 'FOUL')) this.timers.push({ at, fn: () => { H.showWord(g, this.director.turn?.batter.hand === 'L'); this.after(PHASE.contactWordMs, () => H.showWord(null)) } }) },
      onLate: () => { if (this.mode !== 'laga') this.toast('Terlambat, bola sudah lewat'); else this.toast('Terlambat') },
      onRun: (n) => { const s = this.state!; H.bumpScore(s.side, score(s, s.side) + n) },
      onResult: (o) => this.onResult(o),
      onCommit: (o, r) => this.onCommit(o, r),
      onDone: (o) => this.onDone(o),
    })
    this.calm()
    this.view = { director: this.director, stadium: 'festival', avatar: this.avatar(), reduceMotion: this.reduced(), attract: true, layout: { vw: 1280, vh: 720, res: 1 } }
    this.arena = new Arena($('#arena'), this.view, () => this.frame())
    bindSwing($('#app'), $('#swing'), () => this.director.acceptsSwing && this.mode !== 'menu', (t) => this.director.press(t))
    this.listen()
    setMuted(this.save.settings.mute); setVolumes(this.save.settings.music, this.save.settings.crowd)
    this.show('title')
    // Logo dan gambar kecil stadion dimuat di latar agar pemilih lawan tidak sempat kosong.
    window.setTimeout(() => { for (const c of CITIES) void load(`logos/${c.logo}`); for (const n of Object.keys(STADIUM_NAME)) void load(`thumbs/${n}`) }, 400)
    if (ONLINE) void this.connect()
    if (l.recovered) this.toast('Simpanan rusak, memakai salinan valid terakhir')
  }

  // ---------- Utilitas ----------
  private storage(): Storage { try { return window.localStorage } catch { return { getItem: () => null, setItem: () => { throw new Error('diblokir') } } as unknown as Storage } }
  private reduced(): boolean { return this.save.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches }
  private avatar(): View['avatar'] { const p = this.save.career && (this.active?.kind === 'karier' || this.mode === 'menu') ? this.save.career.profile : this.save.profile; const a = artOf(this.save.career?.equipped, p.hero); return { hero: p.hero, color: p.color, helm: a.helm, gloves: a.gloves, shoes: a.shoes, bat: `bat-${a.bat}` } }
  private persist(patch: Partial<SaveData>): void {
    this.save = { ...this.save, ...patch }; wearing(this.save.career?.equipped)
    const ok = writeSave(this.storage(), this.save)
    if (!ok && this.storageOk) this.toast('Penyimpanan browser tidak tersedia, progres hanya bertahan selama tab ini terbuka')
    this.storageOk = ok
    this.cloud?.touch()
  }
  private setCareer(c: K.Career): void { this.persist({ career: c }); this.view.avatar = this.avatar() }
  private toast(t: string): void { const e = $('#toast'); e.textContent = t; e.className = 'show'; window.clearTimeout(Number(e.dataset.t)); e.dataset.t = String(window.setTimeout(() => { e.className = '' }, 2200)) }
  private after(ms: number, fn: () => void): void { this.timers.push({ at: this.director.clock.now() + ms, fn }) }
  private frame(): void {
    const now = this.director.clock.now()
    if (this.director.clock.paused) return
    this.director.update(now)
    if (this.simulating && now >= this.simNext) this.simStep()
    const due = this.timers.filter((t) => t.at <= now)
    if (due.length) { this.timers = this.timers.filter((t) => t.at > now); for (const t of due) t.fn() }
  }
  private assist(level: Level): boolean { const a = this.save.settings.assist; return a === 'pemula' || (a === 'otomatis' && level !== 'nasional') }

  // ---------- Layar ----------
  show(name: string): void {
    if (name !== 'duel') this.quitDuel()
    this.leaveGame()
    const el = $('#screen'), s = this.save
    if (name === 'gym') this.gymReady = readyPrograms(s.career!, Date.now()).join()
    if (name === 'hub') name = 'title'
    // Beranda memakai ilustrasi depan avatar, jadi pemukul di arena disembunyikan.
    this.view.attract = !['title', 'play', 'quick', 'shop', 'gym', 'result', 'derby', 'duel', 'squad', 'season', 'shelf', 'cup', 'allstar', 'settings', 'profile', 'career-new'].includes(name)
    this.view.avatar = this.avatar()
    if (name === 'cup' && !s.cup) name = 'title'
    // Latar mengikuti layar: pratinjau stadion pilihan, arena final piala, atau lapangan senja.
    this.view.stadium = name === 'quick' ? this.quickStadium() : name === 'cup' || name === 'allstar' ? 'nasional-malam' : name === 'derby' || name === 'duel' ? 'gelora' : name === 'result' ? s.recap!.state.stadium : name === 'profile' || name === 'career-new' ? clubById(this.draft.clubId).stadium : ['title', 'play', 'shop', 'gym', 'season', 'settings'].includes(name) ? clubById(s.career!.profile.clubId).stadium : 'festival'
    const locked = s.active?.kind === 'karier'
    el.innerHTML = name === 'title' ? U.home(s, this.statTab, this.strip, !!this.user) : name === 'gym' ? gym(s, this.gymLast) : name === 'play' ? play(s) : name === 'shop' ? shop(s, this.shopView) : name === 'quick' ? quick(s, this.quickCfg, this.quickTab, this.quickStadium()) : name === 'cup' ? cup(s, this.cupPreview()) : name === 'allstar' ? allstar(s, this.starMatch(), this.starTab) : name === 'derby' ? B.derbyIntro(s) : name === 'duel' ? D.duelLobby(s, this.duel!, this.accountView(), this.duelist(), this.duelCode, this.duelTab, this.ranks) : name === 'shelf' ? shelf(s) : name === 'profile' ? S.profile(this.draft, false, s.started) : name === 'career-new' ? S.profile(this.draft, true)
      : name === 'settings' ? S.settings(s, ONLINE ? this.accountView() : null) : name === 'squad' ? squad(s, this.sel, locked) : name === 'season' ? season(s, this.seasonTab, this.seasonRound) : name === 'result' ? result(s.recap!, s) : ''
    el.dataset.name = name; el.scrollTop = 0
    // Simpanan akun yang datang di tengah laga dipasang setelah kembali ke menu.
    if (this.cloud?.waiting) this.cloud.check()
    if (this.question && name !== 'duel') this.askSave()
    // Lagu penutup laga diputar sekali, lalu musik menu menyusul.
    const end = name === 'result' ? this.sting : null; this.sting = null
    if (end) sound(end)
    this.soundscape(end ? 2.6 : 0)
    if (name === 'profile' || name === 'career-new') runPreview($('#pv'), () => ({ look: { ...this.avatar(), ...artOf(this.save.career?.equipped, this.draft.hero), hero: this.draft.hero, color: this.draft.color, bat: `bat-${artOf(this.save.career?.equipped, this.draft.hero).bat}` }, hand: this.draft.hand }), () => this.reduced())
  }
  /** Hitung mundur energi hanya memperbarui teksnya. */
  private tickEnergy(): void {
    const e = U.energyText(this.save), n = document.querySelector<HTMLElement>('[data-energy]'), w = document.querySelector<HTMLElement>('[data-wait]')
    if (!n || !w) return
    n.textContent = `${e.v}/${e.max}`; w.textContent = e.wait; n.parentElement!.style.setProperty('--v', `${Math.min(100, (e.v / e.max) * 100)}%`)
  }
  private gymModal(): void {
    const g = this.gymOpen!; this.modal(gymWindow(this.save, g.id, g.pick)); $('#modal').className = `gym-win ${g.id === 'lari' ? 'wide' : ''}`
    runDrillArt($('#modal'), avatarLook(this.avatar()), () => this.reduced())
  }
  /** Tiap detik hanya teks sisa waktu yang berubah; layar disusun ulang saat ada sesi yang baru selesai. */
  private tickGym(): void {
    if ($('#screen').dataset.name !== 'gym') return
    const c = this.save.career!, now = Date.now(), ready = readyPrograms(c, now).join()
    if (ready !== this.gymReady) { this.gymReady = ready; const open = document.querySelector('#modal.gym-win') ? this.gymOpen : null; this.refresh('gym'); if (open) { this.gymOpen = open; this.gymModal() } return }
    for (const e of document.querySelectorAll<HTMLElement>('[data-left]')) { const r = running(c, e.dataset.left as ProgramId, now); if (r && !r.ready) e.textContent = leftText(r.left) }
    for (const e of document.querySelectorAll<HTMLElement>('[data-bar]')) { const r = running(c, e.dataset.bar as ProgramId, now); if (r) e.style.setProperty('--v', `${r.ratio * 100}%`) }
  }
  /** Laga berhadiah membutuhkan energi. Melanjutkan laga yang tersimpan tidak menagih lagi. */
  private energyCap(): number { return maxEnergy(this.save.career!) }
  private paid(go: () => void): void { if (energyNow(this.save.energy, Date.now(), this.energyCap()).v < ACCOUNT.energyPerMatch) this.modal(U.energyModal(this.save, true)); else this.guard(go) }
  private refresh(name: string): void { const keep = ['.sheet-body', '.market', '.subs', '.fitting'].map((q) => { const e = document.querySelector(q); return [q, e?.scrollTop ?? 0, e?.scrollLeft ?? 0] as const }), a = document.activeElement as HTMLElement | null, k = a?.dataset.act, v = a?.dataset.v, dk = a?.dataset.k; this.show(name); for (const [q, y, x] of keep) document.querySelector(q)?.scrollTo(x, y); if (k) document.querySelector<HTMLElement>(`[data-act="${k}"]${v ? `[data-v="${CSS.escape(v)}"]` : ''}${dk ? `[data-k="${dk}"]` : ''}`)?.focus({ preventScroll: true }) }
  /** Dibaca oleh tes browser. */
  readonly heard = nowPlaying
  private sting: 'menang' | 'kalah' | null = null
  /** Lagu dan keramaian mengikuti layar, stadion, dan ketatnya laga. */
  private soundscape(wait = 0): void {
    const s = this.state, place = placeOf(this.view.stadium)
    if (this.mode === 'menu' || !s) { setFocus(false); setScene({ track: 'menu', place, crowd: 0.3, home: true }, wait); return }
    const real = this.mode === 'laga' || this.mode === 'baca' || this.mode === 'adegan', neutral = this.active?.kind === 'piala' || this.active?.kind === 'allstar'
    setScene({ track: real && isTense(s) ? 'tegang' : place, place, crowd: real ? crowdLevel(s) : this.mode === 'derbi' ? 0.7 : 0.35, home: !real || neutral || s.userSide === 1 })
  }
  private leaveGame(): void {
    suspendAudio(false)
    this.dueling = false; this.mode = 'menu'; this.simulating = false; this.timers = []; this.state = null; this.active = null; this.reread = null
    this.director.stop(); this.closeModal(); if (this.director.clock.paused) this.director.clock.resume()
    renderPower(null, ''); delete $('#power').dataset.charge
    $('#hud').hidden = true; $('#sim').hidden = true; $('#swing').hidden = true; $('#vs').innerHTML = ''; $('#app').dataset.mode = 'menu'
  }
  private enterGame(mode: Mode, state: MatchState): void {
    $('#screen').innerHTML = ''; $('#screen').dataset.name = ''
    this.closeModal()
    this.warned = ''; this.mode = mode; this.state = state; this.timers = []; this.view.attract = false
    this.view.stadium = state.stadium; this.view.avatar = this.avatar(); void load(`stadiums/${state.stadium}`)
    $('#hud').hidden = false; $('#swing').hidden = false; $('#app').dataset.mode = mode
    for (const q of ['#swing', '#power']) $(q).classList.toggle('left', this.save.settings.leftButton)
    delete $('#power').dataset.charge
    H.showResult(null); H.showTimeline(null); $('#hint').innerHTML = ''; $('#tools').innerHTML = ''; $('#intro').innerHTML = ''; H.clearCutIn(); H.showWord(null)
    this.hud(); this.soundscape()
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  private hud(): void { 
    const s = this.state!
    if (this.dueling) this.duelBoard()
    else if (this.mode === 'derbi') B.renderDerbyBoard(this.derby.marks, this.save.derby.best)
    else if (this.mode === 'latihan') T.renderDrillBoard(s.balls, s.strikes, this.drill)
    else if (this.mode === 'tutorial') T.renderTutorBoard(s.balls, s.strikes, this.tutor.step, this.tutor.marks, 5)
    else H.renderHud(s)
    this.powerHud()
    renderThreat(s, this.mode === 'laga' || this.mode === 'baca')
  }

  // ---------- Tenaga dan jurus ----------
  /** Tutorial, derbi, dan adegan pembuka tetap murni agar rekor dan latihannya setara. */
  private get powered(): boolean { return this.mode === 'laga' || this.mode === 'baca' || this.mode === 'latihan' }
  private powerHud(): void { if (this.mode === 'latihan') delete $('#power').dataset.charge; renderPower(this.powered && !this.simulating ? this.state : null, this.view.avatar.hero) }
  /** Bantuan hanya bisa dipasang sebelum bola dilepas. Ancang-ancang diulang dengan lemparan yang sama. */
  private boost(id: BoostId): void {
    const d = this.director, s = this.state, r = d.runner
    if (!s || !this.powered || !r || d.clock.paused || !isAvatarUp(s) || !['INTRO', 'SET', 'WINDUP'].includes(d.phase) || d.clock.now() >= r.releaseAt) return
    if (!toggleBoost(s, id)) { this.toast(isUlt(id) ? 'Jurus siap saat meter penuh' : 'Tenaga belum cukup'); return }
    if (this.mode === 'laga') this.persist({ active: this.active })
    const on = boostNow(s) === id
    delete $('#power').dataset.charge
    this.pitch(true)
    if (on) sound(`pasang-${id}`)
    if (on && isUlt(id)) { $('#intro').innerHTML = ''; showUltimate(this.view.avatar.hero); this.after(POWER.cutInMs, () => { if ($('#art').className === 'ulti') H.clearCutIn() }) }
    ;(document.activeElement as HTMLElement | null)?.blur()
  }

  // ---------- Satu pitch ----------
  private pitch(first: boolean, plan?: PitchPlan): void {
    const s = this.state!, b = batterNow(s), p = plan ?? currentPlan(s), on = boostNow(s)
    if (plan) s.script = { [s.pitchNo]: plan }
    H.showResult(null); H.clearCutIn(); H.showWord(null); H.showTimeline(null)
    this.hud()
    H.renderBar(s, this.view.avatar.hero, this.mode === 'laga', { derbi: this.dueling ? 'Duel Pukulan' : 'Home Run Derbi', tutorial: 'Tutorial', adegan: 'Adegan 3–4', baca: 'Baca Ulang' }[this.mode as string])
    // Jurus pitcher diumumkan sekali, dengan waktu siap yang lebih panjang.
    const key = `${s.id}:${s.pitchNo}`, warn = p.jurus && this.warned !== key
    if (p.jurus && warn) { this.warned = key; first = true; showFoeJurus(p.jurus, this.mode === 'latihan' ? null : s.teams[s.side === 0 ? 1 : 0].clubId); sound(`lawan-${p.jurus}`); this.after(POWER.cutInMs, () => { if ($('#art').classList.contains('lawan')) H.clearCutIn() }) }
    this.director.start({ state: s, plan: p, batter: b, first, assist: this.assist(s.level), aura: on ? { color: boostColor(on, this.view.avatar.hero)!, ult: isUlt(on), fx: FX[on], id: on } : null, resolve: (swing) => resolvePitch(s, swing) })
  }
  private warned = ''
  private onPhase(p: Phase): void {
    setFocus(p === 'WINDUP' || p === 'FLIGHT')
    $('#app').dataset.phase = p
    $('#skip').hidden = p !== 'FIELD'
    if (p === 'WINDUP' || p === 'FIELD') $('#intro').innerHTML = ''
    if (p === 'FIELD') { H.showTimeline(null); }
    if (p === 'FLIGHT' && this.mode === 'latihan') $('#hint').innerHTML = ''
  }
  private onResult(o: Outcome): void {
    const detail = this.mode !== 'laga'
    const d = H.describe(o, detail)
    if (this.mode === 'derbi' && o.play?.kind === 'HOME_RUN') { const m = carry(o.play); d.sub = `${Math.round(m)} meter${this.derby.far && m > this.derby.far ? ', terjauh sesi ini' : ''}`; B.showSpark() }
    const p = o.play, cut = !!p && this.mode !== 'derbi' && ['DOUBLE', 'TRIPLE', 'HOME_RUN'].includes(p.kind)
    H.showResult(d, o.kind === 'PLAY')
    if (cut) H.showCutIn(p, this.view.avatar.hero, Math.round(carry(p)))
    if (o.kind !== 'PLAY') this.timeline(o)
  }
  private timeline(o: Outcome): void {
    if (this.mode === 'laga' || this.mode === 'derbi') return
    const old = this.reread ? this.reread.rec.decisions[this.reread.ix - (this.mode === 'baca' ? 1 : 0)] : undefined
    H.showTimeline(o, this.director.turn!.batter.contact, old?.swing == null ? null : old.swing - old.ideal, this.director.turn!.batter.perk)
  }
  private onCommit(o: Outcome, r: PitchRunner): void {
    const s = this.state!
    H.clearCutIn()
    if (this.mode === 'derbi') {
      const g = this.derby, hr = o.play?.kind === 'HOME_RUN'
      if (this.dueling) this.duel!.ball(g.marks.length, r.swingRel)
      g.marks.push(hr ? 'hr' : o.play ? 'hit' : 'miss'); if (hr) g.far = Math.max(g.far, carry(o.play!))
      s.pitchNo++; s.line[1] = [homeRuns(g.marks)]; this.hud(); return
    }
    if (this.mode === 'latihan' || this.mode === 'tutorial') {
      // Latihan memakai penilaian yang sama tetapi hanya hitungan B/S yang bergerak.
      this.lastPlan = o.plan
      // Meter latihan selalu penuh supaya setiap bantuan bisa dicoba.
      if (this.mode === 'latihan') s.power = { charge: POWER.max, combo: 0, armed: spendsBoost(o) ? null : powerOf(s).armed }
      s.pitchNo++
      if (o.kind === 'BALL' || o.kind === 'WALK') s.balls = o.kind === 'WALK' ? 0 : s.balls + 1
      else if (o.kind === 'STRIKE' || o.kind === 'STRIKEOUT') s.strikes = o.kind === 'STRIKEOUT' ? 0 : s.strikes + 1
      else if (o.kind === 'FOUL') s.strikes = Math.min(2, s.strikes + 1)
      else { s.balls = 0; s.strikes = 0 }
      if (this.mode === 'latihan') this.drill = T.countDrill(this.drill, o)
      else if (this.tutor.step === 2) this.tutor.marks.push((o.verdict.delta != null) === inZone(o.plan))
      this.hud(); return
    }
    const dec: K.Decision = { pitchNo: o.pitchNo, inZone: inZone(o.plan), swing: r.swingRel, ideal: o.plan.flightMs - 80, grade: o.verdict.grade, type: o.plan.type }
    const pa = s.paNo
    if (this.mode === 'baca') { this.reread!.ix++; this.newDecisions.push(dec.swing == null ? 'Ditahan' : `${dec.swing - dec.ideal > 0 ? '+' : ''}${Math.round(dec.swing - dec.ideal)} ms`) }
    if (!commitOutcome(s, o)) return
    H.renderHud(s); renderThreat(s, this.mode !== 'adegan')
    this.powerGain(o); this.soundscape()
    if (this.mode === 'laga' && this.active) {
      const a = this.active; a.decisions.push(dec)
      if (a.turn) { a.turn.decisions.push(dec); if (s.paNo !== pa || s.over) { a.turn.result = s.lastResult; if (!a.best || a.turn.leverage >= a.best.leverage) a.best = a.turn; a.turn = null } }
      if (s.over) this.finishMatch(); else this.persist({ active: a })
    }
  }
  /** Tampilkan isi meter baru. Pemukul berikutnya mungkin sudah maju, jadi hanya angkanya yang bergerak. */
  private powerGain(o: Outcome): void {
    const before = Number($('#power').dataset.charge ?? 0), s = this.state!, now = powerOf(s).charge
    this.powerHud()
    if (o.batterId === s.avatarId && before < POWER.max && now >= POWER.max) { sound('siap'); this.toast(`Jurus siap! ${matchMedia('(hover:none)').matches ? 'Ketuk wajah pemukul' : 'Tekan E'} sebelum bola dilepas`) }
  }
  private onDone(o: Outcome): void {
    if (o.kind === 'PLAY') this.timeline(o)
    const s = this.state!
    if (this.mode === 'latihan') return this.practiceAfter(o)
    if (this.mode === 'derbi') { this.after(DERBY.nextMs, () => (this.derby.marks.length < DERBY.pitches ? this.derbyPitch() : this.dueling ? this.duelEnd() : this.derbyEnd())); return }
    if (this.mode === 'tutorial') return this.tutorAfter(o)
    const ended = o.kind === 'PLAY' || o.kind === 'WALK' || o.kind === 'STRIKEOUT'
    if (this.mode === 'adegan' || this.mode === 'baca') { if (ended || s.over) this.after(350, () => this.sceneEnd(o)); else this.pitch(false); return }
    if (s.over) { this.director.stop('FINAL'); this.after(500, () => this.show('result')); return }
    if (!ended) return this.pitch(false)
    this.simLog = []; this.after(250, () => this.toSim())
  }

  // ---------- Laga ----------
  private startMatch(kind: ActiveMatch['kind'], state: MatchState): void {
    const a: ActiveMatch = { kind, state, decisions: [], turn: null, best: null }
    // Energi dipotong dalam pembaruan yang sama dengan terciptanya laga.
    const energy = kind === 'cepat' ? this.save.energy : spendEnergy(this.save.energy, ACCOUNT.energyPerMatch, Date.now(), this.energyCap())
    if (!energy) { this.show('title'); this.modal(U.energyModal(this.save, true)); return }
    this.persist({ active: a, energy, ...(kind === 'karier' ? { started: true } : {}) }); this.playActive()
  }
  private playActive(): void {
    // Salinan dari simpanan dipakai agar memuat ulang dan bermain terus berjalan di jalur yang sama.
    const a = structuredClone(this.save.active!)
    this.simLog = []
    this.active = a; this.enterGame('laga', a.state); this.active = a
    this.view.avatar = this.avatar()
    if (isAvatarUp(a.state)) this.avatarTurn(true); else this.toSim()
  }
  private toSim(): void {
    if (this.state!.over) { this.finishMatch(); this.show('result'); return }
    if (isAvatarUp(this.state!)) { this.avatarTurn(true); return }
    this.director.stop('SIMULATE'); this.view.attract = false; this.simulating = true; this.powerHud(); $('#sim').hidden = false; $('#hud').hidden = true; $('#swing').hidden = true
    // Pembuka VS hanya tampil di awal laga dan bisa dilewati dengan tombol simulasi.
    const s = this.state!, fresh = this.mode === 'laga' && s.paNo === 0
    this.simNext = this.director.clock.now() + PHASE.cpuTurnMs / this.simSpeed + (fresh ? PHASE.versusMs : 0)
    this.drawSim()
    if (fresh) { H.showVersus(s, M.MODE_NAME[this.active!.kind]); this.after(PHASE.versusMs, () => { $('#vs').innerHTML = '' }) }
  }
  private drawSim(): void { const s = this.state!, f = document.activeElement as HTMLElement | null, k = f?.dataset.act, v = f?.dataset.v; H.renderSim(s, this.simLog, this.simSpeed, (id) => findPlayer(s, id).name, this.view.avatar.hero); if (k) document.querySelector<HTMLElement>(`#sim [data-act="${k}"]${v ? `[data-v="${v}"]` : ''}`)?.focus() }
  private simStep(): void {
    const s = this.state!
    this.simLog.push(simPlateAppearance(s)); if (this.simLog.at(-1)!.jurus) sound('bintang')
    this.simNext = this.director.clock.now() + PHASE.cpuTurnMs / this.simSpeed
    this.afterSim()
  }
  private afterSim(): void {
    const s = this.state!
    this.drawSim(); this.soundscape()
    if (s.over) { this.simulating = false; this.finishMatch(); this.after(700, () => this.show('result')); return }
    if (isAvatarUp(s)) { this.simulating = false; this.persist({ active: this.active }); this.after(420, () => this.avatarTurn(true)) }
  }
  /** Kabarkan jurus bintang lawan yang terlewat karena simulasinya dilompati. */
  private starNote(from: number): void {
    const p = this.simLog.slice(from).filter((x) => x.jurus).pop()
    if (!p) return
    sound('bintang'); this.toast(`Jurus bintang lawan! ${findPlayer(this.state!, p.batterId).name}: ${p.label}`)
  }
  private simSkip(): void {
    const s = this.state
    if (!s || !this.simulating) return
    $('#vs').innerHTML = ''
    const from = this.simLog.length
    while (!s.over && !isAvatarUp(s)) this.simLog.push(simPlateAppearance(s))
    this.starNote(from)
    this.afterSim()
  }
  private avatarTurn(first: boolean): void {
    const s = this.state!, a = this.active!
    $('#sim').hidden = true; $('#hud').hidden = false; $('#swing').hidden = false
    const margin = score(s, s.side) - score(s, s.side === 0 ? 1 : 0)
    // Makin ketat skornya, makin akhir inningnya, dan makin dekat pelarinya, makin menentukan gilirannya.
    if (!a.turn) a.turn = { state: structuredClone(s), decisions: [], result: '', leverage: Math.max(0, 4 - Math.abs(margin)) * 2 + s.inning * 0.7 + (margin === -1 || margin === 0 ? 2 : 0) + (s.bases[1] || s.bases[2] ? 4 : 0) + (s.bases[0] ? 1 : 0) + s.outs * 0.6 }
    this.persist({ active: a })
    this.pitch(first); if (first && !this.director.turn?.plan.jurus) this.intro(s)
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  private intro(s: MatchState): void {
    const m = score(s, s.side) - score(s, s.side === 0 ? 1 : 0)
    $('#intro').innerHTML = `<div class="intro-card"><b>${esc(batter(s).name)} memukul</b><span>${H.halfName(s)} · ${m === 0 ? `Seri ${score(s, 0)}–${score(s, 1)}` : `${m > 0 ? 'Unggul' : 'Tertinggal'} ${score(s, s.side)}–${score(s, s.side === 0 ? 1 : 0)}`} · ${s.outs} out</span><span>${H.runnersText(s.bases)}</span></div>`
  }
  /** Hasil laga, hadiah, dan penanda klaim ditulis dalam satu pembaruan. */
  private finishMatch(): void {
    this.sting = this.state!.winner === this.state!.userSide ? 'menang' : 'kalah'
    const a = this.active
    if (!a || !this.save.active) return
    const patch: Partial<SaveData> = { active: null, recap: { kind: a.kind, state: a.state }, replay: a.best ?? this.save.replay }
    const foe = a.state.teams[a.state.userSide === 0 ? 1 : 0].clubId
    if (a.state.winner === a.state.userSide && CITIES.some((c) => c.id === foe) && !this.save.beaten.includes(foe)) patch.beaten = [...this.save.beaten, foe]
    if (a.kind === 'piala' && this.save.cup) { const n = completeCup(this.save.cup, a.state); patch.cup = n; if (n !== this.save.cup && n.champion === n.me) patch.cupTitles = this.save.cupTitles + 1 }
    if (a.kind === 'karier' && this.save.career) patch.career = K.completeMatch(this.save.career, a.state, a.decisions)
    else if (a.kind !== 'cepat' && this.save.career) patch.career = K.rewardExtra(this.save.career, a.state)
    if (patch.career?.lastReward?.matchId === a.state.id && patch.career.lastReward.levelUp) { const e = energyNow(this.save.energy, Date.now(), this.energyCap()); patch.energy = { ...e, v: Math.max(e.v, this.energyCap()) } }
    this.persist(patch)
  }
  private newSeed(): number { return (Date.now() ^ (Math.random() * 2 ** 30)) >>> 0 }
  /** Satu laga aktif disimpan pada satu waktu. Minta izin sebelum laga yang belum selesai diganti. */
  private guard(go: () => void): void {
    const a = this.save.active
    if (!a) { go(); return }
    this.pendingStart = go
    this.modal(`<h2>Laga belum selesai</h2><p>${M.MODE_NAME[a.kind]} masih di ${H.halfName(a.state).toLowerCase()}, skor ${score(a.state, 0)}–${score(a.state, 1)}. Memulai laga baru menghapus laga itu.${a.kind === 'karier' || a.kind === 'piala' ? ' Jadwalnya tetap ada dan bisa dimainkan dari awal.' : ''}</p><div class="stack"><button class="btn gold" data-act="resume-match">Lanjutkan laga lama</button><button class="btn" data-act="start-anyway">Mulai yang baru</button><button class="btn ghost" data-act="dismiss">Batal</button></div>`)
  }
  private quickStadium(): string { const q = this.quickCfg; return q.stadium || (q.side || !q.opp ? clubById(this.save.profile.clubId).stadium : clubById(q.opp).stadium) }
  private quickStart(): void {
    const q = this.quickCfg, seed = this.newSeed(), p = this.save.profile
    this.makeQuick(seed, q.opp || pick(stream(seed, 'lawan'), CITIES.filter((c) => c.id !== p.clubId)).id, q.side, q.level, q.stadium)
  }
  makeQuick(seed: number, opp: string, side: 0 | 1, level: Level, stadium = ''): void {
    const p = this.save.profile
    const me = { clubId: p.clubId, lineup: withAvatar(makeSquad(p.clubId, seed, level), avatarPlayer(p, startAttrs())) }, them = { clubId: opp, lineup: makeSquad(opp, seed, level).slice(0, 9) }
    this.startMatch('cepat', createMatch({ id: `cepat-${seed}`, seed, level, stadium: stadium || clubById(side ? p.clubId : opp).stadium, away: side ? them : me, home: side ? me : them, userSide: side, avatarId: AVATAR_ID }))
  }
  /** Avatar dengan atribut karier bila ada, untuk piala dan All Star. */
  private hero(): Player { const c = this.save.career; return c ? avatarPlayer(c.profile, trainedAttrs(c), c.equipped) : avatarPlayer(this.save.profile, startAttrs()) }
  private starMatch(): MatchState { const a = this.save.active; return a?.kind === 'allstar' ? a.state : allStarMatch((this.starSeed ??= this.newSeed()), this.save.profile.clubId, this.hero()) }
  private cupPreview(): MatchState | null { const c = this.save.cup, t = c && nextTie(c), a = this.save.active; return a?.kind === 'piala' ? a.state : c && t ? cupMatch(c, t, this.hero()) : null }
  startAllStar(seed: number): void { this.starSeed = null; this.startMatch('allstar', allStarMatch(seed, this.save.profile.clubId, this.hero())) }
  startCupMatch(): void { const c = this.save.cup, t = c && nextTie(c); if (c && t) this.startMatch('piala', cupMatch(c, t, this.hero())) }

  // ---------- Home Run Derbi ----------
  startDerby(seed = this.newSeed()): void {
    const s = this.drillState(seed), h = this.hero(), l = s.teams[1].lineup
    l[0] = { ...h, power: Math.max(DERBY.power, h.power) }
    s.stadium = 'gelora'; s.derby = true; s.line = [[], [0]]
    this.derby = { seed, marks: [], far: 0 }
    this.enterGame('derbi', s); this.derbyPitch()
    $('#intro').innerHTML = `<div class="intro-card"><b>Home Run Derbi</b><span>${DERBY.pitches} bola, semuanya masuk zona</span></div>`
  }
  private derbyPitch(): void { const g = this.derby; this.pitch(g.marks.length === 0, derbyPlan(g.seed, g.marks.length)) }
  private derbyEnd(): void {
    const g = this.derby, d = this.save.derby, n = homeRuns(g.marks), record = n > d.best
    this.persist({ derby: { best: Math.max(d.best, n), far: Math.max(d.far, g.far), plays: d.plays + 1 } })
    this.director.stop('FINAL'); this.modal(B.derbyResult(this.save, g.marks, g.far, record))
  }

  // ---------- Akun ----------
  private accountView(): A.AccountView { return { user: this.user, ready: this.authReady, busy: this.authBusy, status: this.cloud?.status ?? 'mati', savedAt: this.cloud?.savedAt ?? 0 } }
  /** SDK dimuat di latar; permainan luring tidak menunggunya. */
  private async connect(): Promise<void> {
    const code = cleanCode(new URLSearchParams(location.search).get('duel') ?? '')
    if (code) { this.duelCode = code; history.replaceState(null, '', location.pathname) }
    try {
      const m = await import('./online/firebase')
      this.net = new m.Online(); this.authMessage = m.authMessage
    } catch { this.toast('Fitur online belum bisa dimuat. Periksa internet Anda'); return }
    this.cloud = new CloudSync(this.storage(), this.net, {
      read: () => this.save, canApply: () => this.mode === 'menu' && !this.dueling && !['profile', 'career-new', 'duel'].includes($('#screen').dataset.name ?? ''),
      apply: (d) => this.adopt(d), ask: (cloud, at) => { this.question = { cloud, at }; this.askSave() }, changed: () => this.syncText(),
    })
    this.duel = new DuelSession(this.net, { changed: () => this.duelChanged(), begin: () => this.duelStart(), timeUp: () => this.duelEnd(), decided: (r) => this.duelDecided(r, homeRuns(this.derby.marks)), late: (r, room, side) => this.duelDecided(r, tally(this.duelist(), duelSeed(room), swingsOf(room, side)).hr, true), ranked: () => { this.ranks.at = 0; this.toast('Kemenangan masuk papan peringkat') } })
    this.net.onAccount((u) => {
      this.user = u; this.authReady = true; this.question = null; this.cloud!.link(u?.uid ?? null)
      this.ranks = { step: 'muat', rows: [], mine: null, at: 0 }; if (u && this.duelTab === 'peringkat') void this.loadRanks()
      if (!u) this.quitDuel()
      this.redrawAccount()
      if (this.duelCode && this.mode === 'menu' && $('#screen').dataset.name === 'title') this.show('duel')
    })
    window.setInterval(() => this.duelTick(), 250)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.cloud?.flush() })
    window.addEventListener('online', () => this.cloud?.flush())
  }
  private redrawAccount(): void { const n = $('#screen').dataset.name; if (this.mode === 'menu' && (n === 'title' || n === 'settings' || n === 'duel') && !$('#modal').innerHTML) this.refresh(n) }
  /** Status simpanan berubah sering, jadi hanya teksnya yang diganti. */
  private syncText(): void { const e = document.querySelector<HTMLElement>('[data-sync]'); if (e && this.cloud) { e.textContent = A.statusText(this.accountView()); e.className = `s-${this.cloud.status}` } }
  /** Pasang simpanan dari akun tanpa menandainya sebagai perubahan baru. */
  private adopt(d: SaveData): void {
    const c = this.cloud; this.cloud = null
    this.persist({ ...d, career: d.career ?? K.newCareer(d.profile, this.newSeed()) }); this.cloud = c
    this.draft = { ...this.save.profile }; this.sel = null; this.starSeed = null; this.question = null
    const n = $('#screen').dataset.name; this.show(n && ['settings', 'play', 'shop', 'gym', 'squad', 'season', 'shelf'].includes(n) ? n : 'title')
    this.toast('Progres dari akun sudah dipasang')
  }
  private askSave(): void { const q = this.question; if (!q || this.mode !== 'menu') return; this.modal(A.chooseSave(this.save, q.cloud, q.at)); $('#modal').className = 'save-ask' }
  private async signIn(): Promise<void> {
    if (!this.net || this.authBusy) return
    this.authBusy = true
    // Jendela Google dibuka sebelum layar digambar ulang agar tetap dihitung sebagai klik pemain.
    const p = this.net.signIn(); this.redrawAccount()
    try { await p; this.toast('Berhasil masuk') } catch (e) { const t = this.authMessage(e); if (t) this.toast(t) }
    this.authBusy = false; this.redrawAccount()
  }
  private async erase(): Promise<void> {
    if (!this.net) return
    this.closeModal(); this.cloud?.link(null)
    try { await this.net.erase(); this.cloud?.forget(); this.toast('Akun dan simpanannya sudah dihapus') }
    catch (e) { this.cloud?.link(this.user?.uid ?? null); const t = this.authMessage(e); if (t) this.toast(t) }
  }

  // ---------- Duel Pukulan ----------
  private duelist(): DuelPlayer { const p = this.save.career?.profile ?? this.save.profile; return { uid: this.user?.uid ?? '', name: p.name.trim().slice(0, 14) || 'Senja', hero: p.hero, color: p.color, hand: p.hand, clubId: p.clubId } }
  private duelChanged(): void {
    if (this.dueling) { if (this.duel!.step === 'usai') this.duelResult(); else if (this.state && this.mode === 'derbi') this.duelBoard(); return }
    if (this.duel!.step === 'siap') this.duelTab = 'duel'
    if ($('#screen').dataset.name === 'duel') this.refresh('duel')
  }
  /** Ambil papan peringkat; salinan yang masih baru dipakai lagi. */
  private async loadRanks(): Promise<void> {
    const uid = this.user?.uid, now = Date.now()
    if (!this.net || !uid || (this.ranks.at && now - this.ranks.at < RANK.freshMs)) return
    this.ranks = { ...this.ranks, at: now, step: this.ranks.rows.length ? 'ada' : 'muat' }
    try { const r = await this.net.ranks(uid); if (this.user?.uid !== uid) return; this.ranks = { ...r, step: 'ada', at: now } } catch { this.ranks = { ...this.ranks, step: 'gagal', at: 0 } }
    if ($('#screen').dataset.name === 'duel' && this.duelTab === 'peringkat' && !this.dueling) this.refresh('duel')
  }
  private duelTick(): void {
    const d = this.duel
    if (!d) return
    d.tick()
    if (d.step === 'lobi') return
    const c = document.querySelector('[data-count]'), l = document.querySelector('[data-left]')
    if (c && d.step === 'siap') c.textContent = String(d.countdown || '…')
    if (l && !d.foeGone) l.textContent = D.timeText(d.left)
  }
  private duelMarks(): { marks: DerbyMark[]; foe: DerbyMark[] } { const d = this.duel!, seed = duelSeed(d.room!); return { marks: this.derby.marks, foe: d.foe ? tally(d.foe, seed, d.foeSwings).marks : [] } }
  private duelBoard(): void { const d = this.duel!; if (!d.room || !d.foe) return; const m = this.duelMarks(); D.renderDuelBoard({ me: this.duelist(), foe: d.foe, marks: m.marks, foeMarks: m.foe, left: d.left, gone: d.foeGone }) }
  private duelStart(): void {
    const d = this.duel!, seed = duelSeed(d.room!)
    this.derby = { seed, marks: [], far: 0 }; this.duelCode = ''
    const s = duelState(this.duelist(), seed)
    this.enterGame('derbi', s); this.dueling = true; this.view.avatar = { ...this.avatar(), hero: this.duelist().hero, color: this.duelist().color }
    this.derbyPitch()
    if (document.hidden) this.pause()
  }
  /** Sepuluh bola selesai atau waktu habis. */
  private duelEnd(): void { if (!this.dueling || this.duel!.step !== 'main') return; this.timers = []; this.director.stop('FINAL'); this.closeModal(); if (this.director.clock.paused) { this.director.clock.resume(); suspendAudio(false) } this.duel!.done(); this.duelResult() }
  private duelResult(): void {
    const d = this.duel!
    if (!d.room || !d.foe) return
    const seed = duelSeed(d.room), me = this.duelist(), focus = (document.activeElement as HTMLElement | null)?.dataset.act
    const html = D.duelEnd(me, d.foe, tally(me, seed, d.swings), tally(d.foe, seed, d.foeSwings), d.result, { gone: d.foeGone, next: !!d.room.next, foeLeft: !!d.room.left?.[d.side === 'host' ? 'guest' : 'host'] })
    if (html === this.duelHtml && $('#modal').innerHTML) return
    this.duelHtml = html; this.modal(html); $('#modal').className = 'duel-win'
    const l = document.querySelector('#modal [data-left]'); if (l) l.textContent = D.timeText(d.left)
    if (focus) document.querySelector<HTMLElement>(`#modal [data-act="${focus}"]`)?.focus()
  }
  private duelHtml = ''
  private duelDecided(r: DuelResult, n: number, late = false): void {
    const d = this.save.duel, k = r.verdict === 'menang' ? 'w' : r.verdict === 'kalah' ? 'l' : 'd'
    this.persist({ duel: { ...d, [k]: d[k] + 1, best: Math.max(d.best, n) } })
    if (late) { this.toast(k === 'w' ? 'Duel tadi Anda menangkan' : k === 'l' ? 'Duel tadi dimenangkan lawan' : 'Duel tadi berakhir seri'); if ($('#screen').dataset.name === 'duel' && this.duel!.step === 'lobi') this.refresh('duel') } else sound(k === 'w' ? 'menang' : k === 'l' ? 'kalah' : 'tepuk')
  }
  /** Keluar di tengah duel dihitung kalah. */
  private quitDuel(): void { if (this.duel && this.duel.step !== 'lobi' && this.duel.quit()) this.persist({ duel: { ...this.save.duel, l: this.save.duel.l + 1 } }); if (this.duel) this.duel.error = '' }
  private async shareDuel(): Promise<void> {
    const code = this.duel?.code
    if (!code) return
    const url = `${location.origin}${location.pathname}?duel=${code}`, text = `Lawan aku di Liga Senja! Kode ruang: ${code}`
    try { if (navigator.share && matchMedia('(hover:none)').matches) await navigator.share({ title: 'Liga Senja', text, url }); else { await navigator.clipboard.writeText(`${text}\n${url}`); this.toast('Tautan duel disalin') } }
    catch (e) { if ((e as Error).name !== 'AbortError') this.toast(`Tidak bisa menyalin. Kirim kode ${code}`) }
  }

  // ---------- Adegan & Baca Ulang ----------
  startScenario(seed?: number): void {
    const s = openingScene(avatarPlayer(this.save.profile, startAttrs()), seed)
    this.enterGame('adegan', s); this.pitch(true); this.intro(s)
    $('#tools').innerHTML = `<button class="btn ghost" data-act="scenario">Ulang adegan</button>`
  }
  private startReread(): void {
    const rec = this.save.replay
    if (!rec) return
    const copy = structuredClone(rec.state)
    this.reread = null; this.enterGame('baca', copy); this.reread = { rec, ix: 0 }; this.newDecisions = []
    this.pitch(true); this.intro(copy)
    $('#tools').innerHTML = `<button class="btn ghost" data-act="reread">Ulang giliran</button>`
  }
  private sceneEnd(o: Outcome): void {
    const s = this.state!, r = H.describe(o, true), re = this.mode === 'baca', win = s.over ? s.winner === s.userSide : null
    const cmp = re ? `<table class="table cmp"><thead><tr><th>Pitch</th><th>Dulu</th><th>Sekarang</th></tr></thead><tbody>${this.compareRows()}</tbody></table><p class="note">Hasil asli, klasemen, XP, dan koin tidak berubah.</p>` : ''
    this.director.stop('FINAL')
    this.modal(`<h2>${r.title}</h2><p>${esc(r.sub)}</p><p class="big-score">${clubById(s.teams[0].clubId).short} ${score(s, 0)}–${score(s, 1)} ${clubById(s.teams[1].clubId).short}</p><p>${win == null ? `${s.outs} out. ${H.runnersText(s.bases)}.` : win ? 'Walk-off, laga dimenangkan.' : 'Laga berakhir dengan kekalahan.'}</p>${cmp}
    <div class="row"><button class="btn ghost" data-act="${re ? 'recap' : 'title'}">${re ? 'Ke rekap' : 'Menu utama'}</button><button class="btn gold" data-act="${re ? 'reread' : 'scenario'}">Coba lagi</button></div>`)
  }
  private newDecisions: string[] = []
  private compareRows(): string {
    const old = this.reread!.rec.decisions, f = (d?: string): string => d ?? '–'
    const t = (d: K.Decision | undefined): string => (d ? (d.swing == null ? 'Ditahan' : `${d.swing - d.ideal > 0 ? '+' : ''}${Math.round(d.swing - d.ideal)} ms`) : '–')
    return Array.from({ length: Math.max(old.length, this.newDecisions.length) }, (_, i) => `<tr><td>${i + 1}${old[i] ? ` ${PITCH_NAME[old[i]!.type as PitchType]}` : ''}</td><td>${t(old[i])}</td><td>${f(this.newDecisions[i])}</td></tr>`).join('')
  }

  // ---------- Latihan ----------
  private drillState(seed: number): MatchState {
    const p = this.save.career?.profile ?? this.save.profile, c = this.save.career, attrs = c ? trainedAttrs(c) : startAttrs()
    const home = makeSquad(p.clubId, 7, 'pesisir').slice(0, 8), opp = p.clubId === 'sby' ? 'jkt' : 'sby'
    home.unshift(avatarPlayer(p, attrs, c?.equipped))
    const s = createMatch({ id: `latihan-${seed}-${Date.now()}`, seed, level: 'pesisir', stadium: 'festival', away: { clubId: opp, lineup: makeSquad(opp, 7, 'pesisir').slice(0, 9) }, home: { clubId: p.clubId, lineup: home }, userSide: 1, avatarId: AVATAR_ID })
    s.side = 1; s.line = [[0], [0]]
    return s
  }
  startPractice(): void {
    const st = this.drillState(this.cfg.seed); st.power = { charge: POWER.max, combo: 0, armed: null }; this.enterGame('latihan', st); this.drillNo = 0; this.lastPlan = null; this.repeatNext = false
    this.practiceOpen = window.innerHeight > 500 && window.innerWidth > 700
    this.drill = T.newDrillStats(); this.hud(); this.practiceTools(); this.nextDrill(true)
    $('#hint').innerHTML = T.bubble('pelatih', 'Bola dalam kotak diayun, bola luar ditahan.')
  }
  private drillPlan(): PitchPlan {
    const c = this.cfg, n = this.drillNo++, base = planPitch({ seed: c.seed, pitchNo: n, balls: 0, level: 'nasional', recent: [] })
    const loc = LOCS[c.loc]
    if (c.type === 'jurus') { const p = applyJurus(loc ? { ...base, x: loc[0], y: loc[1] } : base, (['api', 'gaib', 'liuk'] as const)[n % 3]!); return { ...p, flightMs: Math.round(p.flightMs * c.speed) } }
    const type = c.type === 'acak' ? base.type : c.type
    return { ...base, type, x: loc ? loc[0] : base.x, y: loc ? loc[1] : base.y, flightMs: Math.round((c.type === 'acak' ? base.flightMs : PITCH.flight[type]) * c.speed) }
  }
  private nextDrill(first = false): void {
    this.timers = []
    const plan = this.repeatNext && this.lastPlan ? this.lastPlan : this.drillPlan()
    this.repeatNext = false; H.showTimeline(null); this.pitch(first, plan)
  }
  private practiceAfter(o: Outcome): void { $('#hint').innerHTML = T.bubble('pelatih', T.coachTip(o)); this.practiceTools(); this.after(1500, () => this.nextDrill()) }
  private repeatDrill(): void {
    if (this.mode === 'tutorial') { if (this.lastPlan) { this.timers = []; this.tutorPitch(this.lastPlan) } return }
    if (this.mode !== 'latihan' || !this.lastPlan || this.director.phase === 'FIELD') return
    this.repeatNext = true; this.nextDrill()
  }
  private practiceTools(): void {
    $('#tools').innerHTML = T.drillTools(this.cfg, this.practiceOpen, !!this.lastPlan)
    $('#tools details').addEventListener('toggle', (e) => { this.practiceOpen = (e.target as HTMLDetailsElement).open })
  }

  // ---------- Tutorial ----------
  startTutorial(step = 0): void {
    this.enterGame('tutorial', this.drillState(11)); this.tutor = { step, balls: [], ix: 0, right: 0, deltas: [], total: 0, marks: [] }; this.lastPlan = null
    this.tutorStep()
  }
  private tutorHint(t: string, mood: 'senang' | 'kaget' | 'sedih'): void { $('#hint').innerHTML = T.verdictBubble(`sari-${mood}`, t, mood === 'senang') }
  private tutorTools(): void { $('#tools').innerHTML = `<div class="row"><button class="btn" data-act="repeat" ${this.lastPlan ? '' : 'disabled'}>Ulangi bola</button><button class="btn ghost" data-act="tutor-next">${this.tutor.step >= 2 ? 'Selesai' : 'Lanjut'}</button></div>` }
  private plan(type: PitchType, x: number, y: number, flightMs: number): PitchPlan { return { type, x, y, flightMs, windupMs: 850, bend: 1, seed: 3 } }
  private tutorStep(): void {
    const t = this.tutor, s = this.state!
    s.balls = 0; s.strikes = 0; this.lastPlan = null; this.timers = []; this.tutorTools()
    if (t.step === 0) { $('#hint').innerHTML = T.lesson(0, 'Ayun saat dua garis bertemu.'); this.tutorPitch(this.plan('fastball', 0, 0, PITCH.tutorialFlightMs), true) }
    else if (t.step === 1) { $('#hint').innerHTML = T.lesson(1, 'Biarkan lewat.', 'Bola luar yang diayun selalu menjadi strike.'); this.tutorPitch(this.plan('fastball', 1.42, 0.1, 900), true) }
    else {
      const r = stream(mix(Date.now()), 'tutor'), kinds: PitchType[] = ['changeup', 'fastball', 'changeup', 'fastball', r() < 0.5 ? 'changeup' : 'fastball']
      kinds.sort(() => r() - 0.5)
      const outside = new Set([Math.floor(r() * 2), 2 + Math.floor(r() * 3)])
      t.balls = kinds.map((k, i) => (outside.has(i) ? this.plan(k, r() < 0.5 ? -1.4 : 1.4, r() * 0.6 - 0.3, PITCH.flight[k]) : this.plan(k, r() * 1.2 - 0.6, r() * 1.1 - 0.55, PITCH.flight[k])))
      t.ix = 0; t.right = 0; t.deltas = []; t.total = 0; t.marks = []
      $('#hint').innerHTML = ''; this.tutorPitch(t.balls[0]!, true)
    }
  }
  private tutorPitch(p: PitchPlan, first = false): void { H.showTimeline(null); this.pitch(first, p) }
  private tutorAfter(o: Outcome): void {
    const t = this.tutor; this.tutorTools()
    if (t.step === 0) {
      const hit = o.verdict.grade === 'GOOD' || o.verdict.grade === 'PERFECT' || o.verdict.grade === 'FOUL'
      if (hit) { this.tutorHint('Kena! Bat butuh sekejap untuk sampai, jadi tekan tepat saat garis bertemu.', 'senang'); this.after(1900, () => { t.step = 1; this.tutorStep() }) }
      else { this.tutorHint(o.verdict.delta == null ? 'Belum diayun. Tekan Spasi, klik, atau tombol Ayun saat dua garis bertemu.' : 'Terlalu cepat. Tunggu cincin sampai ke sasaran.', 'kaget'); this.after(1500, () => this.tutorPitch(o.plan)) }
    } else if (t.step === 1) {
      if (o.kind === 'BALL') { this.tutorHint('Benar. Lihat papan skor, B naik dari 0 ke 1.', 'senang'); this.after(2000, () => { t.step = 2; this.tutorStep() }) }
      else { this.tutorHint('Itu mengejar bola luar. Garis biru putus-putus berarti tahan.', 'sedih'); this.state!.balls = 0; this.after(1700, () => this.tutorPitch(o.plan)) }
    } else {
      const swung = o.verdict.delta != null, z = inZone(o.plan)
      if (swung === z) t.right++
      if (swung && z) t.deltas.push(o.verdict.delta!)
      t.total++; t.ix++
      if (t.ix < t.balls.length) this.after(900, () => this.tutorPitch(t.balls[t.ix]!)); else this.after(700, () => this.tutorDone())
    }
  }
  private tutorDone(): void {
    const t = this.tutor
    this.persist({ tutorialDone: true }); this.director.stop('FINAL')
    this.modal(T.tutorResult({ ...t, windows: windowsFor(batterNow(this.state!).contact, batterNow(this.state!).perk) }))
  }

  // ---------- Pause ----------
  private modal(html: string): void { $('#modal').innerHTML = `<div class="dialog paper" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`; $('#modal .dialog').focus() }
  private closeModal(): void { $('#modal').innerHTML = ''; $('#modal').className = ''; window.clearInterval(this.countdown); this.countdown = 0; this.pausedByUser = false }
  pause(): void {
    if (this.mode === 'menu' || this.director.phase === 'FINAL' && !this.simulating) return
    if (this.pausedByUser) return
    this.director.clock.pause(); suspendAudio(true)
    window.clearInterval(this.countdown); this.countdown = 0; this.pausedByUser = true
    this.pauseModal()
  }
  private pauseModal(): void {
    const m = this.mode, a = this.active, t = this.tutor, g = this.derby
    const mode = m === 'laga' ? M.MODE_NAME[a?.kind ?? 'cepat'] : { latihan: 'Latihan bebas', tutorial: 'Tutorial', derbi: this.dueling ? 'Duel Pukulan' : 'Home Run Derbi', adegan: 'Adegan 3–4', baca: 'Baca Ulang', menu: '' }[m]
    const note = m === 'tutorial' ? `Langkah ${t.step + 1} dari 3: ${T.STEP[t.step]}` : this.dueling ? 'Waktu duel tetap berjalan. Keluar sekarang dihitung kalah.' : m === 'derbi' ? `${homeRuns(g.marks)} home run dari ${g.marks.length} bola` : `${this.drill.balls} bola, ${this.drill.right} keputusan zona benar`
    $('#modal').className = 'pause'
    this.modal(pauseMenu({ settings: this.save.settings, profile: this.save.profile, state: this.state!, mode, note, match: m === 'laga' || m === 'adegan' || m === 'baca', saved: m === 'laga' }))
  }
  /** Pengaturan bisa diubah dari layarnya sendiri atau dari jendela jeda tanpa kehilangan fokus. */
  private redrawSettings(): void {
    if (!this.pausedByUser) return this.refresh('settings')
    const f = document.activeElement as HTMLElement | null, q = f?.dataset.act ? ['act', 'k', 'v'].filter((k) => f.dataset[k] != null).map((k) => `[data-${k}="${CSS.escape(f.dataset[k]!)}"]`).join('') : '', y = document.querySelector('.halt-set')?.scrollTop ?? 0, y2 = document.querySelector('.halt-body')?.scrollTop ?? 0
    this.pauseModal(); document.querySelector('.halt-set')?.scrollTo(0, y); document.querySelector('.halt-body')?.scrollTo(0, y2)
    if (q) document.querySelector<HTMLElement>(`#modal ${q}`)?.focus({ preventScroll: true })
  }
  private resume(): void {
    if (!this.pausedByUser || this.countdown) return
    let n = 3
    const show = (): void => { $('#modal').className = 'count'; $('#modal').innerHTML = countdown(n) }
    show()
    this.countdown = window.setInterval(() => { if (--n > 0) show(); else { this.closeModal(); this.director.clock.resume(); suspendAudio(false) } }, PHASE.resumeCountMs / 3)
  }

  // ---------- Peristiwa ----------
  private listen(): void {
    document.addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-act]'); if (b && !(b as HTMLButtonElement).disabled) { unlockAudio(); sound('ui'); this.act(b.dataset.act!, b.dataset) } })
    for (const ev of ['pointerdown', 'keydown'] as const) window.addEventListener(ev, () => unlockAudio(), { once: true })
    document.addEventListener('change', (e) => { const t = e.target as HTMLInputElement, k = t.dataset.cfg; if (!k) return; const c = this.cfg as unknown as Record<string, string | number>; c[k] = k === 'speed' ? Number(t.value) : k === 'seed' ? Math.max(0, Math.floor(Number(t.value) || 0)) : t.value; if (k === 'seed') this.drillNo = 0; t.blur() })
    document.addEventListener('input', (e) => { const t = e.target as HTMLInputElement; if (t.id === 'p-name') { this.draft.name = t.value; $('#me-name').textContent = t.value.trim() || 'Senja' } })
    document.addEventListener('submit', (e) => { const f = e.target as HTMLFormElement; if (f.dataset.form !== 'duel-join') return; e.preventDefault(); this.act('duel-join', {}) })
    window.addEventListener('keydown', (e) => {
      if (e.repeat || (e.target instanceof HTMLInputElement)) return
      if (e.code === 'Escape' || e.code === 'KeyP') { if (this.pausedByUser) this.resume(); else this.pause() }
      if (e.code === 'KeyR') this.repeatDrill()
      if (e.code === 'KeyE') this.boost(ultId(this.view.avatar.hero))
      const n = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)
      if (n >= 0) this.boost(BOOSTS[n]!.id)
    })
    const away = (): void => { if (this.mode !== 'menu') { if (this.countdown) { window.clearInterval(this.countdown); this.countdown = 0; this.pausedByUser = false } this.pause() } }
    document.addEventListener('visibilitychange', () => { if (document.hidden) away(); if (this.mode === 'menu') suspendAudio(document.hidden) })
    window.addEventListener('blur', away)
    window.setInterval(() => { this.tickEnergy(); this.tickGym(); tickAmbience(this.mode !== 'menu' && !this.simulating) }, 1000)
    matchMedia('(orientation: portrait)').addEventListener('change', away)
  }
  private act(a: string, d: DOMStringMap): void {
    const v = d.v ?? '', c = this.save.career
    switch (a) {
      case 'title': this.strip = 0; this.show(a); break
      case 'season': this.seasonTab = v ? 'jadwal' : 'klasemen'; this.seasonRound = v ? Math.min(13, Number(v)) : null; this.show('season'); break
      case 'season-tab': this.seasonTab = v as SeasonTab; this.seasonRound = null; this.refresh('season'); break
      case 'season-round': this.seasonRound = Number(v); this.refresh('season'); break
      case 'quick': this.quickTab = 'lawan'; this.show(a); break
      case 'quick-tab': this.quickTab = v as QuickTab; this.refresh('quick'); break
      case 'hub': case 'settings': case 'play': case 'shop': case 'shelf': case 'derby': this.show(a); break
      case 'account': this.show('settings'); break
      case 'sign-in': void this.signIn(); break
      case 'sign-out': this.question = null; this.closeModal(); void (this.cloud?.drain() ?? Promise.resolve()).then(() => this.net?.signOut()).then(() => this.toast('Sudah keluar. Progres tetap ada di perangkat ini')); break
      case 'sync-now': this.cloud?.check(); break
      case 'sync-ask': this.askSave(); break
      case 'sync-pick': this.question = null; this.closeModal(); void this.cloud?.choose(v === 'akun' ? 'akun' : 'perangkat', freshSave).then(() => this.redrawAccount()); break
      case 'erase-ask': this.modal(A.eraseModal()); break
      case 'erase': void this.erase(); break
      case 'duel': if (!this.duel) { this.toast('Fitur online belum siap'); break } this.quitDuel(); this.duelTab = 'duel'; this.show('duel'); break
      case 'duel-tab': this.duelTab = v as D.DuelTab; if (v === 'peringkat') void this.loadRanks(); this.refresh('duel'); break
      case 'rank-retry': void this.loadRanks(); this.refresh('duel'); break
      case 'duel-search': void this.duel?.search(this.duelist()); break
      case 'duel-host': void this.duel?.host(this.duelist()); break
      case 'duel-join': { const code = cleanCode($<HTMLInputElement>('#duel-code').value); this.duelCode = code; if (code.length < 5) { this.toast('Kode terdiri dari lima huruf atau angka'); break } void this.duel?.join(this.duelist(), code); break }
      case 'duel-cancel': this.quitDuel(); this.duelCode = ''; this.refresh('duel'); break
      case 'duel-share': void this.shareDuel(); break
      case 'duel-again': { const d = this.duel!, from = d.code, next = d.room?.next, foe = d.foe?.name ?? ''; d.quit(); this.show('duel'); if (next) void d.join(this.duelist(), next); else void d.host(this.duelist(), from, foe); break }
      case 'allstar': this.starTab = regionOf(this.save.profile.clubId); this.show(a); break
      case 'star-tab': this.starTab = v as Region; this.refresh('allstar'); break
      case 'q-set': { this.quickCfg = { ...this.quickCfg, [d.k!]: d.k === 'side' ? Number(v) : v }; const at = document.querySelector<HTMLElement>(`[data-act=q-set][data-k="${d.k}"]:focus`) != null; this.refresh('quick'); if (at) document.querySelector<HTMLElement>(`[data-act=q-set][data-k="${d.k}"][data-v="${v}"]`)?.focus({ preventScroll: true }); break }
      case 'cup': if (!this.save.cup) this.persist({ cup: newCup(this.save.profile.clubId, this.newSeed()) }); this.show('cup'); break
      case 'cup-new': this.persist({ cup: newCup(this.save.profile.clubId, this.newSeed()) }); this.show('cup'); break
      case 'cup-play': if (this.save.active?.kind === 'piala') this.playActive(); else this.paid(() => this.startCupMatch()); break
      case 'allstar-start': this.paid(() => this.startAllStar(this.starSeed ?? this.newSeed())); break
      case 'derby-start': this.closeModal(); this.startDerby(); break
      case 'start-anyway': { const go = this.pendingStart; this.pendingStart = null; this.closeModal(); go?.(); break }
      case 'dismiss': this.pendingStart = null; this.closeModal(); break
      case 'recap': if (this.save.recap) this.show('result'); break
      case 'squad': this.sel = null; this.show('squad'); break
      case 'practice': if (this.save.tutorialDone) this.startPractice(); else this.startTutorial(); break
      case 'practice-free': this.startPractice(); break
      case 'tutorial': this.startTutorial(); break
      case 'tutorial-3': this.startTutorial(2); break
      case 'tutor-next': if (this.tutor.step >= 2) { this.persist({ tutorialDone: true }); this.startPractice() } else { this.tutor.step++; this.tutorStep() } break
      case 'drill-set': { const c = this.cfg as unknown as Record<string, string | number>; c[d.k!] = d.k === 'speed' ? Number(v) : v!; this.practiceTools(); break }
      case 'repeat': this.repeatDrill(); break
      case 'scenario': this.startScenario(); break
      case 'reread': this.startReread(); break
      case 'boost': this.boost(v as BoostId); break
      case 'quick-start': this.guard(() => this.quickStart()); break
      case 'rematch': { const r = this.save.recap?.state; if (r && this.save.recap!.kind === 'allstar') this.paid(() => this.startAllStar(mix(r.seed, 'ulang'))); else if (r) this.makeQuick(mix(r.seed, 'ulang'), r.teams[r.userSide === 0 ? 1 : 0].clubId, r.userSide!, r.level, r.stadium); break }
      case 'resume-match': this.playActive(); break
      case 'career': if (!this.save.started) { this.draft = { ...this.save.profile }; this.show('career-new') } else { this.seasonTab = 'karier'; this.show('season') } break
      case 'career-create': { const p = this.cleanDraft(); this.applyProfile(p); this.persist({ started: true }); this.act('career', {}); break }
      case 'career-play': {
        if (this.save.active?.kind === 'karier') { this.playActive(); break }
        const go = (): void => { const f = K.nextFixture(this.save.career!); if (f) this.startMatch('karier', K.matchFor(this.save.career!, f)) }
        this.paid(go); break
      }
      case 'season-next': this.setCareer(K.startNextSeason(c!)); this.act('career', {}); break
      case 'profile': this.draft = { ...(c?.profile ?? this.save.profile) }; this.show('profile'); break
      case 'profile-save': { const p = this.cleanDraft(); if (this.save.started) p.clubId = c!.profile.clubId; this.applyProfile(p); this.show('title'); this.toast('Profil disimpan'); break }
      case 'p-hand': this.draft.hand = v as Hand; this.press(a, v); break
      case 'p-hero': this.draft.hero = v as HeroId; this.redraft(); break
      case 'p-color': this.draft.color = v; this.press(a, v); break
      case 'p-club': if (this.save.started) { this.toast('Klub karier tetap selama karier berjalan'); break } this.draft.clubId = v; this.draft.color = clubById(v).primary; this.redraft(); break
      case 'assist': this.setting({ assist: v as Settings['assist'] }); if (this.pausedByUser && this.director.turn) this.director.turn.assist = this.assist(this.director.turn.state.level); this.redrawSettings(); break
      case 'vol': this.setting({ [d.k as 'music' | 'crowd']: Number(v) as Vol }); this.redrawSettings(); if (d.k === 'crowd' && !this.pausedByUser) sound('tepuk'); break
      case 'set': { const k = d.k as 'mute' | 'reduceMotion' | 'leftButton'; this.setting({ [k]: !this.save.settings[k] }); this.redrawSettings(); break }
      case 'lineup-pick':
        // Lineup terkunci dan sesama cadangan hanya berpindah kartu yang dilihat.
        if (!this.sel || (this.sel !== v && (this.save.active?.kind === 'karier' || ![this.sel, v].some((id) => c!.lineup.includes(id))))) this.sel = v; else { if (this.sel !== v) { const n = K.changeLineup(c!, this.sel, v); if (n === c) this.toast('Avatar harus tetap di lineup'); else this.setCareer(n) } this.sel = null }
        this.refresh('squad'); break
      case 'train': this.setCareer(K.trainAttr(c!, v as Attr)); this.refresh('shop'); break
      case 'buy': this.setCareer(K.buyGear(c!, v)); this.refresh('shop'); break
      case 'equip': this.setCareer(K.equipGear(c!, v)); this.refresh('shop'); break
      case 'recruit': this.setCareer(K.recruit(c!, v)); this.refresh('shop'); break
      case 'shop-tab': this.shopView = { ...this.shopView, tab: v as U.ShopTab, bag: false }; this.refresh('shop'); break
      case 'shop-bag': this.shopView = { ...this.shopView, bag: v === '1', ...(v === '1' ? {} : { tab: 'gear' as const }) }; this.refresh('shop'); break
      case 'shop-slot': this.shopView = { ...this.shopView, slot: v as U.ShopView['slot'], tab: 'gear' }; this.refresh('shop'); break
      case 'shelf-bat': this.shopView = { ...this.shopView, bag: v === '1', tab: 'gear', slot: 'bat' }; this.show('shop'); break
      case 'scout': this.shopView = { ...this.shopView, bag: false, tab: 'deck' }; this.show('shop'); break
      case 'attr-reset': this.setCareer(K.resetAttrs(c!)); this.refresh('shop'); this.toast('Semua poin dikembalikan'); break
      case 'wear': { const p = { ...c!.profile, hero: v as HeroId }; this.applyProfile(p); this.refresh('shop'); break }
      case 'stat-tab': this.statTab = v === 'total' ? 'total' : 'musim'; this.refresh('title'); break
      case 'strip': this.strip += Number(v); this.refresh('title'); break
      case 'goal': this.setCareer(K.claimGoal(c!, v as K.GoalId)); this.refresh($('#screen').dataset.name!); this.toast(`Target tercapai, +${GOALS.coins} koin`); break
      case 'gym': this.gymLast = null; this.show('gym'); break
      case 'gym-open': this.gymOpen = { id: v as ProgramId, pick: 'j1' }; this.gymModal(); break
      case 'gym-pick': this.gymOpen = { id: v as ProgramId, pick: d.k! }; this.gymModal(); document.querySelector<HTMLElement>(`[data-act=gym-pick][data-k="${d.k}"]`)?.focus(); break
      case 'gym-start': {
        // Koin dan waktu mulai disimpan bersama, jadi menutup browser tidak menghilangkan sesi.
        const n = startDrill(c!, v as ProgramId, d.k!, Date.now()); if (n === c) break
        this.setCareer(n); this.gymLast = v as ProgramId; this.refresh('gym'); this.toast('Sesi dimulai'); sound('step'); break
      }
      case 'gym-cancel': { const n = cancelDrill(c!, v as ProgramId, Date.now()); if (n !== c) { this.setCareer(n); this.refresh('gym'); this.toast('Sesi dibatalkan, koin kembali') } break }
      case 'gym-claim': {
        const id = v as ProgramId, now = Date.now(), r = running(c!, id, now), n = claimDrill(c!, id, now); if (!r || n === c) break
        const lv = levelOf(K.lifeXp(n)).level, up = lv > levelOf(K.lifeXp(c!)).level, star = mastery(n, id).stars > mastery(c!, id).stars, cap = maxEnergy(n), e = energyNow(this.save.energy, now, cap)
        this.persist({ career: n, ...(up ? { energy: { ...e, v: Math.max(e.v, cap) } } : {}) }); this.gymLast = id; this.refresh('gym'); sound(star || up ? 'cheer' : 'step')
        this.toast(`+${r.drill.pts} kemahiran, +${r.drill.xp} XP${star ? '. Bintang baru!' : ''}${up ? ` Naik ke level ${lv}!` : ''}`); break
      }
      case 'shop-n': this.shopView = { ...this.shopView, n: v === '5' ? 5 : 1 }; this.refresh('shop'); break
      case 'rates': this.modal(U.rates()); break
      case 'pack': {
        const o = openPacks(c!, v, this.shopView.n)
        if (!o) { this.toast('Koin atau tempat di skuad tidak cukup'); break }
        // Kartu disimpan sebelum animasi, jadi menutup browser tidak menghilangkannya.
        this.setCareer(o.career); this.show('shop'); this.modal(U.reveal(o.cards, v, openPacks(o.career, v, this.shopView.n) != null)); $('#modal').className = 'cards-in'; sound('cheer'); break
      }
      case 'release': this.setCareer(releasePlayer(c!, v)); this.sel = null; this.refresh('squad'); break
      case 'train-tab': this.show('shop'); break
      case 'energy': this.modal(U.energyModal(this.save, false)); break
      case 'coins': this.modal(U.coinsModal(this.save)); break
      case 'refill': { const e = energyNow(this.save.energy, Date.now(), this.energyCap()); if (e.v < this.energyCap() && c!.coins >= ACCOUNT.refillCoins) { this.persist({ energy: { v: this.energyCap(), at: e.at }, career: { ...c!, coins: c!.coins - ACCOUNT.refillCoins } }); this.closeModal(); this.refresh($('#screen').dataset.name!); this.toast('Energi penuh') } break }
      case 'daily': { const k = dayKey(new Date()); if (this.save.daily !== k) { this.persist({ daily: k, career: { ...c!, coins: c!.coins + ACCOUNT.dailyCoins } }); this.closeModal(); this.refresh('title'); this.toast(`+${ACCOUNT.dailyCoins} koin`) } break }
      case 'fullscreen': void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => this.toast('Layar penuh tidak tersedia')); break
      case 'sim-speed': this.simSpeed = Number(v); this.simNext = Math.min(this.simNext, this.director.clock.now() + PHASE.cpuTurnMs / this.simSpeed); this.drawSim(); break
      case 'sim-skip': this.simSkip(); break
      case 'skip-field': this.director.skip(); $('#skip').blur(); break
      case 'pause': this.pause(); break
      case 'resume': this.resume(); break
      case 'quit': { const k = this.active?.kind; this.show(k === 'piala' ? 'cup' : 'title'); break }
      case 'keep-portrait': $('#rotate').classList.add('off'); break
    }
  }
  private applyProfile(p: Profile): void {
    const c = this.save.career!, moved = p.clubId !== c.profile.clubId
    this.persist({ profile: p, career: this.save.started ? { ...c, profile: p } : K.rebase(c, p), ...(moved ? { cup: null, ...(this.save.active?.kind === 'piala' ? { active: null } : {}) } : {}) })
  }
  private press(a: string, v: string): void { document.querySelectorAll<HTMLElement>(`[data-act="${a}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))) }
  /** Kartu, stadion, dan warna klub mengikuti rancangan profil. */
  private redraft(): void { this.refresh($('#screen').dataset.name!) }
  private cleanDraft(): Profile { return { ...this.draft, name: this.draft.name.trim().slice(0, 14) || 'Senja' } }
  private setting(p: Partial<Settings>): void { this.persist({ settings: { ...this.save.settings, ...p } }); setMuted(this.save.settings.mute); setVolumes(this.save.settings.music, this.save.settings.crowd); this.view.reduceMotion = this.reduced(); this.calm() }
  /** Animasi antarmuka ikut berhenti saat "Kurangi gerak" menyala. */
  private calm(): void { $('#app').toggleAttribute('data-calm', this.reduced()) }
}
