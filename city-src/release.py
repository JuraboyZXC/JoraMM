# python3 release.py N — собрать vendor/city-N.js и прописать его в index.html с контрольной суммой
import sys,re,subprocess,hashlib,base64,os
n=sys.argv[1]; here=os.path.dirname(os.path.abspath(__file__)); out=f'{here}/../vendor/city-{n}.js'
subprocess.check_call(['sh',here+'/build.sh','/home/claude/gh/three/node_modules',out])
h='sha384-'+base64.b64encode(hashlib.sha384(open(out,'rb').read()).digest()).decode()
p=here+'/../index.html'; s=open(p).read(); s=re.sub(r"\n  'city-\d+\.js': '[^']+',",'',s)
s=s.replace("const VENDOR_SRI = {","const VENDOR_SRI = {\n  'city-%s.js': '%s',"%(n,h),1); s=re.sub(r"CITY_FILE = 'city-\d+\.js'","CITY_FILE = 'city-%s.js'"%n,s); open(p,'w').write(s); print(h)
