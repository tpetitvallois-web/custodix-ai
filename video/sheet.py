import sys
from PIL import Image, ImageDraw
from montage import Clip
n=sys.argv[1]; ts=[float(x) for x in sys.argv[2:]]
c=Clip(n); w,h=640,360; cols=3; rows=(len(ts)+cols-1)//cols
S=Image.new('RGB',(w*cols,h*rows),'white')
for i,t in enumerate(ts):
  im=c.at(t).resize((w,h)); ImageDraw.Draw(im).text((8,8),f'{t}',fill='red'); S.paste(im,((i%cols)*w,(i//cols)*h))
S.save(f'probe/sheet-{n}.png')
