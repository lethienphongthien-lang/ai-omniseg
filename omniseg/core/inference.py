"""Builds the nnUNetv2_predict environment/command for a given task.

Kept separate from the Qt worker so the command-building logic (which task.json
fields map to which nnU-Net CLI flags) can be tested without PySide6/VTK.
"""
import os
import shutil
import sys
from pathlib import Path

FROZEN = bool(getattr(sys, 'frozen', False))
# Packaged build: models live in <folder of the exe>/artifacts, not inside the bundle.
REPO_ROOT = Path(sys.executable).resolve().parent if FROZEN else Path(__file__).resolve().parents[2]
PREDICT_FLAG = '--nnunet-predict'


def nnunet_env(root=REPO_ROOT):
    """Default nnUNet_raw/preprocessed/results paths, independent of task."""
    return {
        'nnUNet_raw': str(root / 'data/nnUNet_raw'),
        'nnUNet_preprocessed': str(root / 'data/nnUNet_preprocessed'),
        'nnUNet_results': str(root / 'artifacts/nnUNet_results'),
    }


def build_predict_command(task, input_dir, output_dir, save_probabilities=False):
    """Returns the nnUNetv2_predict argv for running `task` on input_dir.

    save_probabilities also writes <case>.npz with the softmax output (for the uncertainty map).
    """
    command = [
        *([sys.executable, PREDICT_FLAG] if FROZEN else ['nnUNetv2_predict']),
        '-d', str(task['nnunet_dataset_id']),
        '-c', task['nnunet_config'],
        '-f', str(task['fold']),
        '-i', str(input_dir),
        '-o', str(output_dir),
        '-tr', task['trainer'],
        '-p', task.get('plans', 'nnUNetPlans'),
        '-chk', task['checkpoint'],
        *(['-device', 'cpu', '-npp', '0', '-nps', '0'] if FROZEN else []),
    ]
    if save_probabilities:
        command.append('--save_probabilities')
    return command


def build_predict_env(task, root=REPO_ROOT):
    """Process environment for nnUNetv2_predict: repo defaults, caller's env wins."""
    env = dict(os.environ)
    for key, value in nnunet_env(root).items():
        env.setdefault(key, value)
    return env


def checkpoint_path(task, root=REPO_ROOT):
    """Where nnUNetv2_predict looks for task's checkpoint (caller's nnUNet_results wins)."""
    results = Path(os.environ.get('nnUNet_results') or nnunet_env(root)['nnUNet_results'])
    run = f"{task['trainer']}__{task.get('plans', 'nnUNetPlans')}__{task['nnunet_config']}"
    return results / task['nnunet_dataset_name'] / run / f"fold_{task['fold']}" / task['checkpoint']


def checkpoint_exists(task, root=REPO_ROOT):
    return checkpoint_path(task, root).is_file()


def channel_count(task):
    return len(task['channel_names'])


def results_dir(root=REPO_ROOT):
    return Path(os.environ.get('nnUNet_results') or nnunet_env(root)['nnUNet_results'])


def import_model(task, checkpoint, root=REPO_ROOT):
    """Installs a trained model for `task` from its nnU-Net checkpoint (.pth) file alone.

    nnU-Net embeds the plans and dataset description in the checkpoint, so plans.json and
    dataset.json are written next to it. Returns the installed checkpoint path.
    """
    import json

    import torch
    checkpoint = Path(checkpoint)
    if checkpoint.suffix.lower() != '.pth' or not checkpoint.is_file():
        raise ValueError('Hãy chọn một file checkpoint .pth.')
    try:
        data = torch.load(checkpoint, map_location='cpu', weights_only=False)
        args = data['init_args']
        plans, dataset_json, configuration = args['plans'], args['dataset_json'], args['configuration']
        data['network_weights']
    except Exception:
        raise ValueError('File này không phải checkpoint nnU-Net (thiếu network_weights hoặc init_args).') from None
    if configuration != task['nnunet_config']:
        raise ValueError(f"Checkpoint cấu hình {configuration}, còn '{task.get('display_name', task['id'])}' cần {task['nnunet_config']}.")
    channels = len(dataset_json.get('channel_names') or dataset_json.get('modality') or {})
    if channels != channel_count(task) or len(dataset_json.get('labels', {})) != len(task['labels']):
        raise ValueError(f"Checkpoint không khớp mô hình '{task.get('display_name', task['id'])}': cần {channel_count(task)} kênh ảnh "
                         f"và {len(task['labels'])} nhãn.")
    run = results_dir(root) / task['nnunet_dataset_name'] / f"{task['trainer']}__{task.get('plans', 'nnUNetPlans')}__{task['nnunet_config']}"
    (run / f"fold_{task['fold']}").mkdir(parents=True, exist_ok=True)
    (run / 'plans.json').write_text(json.dumps(plans, indent=2))
    (run / 'dataset.json').write_text(json.dumps(dataset_json, indent=2))
    shutil.copy2(checkpoint, checkpoint_path(task, root))
    return checkpoint_path(task, root)
