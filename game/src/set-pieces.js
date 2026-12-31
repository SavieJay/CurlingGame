// One stone, one chance: boards worth solving. Every stone is [team, x, y] with team 0 the player, who always has
// the hammer and throws last. `need` is how many the end must score.

export const SET_PIECES = [
  {
    name: 'Light the Button',
    brief: 'They lie one, biting the eight-foot. Draw inside it.',
    need: 1,
    stones: [[1, 0.55, -0.55], [1, -3.4, 1.2], [0, 1.0, 1.05]],
  },
  {
    name: 'Round the Lamp Post',
    brief: 'The front door is shut. Curl one round the guard.',
    need: 1,
    stones: [[1, -3.0, 0.02], [1, -0.15, -0.28], [1, -4.2, -0.12], [0, 0.9, -0.7]],
  },
  {
    name: 'Nose to Nose',
    brief: 'One of theirs hides two of yours. Hit it and stay for three.',
    need: 3,
    stones: [[1, 0.05, 0.3], [0, 0.55, -0.75], [0, -0.7, 0.95], [1, -3.6, -0.9]],
  },
  {
    name: 'The Long Raise',
    brief: 'Your guard is worth more in the house. Bump it in for two.',
    need: 2,
    stones: [[0, -2.7, 0.1], [0, 0.75, 0.5], [1, 0.35, 1.15], [1, -0.6, -1.15]],
  },
  {
    name: 'Two Birds',
    brief: 'They lie two side by side. Clear both and keep the shooter.',
    need: 1,
    stones: [[1, -0.1, 0.1], [1, 0.28, 0.5], [1, -3.2, -1.1]],
  },
  {
    name: 'Quiet Freeze',
    brief: 'Too heavy to move, too close to beat. Curl up against it.',
    need: 2,
    stones: [[0, 0.35, 0.62], [1, 0.62, -0.02], [1, 1.0, 0.25], [1, -2.9, 0.75]],
  },
  {
    name: 'Four in the Frost',
    brief: 'You lie three already. Find the last open inch for four.',
    need: 4,
    stones: [[0, -0.2, 0.55], [0, 0.42, -0.42], [0, -0.85, -0.55], [1, 1.35, 0.4], [1, -3.1, 0.3], [1, -4.0, -0.35]],
  },
  {
    name: "Hester's Answer",
    brief: 'She left you a port one stone wide. Take her shot rock and roll in behind for two.',
    need: 2,
    stones: [[1, -0.35, -0.1], [1, -3.3, 0.75], [1, -2.9, -0.75], [0, 0.5, 0.85], [1, 0.95, -0.95]],
  },
];
