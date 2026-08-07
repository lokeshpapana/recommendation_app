with open('static/js/app.js', 'r') as f:
    content = f.read()

lines = content.split('\n')
for i, line in enumerate(lines, 1):
    backticks = line.count('`')
    if backticks % 2 != 0:
        print(f'Line {i}: ODD backticks ({backticks}): {line[:100]}')
print("Check complete")
