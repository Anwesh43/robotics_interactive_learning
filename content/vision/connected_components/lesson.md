Thresholding tells a robot which pixels belong to something bright, but not how many things there are or where they are. To pick up a ball, the robot needs one position per object. Connected component labelling groups touching foreground pixels into blobs.

Scan the binary image. When you find a foreground pixel with no label, give it a new label and flood outwards: push it on a stack, then repeatedly pop a pixel and label each unlabelled foreground neighbour, pushing it too. When the stack is empty, that blob is complete.

We use **4-connectivity**: neighbours are up, down, left and right. Pixels touching only at a corner belong to different blobs.

```
1 1 0 0
0 1 0 1
0 0 0 1
```

This image has two blobs. The first has pixels `(0,0)`, `(0,1)`, `(1,1)`; the second `(1,3)`, `(2,3)`.

The **centroid** of a blob is the average of its pixel coordinates. For the first blob that is row `(0+0+1)/3 = 0.33` and column `(0+1+1)/3 = 0.67`. The pixel count is its area, which lets you discard specks of noise with a minimum size.

Use an explicit stack rather than recursion: Python limits recursion depth, and a large blob would exceed it. `np.argwhere(labels == k)` returns the coordinates of one blob, ready to average.

## Your task

Write `label(binary)` returning `(labels, count)`, where `labels` is an int array with 0 for background and `1..count` for blobs. Write `blob_centroids(binary, min_area=1)` returning a list of `(row, col, area)` for every blob with at least `min_area` pixels, largest area first. Nonzero means foreground.
