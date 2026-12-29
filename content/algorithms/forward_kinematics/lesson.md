A robot arm only knows its joint angles, because that is what the encoders measure. To know where the gripper is, so it can grab a cup or avoid the table, it has to turn angles into a position. That is forward kinematics.

Take a planar arm with two links of length `l1` and `l2`. The first joint sits at the origin. `theta1` is the angle of the first link from the x axis, counter-clockwise. `theta2` is the angle of the second link *relative to the first*, so the second link points at `theta1 + theta2` in the world.

Add the two link vectors:

```
x = l1*cos(theta1) + l2*cos(theta1 + theta2)
y = l1*sin(theta1) + l2*sin(theta1 + theta2)
```

Worked example: `l1 = 1.0`, `l2 = 0.5`, `theta1 = 90°`, `theta2 = -90°`. The first link goes straight up to `(0, 1)`. The second points at `90 - 90 = 0°`, straight along x, so it ends at `(0.5, 1)`.

Two sanity checks are worth remembering. With both angles zero the arm lies flat and `x = l1 + l2`. With `theta2 = 180°` the arm folds back on itself and the tip is `l1 - l2` from the base. Every reachable point lies between those two circles.

Python's `math.cos` and `math.sin` take radians, so convert degrees with `math.radians` when you experiment. In the demo, move the sliders and watch how turning the first joint rotates the whole arm, while the second joint only moves the forearm.

## Your task

Write `forward_kinematics(theta1, theta2, l1, l2)`. Angles are in radians, lengths in metres. Return the tip position as a tuple `(x, y)` in metres.
