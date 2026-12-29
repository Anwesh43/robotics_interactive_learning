class PID:
    """PID controller with output limit and anti-windup."""

    def __init__(self, kp, ki, kd, output_limit=None):
        """Store gains; output_limit (positive number) bounds |u|, or None for no limit."""
        # TODO: write this
        raise NotImplementedError

    def update(self, error, dt):
        """Return the control output for this error; dt is the time step in seconds."""
        # TODO: write this
        raise NotImplementedError


if __name__ == "__main__":
    pid = PID(2.0, 1.0, 0.1)
    print(pid.update(1.0, 0.1), pid.update(0.5, 0.1))
