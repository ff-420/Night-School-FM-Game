import re,sys,os
src,out=sys.argv[1],sys.argv[2]
h=open(src+'/index.html').read()
h=re.sub(r'<link rel="stylesheet" href="([a-z0-9]+\.css)">',lambda m:'<style>'+open(f'{src}/{m[1]}').read()+'</style>',h)
h=re.sub(r'<script src="([a-z0-9]+\.js)"></script>',lambda m:'<script>/* '+m[1]+' */\n'+open(f'{src}/{m[1]}').read().replace('</script','<\\/script')+'\n</script>',h)
assert 'src="' not in h.split('<body>')[0]
open(out,'w').write(h);print(len(h))
