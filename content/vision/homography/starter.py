import numpy as np


def compute_homography(src, dst):
    """3x3 H mapping src (N, 2) to dst (N, 2) by the DLT, N >= 4, H[2, 2] = 1."""
    # TODO: write this
    raise NotImplementedError


def apply_homography(H, points):
    """Map (N, 2) points through H."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    src = np.array([[0, 0], [1, 0], [1, 1], [0, 1]])
    H = compute_homography(src, src + [10, 5])
    print(np.round(H, 6))
