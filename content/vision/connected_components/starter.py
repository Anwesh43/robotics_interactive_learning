import numpy as np


def label(binary):
    """4-connected labelling: (labels, count) with labels 1..count, background 0."""
    # TODO: write this
    raise NotImplementedError


def blob_centroids(binary, min_area=1):
    """[(row, col, area), ...] for blobs of at least min_area pixels, largest first."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    img = [[1, 1, 0, 0], [0, 1, 0, 1], [0, 0, 0, 1]]
    print(label(img))
    print(blob_centroids(img))
