"""Drops optimizer/scaler state from an nnU-Net checkpoint (inference needs only the weights).

usage: python scripts/strip_checkpoint.py SRC.pth DST.pth
"""
import sys

import torch

src, dst = sys.argv[1:3]
checkpoint = torch.load(src, map_location='cpu', weights_only=False)
for key in ('optimizer_state', 'grad_scaler_state'):
    checkpoint.pop(key, None)
torch.save(checkpoint, dst)
