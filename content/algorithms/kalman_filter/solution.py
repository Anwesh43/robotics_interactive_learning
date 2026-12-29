import numpy as np


def kalman_filter(measurements, dt, accel_var, meas_var):
    """Filter position measurements with a constant-velocity model. Returns (N, 2) [pos, vel]."""
    x = np.zeros(2)
    P = np.eye(2) * 1000.0
    F = np.array([[1.0, dt], [0.0, 1.0]])
    Q = accel_var * np.array([[dt**4 / 4, dt**3 / 2], [dt**3 / 2, dt**2]])
    out = []
    for z in measurements:
        x = F @ x
        P = F @ P @ F.T + Q
        K = P[:, 0] / (P[0, 0] + meas_var)
        x = x + K * (z - x[0])
        P = P - np.outer(K, P[0, :])
        out.append(x)
    return np.array(out).reshape(-1, 2)


if __name__ == "__main__":
    print(kalman_filter([0.1, 0.22, 0.29, 0.41], 0.1, 1.0, 0.01))
