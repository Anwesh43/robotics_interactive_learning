import numpy as np


def sobel(image):
    """(gx, gy, magnitude) of a 2D image, edge padding."""
    # TODO: write this
    raise NotImplementedError


def edges(image, thresh):
    """Boolean mask of pixels whose gradient magnitude exceeds thresh."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    img = np.zeros((4, 6))
    img[:, 3:] = 10
    print(sobel(img)[0])
    print(edges(img, 20))
