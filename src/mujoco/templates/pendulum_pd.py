"""Pendulum held at a target angle with PD control.

torque = KP * (target - angle) - KD * velocity + gravity compensation

Things to try: set KD to 0 (it keeps swinging), or remove the gravity term
(it settles short of the target).
"""
import math

import mujoco

from mjlab import Recorder

XML = """
<mujoco>
  <option timestep="0.002"/>
  <worldbody>
    <geom name="post" type="cylinder" size="0.02 0.5" pos="0 0.08 0.5" rgba="0.5 0.55 0.6 1"/>
    <body name="arm" pos="0 0 1">
      <joint name="hinge" type="hinge" axis="0 1 0" damping="0.05"/>
      <geom name="rod" type="capsule" fromto="0 0 0 0 0 -0.5" size="0.02" mass="0.3" rgba="0.2 0.25 0.3 1"/>
      <geom name="bob" type="sphere" pos="0 0 -0.5" size="0.07" mass="0.7" rgba="0.88 0.48 0.12 1"/>
    </body>
  </worldbody>
  <actuator>
    <motor name="torque" joint="hinge" ctrlrange="-15 15"/>
  </actuator>
</mujoco>
"""

KP, KD = 30.0, 7.0
TARGET = math.radians(120)   # 0 hangs straight down

model = mujoco.MjModel.from_xml_string(XML)
data = mujoco.MjData(model)
rec = Recorder(model)

while data.time < 5.0:
    angle, velocity = data.qpos[0], data.qvel[0]
    # qfrc_bias holds the torque gravity applies; adding it cancels gravity.
    data.ctrl[0] = KP * (TARGET - angle) - KD * velocity + data.qfrc_bias[0]
    mujoco.mj_step(model, data)
    rec.capture(data)

print(f"target {math.degrees(TARGET):.1f} deg, final {math.degrees(data.qpos[0]):.1f} deg")
rec.save()
