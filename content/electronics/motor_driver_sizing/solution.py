def stall_current(v_supply, resistance):
    """Current in amps with the rotor held still."""
    return v_supply / resistance


def runtime_hours(capacity_mah, loads_ma, usable=0.8):
    """Battery runtime in hours for a list of load currents in mA."""
    return capacity_mah * usable / sum(loads_ma)


def gear_ratio(required_torque, motor_torque, efficiency=0.75):
    """Minimum reduction ratio to reach required_torque (N*m)."""
    return required_torque / (motor_torque * efficiency)


def output_rpm(motor_rpm, ratio):
    """Gearbox output speed in rpm."""
    return motor_rpm / ratio


if __name__ == "__main__":
    n = gear_ratio(0.6, 0.02)
    print(stall_current(12, 2.4), runtime_hours(2000, [600, 200]), n, output_rpm(6000, n))
