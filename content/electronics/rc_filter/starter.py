import math


def cutoff_hz(r, c):
    """Cutoff frequency in Hz of an RC low-pass."""
    # TODO: write this
    raise NotImplementedError


def low_pass(samples, dt, r, c, y0=0.0):
    """Discrete RC low-pass with alpha = dt / (RC + dt)."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(cutoff_hz(10e3, 1e-6))
    print(low_pass([1, 1, 1], 0.01, 10e3, 1e-6))
