import numpy as np


def label(binary):
    """4-connected labelling: (labels, count) with labels 1..count, background 0."""
    fg = np.asarray(binary) != 0
    h, w = fg.shape
    labels = np.zeros((h, w), int)
    count = 0
    for start in zip(*np.nonzero(fg)):
        if labels[start]:
            continue
        count += 1
        labels[start] = count
        stack = [start]
        while stack:
            r, c = stack.pop()
            for n in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= n[0] < h and 0 <= n[1] < w and fg[n] and not labels[n]:
                    labels[n] = count
                    stack.append(n)
    return labels, count


def blob_centroids(binary, min_area=1):
    """[(row, col, area), ...] for blobs of at least min_area pixels, largest first."""
    labels, count = label(binary)
    blobs = []
    for k in range(1, count + 1):
        pixels = np.argwhere(labels == k)
        if len(pixels) >= min_area:
            row, col = pixels.mean(axis=0)
            blobs.append((float(row), float(col), len(pixels)))
    return sorted(blobs, key=lambda b: -b[2])


if __name__ == "__main__":
    img = [[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1]]
    print(label(img))
    print(blob_centroids(img))
