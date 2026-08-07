import sqlite3
conn = sqlite3.connect('supermarket.db')
c = conn.cursor()
c.execute("SELECT item_id, image_url FROM products WHERE image_url LIKE '%.png' OR image_url LIKE '%.svg'")
rows = c.fetchall()
print(f'Non-JPG images: {len(rows)}')
for r in rows[:10]:
    print(f'  {r[0]}: {r[1]}')
conn.close()
