# 3Dモデルズ（sorafjah/threejs）の glb を、このゲームの骨15本＋ゆれる骨 に まとめ直す
#   python3 tools/bake.py <threejs のフォルダ>   → model/<id>.bin と絵
# 向き：もとは正面 +z → ゲームは正面 +x。足の長さが .84 になる大きさに そろえ、s に もとの倍率を残す
import sys,json,struct,io,os
import numpy as np
from PIL import Image
SRC=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','model')
B=['pel','chest','head','thL','thR','shL','shR','ftL','ftR','uaL','uaR','faL','faR','hdL','hdR'];I={n:i for i,n in enumerate(B)}
std={'hip':'Hips','spine':'Spine','chest':'Chest','neck':'Neck','head':'Head','cl':'{S}Shoulder','ua':'{S}UpperArm','fa':'{S}LowerArm','hd':'{S}Hand','th':'{S}UpperLeg','sh':'{S}LowerLeg','ft':'{S}Foot','toe':'{S}Toes','S':('Left','Right')}
ual={'hip':'pelvis','spine':'spine_01','chest':'spine_02','neck':'neck_01','head':'Head','cl':'clavicle_{S}','ua':'upperarm_{S}','fa':'lowerarm_{S}','hd':'hand_{S}','th':'thigh_{S}','sh':'calf_{S}','ft':'foot_{S}','toe':'ball_{S}','S':('l','r')}
oji={'hip':'hips','spine':'spine','chest':'chest','neck':'neck','head':'head','cl':'clav{S}','ua':'arm{S}','fa':'fore{S}','hd':'hand{S}','th':'leg{S}','sh':'shin{S}','ft':'foot{S}','toe':'toe{S}','S':('L','R')}
CH={'jersey':('jersey-boy/jersey-boy.glb',std,1024),'parker':('megane-girl/megane-girl.glb',std,1024),'trainer':('trainer/trainer.glb',ual,2048),'ojisan':('ojisan-game.glb',oji,1024)}
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def bake(id,path,nm,tex):
    b=open(os.path.join(SRC,path),'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bn=b[28+n:]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or t.itemsize*c
        r=np.ndarray((a['count'],c),t,bn,o,(st,t.itemsize)).copy()
        return r.astype(float)/np.iinfo(t).max if a.get('normalized') else r
    N=j['nodes'];sk=j['skins'][0];jn=[N[k]['name'] for k in sk['joints']];ibm=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    rot=lambda p:np.stack([p[...,2],p[...,1],-p[...,0]],-1)
    J={m:rot(np.linalg.inv(ibm[i])[:3,3]) for i,m in enumerate(jn)}
    g=lambda k,s=0:J[nm[k].replace('{S}',nm['S'][s])]
    leg=np.mean([np.linalg.norm(g('th',s)-g('sh',s))+np.linalg.norm(g('sh',s)-g('ft',s)) for s in(0,1)]);S=leg/.84
    par={c:i for i,x in enumerate(N) for c in x.get('children',[])};pn=lambda m:N[par[[i for i,x in enumerate(N) if x['name']==m][0]]]['name']
    # どの骨に まとめるか
    M={};ext=[];name={nm[k].replace('{S}',nm['S'][s]):(k,s) for k in nm if k!='S' for s in(0,1)}
    for m in jn:
        if m.startswith('hair_') or m.startswith('coat'):M[m]={15+len(ext):1};ext.append({'n':m,'p':(J[m]/S).round(5).tolist()});continue
        q=m
        while q not in name:
            q2=pn(q)
            if q2 not in name and q2 not in jn:q=None;break
            q=q2
        if q is None:M[m]={I['pel']:1};continue
        k,s=name[q];X='LR'[s]
        if m=='headphones' or m=='spine_03':M[m]={I['chest']:1};continue
        M[m]={'hip':{0:1},'spine':{0:.5,1:.5},'chest':{1:1},'neck':{1:.45,2:.55},'head':{2:1},'cl':{1:.82,I['ua'+X]:.18}}.get(k) or {I[{'ua':'ua','fa':'fa','hd':'hd','th':'th','sh':'sh','ft':'ft','toe':'ft'}[k]+X]:1}
    RM=np.zeros((len(jn),15+len(ext)));
    for i,m in enumerate(jn):
        for k,v in M[m].items():RM[i,k]=v
    # 面を 素材ごとに 集める（色だけの素材は 頂点の色で 1つに）
    grp={};used=[]
    for nd in N:
        if 'mesh' not in nd:continue
        for p in j['meshes'][nd['mesh']]['primitives']:
            at=p['attributes'];P=acc(at['POSITION']).astype(float);V=len(P);W=np.zeros((V,RM.shape[1]))
            if 'JOINTS_0' in at:
                ji=acc(at['JOINTS_0']).astype(int);w=acc(at['WEIGHTS_0']).astype(float);w/=np.maximum(w.sum(1,keepdims=True),1e-6)
                for q in range(4):W+=RM[ji[:,q]]*w[:,q:q+1]
            else:W[:,2]=1
            m=j['materials'][p['material']];pb=m['pbrMetallicRoughness'];tx=pb.get('baseColorTexture');blend=m.get('alphaMode')=='BLEND'
            line=nd['name']=='Outline'
            key=('t',p['material']) if tx else ('line',) if line else ('glass',) if blend else ('c',)
            G=grp.setdefault(key,{'P':[],'N':[],'U':[],'W':[],'C':[],'I':[],'k':0,'m':m,'names':[]});G['names'].append(m['name'])
            G['P'].append(rot(P)/S);G['N'].append(rot(acc(at['NORMAL']).astype(float)));G['U'].append(acc(at['TEXCOORD_0']).astype(float) if 'TEXCOORD_0' in at else np.zeros((V,2)))
            G['W'].append(W);G['C'].append(np.tile(pb.get('baseColorFactor',[1,1,1,1]),(V,1)));G['I'].append(acc(p['indices'])[:,0].astype(int)+G['k']);G['k']+=V
    buf=bytearray();parts=[]
    def put(a):
        while len(buf)%4:buf.append(0)
        o=len(buf);buf.extend(a.tobytes());return o
    allP=np.concatenate([np.concatenate(G['P']) for G in grp.values()]);lo=allP.min(0);hi=allP.max(0);sc=(hi-lo)/65535
    for key,G in grp.items():
        P,Nn,U,W,C=[np.concatenate(G[k]) for k in'PNUWC'];ix=np.concatenate(G['I'])
        o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);w8=np.round(w*255).astype(int);w8[:,0]+=255-w8.sum(1)
        umin,umax=U.min(0),U.max(0);us=np.maximum(umax-umin,1e-6)
        Nn/=np.maximum(np.linalg.norm(Nn,axis=1,keepdims=True),1e-6);m=G['m']
        d={'kind':key[0],'name':m['name'],'v':len(P),'i':len(ix),'two':bool(m.get('doubleSided')),'rough':m['pbrMetallicRoughness'].get('roughnessFactor',1),
           'pos':put(np.concatenate([np.round((P-lo)/sc),np.zeros((len(P),1))],1).astype('<u2')),'nor':put(np.concatenate([np.round(Nn*127),np.zeros((len(P),1))],1).astype('i1')),
           'ji':put(o.astype('u1')),'jw':put(w8.astype('u1')),'idx':put(ix.astype('<u2')if len(P)<65536 else ix.astype('<u4')),'big':len(P)>=65536}
        if key[0]=='t':
            d['uv']=put(np.round((U-umin)/us*65535).astype('<u2'));d['uo']=umin.tolist();d['us']=us.tolist();d['glow']=max(m.get('emissiveFactor',[0]))
            def img(t,suf,q=88):
                im=Image.open(io.BytesIO(bn[(v:=j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]).get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]));print(id,m['name'],suf,im.size,im.mode)
                im=im.convert('RGB');im.thumbnail((tex,tex));f=f"{id}_{len(parts)}{suf}.jpg";im.save(os.path.join(OUT,f),quality=q);return f
            d['map']=img(m['pbrMetallicRoughness']['baseColorTexture'],'')
            if 'normalTexture' in m:d['nmap']=img(m['normalTexture'],'n',80)
        if key[0]=='c':d['col']=put(np.concatenate([np.round(np.clip(C[:,:3],0,1)**(1/2.2)*255),np.full((len(C),1),255)],1).astype('u1'))
        parts.append(d);print(id,key,G['names'][:6],len(P),len(ix)//3)
    v=lambda p:(p/S).round(5).tolist()
    hd={'id':id,'s':round(float(S),4),'lo':lo.tolist(),'sc':sc.tolist(),'top':round(float(hi[1]),4),'ext':ext,'parts':parts,
        'J':{'hip':[v(g('th',s)) for s in(0,1)],'knee':[v(g('sh',s)) for s in(0,1)],'ank':[v(g('ft',s)) for s in(0,1)],'toe':[v(g('toe',s)) for s in(0,1)],'sho':[v(g('ua',s)) for s in(0,1)],'elb':[v(g('fa',s)) for s in(0,1)],'wri':[v(g('hd',s)) for s in(0,1)],
             'spine':v(g('spine')),'chest':v(g('chest')),'neck':v(g('neck')),'head':v(g('head'))}}
    h=json.dumps(hd,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
    open(os.path.join(OUT,id+'.bin'),'wb').write(struct.pack('<I',len(h))+h+bytes(buf));print(id,'bin',len(buf),'S',S,json.dumps(hd['J']),'top',hd['top'],[e['n'] for e in ext])
for k,(p,n,t) in CH.items():bake(k,p,n,t)
