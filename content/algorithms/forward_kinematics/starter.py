import math


def forward_kinematics(theta1, theta2, l1, l2):
    """Tip (x, y) in metres of a planar 2-link arm. Angles in radians, theta2 relative to link 1."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(forward_kinematics(math.pi / 2, -math.pi / 2, 1.0, 0.5))
