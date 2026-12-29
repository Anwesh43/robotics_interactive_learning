"""Falling boxes: gravity and contact, with no control at all.

Things to try: change the gravity, the friction or the starting tilt and run again.
"""
import mujoco

from mjlab import Recorder

# MJCF is MuJoCo's XML model format. Distances are metres, z points up,
# and box sizes are HALF-lengths.
XML = """
<mujoco>
  <option timestep="0.002" gravity="0 0 -9.81"/>
  <worldbody>
    <geom name="floor" type="plane" size="3 3 0.1" rgba="0.8 0.83 0.86 1"/>
    <geom name="ramp" type="box" size="0.5 0.3 0.02" pos="-0.3 0 0.25" euler="0 25 0" friction="0.2" rgba="0.4 0.45 0.5 1"/>
    <body name="box" pos="-0.55 0 0.9" euler="20 30 0">
      <freejoint/>
      <geom name="box" type="box" size="0.1 0.1 0.1" mass="0.5" friction="0.2" rgba="0.11 0.37 0.82 1"/>
    </body>
    <body name="ball" pos="-0.35 0.12 1.3">
      <freejoint/>
      <geom name="ball" type="sphere" size="0.08" mass="0.2" rgba="0.88 0.48 0.12 1"/>
    </body>
  </worldbody>
</mujoco>
"""

model = mujoco.MjModel.from_xml_string(XML)   # the model: what never changes
data = mujoco.MjData(model)                   # the data: positions, velocities, time
rec = Recorder(model, fps=30)

while data.time < 4.0:
    mujoco.mj_step(model, data)               # advance one timestep
    rec.capture(data)

print("box centre at the end:", data.body("box").xpos.round(3))
rec.save()
