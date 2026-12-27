/** Satu jam permainan monoton. Berhenti saat pause; timestamp input dikonversi ke jam yang sama. */
export class GameClock {
  private base = 0
  private since: number
  private running = true
  constructor(private readonly source: () => number = () => performance.now()) { this.since = source() }
  now(): number { return this.running ? this.base + (this.source() - this.since) : this.base }
  /** Ubah timestamp event browser (basis performance.now) ke jam permainan. */
  at(stamp: number): number { return this.running ? this.base + Math.max(0, stamp - this.since) : this.base }
  get paused(): boolean { return !this.running }
  pause(): void { if (this.running) { this.base = this.now(); this.running = false } }
  resume(): void { if (!this.running) { this.since = this.source(); this.running = true } }
}
