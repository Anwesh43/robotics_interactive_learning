import numpy as np


def convolve2d(image, kernel):
    """True convolution with zero padding; output has the shape of image."""
    image = np.asarray(image, float)
    k = np.asarray(kernel, float)[::-1, ::-1]
    kh, kw = k.shape
    h, w = image.shape
    padded = np.pad(image, ((kh // 2, kh // 2), (kw // 2, kw // 2)))
    out = np.zeros_like(image)
    for i in range(kh):
        for j in range(kw):
            out += k[i, j] * padded[i:i + h, j:j + w]
    return out


def box_kernel(n):
    """n x n averaging kernel."""
    return np.full((n, n), 1.0 / (n * n))


if __name__ == "__main__":
    img = np.full((3, 3), 10.0)
    img[1, 1] = 100
    print(convolve2d(img, box_kernel(3)))
