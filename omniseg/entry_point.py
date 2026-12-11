"""PyInstaller entry point. Kept separate from __main__.py so a frozen build
has a single importable script instead of relying on `python -m omniseg`.

The packaged build has no `nnUNetv2_predict` executable, so the app re-launches
itself with `--nnunet-predict <nnUNetv2_predict args>` to run inference.
"""
import multiprocessing
import sys

PREDICT_FLAG = '--nnunet-predict'
SELFTEST_FLAG = '--nnunet-selftest'

if __name__ == '__main__':
    multiprocessing.freeze_support()
    if len(sys.argv) > 1 and sys.argv[1] == PREDICT_FLAG:
        sys.argv = ['nnUNetv2_predict', *sys.argv[2:]]
        from nnunetv2.inference.predict_from_raw_data import predict_entry_point
        predict_entry_point()
    elif len(sys.argv) > 1 and sys.argv[1] == SELFTEST_FLAG:
        import torch, torchvision
        from torchvision.ops import nms
        nms(torch.tensor([[0., 0., 1., 1.]]), torch.tensor([1.]), 0.5)
        from nnunetv2.utilities.find_class_by_name import recursive_find_python_class
        import nnunetv2, os
        # a name that does not exist forces a walk (and import) of every trainer submodule
        recursive_find_python_class(
            os.path.join(nnunetv2.__path__[0], 'training', 'nnUNetTrainer'), '__omniseg_no_such_trainer__', 'nnunetv2.training.nnUNetTrainer')
        print('selftest ok')
    else:
        from omniseg.app import main
        main()
