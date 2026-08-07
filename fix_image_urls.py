import sqlite3
conn = sqlite3.connect('supermarket.db')
c = conn.cursor()

# Fix all .png and .svg extensions to .jpg
c.execute("SELECT item_id, image_url FROM products WHERE image_url LIKE '%.png' OR image_url LIKE '%.svg'")
rows = c.fetchall()
for item_id, img_url in rows:
    new_url = img_url.rsplit('.', 1)[0] + '.jpg'
    c.execute("UPDATE products SET image_url = ? WHERE item_id = ?", (new_url, item_id))
    print(f'Fixed: {item_id} -> {new_url}')

# Also fix any non-ITEM_XXX.jpg patterns
c.execute("SELECT item_id, image_url FROM products")
all_rows = c.fetchall()
non_jpg = [r for r in all_rows if '.jpg' not in r[1]]
if non_jpg:
    print(f'Remaining non-JPG: {len(non_jpg)}')
    for r in non_jpg:
        print(f'  {r[0]}: {r[1]}')

conn.commit()
conn.close()
print('Done fixing image URLs')
