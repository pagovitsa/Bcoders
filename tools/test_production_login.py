import io
import unittest
from unittest.mock import patch,MagicMock
import production_login as app

url='https://auth.openai.com/oauth/authorize?redirect_uri=http://localhost:1455/auth/callback&state=test&code_challenge=test&code_challenge_method=S256'

class Login(unittest.TestCase):
    def test_destination(self):
        self.assertTrue(app.trusted(url))
        for bad in (url.replace('https','http'),url.replace('.com','.com.evil'),url.replace('localhost','other'),
                    url+'#bad',url+'&state=other',url.replace('S256','plain'),url.replace('state=test','state=')):
            self.assertFalse(app.trusted(bad))

    def test_open_only_once(self):
        for end,ok in [(b'CHATGPT_SESSION_PRESENT',True),(b'',False),(b'{"open":"other"}',False)]:
            p=MagicMock()
            p.stdout=io.BytesIO(b'LINK_CHECK\n'+app.json.dumps({'open':url}).encode()+b'\n'+end)
            p.wait.return_value=0
            with patch.object(app.subprocess,'Popen') as launch,patch.object(app.os,'startfile',create=True) as browser:
                launch.return_value.__enter__.return_value=p
                self.assertIs(app.login(['ssh'],'test'),ok)
                browser.assert_called_once_with(url)

    def test_authenticated_before_activation(self):
        state=dict(revision='a'*40,level='L1',profile='local-test',healthy=True,paused=False,
                   metrics=dict(aiActive=False),installer=True,ai=dict(paused=False,proOnly=True))
        result=dict(state,installer=False,ai=dict(auth='chatgpt',plan='pro',allowed=False,reasons=[]))
        for changes,ok in [({},True),({'installer':True},False),({'revision':'b'*40},False),
                           ({'ai':dict(result['ai'],reasons=['AUTH_REQUIRED'])},False)]:
            with patch.dict(app.os.environ,ProgramData='data',SystemRoot='windows'), \
                 patch.object(app.Path,'read_text',side_effect=['lease 192.0.2.1 { hardware ethernet 00:50:56:29:73:b4;',state['revision']]), \
                 patch.object(app.subprocess,'check_output',side_effect=[app.json.dumps(state),app.json.dumps(dict(result,**changes))]), \
                 patch.object(app,'login',return_value=True),patch.object(app.subprocess,'run') as command:
                self.assertIs(app.main(),ok)
                self.assertEqual(command.call_count,1)
                self.assertTrue(command.call_args.args[0][-1].endswith('handoff --installation-complete'))
