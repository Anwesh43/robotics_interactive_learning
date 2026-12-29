Every wire, sensor and indicator on a robot obeys Ohm's law. Get it wrong and an LED burns out, or a microcontroller pin is asked for more current than it can give and dies. It is the first calculation to make before connecting anything.

Voltage `V` (volts) pushes current `I` (amps) through resistance `R` (ohms):

```
V = I * R
P = V * I = I^2 * R      power in watts, released as heat
```

So a 100 ohm resistor across 5 V carries `0.05 A` (50 mA) and dissipates `0.25 W`, right at the limit of a common quarter-watt part.

An **LED** does not behave like a resistor. Once lit, it holds a roughly fixed *forward voltage* (about 2 V for red, 3 V for white) and its current rises steeply beyond that. A series resistor sets the current. The resistor gets whatever voltage the LED does not:

```
R = (V_supply - V_forward) / I
```

Worked example: a 5 V pin, red LED with `V_forward = 2.0 V`, wanted current `10 mA = 0.01 A`. Then `R = 3.0 / 0.01 = 300 ohms`. The nearest standard value upward, 330 ohms, gives a little less current, which is the safe direction.

If the supply is not above the forward voltage, the LED cannot light and no resistor value makes sense.

Keep units consistent: convert milliamps to amps before calculating.

## Your task

Write `current(voltage, resistance)` returning amps, `resistor_power(current_a, resistance)` returning watts, and `led_resistor(v_supply, v_forward, current_a)` returning ohms. `led_resistor` raises `ValueError` if `v_supply <= v_forward` or `current_a <= 0`.
