import { create } from "zustand";
import { levelInfo, streakWithFreeze, todayKey, type LevelInfo } from "@/domain/progression/leveling";
import { DEFAULT_PUZZLE_RATING, DEFAULT_PLAY_RATING, eloUpdate, nextRating, provisionalK } from "@/domain/progression/rating";
import { bossById } from "@/content/academy";
import type { AcademyState } from "@/domain/academy/progression";
import {
  dailyForToday,
  dailyBonusClaimable,
  withBonusClaimed,
  withTaskDone,
  DAILY_BONUS_XP,
  DAILY_BONUS_COINS,
  DAILY_TASK_COINS,
  type DailyTask,
  type DailyTraining,
} from "@/domain/training/daily";
import {
  loadLessonProgress,
  loadProfile,
  saveLessonProgress,
  saveProfile,
} from "@/data/profileRepository";
import { loadPuzzleAttempts, savePuzzleAttempt } from "@/data/puzzleRepository";
import { loadReviewCards, saveReviewCard } from "@/data/reviewRepository";
import { loadBossResults, saveBossResult } from "@/data/academyRepository";
import { loadDailyTraining, saveDailyTraining } from "@/data/dailyRepository";
import { loadRewardClaims, saveRewardClaim } from "@/data/rewardRepository";
import { loadMatches, saveMatch } from "@/data/matchRepository";
import type { BossResultRow, MatchResult, MatchRow } from "@/data/db";
import type { Puzzle } from "@/content/puzzles";
import { newCard, review, SKILL, type ReviewCard } from "@/domain/training/srs";

type IdSet = Record<string, true>;

export interface PuzzleResult {
  ratingBefore: number;
  ratingAfter: number;
  xpAwarded: number;
  firstSolve: boolean;
  firstAttempt: boolean;
}

/** What came of a puzzle: solved or missed, `clean` at the first try without help, and the move that decided it. */
export interface PuzzleTry {
  solved: boolean;
  clean: boolean;
  move: string;
}

export interface BossOutcome {
  passed: boolean;
  xpAwarded: number;
  firstClear: boolean;
}

export interface MatchReward {
  xpAwarded: number;
  ratingBefore: number;
  ratingAfter: number;
}

export interface RecordMatchArgs {
  opponentId: string;
  opponentName: string;
  opponentRating: number;
  xpReward: number;
  outcome: MatchResult;
  /** Hints, or moves taken back: such a match can't raise the rating. */
  helped: boolean;
  reason: string;
  userColor: "w" | "b";
  moves: number;
  pgn: string;
  sans: string[];
  startedAt: number;
  finishedAt: number;
}

interface ProfileState {
  xp: number;
  streak: number;
  lastActiveDate: string | null;
  completed: IdSet;

  // Sprint 3 — puzzle progress
  puzzleRating: number;
  /** Peak puzzle rating ever reached (Sprint 24). */
  bestPuzzleRating: number;
  solvedPuzzleIds: IdSet;
  /** In the order of the last try, the newest first. */
  attemptedPuzzleIds: IdSet;
  /** When missed puzzles and learned skills come back. */
  cards: Record<string, ReviewCard>;

  // Sprint 5 — boss gates + daily training
  bossCleared: IdSet;
  bossResults: Record<string, BossResultRow>;
  daily: DailyTraining | null;

  // Sprint 5E — claimable milestone reward chests
  claimedRewards: IdSet;

  // Sprint 7 — bot matches
  playRating: number;
  matches: MatchRow[];

  // Sprint 18 — spendable coin economy + owned cosmetics
  coins: number;
  owned: IdSet;

  // Sprint 21 — consumable inventory (hint tokens, skips, streak freeze)
  consumables: Record<string, number>;

  hydrated: boolean;
  /** What this device refuses right now: to hand out the stored progress, or to store more. */
  trouble: "read" | "save" | null;

  /** Bring in what is stored, unless this tab already knows it. Safe to call from anywhere, any number of times. */
  hydrate: () => Promise<void>;
  /** Record a finished bot match: awards XP, updates play rating, marks daily play. */
  recordMatch: (args: RecordMatchArgs) => Promise<MatchReward>;
  /** Pays once. Says whether this was the time. */
  completeLesson: (lessonId: string, xpReward: number) => Promise<boolean>;
  /** The small game of a lesson, or its tasks in the day's training. The first win puts the skill among those that come back. */
  recordSkill: (lessonId: string, clean: boolean) => Promise<void>;
  /** The first miss and the solution of a puzzle, each once. */
  recordPuzzle: (puzzle: Puzzle, how: PuzzleTry) => Promise<PuzzleResult>;
  /** Record a boss attempt. Awards XP only on the first pass. */
  completeBoss: (bossId: string, passed: boolean, score: number, total: number) => Promise<BossOutcome>;
  /** Claim the once-per-day completion bonus. Returns XP awarded (0 if not claimable). */
  claimDailyBonus: () => Promise<number>;
  /** Claim a one-time milestone reward chest. Returns XP awarded (0 if already claimed). */
  claimReward: (rewardId: string, xp: number) => Promise<number>;
  /** Add coins to the balance and persist. */
  addCoins: (n: number) => Promise<void>;
  /** Buy a cosmetic by id+price. Returns true if purchased (enough coins & not owned). */
  buyItem: (id: string, price: number) => Promise<boolean>;
  /** Add N of a consumable to the inventory. */
  addConsumable: (id: string, n: number) => Promise<void>;
  /** Consume one of a consumable. Returns false if none are available. */
  consumeItem: (id: string) => Promise<boolean>;
  /** Buy a consumable (coin-guarded, repeatable). Returns true if purchased. */
  buyConsumable: (id: string, price: number, grant?: number) => Promise<boolean>;
}

export const MATCH_COINS = { win: 15, draw: 5, loss: 0 };
/** For a puzzle solved for the first time. */
export const PUZZLE_COINS = 5;
export const puzzleXp = ({ rating }: Pick<Puzzle, "rating">) => 10 + Math.round(rating / 40);
export const FREEZE_ID = "consumable-freeze";

export const useProfileStore = create<ProfileState>((set, get) => {
  /** When the profile this tab knows was stored: undefined before the first read, null for a new player. */
  let known: number | null | undefined;
  let queue: Promise<unknown> = Promise.resolve();

  /** Actions run one at a time, each from what is stored now: another tab may have played or imported a backup. */
  const inTurn = <A extends unknown[], R>(action: (...args: A) => Promise<R>) => (...args: A) => {
    const run = queue.then(readStored).then(() => action(...args));
    queue = run.catch(() => {});
    return run;
  };

  /** Stores the profile and what else has changed, and tells the player when that fails. */
  async function keep(...writes: (() => Promise<boolean>)[]) {
    if (known === undefined) return; // it would replace a profile that couldn't be read
    const s = get();
    const updatedAt = Date.now();
    const saves = [() => saveProfile({
      id: "me",
      xp: s.xp,
      streak: s.streak,
      lastActiveDate: s.lastActiveDate,
      puzzleRating: s.puzzleRating,
      bestPuzzleRating: s.bestPuzzleRating,
      playRating: s.playRating,
      coins: s.coins,
      owned: s.owned,
      consumables: s.consumables,
      updatedAt,
    }), ...writes];
    known = updatedAt;
    const trouble = (await Promise.all(saves.map((write) => write()))).every(Boolean) ? null : "save";
    if (trouble !== get().trouble) set({ trouble });
  }

  async function readStored() {
    if (get().trouble === "save") return; // memory is ahead of what is stored
    const profile = await loadProfile().catch(() => undefined);
    if (profile === undefined) {
      if (known === undefined) set({ hydrated: true, trouble: "read" }); // play on from memory
      return;
    }
    if (known !== undefined && known === (profile?.updatedAt ?? null)) return;
    known = profile?.updatedAt ?? null;

    const today = todayKey();
    const [progress, attempts, bosses, daily, rewards, matches, cards] = await Promise.all([
      loadLessonProgress(),
      loadPuzzleAttempts(),
      loadBossResults(),
      loadDailyTraining(today),
      loadRewardClaims(),
      loadMatches(),
      loadReviewCards(),
    ]);

    const completed: IdSet = {};
    for (const row of progress) completed[row.lessonId] = true;

    const solvedPuzzleIds: IdSet = {};
    const attemptedPuzzleIds: IdSet = {};
    for (const a of attempts) {
      attemptedPuzzleIds[a.puzzleId] = true;
      if (a.correct) solvedPuzzleIds[a.puzzleId] = true;
    }

    const bossCleared: IdSet = {};
    const bossResults: Record<string, BossResultRow> = {};
    for (const b of bosses) {
      bossResults[b.bossId] = b;
      if (b.passed) bossCleared[b.bossId] = true;
    }

    const claimedRewards: IdSet = {};
    for (const r of rewards) claimedRewards[r.id] = true;

    set({
      xp: profile?.xp ?? 0,
      streak: profile?.streak ?? 0,
      lastActiveDate: profile?.lastActiveDate ?? null,
      completed,
      puzzleRating: profile?.puzzleRating ?? DEFAULT_PUZZLE_RATING,
      bestPuzzleRating: profile?.bestPuzzleRating ?? profile?.puzzleRating ?? DEFAULT_PUZZLE_RATING,
      solvedPuzzleIds,
      attemptedPuzzleIds,
      cards: Object.fromEntries(cards.map((c) => [c.id, c])),
      bossCleared,
      bossResults,
      claimedRewards,
      playRating: profile?.playRating ?? DEFAULT_PLAY_RATING,
      matches,
      coins: profile?.coins ?? 0,
      owned: profile?.owned ?? {},
      // Seed a small starter stash of hints/skips for first-time players.
      consumables: profile?.consumables ?? { "consumable-hint": 3, "consumable-skip": 3 },
      // Only keep the row if it belongs to today, otherwise start fresh on demand.
      daily: daily && daily.date === today ? daily : null,
      hydrated: true,
      trouble: null,
    });
  }

  /**
   * Streak after activity, spending a Streak Freeze if it would otherwise reset.
   * Centralizes the freeze logic so every activity recorder stays consistent.
   */
  function bumpStreak(prevDate: string | null, prevStreak: number, today: string): number {
    const have = (get().consumables[FREEZE_ID] ?? 0) > 0;
    const r = streakWithFreeze(prevDate, prevStreak, have, today);
    if (r.consumedFreeze) {
      const c = get().consumables;
      set({ consumables: { ...c, [FREEZE_ID]: Math.max(0, (c[FREEZE_ID] ?? 0) - 1) } });
    }
    return r.streak;
  }

  /** Apply a daily task, bump the streak (meaningful activity), and persist. */
  async function touchDaily(task: DailyTask) {
    const s = get();
    const today = todayKey();
    const base = dailyForToday(s.daily, today);
    const updated = withTaskDone(base, task);
    const newlyDone = updated !== base; // withTaskDone returns the same ref if already done
    const newStreak = bumpStreak(s.lastActiveDate, s.streak, today);
    set({
      daily: updated,
      streak: newStreak,
      lastActiveDate: today,
      coins: s.coins + (newlyDone ? DAILY_TASK_COINS[task] : 0),
    });
    await keep(() => saveDailyTraining(updated));
  }

  return {
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    completed: {},
    puzzleRating: DEFAULT_PUZZLE_RATING,
    bestPuzzleRating: DEFAULT_PUZZLE_RATING,
    solvedPuzzleIds: {},
    attemptedPuzzleIds: {},
    cards: {},
    bossCleared: {},
    bossResults: {},
    daily: null,
    claimedRewards: {},
    playRating: DEFAULT_PLAY_RATING,
    matches: [],
    coins: 0,
    owned: {},
    consumables: {},
    hydrated: false,
    trouble: null,

    hydrate: inTurn(async () => {}),

    recordMatch: inTurn(async (m) => {
      const s = get();
      // A match that ends in two tabs, or was closed in the moment of its end, counts once.
      if (s.matches.some((row) => row.startedAt === m.startedAt && row.pgn === m.pgn)) return { xpAwarded: 0, ratingBefore: s.playRating, ratingAfter: s.playRating };
      const score = m.outcome === "win" ? 1 : m.outcome === "draw" ? 0.5 : 0;
      const xpAwarded =
        m.outcome === "win"
          ? m.xpReward
          : m.outcome === "draw"
            ? Math.round(m.xpReward / 2)
            : Math.max(5, Math.round(m.xpReward * 0.2));
      const ratingBefore = s.playRating;
      const rated = eloUpdate(ratingBefore, m.opponentRating, score);
      const ratingAfter = m.helped ? Math.min(ratingBefore, rated) : rated;
      const today = todayKey();

      const row: MatchRow = {
        opponentId: m.opponentId,
        opponentName: m.opponentName,
        result: m.outcome,
        reason: m.reason,
        userColor: m.userColor,
        moves: m.moves,
        pgn: m.pgn,
        sans: m.sans,
        xpAwarded,
        ratingBefore,
        ratingAfter,
        startedAt: m.startedAt,
        finishedAt: m.finishedAt,
      };

      set({
        xp: s.xp + xpAwarded,
        coins: s.coins + MATCH_COINS[m.outcome],
        streak: bumpStreak(s.lastActiveDate, s.streak, today),
        lastActiveDate: today,
        playRating: ratingAfter,
      });

      await keep(() => saveMatch(row));
      const matches = await loadMatches();
      set({ matches });
      await touchDaily("play");
      return { xpAwarded, ratingBefore, ratingAfter };
    }),

    completeLesson: inTurn(async (lessonId, xpReward) => {
      const { completed, xp, streak, lastActiveDate, coins } = get();
      if (completed[lessonId]) return false; // already done — never award twice

      const today = todayKey();
      set({ xp: xp + xpReward, coins: coins + 10, streak: bumpStreak(lastActiveDate, streak, today), lastActiveDate: today, completed: { ...completed, [lessonId]: true } });

      await keep(() => saveLessonProgress({ lessonId, status: "completed", completedAt: Date.now() }));
      await touchDaily("academy");
      return true;
    }),

    recordSkill: inTurn(async (lessonId, clean) => {
      const { cards } = get();
      const id = SKILL + lessonId;
      const card = cards[id] ? review(cards[id], clean) : clean ? newCard(id) : undefined;
      if (card) {
        set({ cards: { ...cards, [id]: card } });
        await keep(() => saveReviewCard(card));
      }
      await touchDaily("academy");
    }),

    recordPuzzle: inTurn(async (puzzle, { solved, clean, move }) => {
      const s = get();
      const ratingBefore = s.puzzleRating;
      const firstAttempt = !s.attemptedPuzzleIds[puzzle.id];
      const firstSolve = solved && !s.solvedPuzzleIds[puzzle.id];
      // Only the first try counts, and nobody climbs with a hint.
      const ratingAfter = firstAttempt && (clean || !solved)
        ? nextRating(ratingBefore, puzzle.rating, solved, provisionalK(Object.keys(s.attemptedPuzzleIds).length))
        : ratingBefore;
      const xpAwarded = firstSolve ? puzzleXp(puzzle) : 0;
      // What didn't go right by itself comes back tomorrow; what did moves on, if it was waiting at all.
      const old = s.cards[puzzle.id];
      const card = clean ? old && review(old, true) : review(old ?? newCard(puzzle.id), false);
      const today = todayKey();

      set({
        xp: s.xp + xpAwarded,
        coins: s.coins + (firstSolve ? PUZZLE_COINS : 0),
        ...(xpAwarded ? { streak: bumpStreak(s.lastActiveDate, s.streak, today), lastActiveDate: today } : {}),
        puzzleRating: ratingAfter,
        bestPuzzleRating: Math.max(s.bestPuzzleRating, ratingAfter),
        attemptedPuzzleIds: { [puzzle.id]: true, ...s.attemptedPuzzleIds },
        ...(solved ? { solvedPuzzleIds: { ...s.solvedPuzzleIds, [puzzle.id]: true } } : {}),
        ...(card ? { cards: { ...s.cards, [puzzle.id]: card } } : {}),
      });

      await keep(() => savePuzzleAttempt({
        puzzleId: puzzle.id,
        theme: puzzle.theme,
        correct: solved,
        attemptedMove: move,
        correctMove: puzzle.line[0],
        ratingBefore,
        ratingAfter,
        xpAwarded,
        attemptedAt: Date.now(),
      }), ...(card ? [() => saveReviewCard(card)] : []));

      if (solved) await touchDaily("puzzle");
      return { ratingBefore, ratingAfter, xpAwarded, firstSolve, firstAttempt };
    }),

    completeBoss: inTurn(async (bossId, passed, score, total) => {
      const boss = bossById(bossId);
      const state = get();
      const already = Boolean(state.bossCleared[bossId]);
      const firstClear = passed && !already;
      const xpAwarded = firstClear ? boss?.xpReward ?? 0 : 0;

      const prev = state.bossResults[bossId];
      const row: BossResultRow = {
        bossId,
        tier: boss?.tier ?? 0,
        passed: passed || Boolean(prev?.passed),
        score,
        total,
        xpAwarded: (prev?.xpAwarded ?? 0) + xpAwarded,
        completedAt: Date.now(),
      };

      if (firstClear) {
        const today = todayKey();
        set({
          xp: state.xp + xpAwarded,
          coins: state.coins + 50,
          streak: bumpStreak(state.lastActiveDate, state.streak, today),
          lastActiveDate: today,
          bossCleared: { ...state.bossCleared, [bossId]: true },
          bossResults: { ...state.bossResults, [bossId]: row },
        });
      } else {
        set({ bossResults: { ...state.bossResults, [bossId]: row } });
      }

      await keep(() => saveBossResult(row));
      // Passing the trial satisfies the daily academy task.
      if (passed) await touchDaily("academy");

      return { passed, xpAwarded, firstClear };
    }),

    claimDailyBonus: inTurn(async () => {
      const s = get();
      const today = todayKey();
      const d = dailyForToday(s.daily, today);
      if (!dailyBonusClaimable(d)) return 0;
      const updated = withBonusClaimed(d);
      set({
        daily: updated,
        xp: s.xp + DAILY_BONUS_XP,
        coins: s.coins + DAILY_BONUS_COINS,
        streak: bumpStreak(s.lastActiveDate, s.streak, today),
        lastActiveDate: today,
      });
      await keep(() => saveDailyTraining(updated));
      return DAILY_BONUS_XP;
    }),

    claimReward: inTurn(async (rewardId, xp) => {
      const s = get();
      if (s.claimedRewards[rewardId]) return 0; // already claimed — never again
      const today = todayKey();
      set({
        claimedRewards: { ...s.claimedRewards, [rewardId]: true },
        xp: s.xp + xp,
        streak: bumpStreak(s.lastActiveDate, s.streak, today),
        lastActiveDate: today,
      });
      await keep(() => saveRewardClaim({ id: rewardId, xpAwarded: xp, claimedAt: Date.now() }));
      return xp;
    }),

    addCoins: inTurn(async (n) => {
      if (!n) return;
      set({ coins: Math.max(0, get().coins + n) });
      await keep();
    }),

    buyItem: inTurn(async (id, price) => {
      const s = get();
      if (s.owned[id] || s.coins < price) return false;
      set({ coins: s.coins - price, owned: { ...s.owned, [id]: true } });
      await keep();
      return true;
    }),

    addConsumable: inTurn(async (id, n) => {
      if (!n) return;
      const c = get().consumables;
      set({ consumables: { ...c, [id]: Math.max(0, (c[id] ?? 0) + n) } });
      await keep();
    }),

    consumeItem: inTurn(async (id) => {
      const c = get().consumables;
      if ((c[id] ?? 0) <= 0) return false;
      set({ consumables: { ...c, [id]: c[id] - 1 } });
      await keep();
      return true;
    }),

    buyConsumable: inTurn(async (id, price, grant = 1) => {
      const s = get();
      if (s.coins < price) return false;
      set({
        coins: s.coins - price,
        consumables: { ...s.consumables, [id]: (s.consumables[id] ?? 0) + grant },
      });
      await keep();
      return true;
    }),
  };
});

/* ---------- pure selectors (not hooks) ---------- */

export function selectLevel(xp: number): LevelInfo {
  return levelInfo(xp);
}

export function puzzlesSolvedCount(solved: Record<string, unknown>): number {
  return Object.keys(solved).length;
}

/** Build the pure academy snapshot the progression domain expects. */
export function academyStateFrom(
  completed: Record<string, unknown>,
  bossCleared: Record<string, unknown>,
): AcademyState {
  const completedLessonIds: Record<string, boolean> = {};
  for (const id of Object.keys(completed)) completedLessonIds[id] = true;
  const cleared: Record<string, boolean> = {};
  for (const id of Object.keys(bossCleared)) cleared[id] = true;
  return { completedLessonIds, bossCleared: cleared };
}
