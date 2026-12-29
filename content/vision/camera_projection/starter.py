import numpy as np


def intrinsic_matrix(fx, fy, cx, cy):
    """3x3 pinhole intrinsic matrix."""
    # TODO: write this
    raise NotImplementedError


def project(points, K, R, t):
    """(N, 3) world points -> (N, 2) pixels; nan for points at or behind the camera."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    K = intrinsic_matrix(500, 500, 320, 240)
    print(project([[0.2, -0.1, 2.0]], K, np.eye(3), [0, 0, 0]))
