A camera looking at the floor at an angle sees squares as skewed quadrilaterals. A homography undoes that: it maps image pixels to positions on the floor plane, so a robot can measure real distances, or straighten a sign or marker before reading it.

A homography is a 3x3 matrix `H` acting on homogeneous coordinates:

```
[a, b, w] = H @ [x, y, 1]
x' = a / w
y' = b / w
```

`H` is only defined up to scale, so it has 8 unknowns and we normalise so that `H[2,2] = 1`. Each point pair gives two equations, so at least four pairs are needed, with no three on one line.

The **Direct Linear Transform** rearranges `x' = a/w` and `y' = b/w` into linear equations in the nine entries `h`. For a pair `(x, y) -> (u, v)`:

```
[-x, -y, -1,  0,  0,  0, u*x, u*y, u] . h = 0
[ 0,  0,  0, -x, -y, -1, v*x, v*y, v] . h = 0
```

Stack these rows into a matrix `A`. The solution of `A h = 0` is the last row of `Vt` from `np.linalg.svd(A)`, which also gives the best fit when noisy extra pairs are supplied.

Example: if every point simply moves by `(10, 5)`, then `H = [[1,0,10], [0,1,5], [0,0,1]]`, and `(2, 3)` maps to `(12, 8)`.

With pixel values in the thousands, shifting and scaling points before solving improves accuracy.

## Your task

Write `compute_homography(src, dst)`, both `(N, 2)` arrays with `N >= 4`, returning the 3x3 `H` with `H[2,2] = 1`; raise `ValueError` for fewer than 4 pairs. Write `apply_homography(H, points)` returning mapped `(N, 2)` points.
