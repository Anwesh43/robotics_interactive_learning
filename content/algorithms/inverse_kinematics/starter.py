import math


def inverse_kinematics(x, y, l1, l2, elbow=1):
    """Joint angles (theta1, theta2) in radians reaching (x, y), or None if unreachable.

    elbow is +1 or -1 and sets the sign of theta2.
    """
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(inverse_kinematics(1.0, 1.0, 1.0, 1.0))
    print(inverse_kinematics(3.0, 0.0, 1.0, 1.0))
