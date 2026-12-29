Most small mobile robots steer with two driven wheels. To navigate, the robot must keep track of where it is using only how far each wheel has turned. This is odometry, and it is the starting point for mapping and localisation.

Call the wheel travel distances `d_left` and `d_right`, and the distance between the wheels `wheel_base`. Over one step:

```
d      = (d_left + d_right) / 2          distance moved by the centre
dtheta = (d_right - d_left) / wheel_base  change of heading, counter-clockwise
```

While the wheel speeds stay constant the robot follows a circular arc of radius `R = d / dtheta`. The exact new pose is:

```
x     += R * (sin(theta + dtheta) - sin(theta))
y     -= R * (cos(theta + dtheta) - cos(theta))
theta += dtheta
```

When both wheels travel the same distance, `dtheta` is 0 and `R` would divide by zero. In that case just drive straight: `x += d*cos(theta)`, `y += d*sin(theta)`.

Worked example: `wheel_base = 0.5`, starting at `(0, 0)` facing along x. Let the left wheel stay still and the right wheel travel `0.785` m. Then `d = 0.393`, `dtheta = 1.571` (90°) and `R = 0.25`. The robot pivots about its left wheel and ends at `(0.25, 0.25)` facing along y.

Going the other way, to command a forward speed `v` and turn rate `omega`:

```
v_left  = v - omega*wheel_base/2
v_right = v + omega*wheel_base/2
```

## Your task

Write `odometry_step(x, y, theta, d_left, d_right, wheel_base)` returning the new `(x, y, theta)` using the exact arc, and `wheel_speeds(v, omega, wheel_base)` returning `(v_left, v_right)`. Units: metres, radians, m/s, rad/s.
