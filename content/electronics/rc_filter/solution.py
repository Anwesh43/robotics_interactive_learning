import math


def cutoff_hz(r, c):
    """Cutoff frequency in Hz of an RC low-pass."""
    return 1 / (2 * math.pi * r * c)


def low_pass(samples, dt, r, c, y0=0.0):
    """Discrete RC low-pass with alpha = dt / (RC + dt)."""
    alpha = dt / (r * c + dt)
    y, out = y0, []
    for x in samples:
        y += alpha * (x - y)
        out.append(y)
    return out


if __name__ == "__main__":
    print(cutoff_hz(10e3, 1e-6))
    print(low_pass([1, 1, 1], 0.01, 10e3, 1e-6))
