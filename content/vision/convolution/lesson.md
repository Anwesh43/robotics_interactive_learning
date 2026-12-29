Camera images are noisy, and a robot often needs to smooth them, sharpen them or pick out structure before detecting anything. Convolution is the single operation behind all of these, and behind convolutional neural networks too.

A kernel is a small grid of weights. To compute one output pixel, centre the kernel on the input pixel, multiply overlapping values and add them up. True convolution first flips the kernel by 180 degrees; for symmetric kernels such as blurs this makes no difference.

A 3x3 box blur has all nine weights equal to `1/9`. If the neighbourhood is

```
10 10 10
10 100 10
10 10 10
```

the output is `(8*10 + 100) / 9 = 20`. The bright speck is mostly smoothed away.

Flipping matters for asymmetric kernels. Convolving a single bright pixel with a kernel reproduces the kernel, the right way round, around that pixel. That is a handy test.

At the borders the kernel hangs over the edge. Here, treat pixels outside the image as 0 (zero padding), so the output has the same size as the input. `np.pad` does this.

For speed, loop over the kernel entries, not over image pixels: each entry adds a shifted copy of the whole image, scaled by its weight.

## Your task

Write `convolve2d(image, kernel)`: `image` is a 2D array, `kernel` a 2D array with odd side lengths. Return a float array the same shape as `image`, using true convolution with zero padding. Also write `box_kernel(n)` returning an `n x n` array whose entries sum to 1.
