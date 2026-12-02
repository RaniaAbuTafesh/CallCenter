// UI state shared by the pages and the voice tools.
//
// Not every "take me there" needs a route change: a tool can just set one of
// these ids and the page that is on screen reacts (scroll, spotlight, pulse).
//
//   focusSectionId  scroll a section into view
//   spotlightId     single out one item (card) and dim its neighbours
//   highlightId     a short pulse on one element (a price line, a branch)
//   booking         the booking request form (open, fields, status)
//
// Every set() notifies, even when an id is unchanged, so asking about the same
// item twice still moves the screen. `seq` changes on every set.

const EMPTY_BOOKING = {
  open: false,
  status: "idle", // idle | filling | sending | sent | error
  fields: { name: "", phone: "", city: "", hair_type: "", hair_length: "", preferred_time: "" },
  lastField: null,
};

const state = {
  focusSectionId: null,
  spotlightId: null,
  highlightId: null,
  booking: structuredClone(EMPTY_BOOKING),
  seq: 0,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  const changed = Object.keys(patch);
  Object.assign(state, patch, { seq: state.seq + 1 });
  for (const fn of [...listeners]) {
    try {
      fn(state, changed);
    } catch (e) {
      console.error("[store] listener failed", e);
    }
  }
}

/** Subscribe to every change. Returns an unsubscribe function. */
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateBooking(patch) {
  const b = state.booking;
  setState({ booking: { ...b, ...patch, fields: { ...b.fields, ...(patch.fields || {}) } } });
}

export function resetBooking() {
  setState({ booking: structuredClone(EMPTY_BOOKING) });
}

/** Clear the visual cues (used when a new page is rendered). */
export function clearCues() {
  state.focusSectionId = state.spotlightId = state.highlightId = null;
}
