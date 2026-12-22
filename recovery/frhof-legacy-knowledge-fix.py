from pathlib import Path
p=Path('index.html');s=p.read_text();assert 'const old=PROG_2024[name].subs;' in s;p.write_text(s.replace('const old=PROG_2024[name].subs;','const old=PROG_2024[name].subs.filter(x=>!x.expansion2024);'))
