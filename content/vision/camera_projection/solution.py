import numpy as np


def intrinsic_matrix(fx, fy, cx, cy):
    """3x3 pinhole intrinsic matrix."""
    return np.array([[fx, 0, cx], [0, fy, cy], [0, 0, 1]], float)


def project(points, K, R, t):
    """(N, 3) world points -> (N, 2) pixels; nan for points at or behind the camera."""
    cam = np.asarray(points, float) @ np.asarray(R, float).T + np.asarray(t, float)
    out = np.full((len(cam), 2), np.nan)
    front = cam[:, 2] > 0
    uvw = cam[front] @ np.asarray(K, float).T
    out[front] = uvw[:, :2] / uvw[:, 2:]
    return out


if __name__ == "__main__":
    K = intrinsic_matrix(500, 500, 320, 240)
    print(project([[0.2, -0.1, 2.0]], K, np.eye(3), [0, 0, 0]))
