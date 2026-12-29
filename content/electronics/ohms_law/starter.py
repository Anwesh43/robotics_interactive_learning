def current(voltage, resistance):
    """Current in amps through resistance (ohms) with voltage (volts) across it."""
    # TODO: write this
    raise NotImplementedError


def resistor_power(current_a, resistance):
    """Power in watts dissipated by a resistor."""
    # TODO: write this
    raise NotImplementedError


def led_resistor(v_supply, v_forward, current_a):
    """Series resistance in ohms for an LED. ValueError if it cannot be computed."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(current(5, 100), resistor_power(0.05, 100), led_resistor(5, 2, 0.01))
