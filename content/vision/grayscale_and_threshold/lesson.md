A line-following robot does not need colour. It needs to know, for each pixel, "line or floor?". Turning an image into grayscale and then into black and white is the cheapest way to get that answer, and it runs fast even on tiny computers.

A colour image is a NumPy array of shape `(height, width, 3)` with values from 0 to 255. The three channels are red, green and blue. Our eyes are most sensitive to green and least to blue, so a grayscale value is a weighted sum rather than a plain average:

```
gray = 0.299*R + 0.587*G + 0.114*B
```

A pure green pixel `(0, 255, 0)` becomes `149.7`, while pure blue `(0, 0, 255)` becomes only `29.1`.

Thresholding compares each pixel with a value `t`: brighter pixels become 255 (white), the rest 0. With `t = 128` the row `[20, 130, 128, 250]` becomes `[0, 255, 0, 255]`. Note that a value equal to `t` stays black.

Do this with array operations, not Python loops. `rgb @ weights` computes the weighted sum for every pixel at once, and `np.where(gray > t, 255, 0)` builds the binary image. Watch out for data types: arithmetic on `uint8` values wraps around at 256, so let the multiplication by float weights convert them first.

A fixed threshold breaks when the lighting changes. A simple improvement is to use the image mean as `t`; Otsu's method chooses it from the histogram.

## Your task

Write `to_gray(rgb)` returning a float array of shape `(H, W)`, and `threshold(gray, t)` returning a `uint8` array of the same shape containing 255 where `gray > t` and 0 elsewhere.
