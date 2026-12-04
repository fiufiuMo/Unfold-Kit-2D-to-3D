export const study = {
  title: 'Inside the enclosure',
  question: 'What holds the circuit board above the floor of its case?',
  overview: 'Select the board in the plan, then lift the layers to inspect what touches its underside.',
  action: 'Separate layers',
  assumptions: 'The plan gives the outlines. Heights, post locations and movement are illustrative. The board lifts clear of the walls and slides aside for inspection.',
};

export const parts = [
  {id: 'cover', name: 'Clear cover', description: 'The transparent lid spans the case. The board and its components fit beneath it.'},
  {id: 'board', name: 'Circuit board', description: 'The teal board rests on the four gold posts. They leave a gap between its underside and the floor.'},
  {id: 'base', name: 'Enclosure', description: 'The four posts rise from the floor inside the walls. They stay with the case when the board lifts.'},
];

export function describeProgress(progress) {
  return progress === 0 ? 'Assembled. The posts sit beneath the board.'
    : progress <= .5 ? 'The board lifts straight up off its posts.'
    : 'The raised board slides aside. Four gold posts stay on the case floor.';
}
export const views = {
  flat: {az: 0, el: Math.PI / 2 - .001, zoom: 1, target: [0, 1, 0], dimension: 0},
  space: {az: .55, el: .55, zoom: 1, target: [0, 1, 0], dimension: 1},
};
