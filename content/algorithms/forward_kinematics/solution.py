import math


def forward_kinematics(theta1, theta2, l1, l2):
    """Tip (x, y) in metres of a planar 2-link arm. Angles in radians, theta2 relative to link 1."""
    x = l1 * math.cos(theta1) + l2 * math.cos(theta1 + theta2)
    y = l1 * math.sin(theta1) + l2 * math.sin(theta1 + theta2)
    return x, y


if __name__ == "__main__":
    print(forward_kinematics(math.pi / 2, -math.pi / 2, 1.0, 0.5))
