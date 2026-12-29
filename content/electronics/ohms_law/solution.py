def current(voltage, resistance):
    """Current in amps through resistance (ohms) with voltage (volts) across it."""
    return voltage / resistance


def resistor_power(current_a, resistance):
    """Power in watts dissipated by a resistor."""
    return current_a ** 2 * resistance


def led_resistor(v_supply, v_forward, current_a):
    """Series resistance in ohms for an LED. ValueError if it cannot be computed."""
    if v_supply <= v_forward or current_a <= 0:
        raise ValueError("supply must exceed forward voltage and current must be positive")
    return (v_supply - v_forward) / current_a


if __name__ == "__main__":
    print(current(5, 100), resistor_power(0.05, 100), led_resistor(5, 2, 0.01))
