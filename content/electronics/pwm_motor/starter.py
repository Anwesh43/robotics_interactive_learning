def average_voltage(duty, v_supply):
    """Average PWM voltage. ValueError unless 0 <= duty <= 1."""
    # TODO: write this
    raise NotImplementedError


def motor_speed(voltage, resistance, k, load_torque=0.0):
    """Steady-state DC motor speed in rad/s; 0 when stalled."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(average_voltage(0.25, 12), motor_speed(6, 2, 0.01, 0.005))
