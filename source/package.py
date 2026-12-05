from pathlib import Path
import re
from base64 import b64encode
from zipfile import ZipFile, ZIP_DEFLATED
from shutil import copyfile
base=Path(__file__).parent
out=base/'dist'
out.mkdir(exist_ok=True)
assets=[base/'index.html',*base.glob('*.css'),*base.glob('*.js')]
images=sorted((base/'art').glob('*.webp'))
(out/'art').mkdir(exist_ok=True)
for image in images: copyfile(image,out/'art'/image.name)
for file in assets: copyfile(file,out/file.name)
page=(base/'index.html').read_text()
page=re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>\n'+(base/m[1]).read_text()+'\n</style>',page)
page=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>\n'+(base/m[1]).read_text()+'\n</script>',page)
for image in images:
    page=page.replace("url('art/"+image.name+"')","url('data:image/webp;base64,"+b64encode(image.read_bytes()).decode()+"')")
standalone=out/'STINNZO-Experience.html'
standalone.write_text(page)
copyfile(standalone,base.parent/'STINNZO-Experience.html')
with ZipFile(out/'STINNZO-Showroom.zip','w',ZIP_DEFLATED) as archive:
    archive.write(out/'STINNZO-Experience.html','STINNZO-Experience.html')
    archive.write(base/'START-HERE.txt','START-HERE.txt')
    for image in images: archive.write(image,'source/art/'+image.name)
    for file in assets: archive.write(file,'source/'+file.name)
    archive.write(base/'package.py','source/package.py')
    archive.write(base/'START-HERE.txt','source/START-HERE.txt')
