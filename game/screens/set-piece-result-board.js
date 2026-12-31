// Solved, or not this time.

export function setPieceResultBoard({ solved, piece }) {
  return `<section class="board small">
    <h2>${solved ? 'Solved!' : 'Not this time'}</h2><p class="report">${piece.name}. ${solved ? 'The crowd stamps its feet.' : piece.brief}</p>
    <footer><button data-do="pieces">All set pieces</button><button class="big" data-do="${solved ? 'nextPiece' : 'restart'}">${solved ? 'Next one' : 'Throw it again'}</button></footer>
  </section>`;
}
