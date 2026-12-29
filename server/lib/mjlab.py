"""Record a MuJoCo simulation so the web page can play it back in 3D.

    rec = Recorder(model, fps=30)
    while data.time < 5:
        mujoco.mj_step(model, data)
        rec.capture(data)   # cheap: only keeps a frame when one is due
    rec.save()
"""
import json
import os

import mujoco
import numpy as np

MAX_FRAMES = 1800
TYPES = {int(getattr(mujoco.mjtGeom, f"mjGEOM_{n.upper()}")): n
         for n in ("plane", "hfield", "sphere", "capsule", "ellipsoid", "cylinder", "box", "mesh")}


def _round(values, digits=4):
    return np.round(np.asarray(values, dtype=float), digits).ravel().tolist()


def _mesh(model, i):
    mesh = model.geom_dataid[i]
    if mesh < 0:
        return None
    v0, nv = model.mesh_vertadr[mesh], model.mesh_vertnum[mesh]
    f0, nf = model.mesh_faceadr[mesh], model.mesh_facenum[mesh]
    return {"vertices": _round(model.mesh_vert[v0:v0 + nv]), "faces": model.mesh_face[f0:f0 + nf].ravel().tolist()}


def _hfield(model, i):
    h = model.geom_dataid[i]
    rows, cols = int(model.hfield_nrow[h]), int(model.hfield_ncol[h])
    if rows * cols > 40000:
        return None
    rx, ry, top, _ = model.hfield_size[h]
    start = model.hfield_adr[h]
    heights = np.asarray(model.hfield_data[start:start + rows * cols]).reshape(rows, cols) * top
    x, y = np.meshgrid(np.linspace(-rx, rx, cols), np.linspace(-ry, ry, rows))
    a = (np.arange(rows - 1)[:, None] * cols + np.arange(cols - 1)).ravel()
    faces = np.stack([a, a + 1, a + cols + 1, a, a + cols + 1, a + cols], axis=1)
    return {"vertices": _round(np.stack([x, y, heights], axis=-1)), "faces": faces.ravel().tolist()}


class Recorder:
    def __init__(self, model, fps=30):
        self.model, self.fps = model, fps
        self.frames, self.ids, self.geoms = [], [], []
        self._next = None
        self._last = -1.0
        self._full = False
        for i in range(model.ngeom):
            material = model.geom_matid[i]
            rgba = model.geom_rgba[i]
            # An explicit geom colour wins over the material, as in MuJoCo's own viewer.
            if material >= 0 and np.allclose(rgba, (0.5, 0.5, 0.5, 1)):
                rgba = model.mat_rgba[material]
            if model.geom_group[i] > 2 or rgba[3] == 0:
                continue
            kind = TYPES.get(int(model.geom_type[i]))
            geom = {"name": mujoco.mj_id2name(model, mujoco.mjtObj.mjOBJ_GEOM, i) or "",
                    "type": kind, "size": _round(model.geom_size[i]), "rgba": _round(rgba, 3)}
            if kind in ("mesh", "hfield"):
                shape = _mesh(model, i) if kind == "mesh" else _hfield(model, i)
                if shape is None:
                    print(f"mjlab: skipping {kind} geom '{geom['name']}' (too large or has no data).")
                    continue
                geom.update(shape)
            elif kind is None:
                print(f"mjlab: skipping geom '{geom['name']}' of an unsupported type.")
                continue
            self.ids.append(i)
            self.geoms.append(geom)

    def capture(self, data):
        """Keep a frame if one is due at data.time."""
        t = float(data.time)
        if t < self._last:  # the simulation was reset
            self._next = None
        self._last = t
        if self._next is not None and t < self._next - 1e-9:
            return
        step = 1 / self.fps
        self._next = t + step if self._next is None or t - self._next > step else self._next + step
        if len(self.frames) >= MAX_FRAMES:
            if not self._full:
                print(f"mjlab: recording is full at {MAX_FRAMES} frames; later motion is not shown.")
                self._full = True
            return
        if t == 0:  # positions are not computed until the first step
            mujoco.mj_forward(self.model, data)
        positions, quats, quat = [], [], np.zeros(4)
        for i in self.ids:
            mujoco.mju_mat2Quat(quat, np.asarray(data.geom_xmat[i], dtype=float).reshape(9))
            positions.extend(_round(data.geom_xpos[i]))
            quats.extend(_round(quat))
        self.frames.append({"t": round(t, 4), "p": positions, "q": quats})

    def save(self):
        path = os.environ.get("LAB_RECORDING")
        if not path:
            print("mjlab: no 3D playback here. Run this file from the MuJoCo lab page to watch it.")
            return
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"fps": self.fps, "geoms": self.geoms, "frames": self.frames}, f, separators=(",", ":"))
