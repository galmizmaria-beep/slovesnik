from pathlib import Path
src_dir=Path(__file__).resolve().parent
src=(src_dir/'shell.html').read_text(encoding='utf-8')
for token,name in [('DEMO_AUDIO_JS','demo-audio.js'),('KATEX_JS','vendor-katex.js'),('EDITOR_CSS','editor.css'),('GAME_CSS','game.css'),('CORE_JS','core.js'),('EDITOR_JS','editor.js')]:
    src=src.replace(token,(src_dir/name).read_text(encoding='utf-8'))
(src_dir.parent/'index.html').write_text(src,encoding='utf-8')
