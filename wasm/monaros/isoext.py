import sys, os, pycdlib
src, dst = sys.argv[1], sys.argv[2]; skip = set(sys.argv[3].split(',')) if len(sys.argv) > 3 else set()
iso = pycdlib.PyCdlib(); iso.open(src); f = iso.get_rock_ridge_facade()
n = tot = 0
def walk(p, out):
    global n, tot
    os.makedirs(out, exist_ok=True)
    for c in f.list_children(rr_path=p):
        if not c.rock_ridge: continue
        name = c.rock_ridge.name().decode('latin1')
        if name in ('.', '..'): continue
        full = p.rstrip('/') + '/' + name
        if full.split('/')[1] in skip: continue
        if c.is_dir(): walk(full, os.path.join(out, name))
        elif c.rock_ridge.is_symlink(): print('lien ignoré', full)
        else:
            with open(os.path.join(out, name), 'wb') as o: f.get_file_from_iso_fp(o, rr_path=full)
            n += 1; tot += c.data_length
walk('/', dst); print(n, 'fichiers', round(tot / 1e6, 1), 'Mo')
