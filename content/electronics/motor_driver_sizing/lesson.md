Before buying parts, check that the motor driver will survive, the battery will last and the wheels have enough torque. A driver rated too low overheats or burns the first time the robot pushes against a wall.

**Stall current.** A motor held still produces no back-EMF, so only its winding resistance limits current:

```
i_stall = v_supply / resistance
```

A 12 V motor with 2.4 ohm windings draws `5 A` at stall, and also briefly at start-up. Choose a driver whose peak rating covers this.

**Runtime.** Add the average currents of everything powered by the battery, and only count part of the capacity, since draining a battery flat damages it:

```
hours = capacity_mah * usable / total_ma
```

A 2000 mAh pack, 80% usable, feeding 600 mA of motors and 200 mA of electronics lasts `1600 / 800 = 2 h`.

**Gearing.** Small motors spin fast with little torque. A gearbox with ratio `N` multiplies torque by about `N` (less losses) and divides speed by `N`:

```
N   = required_torque / (motor_torque * efficiency)
rpm = motor_rpm / N
```

Needing 0.6 N·m from a 0.02 N·m motor through a 75% efficient gearbox takes `N = 40`. A 6000 rpm motor then turns the wheel at 150 rpm. Pick the next available ratio above the computed one, and check the speed is still acceptable.

## Your task

Write `stall_current(v_supply, resistance)` in amps, `runtime_hours(capacity_mah, loads_ma, usable=0.8)` where `loads_ma` is a list of currents in mA, `gear_ratio(required_torque, motor_torque, efficiency=0.75)` returning the minimum ratio, and `output_rpm(motor_rpm, ratio)`.
