export type State = {
  jobs: {
    id: number;
    device: string;
    tech: string;
    status: 'open' | 'working' | 'done';
  }[];
  parts: number;
};

export type Action =
  | { type: 'add'; device: string; tech: string }
  | { type: 'start'; id: number }
  | { type: 'finish'; id: number };

export function initial(): State {
  return { jobs: [], parts: 2 };
}

function checkFields(value: object, fields: string[]): void {
  if (
    Reflect.ownKeys(value).length !== fields.length ||
    fields.some(field => !Object.prototype.hasOwnProperty.call(value, field))
  ) {
    throw new Error('Μη έγκυρα πεδία ενέργειας.');
  }
}

export function apply(state: State, action: Action): State {
  if (typeof action !== 'object' || action === null || Array.isArray(action)) {
    throw new Error('Μη έγκυρη ενέργεια.');
  }

  if (!Number.isSafeInteger(state.parts) || state.parts < 0) throw new Error('Μη έγκυρο απόθεμα.');
  const ids = new Set<number>();
  for (const { id } of state.jobs) {
    if (!Number.isSafeInteger(id) || id < 1 || id > state.jobs.length || ids.has(id)) {
      throw new Error('Μη έγκυρη αρίθμηση.');
    }
    ids.add(id);
  }
  for (const field of Reflect.ownKeys(action)) {
    const descriptor = Object.getOwnPropertyDescriptor(action, field);
    if (!descriptor || !('value' in descriptor)) throw new Error('Μη έγκυρο πεδίο.');
  }
  if (!Object.hasOwn(action, 'type')) throw new Error('Λείπει ο τύπος ενέργειας.');
  switch (action.type) {
    case 'add': {
      checkFields(action, ['type', 'device', 'tech']);
      if (typeof action.device !== 'string' || typeof action.tech !== 'string') {
        throw new Error('Η συσκευή και ο τεχνικός πρέπει να είναι κείμενο.');
      }
      const device = action.device.trim();
      const tech = action.tech.trim();
      if (!device || !tech) {
        throw new Error('Η συσκευή και ο τεχνικός είναι υποχρεωτικά πεδία.');
      }
      const id = state.jobs.length + 1;
      return {
        jobs: [...state.jobs, { id, device, tech, status: 'open' }],
        parts: state.parts,
      };
    }
    case 'start':
    case 'finish': {
      checkFields(action, ['type', 'id']);
      const id = action.id;
      if (!Number.isSafeInteger(id) || id < 1) {
        throw new Error('Μη έγκυρος αριθμός εργασίας.');
      }
      const job = state.jobs.find(row => row.id === id);
      if (!job) {
        throw new Error('Η εργασία δεν βρέθηκε.');
      }
      const finishing = action.type === 'finish';
      if (finishing) {
        if (job.status !== 'working') {
          throw new Error('Μόνο εργασία σε εξέλιξη μπορεί να ολοκληρωθεί.');
        }
        if (state.parts < 1) {
          throw new Error('Δεν υπάρχουν διαθέσιμα ανταλλακτικά.');
        }
      } else if (job.status !== 'open') {
        throw new Error('Μόνο ανοιχτή εργασία μπορεί να ξεκινήσει.');
      }
      const status: 'working' | 'done' = finishing ? 'done' : 'working';
      return {
        jobs: state.jobs.map(row => row.id === id ? { ...row, status } : row),
        parts: finishing ? state.parts - 1 : state.parts,
      };
    }
    default:
      throw new Error('Άγνωστος τύπος ενέργειας.');
  }
}
