// The hammer: the right to throw the last stone of an end.

export const otherTeam = (team) => 1 - team;

/** The side that scores gives up the hammer; a blank end keeps it where it was. */
export function hammerAfter(end, hammer) {
  return end.team === null ? hammer : otherTeam(end.team);
}

/** Without the hammer you lead off, and the sides take turns. */
export function whoThrows(thrown, hammer) {
  return thrown % 2 === 0 ? otherTeam(hammer) : hammer;
}

export function isLastStone(thrown, stonesThisEnd) {
  return thrown === stonesThisEnd - 1;
}

export function tossForHammer(random) {
  return random() < 0.5 ? 0 : 1;
}
