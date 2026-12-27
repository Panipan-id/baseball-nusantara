export const esc = (s: string | number): string => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export const $ = <T extends HTMLElement = HTMLElement>(sel: string, root: ParentNode = document): T => { const e = root.querySelector<T>(sel); if (!e) throw new Error(`Elemen ${sel} tidak ada`); return e }
export const asset = (p: string): string => `${import.meta.env.BASE_URL}assets/${p}.webp`
export const signed = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(Math.round(n))}`
/** Tombol X merah yang menutup layar. */
export const close = (label: string, to = 'title'): string => `<button class="close" data-act="${to}" aria-label="${label}"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`
