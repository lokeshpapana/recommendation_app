import re

with open('static/js/app.js', 'r', encoding='utf-8') as f:
    content = f.read()

# Replace all $$ with rupee symbol
content = content.replace('$$', '\u20b9')

with open('static/js/app.js', 'w', encoding='utf-8') as f:
    f.write(content)

print('Currency replacement done')
