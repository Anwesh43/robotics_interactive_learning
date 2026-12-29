To act on what a camera sees, a robot has to relate 3D points in the world to pixels in the image. The pinhole model does this with a little geometry, and it underlies calibration, visual odometry and augmented reality.

First move the point into the camera's frame with the **extrinsics**, a rotation `R` and translation `t`:

```
p_cam = R @ p_world + t = (X, Y, Z)
```

In camera coordinates x points right, y down and z forward. Then project with the **intrinsics**: focal lengths `fx`, `fy` in pixels and the principal point `(cx, cy)`, usually near the image centre.

```
u = fx * X/Z + cx
v = fy * Y/Z + cy

K = [[fx, 0, cx], [0, fy, cy], [0, 0, 1]]
```

Multiplying `K @ p_cam` and dividing by the third component gives the same `(u, v)`.

Worked example: `fx = fy = 500`, `(cx, cy) = (320, 240)`, camera-frame point `(0.2, -0.1, 2.0)`. Then `u = 500*0.1 + 320 = 370` and `v = 500*(-0.05) + 240 = 215`.

Dividing by `Z` is what makes distant things look smaller: twice as far, half the offset from the centre. It also means depth is lost, since every point along one ray lands on the same pixel. A point with `Z <= 0` is behind the camera and has no valid pixel.

## Your task

Write `intrinsic_matrix(fx, fy, cx, cy)` returning `K`, and `project(points, K, R, t)`: `points` is `(N, 3)` in metres, `R` is 3x3, `t` has length 3. Return `(N, 2)` pixel coordinates `[u, v]`, with `nan` for both values where `Z <= 0`.
