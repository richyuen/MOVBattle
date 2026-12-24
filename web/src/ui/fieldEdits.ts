// Undo in placement: the player's men as they stood before each thing done to them (one set down, a row painted, one taken off, the field cleared, a battle
// ended by clearing it, another map or another battle laid out over it). The field is looked at whenever it may have changed (main.ts `noteField`), so whatever
// changes it is a step, and nothing need say so. A level begins with nothing to take back; the sandbox's steps are kept apart, and are there again after one.

/** A man set down: what he is, whose, where, and which way he faces (NaN: the enemy, as everyone is set down) */
export interface Man { id: string; team: number; x: number; z: number; yaw: number }

/** A field as it stood: which map or level, and the player's men on it */
export interface Field { place: string; men: Man[] }

const MOST = 200;
const mm = (v: number): number => Math.round(v * 1000) / 1000;

/** One man as text, alike for men who stand alike */
export function manKey(m: Man): string {
  return `${m.id} ${m.team} ${mm(m.x)} ${mm(m.z)} ${mm(m.yaw)}`;
}

const fieldKey = (men: readonly Man[]): string => men.map(manKey).sort().join("|");

export class FieldEdits {
  private _now: Field = { place: "", men: [] };
  private _key = "";
  private _past: Field[] = [];
  private _future: Field[] = [];

  /** `roams`: a step may lead from one place to another, and is taken back to where it came from (the sandbox's maps). Otherwise another place begins with nothing to take back */
  constructor(private readonly _roams: boolean) {}

  get canUndo(): boolean { return this._past.length > 0; }
  get canRedo(): boolean { return this._future.length > 0; }

  /** The field of `place` as it stands now */
  note(place: string, men: Man[]): void {
    const key = fieldKey(men), moved = place !== this._now.place;
    if (!moved && key === this._key) return;
    if (moved && !this._roams) this._past = [];
    // (a map that was left with no one on it is nothing to go back to)
    else if (!moved || this._now.men.length > 0) {
      this._past.push(this._now);
      if (this._past.length > MOST) this._past.shift();
    }
    this._future = [];
    this._now = { place, men };
    this._key = key;
  }

  /** The field a step back, or null if there is none */
  undo(): Field | null { return this._go(this._past, this._future); }

  /** The field as it was before the last step back */
  redo(): Field | null { return this._go(this._future, this._past); }

  private _go(from: Field[], to: Field[]): Field | null {
    const field = from.pop();
    if (!field) return null;
    to.push(this._now);
    this._now = field;
    this._key = fieldKey(field.men);
    return field;
  }
}
