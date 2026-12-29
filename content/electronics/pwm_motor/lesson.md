A microcontroller pin is either on or off, yet a robot needs its wheels to turn at many speeds. Pulse width modulation (PWM) switches the supply on and off thousands of times a second. The motor is too sluggish to follow each pulse, so it responds to the average.

The **duty cycle** is the fraction of each period spent on, from 0 to 1:

```
v_avg = duty * v_supply
```

At 12 V and 25% duty the motor sees an average of 3 V.

A simple DC motor model in steady state has winding resistance `R` and a motor constant `k` (the same number serves as torque constant in N·m/A and back-EMF constant in V·s/rad):

```
I     = load_torque / k          current needed for the torque
speed = (V - I*R) / k            rad/s
```

The `k*speed` term is the back-EMF: a spinning motor acts as a generator opposing the supply. It settles at the speed where the leftover voltage just drives the required current.

Worked example: `V = 6`, `R = 2`, `k = 0.01`, `load_torque = 0.005`. Then `I = 0.5 A`, `I*R = 1 V`, and `speed = 5 / 0.01 = 500 rad/s`. With no load it would reach 600 rad/s.

If the load needs more voltage than you supply (`I*R >= V`), the motor stalls: speed is 0, not negative. This is why low duty cycles often fail to start a loaded wheel.

## Your task

Write `average_voltage(duty, v_supply)`, raising `ValueError` if `duty` is outside `[0, 1]`, and `motor_speed(voltage, resistance, k, load_torque=0.0)` returning rad/s (never below 0). `voltage` is the average voltage, `load_torque` is in N·m.
