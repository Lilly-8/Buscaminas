import { describe, expect, it } from "vitest";
import {
  academyPoints,
  avgDecisionMs,
  EMPTY_STATS,
  precisionOf,
  rankOf,
  type Stats,
} from "./stats";

function statsWith(partial: Partial<Stats>): Stats {
  return { ...EMPTY_STATS, ...partial };
}

describe("precisionOf", () => {
  it("es null sin clics", () => {
    expect(precisionOf(EMPTY_STATS)).toBeNull();
  });

  it("calcula la proporción de clics seguros", () => {
    expect(precisionOf(statsWith({ safeClicks: 9, explosions: 1 }))).toBe(0.9);
  });
});

describe("avgDecisionMs", () => {
  it("promedia el tiempo de decisión por clic", () => {
    const stats = statsWith({
      safeClicks: 3,
      explosions: 1,
      totalDecisionMs: 8000,
    });
    expect(avgDecisionMs(stats)).toBe(2000);
  });
});

describe("academyPoints", () => {
  it("suma 25 por ejercicio y 50 por victoria", () => {
    expect(academyPoints(statsWith({ puzzlesSolved: 2, wins: 3 }))).toBe(200);
  });
});

describe("rankOf", () => {
  it("empieza en Recluta", () => {
    expect(rankOf(EMPTY_STATS)).toBe("Recluta");
  });

  it("asciende a Analista con precisión y mérito suficientes", () => {
    const stats = statsWith({ safeClicks: 12, explosions: 2, wins: 1 });
    expect(rankOf(stats)).toBe("Analista");
  });

  it("alcanza Gran Maestro con números de élite", () => {
    const stats = statsWith({ safeClicks: 100, explosions: 1, wins: 6 });
    expect(rankOf(stats)).toBe("Gran Maestro");
  });
});
