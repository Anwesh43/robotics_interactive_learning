"""A robotic hand closing on a ball.

The palm faces up with a ball resting on it. Position actuators curl the fingers
slowly; contact with the ball stops each finger where it is. Then the hand turns
over to show whether the grip holds.

Things to try: lower CLOSE, or reduce kp so the grip is too weak.
"""
import mujoco

from mjlab import Recorder


def finger(name, pos, turn, lengths=(0.075, 0.06)):
    """Two links with hinge joints. The finger points along its own +x axis."""
    a, b = lengths
    return f"""
      <body name="{name}" pos="{pos}" euler="0 0 {turn}">
        <joint name="{name}_1" range="-10 100"/>
        <geom name="{name}_1" type="capsule" fromto="0 0 0 {a} 0 0" size="0.014"/>
        <body name="{name}_tip" pos="{a} 0 0">
          <joint name="{name}_2" range="0 110"/>
          <geom name="{name}_2" type="capsule" fromto="0 0 0 {b} 0 0" size="0.013" rgba="0.17 0.21 0.25 1"/>
        </body>
      </body>"""


NAMES = ["thumb", "index", "middle", "ring"]
XML = f"""
<mujoco>
  <option timestep="0.002" integrator="implicitfast" cone="elliptic"/>
  <default>
    <joint type="hinge" axis="0 -1 0" damping="0.15" armature="0.002"/>
    <geom friction="1.2 0.02 0.001" rgba="0.95 0.95 0.94 1" density="600"/>
  </default>
  <worldbody>
    <geom name="floor" type="plane" size="1 1 0.1" rgba="0.8 0.83 0.86 1"/>
    <body name="hand" pos="0 0 0.35">
      <joint name="turn" type="hinge" axis="1 0 0" damping="2" armature="0.05"/>
      <geom name="palm" type="box" size="0.055 0.065 0.015" rgba="0.88 0.48 0.12 1"/>
      {finger("thumb", "-0.06 0 0", 180)}
      {finger("index", "0.06 0.045 0", 0)}
      {finger("middle", "0.06 0 0", 0)}
      {finger("ring", "0.06 -0.045 0", 0)}
    </body>
    <body name="ball" pos="0 0 0.415">
      <freejoint/>
      <geom name="ball" type="sphere" size="0.045" mass="0.08" rgba="0.11 0.37 0.82 1" condim="4"/>
    </body>
  </worldbody>
  <actuator>
    <position name="turn" joint="turn" kp="40" kv="6"/>
    {"".join(f'<position name="{n}_{k}" joint="{n}_{k}" kp="2" kv="0.1" forcerange="-1.5 1.5"/>' for n in NAMES for k in (1, 2))}
  </actuator>
</mujoco>
"""

CLOSE = (1.5, 1.6)   # joint angle targets in radians

model = mujoco.MjModel.from_xml_string(XML)
data = mujoco.MjData(model)
rec = Recorder(model)

while data.time < 5.0:
    curl = min(max((data.time - 0.5) / 1.5, 0), 1)        # 0 to 1 over 1.5 s
    for n in NAMES:
        data.actuator(f"{n}_1").ctrl = CLOSE[0] * curl
        data.actuator(f"{n}_2").ctrl = CLOSE[1] * curl
    turn = min(max((data.time - 2.5) / 1.5, 0), 1)        # then turn the hand over
    data.actuator("turn").ctrl = 3.14159 * turn
    mujoco.mj_step(model, data)
    rec.capture(data)

touching = sorted({model.body(model.geom_bodyid[g]).name.split("_")[0].replace("hand", "palm")
                   for c in data.contact for g in (c.geom1, c.geom2)
                   if "ball" in (model.geom(c.geom1).name, model.geom(c.geom2).name) and model.geom(g).name != "ball"})
print("touching the ball:", ", ".join(touching) or "nothing")
print("ball height:", round(float(data.body("ball").xpos[2]), 3), "m")
rec.save()
