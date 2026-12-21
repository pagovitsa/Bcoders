from obligations import complete

contract=['scope','threshold','exception','priority']
first=dict(scope='room',threshold='20')
second=dict(exception='staff',priority='exception first')
assert complete(contract,[first,second])
assert complete(contract,[dict(first,**second)])
assert complete(contract,[second,first,first])
for invalid in [[], [first],[second], [first,dict(second,exception=' ')],
                [first,second,dict(exception='none')],[first,second,dict(threshold='21')]]:
    assert not complete(contract,invalid)
print('obligations 9/9')
