import math


def odometry_step(x, y, theta, d_left, d_right, wheel_base):
    """New pose (x, y, theta) after the wheels travel d_left and d_right metres along an arc."""
    # TODO: write this
    raise NotImplementedError


def wheel_speeds(v, omega, wheel_base):
    """Wheel speeds (v_left, v_right) in m/s for forward speed v and turn rate omega (rad/s)."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(odometry_step(0, 0, 0, 0.0, math.pi / 4, 0.5))
    print(wheel_speeds(1.0, 1.0, 0.5))
