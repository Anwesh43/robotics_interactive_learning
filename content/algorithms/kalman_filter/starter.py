import numpy as np


def kalman_filter(measurements, dt, accel_var, meas_var):
    """Filter position measurements with a constant-velocity model. Returns (N, 2) [pos, vel]."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(kalman_filter([0.1, 0.22, 0.29, 0.41], 0.1, 1.0, 0.01))
