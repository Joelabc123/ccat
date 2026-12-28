import type { Choice, Figure, GridFigure, Stimulus } from "./catalog.ts";

export function randomSource(seed: number) {
  let state = seed | 0;
  const fraction = () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  const integer = (min: number, max: number) => min + Math.floor(fraction() * (max - min + 1));
  const pick = <T>(items: readonly T[]): T => items[integer(0, items.length - 1)];
  const shuffle = <T>(items: readonly T[]): T[] => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const other = integer(0, index);
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  };
  return { integer, pick, shuffle };
}

export type Random = ReturnType<typeof randomSource>;
export type Option = Omit<Choice, "id">;
export type Draft = { prompt: string; stimulus?: Stimulus; correct: Option; wrong: Option[]; hint: string; explanation: string; key?: string };

export const text = (value: string | number, misconception?: string): Option => ({ text: String(value), misconception });
export const figure = (cells: number[], size?: 4): { figure: GridFigure } => ({ figure: { cells: [...cells].sort((a, b) => a - b), ...(size ? { size } : {}) } });
export const figureKey = (value: Figure) => {
  if ("kind" in value) return JSON.stringify(value);
  if ("cells" in value) return value.cells.join(",");
  return [value.outer, value.middle, value.inner].filter(Boolean).join("/");
};
export const optionKey = (option: Option) => option.figure ? figureKey(option.figure) : option.text?.normalize("NFKC").trim().toLowerCase();

export function numberChoices(random: Random, correct: number, traps: [number, string][], positive = true) {
  const values = new Map<number, string>();
  for (const [value, misconception] of traps) {
    if (value !== correct && (!positive || value >= 0)) values.set(value, misconception);
  }
  for (const shift of random.shuffle([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5])) {
    const value = correct + shift;
    if ((!positive || value >= 0) && !values.has(value)) values.set(value, "Rechenschritte und Bezugsgröße prüfen.");
  }
  return [...values].slice(0, 4).map(([value, misconception]) => text(value, misconception));
}
