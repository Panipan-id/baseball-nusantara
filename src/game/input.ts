/** Satu jalur input ayun: Spasi, klik kiri di arena, dan tombol Ayun. */
export function bindSwing(arena: HTMLElement, button: HTMLElement, enabled: () => boolean, onSwing: (stamp: number) => void): () => void {
  let held = false
  const isUi = (t: EventTarget | null): boolean => t instanceof Element && !!t.closest('button,a,input,select,textarea,[role=dialog]')
  const stamp = (e: Event): number => (e.timeStamp > 0 ? e.timeStamp : performance.now())
  const down = (e: KeyboardEvent): void => {
    if (e.code !== 'Space') return
    const t = e.target
    if (t instanceof Element && t.closest('input,select,textarea,[role=dialog]')) return
    if (!enabled()) return
    // Cegah Spasi menekan tombol yang sedang fokus atau menggulir halaman.
    e.preventDefault()
    if (e.repeat || held) return
    held = true
    onSwing(stamp(e))
  }
  const up = (e: KeyboardEvent): void => { if (e.code === 'Space') { held = false; if (enabled() && !(e.target instanceof Element && e.target.closest('[role=dialog]'))) e.preventDefault() } }
  const point = (e: PointerEvent): void => {
    if (!enabled() || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return
    if (e.currentTarget !== button && isUi(e.target)) return
    e.preventDefault()
    e.stopPropagation()
    onSwing(stamp(e))
  }
  // Di layar sentuh hanya tombol Ayun yang memukul, agar sentuhan tak sengaja tidak terhitung.
  const arenaPoint = (e: PointerEvent): void => { if (e.pointerType === 'mouse') point(e) }
  const blur = (): void => { held = false }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', blur)
  arena.addEventListener('pointerdown', arenaPoint)
  button.addEventListener('pointerdown', point)
  return () => {
    window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur)
    arena.removeEventListener('pointerdown', arenaPoint); button.removeEventListener('pointerdown', point)
  }
}
