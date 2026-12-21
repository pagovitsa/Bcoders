"""Prepare immutable offline trial inputs. Operator selects the arm, never the task text."""
import json
from hashlib import sha256
from pathlib import Path
from gate import REVIEWED, load_draft

def encode(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()

def prepare(role, task, enabled):
    if type(role) is not int or not 1 <= role <= 51 or type(enabled) is not bool:
        raise ValueError('invalid trial settings')
    if type(task) is not str or not task.strip() or len(task.encode()) > 4096:
        raise ValueError('invalid task')
    name = text = digest = None
    if enabled:
        options = [key for key, (roles, _) in REVIEWED.items() if role in roles]
        if len(options) != 1:
            raise ValueError('missing or ambiguous approval')
        name = options[0]
        text = load_draft(role, name)
        digest = sha256(text.encode()).hexdigest()
    packet = dict(role=role, task=task, skill=text)
    receipt = dict(role=role, enabled=enabled, name=name, sha256=digest,
                   packet_sha256=sha256(encode(packet)).hexdigest())
    return packet, receipt

def pair(role, task, directory):
    """Use a fresh private operator directory. Only the individual input goes to each worker."""
    trials = [prepare(role, task, enabled) for enabled in (False, True)]
    directory = Path(directory)
    directory.mkdir(mode=0o700)
    for i, (packet, receipt) in enumerate(trials):
        path = directory / f'{i}.json'
        path.write_bytes(encode(packet))
        if sha256(path.read_bytes()).hexdigest() != receipt['packet_sha256']:
            raise ValueError('packet mismatch')
    # Publish a manifest only for a complete pair. No task or skill text in the manifest.
    tmp = directory / 'receipts.tmp'
    tmp.write_bytes(encode([receipt for _, receipt in trials]))
    tmp.rename(directory / 'receipts.json')

def consume(directory, role, task, enabled):
    """Verify saved input against a freshly checked version immediately before use."""
    if type(enabled) is not bool:
        raise ValueError('invalid trial condition')
    trials = [prepare(role, task, arm) for arm in (False, True)]
    root = Path(directory)
    if (root / 'receipts.json').read_bytes() != encode([receipt for _, receipt in trials]):
        raise ValueError('receipt mismatch')
    for i, (packet, _) in enumerate(trials):
        if (root / f'{i}.json').read_bytes() != encode(packet):
            raise ValueError('saved input mismatch')
    return trials[int(enabled)][0]
