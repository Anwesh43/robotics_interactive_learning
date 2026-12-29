import numpy as np


def compute_homography(src, dst):
    """3x3 H mapping src (N, 2) to dst (N, 2) by the DLT, N >= 4, H[2, 2] = 1."""
    if len(src) < 4 or len(src) != len(dst):
        raise ValueError("need at least 4 point pairs")
    rows = []
    for (x, y), (u, v) in zip(src, dst):
        rows.append([-x, -y, -1, 0, 0, 0, u * x, u * y, u])
        rows.append([0, 0, 0, -x, -y, -1, v * x, v * y, v])
    H = np.linalg.svd(np.array(rows, float))[2][-1].reshape(3, 3)
    return H / H[2, 2]


def apply_homography(H, points):
    """Map (N, 2) points through H."""
    p = np.column_stack([points, np.ones(len(points))]) @ np.asarray(H).T
    return p[:, :2] / p[:, 2:]


if __name__ == "__main__":
    src = np.array([[0, 0], [1, 0], [1, 1], [0, 1]])
    H = compute_homography(src, src + [10, 5])
    print(np.round(H, 6))
