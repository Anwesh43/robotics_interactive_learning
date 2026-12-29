def divider_out(v_in, r_top, r_bottom):
    """Voltage at the junction of the divider."""
    return v_in * r_bottom / (r_top + r_bottom)


def bottom_resistor(v_in, v_out, r_top):
    """Bottom resistance that gives v_out. ValueError unless 0 < v_out < v_in."""
    if not 0 < v_out < v_in:
        raise ValueError("need 0 < v_out < v_in")
    return r_top * v_out / (v_in - v_out)


def adc_counts(voltage, vref=3.3, bits=12):
    """ADC code for a pin voltage, clipped to the valid range."""
    top = 2 ** bits - 1
    return max(0, min(top, round(voltage / vref * top)))


def battery_voltage(counts, r_top, r_bottom, vref=3.3, bits=12):
    """Battery voltage recovered from an ADC code."""
    pin = counts / (2 ** bits - 1) * vref
    return pin * (r_top + r_bottom) / r_bottom


if __name__ == "__main__":
    v = divider_out(12.6, 30e3, 10e3)
    print(v, adc_counts(v), battery_voltage(adc_counts(v), 30e3, 10e3))
