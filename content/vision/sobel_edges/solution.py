import numpy as np


def sobel(image):
    """(gx, gy, magnitude) of a 2D image, edge padding."""
    p = np.pad(np.asarray(image, float), 1, mode="edge")
    cols = p[:-2] + 2 * p[1:-1] + p[2:]
    rows = p[:, :-2] + 2 * p[:, 1:-1] + p[:, 2:]
    gx = cols[:, 2:] - cols[:, :-2]
    gy = rows[2:] - rows[:-2]
    return gx, gy, np.hypot(gx, gy)


def edges(image, thresh):
    """Boolean mask of pixels whose gradient magnitude exceeds thresh."""
    return sobel(image)[2] > thresh


if __name__ == "__main__":
    img = np.zeros((4, 6))
    img[:, 3:] = 10
    print(sobel(img)[0])
    print(edges(img, 20))
