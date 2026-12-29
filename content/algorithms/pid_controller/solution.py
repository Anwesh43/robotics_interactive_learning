class PID:
    """PID controller with output limit and anti-windup."""

    def __init__(self, kp, ki, kd, output_limit=None):
        """Store gains; output_limit (positive number) bounds |u|, or None for no limit."""
        self.kp, self.ki, self.kd = kp, ki, kd
        self.limit = output_limit
        self.integral = 0.0
        self.previous = None

    def update(self, error, dt):
        """Return the control output for this error; dt is the time step in seconds."""
        derivative = 0.0 if self.previous is None else (error - self.previous) / dt
        self.previous = error
        integral = self.integral + error * dt
        u = self.kp * error + self.ki * integral + self.kd * derivative
        if self.limit is None:
            self.integral = integral
            return u
        # conditional integration: do not wind further into saturation
        if not (abs(u) > self.limit and u * error > 0):
            self.integral = integral
        u = self.kp * error + self.ki * self.integral + self.kd * derivative
        return max(-self.limit, min(self.limit, u))


if __name__ == "__main__":
    pid = PID(2.0, 1.0, 0.1)
    print(pid.update(1.0, 0.1), pid.update(0.5, 0.1))
