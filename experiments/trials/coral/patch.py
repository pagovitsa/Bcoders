"""Generate a corrected source in a separate build sandbox, never the submitted file."""
from pathlib import Path
import sys
original=Path(__file__).parents[1]/'r20/apps/coral.tsx'
target=Path(sys.argv[1])
assert target.resolve()!=original.resolve()
src=original.read_text()
needle='data-testid="z" type="checkbox"'
assert src.count(needle)==1
target.write_text(src.replace(needle,needle+' checked={z}'))
