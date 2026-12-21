import re, json, math
def xf_path(d, f):
    # absolute M/L/C/Z paths: apply f(x,y)->(x,y) to each coordinate pair
    toks = re.findall(r'[MLCZ]|-?\d+\.?\d*', d)
    out=[]; nums=[]
    def flush():
        for i in range(0,len(nums),2):
            x,y=f(float(nums[i]),float(nums[i+1])); out.append(f'{x:.2f} {y:.2f}')
        nums.clear()
    for t in toks:
        if t in 'MLCZ': flush(); out.append(t)
        else: nums.append(t)
    flush()
    return ' '.join(out)
def xf_hand(h, f):
    o={'fill':xf_path(h['fill'],f),'outline':[xf_path(d,f) for d in h['outline']],'lines':[xf_path(d,f) for d in h['lines']]}
    return o
def pts(h):
    P=[]
    for d in [h['fill']]+h['outline']:
        n=[float(x) for x in re.findall(r'-?\d+\.?\d*',d)]
        P+= [(n[i],n[i+1]) for i in range(0,len(n)-1,2)]
    return P
def rot_about(cx,cy,deg):
    a=math.radians(deg); c,s=math.cos(a),math.sin(a)
    return lambda x,y:(cx+(x-cx)*c-(y-cy)*s, cy+(x-cx)*s+(y-cy)*c)
