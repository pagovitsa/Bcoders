import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'gateway'))
import gateway
from aiohttp import web
gateway.LOCAL='127.0.0.1:39188'
gateway.MANAGER='/tmp/non-existent-test.sock'
web.run_app(gateway.application(False),host='127.0.0.1',port=39188,access_log=None)
