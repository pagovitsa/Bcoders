export type State = {
  books: {
    id: number;
    title: string;
    borrower: string | null;
    queue: string[];
  }[];
};

export type Action =
  | { type: 'add'; title: string }
  | { type: 'loan'; id: number; member: string }
  | { type: 'reserve'; id: number; member: string }
  | { type: 'return'; id: number };

export function initial(): State {
  return { books: [] };
}

export function normalize(value: string) {
  return value.trim().toLocaleLowerCase('el').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ');
}

function clean(value: unknown, message: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(message);
  }
  return value.trim();
}

function checkFields(action: Action, fields: string[]): void {
  if (
    Reflect.ownKeys(action).length !== fields.length ||
    fields.some(field => !Object.prototype.hasOwnProperty.call(action, field))
  ) {
    throw new Error('Μη έγκυρα πεδία ενέργειας.');
  }
}

export function apply(state: State, action: Action): State {
  if (action === null || typeof action !== 'object' || Array.isArray(action)) {
    throw new Error('Μη έγκυρη ενέργεια.');
  }

  const ids = new Set<number>();
  for (const { id } of state.books) {
    if (!Number.isSafeInteger(id) || id < 1 || id > state.books.length || ids.has(id)) {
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
      checkFields(action, ['type', 'title']);
      const title = clean(action.title, 'Μη έγκυρος τίτλος βιβλίου.');
      return {
        books: [
          ...state.books,
          { id: state.books.length + 1, title, borrower: null, queue: [] }
        ]
      };
    }
    case 'loan':
    case 'reserve':
      checkFields(action, ['type', 'id', 'member']);
      break;
    case 'return':
      checkFields(action, ['type', 'id']);
      break;
    default:
      throw new Error('Άγνωστος τύπος ενέργειας.');
  }

  const id = action.id;
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('Μη έγκυρος κωδικός βιβλίου.');
  }

  const index = state.books.findIndex(book => book.id === id);
  const book = state.books[index];
  if (!book) {
    throw new Error('Το βιβλίο δεν βρέθηκε.');
  }

  let updated: State['books'][number];
  if (action.type === 'return') {
    if (book.borrower === null) {
      throw new Error('Το βιβλίο δεν είναι δανεισμένο.');
    }
    updated = {
      ...book,
      borrower: book.queue[0] ?? null,
      queue: book.queue.slice(1)
    };
  } else {
    const member = clean(action.member, 'Μη έγκυρο όνομα μέλους.');
    if (!normalize(member).trim()) throw new Error('Μη έγκυρο όνομα μέλους.');
    if (action.type === 'loan') {
      if (book.borrower !== null) {
        throw new Error('Το βιβλίο είναι ήδη δανεισμένο.');
      }
      updated = { ...book, borrower: member };
    } else {
      if (book.borrower === null) {
        throw new Error('Κράτηση επιτρέπεται μόνο για δανεισμένο βιβλίο.');
      }
      if (normalize(book.borrower) === normalize(member)) {
        throw new Error('Το μέλος έχει ήδη δανειστεί το βιβλίο.');
      }
      if (book.queue.some(name => normalize(name) === normalize(member))) {
        throw new Error('Το μέλος έχει ήδη κάνει κράτηση για το βιβλίο.');
      }
      updated = { ...book, queue: [...book.queue, member] };
    }
  }

  return {
    books: state.books.map((row, position) => position === index ? updated : row)
  };
}
