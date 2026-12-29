Sensors are noisy. A rangefinder watching a moving object jitters by centimetres, and differencing those readings to get speed makes the noise far worse. A Kalman filter blends a motion model with each measurement, weighting each by how much it can be trusted.

The state is `x = [position, velocity]`, with a 2x2 covariance `P` describing its uncertainty. We assume velocity is nearly constant, disturbed by random acceleration.

**Predict** (move forward by `dt`):

```
F = [[1, dt], [0, 1]]
Q = accel_var * [[dt^4/4, dt^3/2], [dt^3/2, dt^2]]
x = F x
P = F P F' + Q
```

**Update** (use a position measurement `z`, with `H = [1, 0]`):

```
S = P[0,0] + meas_var
K = P[:,0] / S
x = x + K * (z - x[0])
P = P - outer(K, P[0,:])
```

The gain `K` is the trust placed in the measurement. Worked example: predicted position `2.0` with variance `P[0,0] = 3`, measurement `z = 4.0`, `meas_var = 1`. Then `S = 4`, the position gain is `0.75`, and the estimate moves to `3.5`. The variance drops to `0.75`. A noisier sensor would give a smaller gain.

Velocity is never measured, yet the filter estimates it: the off-diagonal terms of `P` tell it how a position surprise implies a speed error.

## Your task

Write `kalman_filter(measurements, dt, accel_var, meas_var)`. Start with `x = [0, 0]` and `P = diag(1000, 1000)`. For each position measurement (metres), predict then update. `dt` is in seconds, `accel_var` in (m/s²)², `meas_var` in m². Return a NumPy array of shape `(N, 2)` holding `[position, velocity]` after each update.
