"""PyInstaller entry point. Kept separate from __main__.py so a frozen build
has a single importable script instead of relying on `python -m omniseg`.

The packaged build has no `nnUNetv2_predict` executable, so the app re-launches
itself with `--nnunet-predict <nnUNetv2_predict args>` to run inference.
"""
import multiprocessing
import sys

PREDICT_FLAG = '--nnunet-predict'

if __name__ == '__main__':
    multiprocessing.freeze_support()
    if len(sys.argv) > 1 and sys.argv[1] == PREDICT_FLAG:
        sys.argv = ['nnUNetv2_predict', *sys.argv[2:]]
        from nnunetv2.inference.predict_from_raw_data import predict_entry_point
        predict_entry_point()
    else:
        from omniseg.app import main
        main()
