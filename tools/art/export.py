import os; from PIL import Image
D='../../art'; os.makedirs(D,exist_ok=True)
for l,q in (('sky',80),('far',78),('mid',80),('near',74)):
    for k in ('day','sunset','night'):
        im=Image.open(f'out/{l}-{k}.webp')
        if l!='sky' :
            if l=='mid': im=im.crop((0,500,2400,1040))
            if l=='far': im=im.crop((0,700,2400,1300))
            if l=='near': im=im.crop((0,360,2400,1500))
        im.save(f'{D}/{l}-{k}.webp',quality=q,method=6,alpha_quality=80)
        im.crop((750,0,1650,im.height)).save(f'{D}/{l}-{k}-s.webp',quality=q,method=6,alpha_quality=80)
