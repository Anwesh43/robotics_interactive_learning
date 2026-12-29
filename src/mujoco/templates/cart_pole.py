"""Balance a pole on a cart with state feedback.

The force on the cart is a weighted sum of the four state variables. The pole
starts tilted and gets a shove half way through.

Things to try: set the two cart gains to 0 (the pole stays up but the cart
wanders off), or make the shove stronger.
"""
import math

import mujoco

from mjlab import Recorder

XML = """
<mujoco>
  <option timestep="0.002" integrator="RK4"/>
  <worldbody>
    <geom name="floor" type="plane" size="3 1 0.1" rgba="0.8 0.83 0.86 1"/>
    <geom name="rail" type="box" size="2.4 0.02 0.01" pos="0 0 0.18" rgba="0.4 0.45 0.5 1" contype="0" conaffinity="0"/>
    <body name="cart" pos="0 0 0.25">
      <joint name="slide" type="slide" axis="1 0 0" range="-2.3 2.3"/>
      <geom name="cart" type="box" size="0.15 0.1 0.06" mass="1" rgba="0.11 0.37 0.82 1"/>
      <body name="pole" pos="0 0 0.06">
        <joint name="hinge" type="hinge" axis="0 1 0"/>
        <geom name="pole" type="capsule" fromto="0 0 0 0 0 0.7" size="0.025" mass="0.2" rgba="0.88 0.48 0.12 1"/>
      </body>
    </body>
  </worldbody>
  <actuator>
    <motor name="force" joint="slide" ctrlrange="-30 30"/>
  </actuator>
</mujoco>
"""

# Gains: cart position, cart velocity, pole angle, pole angular velocity.
K_X, K_V, K_TH, K_W = 3.0, 5.0, 40.0, 9.0

model = mujoco.MjModel.from_xml_string(XML)
data = mujoco.MjData(model)
rec = Recorder(model)
data.joint("hinge").qpos = math.radians(10)

shoved = False
worst = 0.0
while data.time < 8.0:
    x, th = data.qpos
    v, w = data.qvel
    data.ctrl[0] = K_X * x + K_V * v + K_TH * th + K_W * w
    if data.time > 4.0 and not shoved:
        data.qvel[1] += 0.8          # a sudden knock on the pole
        shoved = True
    mujoco.mj_step(model, data)
    worst = max(worst, abs(data.qpos[1]))
    rec.capture(data)

print(f"largest lean {math.degrees(worst):.1f} deg, final lean {math.degrees(data.qpos[1]):.2f} deg, cart at {data.qpos[0]:.2f} m")
rec.save()
