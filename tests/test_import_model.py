import pytest

torch = pytest.importorskip('torch')
from omniseg.core import inference

TASK = {'id': 't', 'nnunet_dataset_name': 'Dataset9_X', 'nnunet_config': '3d_fullres', 'fold': 0,
        'trainer': 'nnUNetTrainer', 'plans': 'P', 'checkpoint': 'checkpoint_final.pth',
        'channel_names': {'0': 'CT'}, 'labels': {'background': 0, 'liver': 1}}


def make_pth(path, configuration='3d_fullres', labels=2):
    torch.save({'network_weights': {}, 'init_args': {
        'plans': {'plans_name': 'P'}, 'configuration': configuration,
        'dataset_json': {'channel_names': {'0': 'CT'}, 'labels': {str(i): str(i) for i in range(labels)}}}}, path)
    return path


@pytest.fixture
def root(tmp_path, monkeypatch):
    monkeypatch.delenv('nnUNet_results', raising=False)
    return tmp_path / 'app'


def test_import_writes_checkpoint_plans_and_dataset(tmp_path, root):
    path = inference.import_model(TASK, make_pth(tmp_path / 'any_name.pth'), root)
    assert inference.checkpoint_exists(TASK, root)
    assert (path.parent.parent / 'plans.json').is_file() and (path.parent.parent / 'dataset.json').is_file()


def test_import_rejects_wrong_file_configuration_and_labels(tmp_path, root):
    (tmp_path / 'x.txt').write_text('x')
    with pytest.raises(ValueError, match='.pth'):
        inference.import_model(TASK, tmp_path / 'x.txt', root)
    (tmp_path / 'junk.pth').write_bytes(b'junk')
    with pytest.raises(ValueError, match='không phải checkpoint'):
        inference.import_model(TASK, tmp_path / 'junk.pth', root)
    with pytest.raises(ValueError, match='cấu hình'):
        inference.import_model(TASK, make_pth(tmp_path / 'a.pth', configuration='2d'), root)
    with pytest.raises(ValueError, match='không khớp'):
        inference.import_model(TASK, make_pth(tmp_path / 'b.pth', labels=4), root)
    assert not inference.checkpoint_exists(TASK, root)
