with open('static/js/app.js', 'r', encoding='utf-8') as f:
    c = f.read()

old = 'this.renderHome();\n        } catch (e) {'
new = 'this.renderHome();\n            const ls = document.getElementById("loading-screen");\n            if (ls) ls.style.display = "none";\n        } catch (e) {'

c = c.replace(old, new)

with open('static/js/app.js', 'w', encoding='utf-8') as f:
    f.write(c)

print('Updated')
