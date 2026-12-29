A robot's battery may be 12 V, but its microcontroller pins only survive 3.3 V. To monitor the battery, or to read a resistive sensor such as a light or force sensor, you use two resistors in series: a voltage divider.

The input goes to `r_top`, then `r_bottom` to ground, and you measure where they join:

```
v_out = v_in * r_bottom / (r_top + r_bottom)
```

With 12.6 V in (a full 3-cell LiPo), `r_top = 30k` and `r_bottom = 10k`, the output is `12.6 / 4 = 3.15 V`, safely below 3.3 V. Solving for the bottom resistor:

```
r_bottom = r_top * v_out / (v_in - v_out)
```

The **ADC** turns that voltage into an integer. A 12-bit converter with a 3.3 V reference has codes `0` to `4095`:

```
counts = round(v / vref * (2^bits - 1))
```

So 3.15 V reads as `3909`. Voltages outside the range stick at the ends, so clip the result. In software you reverse both steps: counts to pin voltage, then multiply by `(r_top + r_bottom) / r_bottom` to recover the battery voltage.

Choose resistors in the tens of kilohms: much smaller wastes battery, much larger makes the reading inaccurate.

## Your task

Write `divider_out(v_in, r_top, r_bottom)`, `bottom_resistor(v_in, v_out, r_top)` (raise `ValueError` unless `0 < v_out < v_in`), `adc_counts(voltage, vref=3.3, bits=12)` returning a clipped int, and `battery_voltage(counts, r_top, r_bottom, vref=3.3, bits=12)` returning volts. Resistances are in ohms.
