import urllib.request
import re

# Read from disk
with open('static/js/app.js', 'r', encoding='utf-8') as f:
    disk_content = f.read()

# Read from server
server_content = urllib.request.urlopen('http://localhost:8001/static/js/app.js').read().decode('utf-8')

# Check for !. in both
disk_patterns = re.findall(r'.!\.', disk_content)
server_patterns = re.findall(r'.!\.', server_content)
print(f'!. patterns on disk: {len(disk_patterns)}')
print(f'!. patterns on server: {len(server_patterns)}')

if server_patterns:
    for i, m in enumerate(server_patterns[:10]):
        idx = server_content.find(m)
        print(f'  Pattern {i}: {repr(m)} at position {idx}: {repr(server_content[max(0,idx-30):idx+30])}')

# Check if the coupon-result line is different
disk_idx = disk_content.find('coupon-result')
server_idx = server_content.find('coupon-result')
print(f'\nDisk has coupon-result at: {disk_idx}')
print(f'Server has coupon-result at: {server_idx}')

if disk_idx >= 0:
    print(f'Disk context: {repr(disk_content[max(0,disk_idx-10):disk_idx+30])}')
if server_idx >= 0:
    print(f'Server context: {repr(server_content[max(0,server_idx-10):server_idx+30])}')

# Find differences
print(f'\nDisk length: {len(disk_content)}')
print(f'Server length: {len(server_content)}')
