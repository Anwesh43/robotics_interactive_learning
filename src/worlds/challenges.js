// Loaded eagerly by the catalog: keep this free of imports.
export default [
  ['arm', 'arm-bin', 'Pick up the cube and put it in the bin'],
  ['hand', 'hand-grasp', 'Grasp the ball with an opposing grip'],
  ['humanoid', 'humanoid-balance', 'Balance on the right leg for 3 seconds'],
  ['rover', 'rover-goal', 'Drive the rover to the goal without a collision'],
].map(([world, id, title]) => ({ id, track: 'algorithms', title, route: `#/worlds/${world}` }));
