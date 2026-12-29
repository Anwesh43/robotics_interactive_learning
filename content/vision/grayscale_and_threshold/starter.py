import numpy as np


def to_gray(rgb):
    """(H, W, 3) image -> (H, W) float luminance."""
    # TODO: write this
    raise NotImplementedError


def threshold(gray, t):
    """uint8 image: 255 where gray > t, else 0."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    img = np.array([[[255, 0, 0], [0, 255, 0], [0, 0, 255]]], np.uint8)
    print(to_gray(img))
    print(threshold(to_gray(img), 100))
