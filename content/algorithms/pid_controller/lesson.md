A wheel told to spin at 2 m/s will not do it by itself: friction, slopes and a sagging battery get in the way. A feedback controller measures the error (`target - measured`) and keeps correcting. PID is the one you will meet most often.

The output is a sum of three terms:

```
integral += error * dt
u = kp*error + ki*integral + kd*(error - previous_error)/dt
```

- **P** pushes harder the further you are from the target. Alone it often settles short of it.
- **I** adds up past error, so it removes that leftover offset.
- **D** reacts to how fast the error changes and damps overshoot.

Worked example with `kp = 2`, `ki = 1`, `kd = 0.1`, `dt = 0.1`. First call, `error = 1`: integral is `0.1`, there is no previous error so D is 0, and `u = 2 + 0.1 = 2.1`. Next call, `error = 0.5`: integral is `0.15`, D is `0.1*(0.5 - 1)/0.1 = -0.5`, and `u = 1 + 0.15 - 0.5 = 0.65`.

Real motors saturate: you cannot send more than full power. While the output is stuck at the limit, the integral keeps growing, a problem called **windup**. When the error finally changes sign, that huge integral keeps pushing the wrong way for a long time. A simple cure: if the output is beyond the limit and the current error would push it further, do not add this step's error to the integral. Then clamp the output.

## Your task

Write a class `PID(kp, ki, kd, output_limit=None)` with a method `update(error, dt)` that returns the control output; `dt` is in seconds. The D term is 0 on the first call. If `output_limit` is given, keep the output in `[-output_limit, output_limit]` and prevent integral windup.
