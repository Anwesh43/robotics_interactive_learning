"""A simple humanoid holding a standing pose with PD control.

Every joint has a position actuator: torque = kp * (target - angle) - kv * velocity.
The torso starts free to fall, so balance comes only from stiff ankles and wide feet.
A push arrives after two seconds.

Things to try: increase PUSH until it falls, or weaken the ankle gain.
"""
import math

import mujoco

from mjlab import Recorder


def leg(s, y):
    return f"""
      <body name="{s}_thigh" pos="0 {y} -0.05">
        <joint name="{s}_hip_roll" axis="1 0 0"/>
        <joint name="{s}_hip" axis="0 1 0"/>
        <geom name="{s}_thigh" type="capsule" fromto="0 0 0 0 0 -0.38" size="0.055" mass="5"/>
        <body name="{s}_shin" pos="0 0 -0.4">
          <joint name="{s}_knee" axis="0 1 0"/>
          <geom name="{s}_shin" type="capsule" fromto="0 0 0 0 0 -0.37" size="0.045" mass="3.5"/>
          <body name="{s}_foot" pos="0 0 -0.4">
            <joint name="{s}_ankle" axis="0 1 0"/>
            <joint name="{s}_ankle_roll" axis="1 0 0"/>
            <geom name="{s}_foot" type="box" size="0.13 0.07 0.025" pos="0.035 0 -0.04" mass="1" rgba="0.17 0.21 0.25 1"/>
          </body>
        </body>
      </body>"""


def arm(s, y):
    return f"""
      <body name="{s}_arm" pos="0 {y} 0.42">
        <joint name="{s}_shoulder" axis="0 1 0"/>
        <geom name="{s}_arm" type="capsule" fromto="0 0 0 0 0 -0.5" size="0.04" mass="2" rgba="0.88 0.48 0.12 1"/>
      </body>"""


JOINTS = [f"{s}_{j}" for s in ("l", "r") for j in ("hip_roll", "hip", "knee", "ankle", "ankle_roll", "shoulder")]
XML = f"""
<mujoco>
  <option timestep="0.002" integrator="implicitfast"/>
  <default>
    <joint type="hinge" damping="4" armature="0.05"/>
    <geom rgba="0.95 0.95 0.94 1" friction="1 0.01 0.001"/>
  </default>
  <worldbody>
    <geom name="floor" type="plane" size="3 3 0.1" rgba="0.8 0.83 0.86 1"/>
    <body name="torso" pos="0 0 0.91">
      <freejoint/>
      <geom name="pelvis" type="box" size="0.08 0.14 0.06" mass="7" rgba="0.17 0.21 0.25 1"/>
      <geom name="chest" type="box" size="0.09 0.16 0.17" pos="0 0 0.3" mass="14"/>
      <geom name="head" type="sphere" size="0.1" pos="0 0 0.6" mass="3"/>
      {arm("l", 0.22)}{arm("r", -0.22)}
      {leg("l", 0.11)}{leg("r", -0.11)}
    </body>
  </worldbody>
  <actuator>
    {"".join(f'<position name="{j}" joint="{j}" kp="{600 if "ankle" in j else 300}" kv="{40 if "ankle" in j else 20}"/>' for j in JOINTS)}
  </actuator>
</mujoco>
"""

PUSH = 60.0   # newtons, forwards, for 0.2 s

model = mujoco.MjModel.from_xml_string(XML)
data = mujoco.MjData(model)
rec = Recorder(model)

# The standing pose: knees very slightly bent.
pose = {"hip": -0.05, "knee": 0.1, "ankle": -0.05}
for name in JOINTS:
    target = pose.get(name[2:], 0.0)
    data.joint(name).qpos = target
    data.actuator(name).ctrl = target

while data.time < 6.0:
    data.body("torso").xfrc_applied[0] = PUSH if 2.0 < data.time < 2.2 else 0.0
    mujoco.mj_step(model, data)
    rec.capture(data)

torso = data.body("torso")
lean = math.degrees(math.acos(max(-1.0, min(1.0, torso.xmat[8]))))
print(f"torso height {torso.xpos[2]:.3f} m, lean {lean:.1f} deg")
rec.save()
