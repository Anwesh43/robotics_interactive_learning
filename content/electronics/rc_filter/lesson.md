Motors fill a robot's wiring with electrical noise, and sensor readings jitter. A resistor and capacitor form a low-pass filter: slow changes pass, fast ones are smoothed away. The same filter written in code is often the first line of defence in firmware.

The signal passes through resistor `R`, and capacitor `C` connects the output to ground. The capacitor takes time to charge, set by the **time constant** `tau = R*C` in seconds. The **cutoff frequency**, where the output amplitude falls to about 70%, is

```
f_c = 1 / (2*pi*R*C)
```

With `R = 10k` and `C = 1 uF`, `tau = 0.01 s` and `f_c = 15.9 Hz`.

Sampled every `dt` seconds, the filter becomes one line:

```
alpha = dt / (R*C + dt)
y = y + alpha * (x - y)
```

Each new output moves a fraction `alpha` of the way towards the new input. Worked example: `tau = 0.01`, `dt = 0.01`, so `alpha = 0.5`. A step from 0 to 1 gives outputs `0.5, 0.75, 0.875, ...`, creeping towards 1.

Smoothing costs delay. A larger `R*C` removes more noise but makes the robot react later, so pick a cutoff comfortably above the frequencies you care about.

## Your task

Write `cutoff_hz(r, c)` returning the cutoff frequency in hertz, and `low_pass(samples, dt, r, c, y0=0.0)` returning a list or array of filtered values, one per input sample. `y0` is the output before the first sample. Units: ohms, farads, seconds.
