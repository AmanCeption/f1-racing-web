import { get, set, del } from 'idb-keyval';

export interface LeaderboardEntry {
  teamName: string;
  points: number;
  season: number;
  updatedAt: number;
}

export interface GameRepository {
  loadCareer<T>(slotKey: string): Promise<T | null>;
  saveCareer<T>(slotKey: string, state: T): Promise<void>;
  deleteCareer(slotKey: string): Promise<void>;
  submitResult(entry: LeaderboardEntry): Promise<void>;
  getLeaderboard(): Promise<LeaderboardEntry[]>;
}

const LB_KEY = 'f1rm_leaderboard_v1';

export class LocalRepository implements GameRepository {
  public async loadCareer<T>(slotKey: string): Promise<T | null> {
    try {
      const val = await get<T>(slotKey);
      if (val) return val;
    } catch {}
    try {
      const raw = localStorage.getItem(slotKey);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  public async saveCareer<T>(slotKey: string, state: T): Promise<void> {
    try {
      await set(slotKey, state);
    } catch {}
    try {
      localStorage.setItem(slotKey, JSON.stringify(state));
    } catch {}
  }

  public async deleteCareer(slotKey: string): Promise<void> {
    try { await del(slotKey); } catch {}
    try { localStorage.removeItem(slotKey); } catch {}
  }

  public async submitResult(entry: LeaderboardEntry): Promise<void> {
    const list = await this.getLeaderboard();
    list.push(entry);
    list.sort((a, b) => b.points - a.points);
    await this.saveCareer(LB_KEY, list.slice(0, 25));
  }

  public async getLeaderboard(): Promise<LeaderboardEntry[]> {
    const existing = await this.loadCareer<LeaderboardEntry[]>(LB_KEY);
    return existing ?? [];
  }
}

export class RemoteRepository implements GameRepository {
  private readonly baseUrl: string;
  private readonly fallback = new LocalRepository();
  constructor(baseUrl = '') { this.baseUrl = baseUrl; }
  public loadCareer<T>(slotKey: string) { return this.fallback.loadCareer<T>(slotKey); }
  public saveCareer<T>(slotKey: string, state: T) { return this.fallback.saveCareer<T>(slotKey, state); }
  public deleteCareer(slotKey: string) { return this.fallback.deleteCareer(slotKey); }
  public submitResult(entry: LeaderboardEntry) {
    if (!this.baseUrl) return this.fallback.submitResult(entry);
    return Promise.resolve();
  }
  public getLeaderboard() { return this.fallback.getLeaderboard(); }
}

export const defaultRepository: GameRepository = new LocalRepository();
