# Builds a tiny GNM-shaped .npz plus reference outputs computed with NumPy,
# following google/GNM gnm/shape/gnm_common.py (bind shape, pose correctives,
# forward kinematics, linear blend skinning).
import numpy as np, json
rng = np.random.default_rng(7)
V, J, I, E = 9, 4, 3, 5
template = rng.normal(0, 0.05, (V, 3)).astype(np.float32) + np.array([0, 0.2, 0.05], np.float32)
tjoints = np.array([[0, .13, -.007], [0, .21, .018], [.031, .303, .099], [-.031, .303, .099]], np.float32)
vib = rng.normal(0, 0.01, (I, V, 3)).astype(np.float32)
jib = rng.normal(0, 0.005, (I, J, 3)).astype(np.float32)
eb = rng.normal(0, 0.01, (E, V, 3)).astype(np.float32)
parents = np.array([-1, 0, 1, 1], np.int32)
w = rng.random((J, V)).astype(np.float32); w /= w.sum(0, keepdims=True)
tris = np.array([[0, 1, 2], [2, 3, 4], [4, 5, 6], [6, 7, 8]], np.int32)
pcr = rng.normal(0, 0.003, (J * 9, V * 3)).astype(np.float32)
groups = np.zeros((2, V), np.float32); groups[0, :5] = 1; groups[1, 5:] = 1
arrays = dict(
  template_vertex_positions=template, template_joint_positions=tjoints, vertex_identity_basis=vib,
  joint_identity_basis=jib, expression_basis=eb, identity_names=np.array(['head_000', 'head_001', 'eyes_000']),
  expression_names=np.array(['jaw_drop', 'eyes_closed_l', 'eyes_closed_r', 'lip_corner_puller_l', 'lip_corner_puller_r']),
  joint_names=np.array(['neck', 'head', 'left_eye', 'right_eye']), joint_parent_indices=parents,
  skinning_weights=w, triangles=tris, pose_correctives_regressor=pcr, vertex_groups=groups,
  vertex_group_names=np.array(['skin', 'scleras']), version=np.array('4.0'), variant=np.array('openxr_head'))
np.savez_compressed('tiny_gnm.npz', **arrays)

def rodrigues(r):
  a = max(np.sqrt((r * r).sum()), 1e-8); k = r / a
  K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
  return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K

def forward(ident, expr, rots, trans):
  bind = template + np.einsum('i,ivk->vk', ident, vib) + np.einsum('e,evk->vk', expr, eb)
  joints = tjoints + np.einsum('i,ijk->jk', ident, jib)
  R = np.stack([rodrigues(r) for r in rots])
  feats = (R - np.eye(3)).reshape(-1)
  bind = bind + (feats @ pcr).reshape(V, 3)
  world = []
  for j in range(J):
    p = parents[j]
    t = joints[j] + trans if p < 0 else joints[j] - joints[p]
    L = np.eye(4); L[:3, :3] = R[j]; L[:3, 3] = t
    world.append(L if p < 0 else world[p] @ L)
  world = np.stack(world)
  rw, tw = world[:, :3, :3], world[:, :3, 3]
  tb = tw - np.einsum('jmn,jn->jm', rw, joints)
  pr = np.einsum('jv,jmn->vmn', w, rw); pt = np.einsum('jv,jm->vm', w, tb)
  return np.einsum('vmn,vn->vm', pr, bind) + pt

cases = []
for ident, expr, rots, trans in [
  ([0, 0, 0], [0] * 5, np.zeros((4, 3)), [0, 0, 0]),
  ([1.2, -0.7, 0.4], [0.5, 1, 0, 0.3, 0], np.zeros((4, 3)), [0, 0, 0]),
  ([0.3, 0.2, -1], [0, 0, 0.8, 0, 1], np.array([[0.1, 0, 0], [0, 0.4, 0.05], [0.0, 0.2, 0], [-0.1, 0.2, 0]]), [0.01, -0.02, 0.3]),
]:
  out = forward(np.array(ident, np.float64), np.array(expr, np.float64), np.array(rots, np.float64), np.array(trans, np.float64))
  cases.append(dict(identity=list(map(float, ident)), expression=list(map(float, expr)), rotations=np.asarray(rots, float).tolist(), translation=list(map(float, trans)), positions=out.reshape(-1).tolist()))
json.dump(cases, open('tiny_gnm_expected.json', 'w'))
print('ok', len(cases))
