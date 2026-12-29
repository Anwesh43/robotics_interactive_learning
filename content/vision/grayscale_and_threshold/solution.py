import numpy as np


def to_gray(rgb):
    """(H, W, 3) image -> (H, W) float luminance."""
    return np.asarray(rgb, float) @ np.array([0.299, 0.587, 0.114])


def threshold(gray, t):
    """uint8 image: 255 where gray > t, else 0."""
    return np.where(np.asarray(gray) > t, 255, 0).astype(np.uint8)


if __name__ == "__main__":
    img = np.array([[[255, 0, 0], [0, 255, 0], [0, 0, 255]]], np.uint8)
    print(to_gray(img))
    print(threshold(to_gray(img), 100))
