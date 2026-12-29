def divider_out(v_in, r_top, r_bottom):
    """Voltage at the junction of the divider."""
    # TODO: write this
    raise NotImplementedError


def bottom_resistor(v_in, v_out, r_top):
    """Bottom resistance that gives v_out. ValueError unless 0 < v_out < v_in."""
    # TODO: write this
    raise NotImplementedError


def adc_counts(voltage, vref=3.3, bits=12):
    """ADC code for a pin voltage, clipped to the valid range."""
    # TODO: write this
    raise NotImplementedError


def battery_voltage(counts, r_top, r_bottom, vref=3.3, bits=12):
    """Battery voltage recovered from an ADC code."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    v = divider_out(12.6, 30e3, 10e3)
    print(v, adc_counts(v), battery_voltage(adc_counts(v), 30e3, 10e3))
