"use client";

import { useEffect, useRef, useState } from "react";

const rooms = [
  { id: "cove", el: "Ο όρμος", en: "The Cove", sea: true, size: 23 },
  { id: "pine", el: "Το πεύκο", en: "The Pine", sea: false, size: 36 },
  { id: "terrace", el: "Η βεράντα", en: "The Terrace", sea: true, size: 48 },
] as const;

const bay = (
  <svg className="bay" viewBox="0 0 760 310" aria-hidden="true">
    <circle cx="319" cy="106" r="77" fill="#ed955d"/>
    <path d="M66 193Q135 193 167 167T270 147L328 158Q365 165 399 135T512 129L584 210H66" fill="#9cbab4"/>
    <path d="M0 211Q79 182 148 193T260 184L342 161Q382 147 433 169L604 220H0" fill="#488585"/>
    <path d="M0 207H760V310H52L112 291H44L145 267H9L97 245H41L128 225Z" fill="#11646c"/>
    <path d="M39 219H350L178 232H306L400 245H236L115 261H338L74 286H614V310H0L72 295H23L117 278L22 272L112 252L14 246L102 231Z" fill="#4a9994"/>
    <path d="M132 215H217M243 215H329M112 233H162M200 243H238M156 266H223M242 288H323M84 296H173" stroke="#f8eaca" strokeWidth="2"/>
    <path d="M258 230L285 188V230ZM289 229V202L302 229Z" fill="#fff9e8"/>
    <path d="M250 233H311L304 240H263Z" fill="#123d49"/>
    <path d="M144 99Q154 97 160 105Q164 96 177 95M182 71Q195 68 200 76Q207 65 218 67M384 40Q393 38 397 45Q401 39 410 40" fill="none" stroke="#22454c" strokeWidth="3" strokeLinecap="round"/>
    <path d="M318 310L419 222L565 195L760 237V310Z" fill="#c87d56"/>
    <path d="M486 242H402V182H438V147H477V95H568V203Z" fill="#fffdf3"/>
    <path d="M477 95Q478 46 522 46T568 95Z" fill="#1c667e"/>
    <path d="M481 94Q487 46 522 46Q500 50 499 94Z" fill="#4b9da7"/>
    <path d="M537 95H568V188H537ZM451 147H477V207H451ZM424 182H451V225H424Z" fill="#b9d1c9"/>
    <path d="M503 153V124A7 7 0 0 1 517 124V153ZM411 213V199H419V213Z" fill="#17495e"/>
    <path d="M346 270H404V189H488V147H545V85L657 67L740 100V269Z" fill="#fff9e9"/>
    <path d="M382 263H485V280H359V292H331V310H530V239H461V249H382Z" fill="#fff9e9"/>
    <path d="M439 239V216A12 12 0 0 1 463 216V239ZM508 228V178A10 10 0 0 1 528 178V228Z" fill="#236877"/>
    <path d="M654 68L760 92V310H655ZM551 92L660 75V99L546 119V98ZM489 147L502 241H489Z" fill="#b3cdc5"/>
    <path d="M570 259V160A34 34 0 0 1 638 160V259Z" fill="#145568"/>
    <path d="M604 126V258H638V160Q636 130 604 126Z" fill="#257f8b"/>
    <path d="M655 77L527 96M658 68L530 86M552 83L571 97M587 79L603 93M624 73L645 85" stroke="#71432e" strokeWidth="6"/>
    <path d="M622 279H712Q719 149 723 20Q681 57 677 156Q652 71 664 35Q621 81 646 151L683 278" fill="#194b40"/>
    <path d="M679 264Q670 125 707 135Q726 41 760 48V310H660Z" fill="#436d51"/>
    <path d="M434 310L480 263H526V252H563V242H698V310Z" fill="#f3c48e"/>
    <path d="M482 263H609V273H473M526 251H637V260H513M456 280H589V291H447M429 300H565V310H421" fill="#9a6747"/>
    <path d="M510 235Q548 221 542 136T629 76" fill="none" stroke="#85462e" strokeWidth="5"/>
    <path d="M510 225H550L543 253H517Z" fill="#be542f"/>
    <path d="M502 111Q507 86 531 89Q533 67 559 69Q570 51 595 63Q626 48 641 73Q629 97 597 91Q594 110 566 97Q567 130 532 120Q511 139 502 111Z" fill="#b04039"/>
    <path d="M492 114Q500 99 519 105Q520 87 538 92Q536 66 565 71Q593 43 609 66Q588 67 581 82L557 83Q531 113 536 131Q541 149 523 150Q527 131 505 133Z" fill="#e57458"/>
    <path d="M612 310Q566 273 616 279Q611 252 648 262Q635 218 684 234Q700 182 743 208L760 198V310Z" fill="#173f39"/>
    <path d="M648 310Q607 295 659 283Q647 251 702 266Q708 220 760 233V310Z" fill="#416950"/>
  </svg>
);

function Interior({ room }: { room: (typeof rooms)[number] }) {
  const garden = !room.sea;
  const suite = room.id === "terrace";
  const textile = garden ? "#557051" : suite ? "#b25938" : "#286876";
  return (
    <svg viewBox="0 0 360 144" aria-hidden="true">
      <rect width="360" height="144" fill={suite ? "#f5d6ac" : garden ? "#e7d6ac" : "#f1dfbf"}/>
      <g transform={garden ? "translate(360) scale(-1 1)" : undefined}>
        <path d="M0 0H224L187 19H0ZM190 144L360 85V144H0V121Z" fill="#a16b46" opacity=".23"/>
        <path d="M235 122V65A50 50 0 0 1 335 65V122Z" fill="#b5d4ce"/>
        {garden ? (
          <path d="M235 122V48Q254 15 276 35Q309 16 335 60V122Z" fill="#75885c"/>
        ) : (
          <>
            <path d="M235 76L254 69L277 74L318 53L335 57V122H235Z" fill="#629994"/>
            <path d="M235 80H335V122H235Z" fill="#247a83"/>
            <path d="M247 91H275M283 98H324M254 111H305" stroke="#c6dfd1" strokeWidth="2"/>
          </>
        )}
        {suite ? <path d="M237 100H335M253 100V122M274 100V122M295 100V122M316 100V122" stroke="#784735" strokeWidth="4"/> : null}
        <path d="M235 122V65A50 50 0 0 1 335 65V122" stroke="#c3a37d" strokeWidth="8" fill="none"/>
        <path d="M0 121V73Q0 52 24 52H149Q177 52 177 80V121" fill="#98623f"/>
        <path d="M0 125V77Q0 58 26 58H149Q169 58 169 78V126" fill="#c89261"/>
        <path d="M0 103L12 77Q35 72 77 77L73 102H88L94 78Q138 74 156 78L167 105" fill="#fffae8"/>
        <path d="M28 105L36 87H66L74 107ZM97 105L101 87H131L139 107Z" fill={textile}/>
        <path d="M0 104H172L210 133V144H0Z" fill="#fff9e9"/>
        <path d="M0 121H193L208 132V144H0Z" fill={textile}/>
        <path d="M0 130H204M0 135H210" stroke="#fff9e9" strokeWidth="2"/>
        <path d="M195 0V43" stroke="#6b4c37" strokeWidth="2"/>
        <path d="M178 57Q180 34 195 34T212 57Z" fill="#a26c3a"/>
        <path d="M177 57H213" stroke="#ffe2aa" strokeWidth="4"/>
        <path d="M324 118Q317 72 284 76Q295 103 321 109Q292 95 284 107Q301 120 324 118Q371 100 347 84Q327 95 326 112Q353 71 326 46Q312 64 324 118Z" fill="#395f44"/>
        <path d="M303 115H344L337 144H311Z" fill="#b65c39"/>
      </g>
    </svg>
  );
}

function valid(value: string, max: number) {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= max;
}

function Counter({ id, label, value, max, change, en }: {
  id: string; label: string; value: string; max: number; change: (s: string) => void; en: boolean;
}) {
  const invalid = !valid(value, max);
  const canDecrease = !invalid && Number(value) > 1;
  const canIncrease = !invalid && Number(value) < max;
  return (
    <div className="counter">
      <label htmlFor={id}>{label}</label>
      <div>
        <button type="button" aria-label={(en ? "Decrease " : "Μείωση · ") + label}
          aria-disabled={!canDecrease} onClick={() => canDecrease && change(String(Number(value) - 1))}>−</button>
        <input id={id} data-testid={id} type="number" inputMode="numeric" min={1} max={max} step={1}
          required aria-invalid={invalid} aria-describedby={invalid ? "room-error" : undefined}
          value={value} onChange={event => change(event.currentTarget.value)}/>
        <button type="button" aria-label={(en ? "Increase " : "Αύξηση · ") + label}
          aria-disabled={!canIncrease} onClick={() => canIncrease && change(String(Number(value) + 1))}>+</button>
      </div>
    </div>
  );
}


type Room = (typeof rooms)[number]["id"];
type Quote = { id: Room; rate: number; capacity: number; nights: number; total: number };
type Booking = {
  id: string; room: Room; arrival: string; departure: string; guests: number;
  status: "active" | "cancelled"; total: number;
};
type Session = { token: string; today: string };
type Stay = { room: Room; guests: number; arrival: string; departure: string };
const sessionKey = "avlaki.guest";

class ApiError extends Error {
  constructor(readonly status: number) { super(); }
}

async function api<T>(path: string, token: string, body?: object): Promise<T> {
  const response = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: body ? JSON.stringify(body) : null,
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json();
}

function offset(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
}

function useSession() {
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState(false);
  useEffect(() => {
    let current = true;
    async function open() {
      const existing = sessionStorage.getItem(sessionKey);
      const guest = existing
        ? { token: existing, today: new Date().toISOString().slice(0, 10) }
        : await api<Session>("session", "", {});
      if (!current) return;
      sessionStorage.setItem(sessionKey, guest.token);
      setSession(guest);
    }
    open().catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, []);
  return { session, error };
}

// An older response must never replace a different date range or a post-write refresh.
function useRead<T>(token: string, path: string, query: string, revision: number) {
  const [result, setResult] = useState<{ query: string; revision: number; data?: T; error?: number }>();
  useEffect(() => {
    if (!query) return;
    let current = true;
    api<T>(path, token, query === "GET" ? undefined : JSON.parse(query)).then(
      data => { if (current) setResult({ query, revision, data }); },
      error => { if (current) setResult({ query, revision, error: error instanceof ApiError ? error.status : 503 }); },
    );
    return () => { current = false; };
  }, [path, token, query, revision]);
  return result?.query === query && result.revision === revision ? result : undefined;
}

export default function Studio() {
  const [en, setEnglish] = useState(false);
  const { session, error } = useSession();
  return (
    <main className="avlaki" lang={en ? "en" : "el"}>
      <style>{styles}</style>
      <header>
        <div className="brand">
          <svg width="48" height="44" viewBox="0 0 48 44" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M0 24H48M11 24A13 13 0 0 1 37 24M4 30H44M9 36H39M17 42H31M24 0V7M12 3L15 9M3 12L9 16M36 3L33 9M45 12L39 16"/>
          </svg>
          Avláki
        </div>
        <button type="button" className="language" data-testid="language" lang={en ? "el" : "en"} onClick={() => setEnglish(!en)}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
            <circle cx="10" cy="10" r="9"/><ellipse cx="10" cy="10" rx="4" ry="9"/><path d="M1 10H19"/>
          </svg>
          {en ? "Ελληνικά" : "English"}
        </button>
      </header>
      <div className="coast">
        <div>
          <p>{en ? "AVRA BAY · CYCLADES" : "ΟΡΜΟΣ ΑΥΡΑΣ · ΚΥΚΛΑΔΕΣ"}</p>
          <h1>{en ? "Rooms" : "Δωμάτια"}<br/><em>{en ? "& suites" : "& σουίτες"}</em></h1>
        </div>
        {bay}
      </div>

      {session ? <Finder session={session} en={en}/> : error ? (
        <p role="alert">{en ? "Unable to open a private session. Allow tab storage and reload." :
          "Αδυναμία έναρξης ιδιωτικής συνεδρίας. Επιτρέψτε την αποθήκευση στην καρτέλα και ανανεώστε τη σελίδα."}
          <button type="button" onClick={() => location.reload()}>{en ? "Reload" : "Ανανέωση"}</button>
        </p>
      ) : <p role="status">{en ? "Connecting…" : "Σύνδεση…"}</p>}
      <footer>{en ? "Fictional hotel · Trial reservations only · No payment" :
        "Υποθετικό ξενοδοχείο · Δοκιμαστικές κρατήσεις χωρίς πληρωμή"}</footer>
    </main>
  );
}

function Finder({ session: { token, today: initialDay }, en }: { session: Session; en: boolean }) {
  const [lastDay, setLastDay] = useState(initialDay);
  const [revision, refresh] = useState(0);
  const stays = useRead<{ bookings: Booking[]; today: string; nextDayMs?: number }>(token, "bookings", "GET", revision);
  const today = stays?.data?.today ?? lastDay;
  useEffect(() => {
    if (!stays?.data) return;
    setLastDay(stays.data.today);
    const delay = stays.data.nextDayMs || 86400000 - Date.now() % 86400000;
    const timer = setTimeout(() => refresh(x => x + 1), delay);
    return () => clearTimeout(timer);
  }, [stays]);
  const [guests, setGuests] = useState("2");
  const [arrival, setArrival] = useState(offset(today, 1));
  const [departure, setDeparture] = useState(offset(today, 3));
  const [sea, setSea] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<"booked" | "recovered" | "cancelled" | "occupied" | "unknown" | "invalid">();
  const heading = useRef<HTMLHeadingElement>(null);
  const inFlight = useRef(false);
  const pending = useRef<{ payload: string; key: string } | null>(null);
  const nights = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  const pastArrival = arrival.length === 10 && arrival < today;
  const badDates = arrival.length !== 10 || departure.length !== 10 || pastArrival
    || !Number.isInteger(nights) || nights < 1 || nights > 14;
  const errors = [
    !valid(guests, 6) && (en ? "Enter 1 to 6 guests, in whole numbers." : "Δώστε ακέραιο αριθμό ατόμων από 1 έως 6."),
    pastArrival ? (en ? "Choose a new arrival date. The selected day has passed." : "Επιλέξτε νέα ημερομηνία άφιξης. Η επιλεγμένη ημέρα πέρασε.")
      : badDates && (en ? "Choose 1 to 14 nights starting today or later." : "Επιλέξτε από 1 έως 14 νύχτες, με άφιξη από σήμερα και μετά."),
  ].filter(Boolean).join(" ");
  const query = errors ? "" : JSON.stringify({ arrival, departure, guests: Number(guests), sea });
  const quotes = useRead<{ rooms: Quote[] }>(token, "availability", query, revision);
  const matches = quotes?.data?.rooms;
  const expired = stays?.error === 401 || quotes?.error === 401;
  const duration = nights === 1 ? (en ? "1 night" : "1 νύχτα") : nights + (en ? " nights" : " νύχτες");
  const messages = {
    booked: en ? "Trial reservation confirmed." : "Η δοκιμαστική κράτηση επιβεβαιώθηκε.",
    recovered: en ? "Reservation confirmed after checking the saved record." : "Η κράτηση επιβεβαιώθηκε από την αποθηκευμένη εγγραφή.",
    cancelled: en ? "The reservation is cancelled." : "Η κράτηση ακυρώθηκε.",
    occupied: en ? "The room is no longer available. Check the updated list." : "Το δωμάτιο έχει ήδη κρατηθεί. Ελέγξτε τη νέα λίστα.",
    unknown: en ? "Change unconfirmed. Check your reservations before trying again." :
      "Η αλλαγή δεν επιβεβαιώθηκε. Ελέγξτε τις κρατήσεις σας πριν δοκιμάσετε ξανά.",
    invalid: en ? "Please check your dates and number of guests." : "Ελέγξτε ημερομηνίες και αριθμό ατόμων.",
  };
  useEffect(() => {
    const reload = () => refresh(x => x + 1);
    window.addEventListener("pageshow", reload);
    window.addEventListener("focus", reload);
    return () => {
      window.removeEventListener("pageshow", reload);
      window.removeEventListener("focus", reload);
    };
  }, []);

  function reset() {
    setGuests("2");
    setArrival(offset(today, 1));
    setDeparture(offset(today, 3));
    setSea(false);
  }

  async function save(change: Stay | string) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setNotice(undefined);
    try {
      const cancel = typeof change === "string";
      const payload = JSON.stringify(change);
      if (pending.current?.payload !== payload) pending.current = { payload, key: crypto.randomUUID() };
      const result = await api<{ booking: Booking }>(
        cancel ? "bookings/" + change + "/cancel" : "bookings", token,
        cancel ? {} : { ...change, key: pending.current.key },
      );
      pending.current = null;
      setNotice(result.booking.status === "cancelled" ? "cancelled" : "booked");
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      if (status === 409 || status === 400) {
        setNotice(status === 409 ? "occupied" : "invalid");
      } else {
        // A lost response can follow a committed write. Only read its outcome here.
        const saved = typeof change === "string"
          ? await api<{ bookings: Booking[] }>("bookings", token)
            .then(data => data.bookings.find(item => item.id === change && item.status === "cancelled")).catch(() => null)
          : await api<{ booking: Booking | null }>("reconcile", token, { key: pending.current?.key })
            .then(data => data.booking).catch(() => null);
        if (saved) pending.current = null;
        setNotice(!saved ? "unknown" : saved.status === "cancelled" ? "cancelled" : "recovered");
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
      refresh(x => x + 1);
      heading.current?.focus();
    }
  }

  if (expired) return (
    <div role="alert">{en ? "This guest session has expired." : "Η συνεδρία επισκέπτη έληξε."}
      <button type="button" onClick={() => { sessionStorage.removeItem(sessionKey); location.reload(); }}>
        {en ? "Start a new session" : "Νέα συνεδρία"}
      </button>
    </div>
  );

  return (
    <>
      <div className="filters" role="group" aria-label={en ? "Your stay" : "Η διαμονή σας"}>
        <label>{en ? "Arrival" : "Άφιξη"}
          <input type="date" data-testid="arrival" min={today} required value={arrival}
            aria-invalid={badDates} aria-describedby={badDates ? "room-error" : undefined}
            onChange={event => setArrival(event.currentTarget.value)}/>
        </label>
        <label>{en ? "Departure" : "Αναχώρηση"}
          <input type="date" data-testid="departure" min={arrival > today ? arrival : today} required value={departure}
            aria-invalid={badDates && !pastArrival} aria-describedby={badDates && !pastArrival ? "room-error" : undefined}
            onChange={event => setDeparture(event.currentTarget.value)}/>
        </label>
        <Counter id="guests" label={en ? "Guests" : "Άτομα"} max={6} value={guests} change={setGuests} en={en}/>
        <label className="sea">
          <input type="checkbox" data-testid="sea" checked={sea} onChange={event => setSea(event.currentTarget.checked)}/>
          {en ? "Sea view only" : "Μόνο με θέα θάλασσα"}
        </label>
        <button type="button" className="reset" data-testid="reset" onClick={reset}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d="M2 3V8H7M2 8A7 7 0 1 1 4 14"/>
          </svg>
          {en ? "Reset" : "Επαναφορά"}
        </button>
      </div>

      <section data-testid="bookings" aria-labelledby="bookings-heading">
        <div className="summary">
          <h2 tabIndex={-1} ref={heading} id="bookings-heading">{en ? "Your reservations" : "Οι κρατήσεις σας"}</h2>
          <button type="button" className="reset" data-testid="refresh" disabled={busy} onClick={() => refresh(x => x + 1)}>
            {en ? "Refresh" : "Ανανέωση"}
          </button>
        </div>
        <p className="session-note">{en ? "Keep this tab open to manage your stays. Access expires after seven days." :
          "Κρατήστε την καρτέλα ανοιχτή για διαχείριση των κρατήσεων. Η πρόσβαση λήγει σε επτά ημέρες."}</p>
        <p role="status" data-testid="notice">{busy ? (en ? "Saving…" : "Αποθήκευση…") : notice && messages[notice]}</p>
        {stays?.error || quotes?.error ? (
          <p role="alert" data-testid="read-error">{en ? "Unable to update. Press Refresh to check the latest information." :
            "Η ενημέρωση απέτυχε. Πατήστε Ανανέωση για να ελέγξετε την τρέχουσα κατάσταση."}</p>
        ) : null}
        {stays?.data?.bookings.map(booking => {
          const room = rooms.find(item => item.id === booking.room);
          const name = en ? room?.en : room?.el;
          return (
            <div className="stay" key={booking.id} data-testid={"booking-" + booking.id}>
              <p><b>{name}</b> · {booking.arrival} → {booking.departure}
                {" · "}{en ? "Guests" : "Άτομα"} {booking.guests} · {booking.total} EUR</p>
              {booking.status === "active" ? (
                <button type="button" className="cancel" disabled={busy}
                  data-testid={"cancel-" + booking.id} onClick={() => save(booking.id)}
                  aria-label={(en ? "Cancel " : "Ακύρωση ") + name + " " + booking.arrival}>
                  {en ? "Cancel" : "Ακύρωση"}
                </button>
              ) : <span>{en ? "Cancelled" : "Ακυρώθηκε"}</span>}
            </div>
          );
        })}
      </section>
      <section data-testid="results" aria-label={en ? "Available rooms" : "Διαθέσιμα δωμάτια"}>
        {errors ? <p role="alert" data-testid="error" id="room-error">{errors}</p> :
          quotes?.error ? null : !matches ? (
            <p role="status">{en ? "Checking availability…" : "Έλεγχος διαθεσιμότητας…"}</p>
          ) : (
            <>
              <div className="summary" role="status" aria-atomic="true">
                <h2>{matches.length === 1 ? (en ? "1 room" : "1 δωμάτιο")
                  : matches.length + (en ? " rooms" : " δωμάτια")}</h2>
                <p>{en ? "Total per room for " : "Σύνολο ανά δωμάτιο για "}{duration}</p>
                {!matches.length ? <p data-testid="empty">{Number(guests) === 6
                  ? (en ? "Our largest suite sleeps five." : "Η μεγαλύτερη σουίτα φιλοξενεί έως πέντε άτομα.")
                  : (en ? "No rooms match. Try other dates or filters." : "Δεν υπάρχουν διαθέσιμα δωμάτια. Δοκιμάστε άλλες ημερομηνίες ή φίλτρα.")}</p> : null}
              </div>
              <div className="rooms">
                {matches.map(quote => {
                  const room = rooms.find(item => item.id === quote.id);
                  if (!room) return null;
                  const name = en ? room.en : room.el;
                  return (
                    <article key={room.id} data-testid={"room-" + room.id}>
                      <Interior room={room}/>
                      <h3>{name}</h3>
                      <p>{room.sea ? (en ? "Sea view" : "Θέα θάλασσα") : (en ? "Garden view" : "Θέα κήπο")}
                        {" · "}{room.size} m² · {en ? "Up to " : "Έως "}{quote.capacity}{en ? " guests" : " άτομα"}</p>
                      <div className="price">
                        <span>{quote.rate} € × {duration}</span>
                        <strong data-testid={"total-" + room.id}>{quote.total} <small>EUR</small></strong>
                      </div>
                      <button type="button" className="book" data-testid={"book-" + room.id}
                        aria-label={(en ? "Trial reservation · " : "Δοκιμαστική κράτηση · ") + name}
                        disabled={busy || !stays?.data}
                        onClick={() => save({ room: room.id, arrival, departure, guests: Number(guests) })}>
                        {en ? "Trial reservation" : "Δοκιμαστική κράτηση"}
                      </button>
                    </article>
                  );
                })}
              </div>
            </>
          )}
      </section>
    </>
  );
}
const styles = `
body { margin: 0; background: #faf7ee; }
.avlaki {
  --ink: #143f43; --muted: #475f5a; --line: #cfcfc1; --teal: #106566; --rust: #984428;
  --display: Georgia, "Times New Roman", serif;
  color: var(--ink); font: 1rem/1.5 Arial, sans-serif;
  width: min(91%, 75rem); margin: auto;
}
.avlaki :is(h1,h2,h3,p) { margin: 0; }
.avlaki :is(h1,h2,h3) { font-family: var(--display); font-weight: normal; }
.avlaki :where(header,.filters,.summary,.price,.coast,.brand,.counter,.counter div,button,.sea) {
  display: flex; justify-content: space-between; align-items: center; gap: .5rem;
}
.avlaki button {
  color: inherit; background: none; border: 0; padding: 0; font: inherit; cursor: pointer; min-height: 2.75rem;
}
.avlaki :focus-visible { outline: 3px solid #115eaa; outline-offset: 3px; }
.avlaki button:hover:not([aria-disabled=true]) { color: var(--rust); }
.avlaki header { padding: 1rem 0; border-bottom: 1px solid var(--line); }
.avlaki .brand { gap: .75rem; font: 2rem var(--display); letter-spacing: -.04em; }
.avlaki .brand svg { color: #b6502e; }
.avlaki .language { font-size: .9375rem; }
.avlaki .coast { position: relative; gap: 0; padding-top: 1rem; }
.avlaki .coast p { color: var(--rust); font-size: .75rem; font-weight: bold; letter-spacing: .14em; }
.avlaki h1 { font-size: clamp(2.5rem, 6.5vw, 5.5rem); line-height: 1; letter-spacing: -.04em; margin: .75rem 0; }
.avlaki em { color: var(--teal); }
.avlaki .bay { width: 65%; align-self: flex-end; }
.avlaki .filters {
  padding: 1.25rem 2rem; background: #fffdf8; border: 1px solid var(--line);
  align-items: end; flex-wrap: wrap; font-weight: 600; box-shadow: 0 .25rem .75rem #27351b08;
}
.avlaki .counter { flex-direction: column; align-items: start; gap: .25rem; }
.avlaki input[type=date] {
  display:block; font: inherit; font-weight: normal; color: inherit; background: transparent;
  box-sizing: border-box; margin-top: .25rem; border: 1px solid #7d8d85;
  border-radius: .25rem; padding: 0 .5rem; height: 2.875rem; width: 10.25rem;
}
.avlaki .stay { display:flex; gap: .5rem; justify-content:space-between; align-items:center; flex-wrap:wrap;
  padding:.5rem 0; border-bottom:1px solid var(--line); }
.avlaki .session-note { font-size:.9375rem; color:var(--muted); }
.avlaki [data-testid=notice]:not(:empty) { font-weight:bold; margin-top:.75rem; }
.avlaki .book { background:var(--teal); color:white; width:100%; justify-content:center; margin-top:.75rem; padding:.5rem; }
.avlaki .book:hover:not([aria-disabled=true]) { color:white; background:var(--ink); }
.avlaki .cancel { color:var(--rust); text-decoration:underline; }
.avlaki button:disabled { opacity:.65; cursor:wait; }
.avlaki [data-testid=bookings] .summary { margin: 1rem 0 .25rem; }
.avlaki [data-testid=results] > p { margin-top:1rem; }
.avlaki .counter div { gap: 0; border: 1px solid #7d8d85; border-radius: .25rem; }
.avlaki .counter button { width: 2.75rem; justify-content: center; font-size: 1.35rem; }
.avlaki button[aria-disabled=true] { color: #8c938f; cursor: default; }
.avlaki input[type=number] {
  background: none; color: inherit; font: inherit; text-align: center;
  padding: 0; width: 2.5rem; height: 2.75rem; border: 0; appearance: textfield;
}
.avlaki input::-webkit-inner-spin-button, .avlaki input::-webkit-outer-spin-button { appearance: none; margin: 0; }
.avlaki .sea { min-height: 2.75rem; cursor: pointer; }
.avlaki input[type=checkbox] { margin: 0; width: 1.375rem; height: 1.375rem; accent-color: var(--teal); cursor: pointer; }
.avlaki .reset { color: var(--teal); font-weight: normal; }
.avlaki .summary { flex-wrap: wrap; margin: 2rem 0 1rem; color: var(--muted); }
.avlaki h2 { font-size: 1.875rem; color: var(--ink); }
.avlaki [data-testid=empty], .avlaki [role=alert] { padding: 1.25rem 0; width: 100%; }
.avlaki [role=alert], .avlaki input[aria-invalid=true] { color: #9d3020; }
.avlaki input[aria-invalid=true] { box-shadow: inset 0 -3px #9d3020; }
.avlaki .rooms { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2rem; }
.avlaki article svg { width: 100%; display: block; }
.avlaki h3 { font-size: 1.75rem; margin-top: .75rem; }
.avlaki article p, .avlaki .price span { color: var(--muted); font-size: .9375rem; }
.avlaki .price { margin-top: 1rem; padding-top: .5rem; border-top: 1px solid var(--line); flex-wrap: wrap; }
.avlaki strong { font-family: var(--display); font-weight: normal; font-size: 1.75rem; white-space: nowrap; }
.avlaki small { font: 600 .8125rem Arial, sans-serif; }
.avlaki footer { color: var(--muted); text-align: center; font-size: .8125rem; padding: 2rem 0; }
@media (max-width: 62rem) {
  .avlaki .filters { padding: 1rem; display:grid; grid-template-columns: repeat(3, 1fr); justify-items:center; }
  .avlaki .sea { grid-column: span 2; }
  .avlaki .counter { flex-direction: column; gap: .25rem; }
  .avlaki .rooms { gap: 1rem; }
  .avlaki .coast p { letter-spacing: .06em; }
}
@media (max-width: 46rem) {
  .avlaki .filters { display: grid; grid-template-columns: 1fr 1fr; justify-items: center; padding: .75rem .25rem; }
  .avlaki .counter { grid-column: span 2; align-items: center; }
  .avlaki .counter button { width: 2.5rem; }
  .avlaki .reset { grid-column: span 2; }
  .avlaki .rooms { grid-template-columns: 1fr; gap: 2rem; }
  .avlaki .summary { margin-top: 1rem; gap: .25rem; }
  .avlaki .summary p { font-size: .9375rem; }
  .avlaki .coast { display: block; padding-top: 1.25rem; }
  .avlaki .bay { width: 80%; margin: -1.5rem 0 0 auto; display: block; }
  .avlaki h1 { font-size: clamp(2.25rem,8vw,3rem); }
  .avlaki .brand { font-size: 1.75rem; }
  .avlaki .brand svg { width: 2.25rem; height: 2.25rem; }
  .avlaki header { padding: .5rem 0; }
}
@media (max-width: 28rem) {
  .avlaki .filters { grid-template-columns: 1fr; }
  .avlaki :is(.counter,.sea,.reset) { grid-column: auto; }
  .avlaki .bay { margin-top: -.5rem; width: 100%; }
}
`;
