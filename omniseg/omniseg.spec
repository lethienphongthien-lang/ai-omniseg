# PyInstaller spec for the OmniSeg desktop viewer.
# Build with: pyinstaller omniseg/omniseg.spec --distpath dist --workpath build
from pathlib import Path
from PyInstaller.utils.hooks import collect_all

block_cipher = None
root = Path(SPECPATH).resolve().parent

# nnU-Net finds trainers/plans by scanning its own packages, so ship them whole (opt-in: only when installed).
extra_datas, extra_binaries, extra_hidden = [], [], []
for package in ('nnunetv2', 'dynamic_network_architectures', 'batchgenerators', 'batchgeneratorsv2', 'acvl_utils', 'torchvision'):
    try:
        d, b, h = collect_all(package)
    except Exception:
        continue
    extra_datas += d; extra_binaries += b; extra_hidden += h

a = Analysis(
    [str(root / 'omniseg' / 'entry_point.py')],
    pathex=[str(root)],
    binaries=extra_binaries,
    datas=[
        (str(root / 'omniseg' / 'assets'), 'omniseg/assets'),
        (str(root / 'tasks'), 'tasks'),
    ] + extra_datas,
    hiddenimports=[
        'vtkmodules.all',
        'vtkmodules.util.numpy_support',
        'vtkmodules.qt.QVTKRenderWindowInteractor',
    ] + extra_hidden,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    cipher=block_cipher,
)
pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='OmniSeg',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=False,
    upx_exclude=[],
    name='OmniSeg',
)
