You want the gripper at a particular spot, but motors accept joint angles. Inverse kinematics answers the reverse question: which angles put the tip at `(x, y)`?

For two links there is an exact answer. Let `r² = x² + y²` be the squared distance to the target. The two links and the line to the target form a triangle, so the law of cosines gives the elbow:

```
c2     = (r² - l1² - l2²) / (2*l1*l2)
theta2 = elbow * acos(c2)
theta1 = atan2(y, x) - atan2(l2*sin(theta2), l1 + l2*cos(theta2))
```

`elbow` is `+1` or `-1`. Both choices reach the same point with the arm mirrored about the target line, which is why the problem has two solutions.

If `c2` falls outside `[-1, 1]`, no triangle exists: the target is farther than `l1 + l2` or closer than `|l1 - l2|`. Return `None` instead of crashing. Rounding can give `1.0000000002` for a target exactly at full reach, so allow a tiny tolerance and then clamp to `[-1, 1]`.

Worked example: `l1 = l2 = 1`, target `(1, 1)`. Then `r² = 2`, `c2 = 0`, so `theta2 = +90°`. Next, `theta1 = 45° - atan2(1, 1) = 0°`. The first link lies along x and the second points straight up. With `elbow = -1` you get `theta1 = 90°`, `theta2 = -90°`.

Always use `atan2(y, x)` rather than `atan(y/x)`, so every quadrant works and `x = 0` is safe.

## Your task

Write `inverse_kinematics(x, y, l1, l2, elbow=1)`. Lengths are in metres. Return `(theta1, theta2)` in radians, where the sign of `theta2` matches `elbow`, or `None` if the target cannot be reached.
