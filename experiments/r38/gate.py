"""Linux HQ lab only. Return reviewed text from a caller-owned trusted skills root."""
from contextlib import ExitStack
from hashlib import sha256
import os
from pathlib import Path
from stat import S_ISREG

REVIEWED = {
    'studio-evidence-check': ((4, 11, 13), '4b7d301e07a315fc6e970b4e3a84fe3db4133ef07bb233e305faf712e15b483a'),
    'studio-gm-decision': ((1,), 'ec065da7ace29fa774259f32f99b7291f7c1844875fefd3c3594f6943cf8c505'),
    'studio-independent-eval': ((5, 50), '69d7bb1e9b5974f13a63908121b1b77d5cf45e1fed981789c27afe5c7468d4e8'),
}

def load_draft(role, name, root=Path('skills')):
    if type(role) is not int or type(name) is not str or name not in REVIEWED:
        raise ValueError('unknown skill or role')
    roles, digest = REVIEWED[name]
    if role not in roles:
        raise ValueError('wrong role')
    flags = os.O_RDONLY | os.O_NOFOLLOW
    try:
        with ExitStack() as stack:
            parent = os.open(root, flags | os.O_DIRECTORY)
            stack.callback(os.close, parent)
            folder = os.open(name, flags | os.O_DIRECTORY, dir_fd=parent)
            stack.callback(os.close, folder)
            fd = os.open('SKILL.md', flags | os.O_NONBLOCK, dir_fd=folder)
            stack.callback(os.close, fd)
            info = os.fstat(fd)
            if not S_ISREG(info.st_mode) or info.st_size > 8192:
                raise ValueError('not regular')
            raw = os.read(fd, 8193)
    except OSError as exc:
        raise ValueError('unavailable skill') from exc
    if len(raw) != info.st_size or sha256(raw).hexdigest() != digest:
        raise ValueError('unreviewed content')
    return raw.decode('utf-8')
