from audit import read
order = read('order')
count = agreement = 0
for i in '123':
    first = read('v'+i)
    again = read('second'+i)
    blind = read('blind'+i)
    assert read('review'+i)=={k:blind[k] for k,(a,b) in first.items() if a!=b}
    assert again.keys()==read('review'+i).keys()
    for k,row in again.items():
        assert len(row)==2 and all(len(s)==4 and set(s)<=set('01') and (s[3]=='0' or s=='1111') for s in row)
        count+=1
        agreement+=row==first[k]
        if k in ('7A','7B','9A','43B'):
            print(k,[row[order[k]], row[1-order[k]]])
print(agreement,'exact pair agreements in',count)
