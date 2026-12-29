import math


def inverse_kinematics(x, y, l1, l2, elbow=1):
    """Joint angles (theta1, theta2) in radians reaching (x, y), or None if unreachable.

    elbow is +1 or -1 and sets the sign of theta2.
    """
    c2 = (x * x + y * y - l1 * l1 - l2 * l2) / (2 * l1 * l2)
    if abs(c2) > 1 + 1e-9:
        return None
    theta2 = elbow * math.acos(max(-1.0, min(1.0, c2)))
    theta1 = math.atan2(y, x) - math.atan2(l2 * math.sin(theta2), l1 + l2 * math.cos(theta2))
    return theta1, theta2


if __name__ == "__main__":
    print(inverse_kinematics(1.0, 1.0, 1.0, 1.0))
    print(inverse_kinematics(3.0, 0.0, 1.0, 1.0))
