// What the game keeps between visits, and nothing else: settings, the bonspiel ladder, solved set pieces.

const KEY = 'keen-ice';

const FRESH = {
  sound: true,
  music: true,
  read: 'full',
  ladder: { rung: 0, results: [] },
  solved: {},
  taught: false,
};

export function loadNotebook() {
  try {
    return { ...FRESH, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return structuredClone(FRESH);
  }
}

export function saveNotebook(notebook) {
  try {
    localStorage.setItem(KEY, JSON.stringify(notebook));
  } catch {
    // Private windows may refuse; the game plays on and simply forgets.
  }
}
