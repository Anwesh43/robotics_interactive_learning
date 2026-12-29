import math


def odometry_step(x, y, theta, d_left, d_right, wheel_base):
    """New pose (x, y, theta) after the wheels travel d_left and d_right metres along an arc."""
    d = (d_left + d_right) / 2
    dtheta = (d_right - d_left) / wheel_base
    if abs(dtheta) < 1e-9:
        return x + d * math.cos(theta), y + d * math.sin(theta), theta + dtheta
    r = d / dtheta
    new = theta + dtheta
    return x + r * (math.sin(new) - math.sin(theta)), y - r * (math.cos(new) - math.cos(theta)), new


def wheel_speeds(v, omega, wheel_base):
    """Wheel speeds (v_left, v_right) in m/s for forward speed v and turn rate omega (rad/s)."""
    return v - omega * wheel_base / 2, v + omega * wheel_base / 2


if __name__ == "__main__":
    print(odometry_step(0, 0, 0, 0.0, math.pi / 4, 0.5))
    print(wheel_speeds(1.0, 1.0, 0.5))
