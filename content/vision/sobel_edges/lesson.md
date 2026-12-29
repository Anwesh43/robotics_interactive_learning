Edges mark where things begin and end: the side of a lane, the outline of a box, the frame of a door. A robot can follow and measure edges even when the lighting makes absolute brightness unreliable, because an edge is a *change* in brightness.

The Sobel operator estimates that change in two directions with 3x3 weights. Apply them to each neighbourhood as written (multiply matching positions and add):

```
Gx: -1 0 +1        Gy: -1 -2 -1
    -2 0 +2             0  0  0
    -1 0 +1            +1 +2 +1
```

`gx` is positive when brightness rises to the right, `gy` when it rises downwards (row numbers grow downwards in images). The edge strength is the length of the gradient:

```
magnitude = sqrt(gx^2 + gy^2)
```

Worked example: a neighbourhood whose left and middle columns are 0 and right column is 10. Then `gx = 10 + 2*10 + 10 = 40` and `gy = 0`, so the magnitude is 40. This is a vertical edge: the gradient points across it, along x.

Zero padding would create a false edge around the image border, so pad by repeating the border pixels: `np.pad(image, 1, mode="edge")`.

Finally, keep the pixels whose magnitude exceeds a threshold. Noise produces small gradients, so blurring first often helps.

## Your task

Write `sobel(image)` returning `(gx, gy, magnitude)`, three float arrays shaped like the 2D input, using edge padding. Write `edges(image, thresh)` returning a boolean array that is `True` where the magnitude is greater than `thresh`.
