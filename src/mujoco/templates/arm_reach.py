"""A two-link arm reaching for targets with inverse kinematics.

For two links the joint angles that reach a point (x, y) follow from the cosine
rule. Position actuators (built-in PD control) then drive the joints there.

Things to try: add targets, or one that is further than L1 + L2.
"""
import math

import mujoco
import numpy as np

from mjlab import Recorder

L1, L2 = 0.4, 0.35

XML = f"""
<mujoco>
  <option timestep="0.002" integrator="implicitfast"/>
  <default>
    <joint type="hinge" axis="0 0 1" damping="1.5"/>
    <geom contype="0" conaffinity="0"/>
  </default>
  <worldbody>
    <geom name="table" type="box" size="0.9 0.9 0.01" pos="0 0 -0.01" rgba="0.8 0.83 0.86 1"/>
    <geom name="base" type="cylinder" size="0.06 0.04" pos="0 0 0.04" rgba="0.17 0.21 0.25 1"/>
    <body name="upper" pos="0 0 0.09">
      <joint name="shoulder"/>
      <geom name="upper" type="capsule" fromto="0 0 0 {L1} 0 0" size="0.035" mass="0.8" rgba="0.95 0.95 0.94 1"/>
      <body name="lower" pos="{L1} 0 0">
        <joint name="elbow"/>
        <geom name="lower" type="capsule" fromto="0 0 0 {L2} 0 0" size="0.028" mass="0.5" rgba="0.95 0.95 0.94 1"/>
        <geom name="tip" type="sphere" pos="{L2} 0 0" size="0.04" mass="0.05" rgba="0.88 0.48 0.12 1"/>
      </body>
    </body>
    <body name="target" mocap="true" pos="0.5 0 0.09">
      <geom name="target" type="sphere" size="0.05" rgba="0.05 0.55 0.35 0.45"/>
    </body>
  </worldbody>
  <actuator>
    <position name="shoulder" joint="shoulder" kp="40" kv="6"/>
    <position name="elbow" joint="elbow" kp="25" kv="3"/>
  </actuator>
</mujoco>
"""


def inverse_kinematics(x, y):
    """Joint angles that put the tip at (x, y), elbow bent anticlockwise."""
    c2 = (x * x + y * y - L1 * L1 - L2 * L2) / (2 * L1 * L2)
    q2 = math.acos(max(-1.0, min(1.0, c2)))
    q1 = math.atan2(y, x) - math.atan2(L2 * math.sin(q2), L1 + L2 * math.cos(q2))
    return q1, q2


model = mujoco.MjModel.from_xml_string(XML)
data = mujoco.MjData(model)
rec = Recorder(model)

TARGETS = [(0.5, 0.3), (0.1, 0.6), (-0.4, 0.3), (0.3, -0.35)]
for x, y in TARGETS:
    data.mocap_pos[0] = (x, y, 0.09)
    data.ctrl[:] = inverse_kinematics(x, y)
    end = data.time + 1.8
    while data.time < end:
        mujoco.mj_step(model, data)
        rec.capture(data)
    error = np.linalg.norm(data.geom("tip").xpos[:2] - (x, y))
    print(f"target ({x:+.2f}, {y:+.2f})  miss {error * 1000:.1f} mm")

rec.save()
