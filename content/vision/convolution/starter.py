import numpy as np


def convolve2d(image, kernel):
    """True convolution with zero padding; output has the shape of image."""
    # TODO: write this
    raise NotImplementedError


def box_kernel(n):
    """n x n averaging kernel."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    img = np.full((3, 3), 10.0)
    img[1, 1] = 100
    print(convolve2d(img, box_kernel(3)))
